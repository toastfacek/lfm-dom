import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "jsr:@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY')
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const RATE_LIMIT_WINDOW_MS = 60_000
const RATE_LIMIT_MAX_REQUESTS = 30
const MAX_QUERY_LENGTH = 160
const OPENAI_TIMEOUT_MS = 10_000
const EMBEDDING_RETRY_ATTEMPTS = 2
const EMBEDDING_RETRY_DELAY_MS = 400
const rateLimitBuckets = new Map<string, { windowStart: number; count: number }>()

type SearchMode = 'semantic' | 'text_fallback'

interface QueryEmbeddingOutcome {
  embedding: number[] | null
  mode: SearchMode
  warning: string | null
}

function decodeBase64Url(input: string): string | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
    return atob(padded)
  } catch {
    return null
  }
}

function extractJwtSub(token: string): string | null {
  const parts = token.split('.')
  if (parts.length < 2) return null
  const payload = decodeBase64Url(parts[1])
  if (!payload) return null
  try {
    const parsed = JSON.parse(payload)
    return typeof parsed.sub === 'string' && parsed.sub.length > 0 ? parsed.sub : null
  } catch {
    return null
  }
}

function getClientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for')
  if (xff) {
    const first = xff.split(',')[0]?.trim()
    if (first) return first
  }
  const cfIp = req.headers.get('cf-connecting-ip')
  if (cfIp) return cfIp
  return 'unknown'
}

function getRateLimitKey(req: Request): string {
  const authHeader = req.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice('Bearer '.length).trim()
    const sub = extractJwtSub(token)
    if (sub) return `user:${sub}`
  }
  return `ip:${getClientIp(req)}`
}

function isRateLimited(key: string): boolean {
  const now = Date.now()
  const bucket = rateLimitBuckets.get(key)
  if (!bucket || now - bucket.windowStart >= RATE_LIMIT_WINDOW_MS) {
    rateLimitBuckets.set(key, { windowStart: now, count: 1 })
    return false
  }
  bucket.count += 1
  rateLimitBuckets.set(key, bucket)
  return bucket.count > RATE_LIMIT_MAX_REQUESTS
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function embedQuery(query: string): Promise<QueryEmbeddingOutcome> {
  if (!OPENAI_API_KEY) {
    return {
      embedding: null,
      mode: 'text_fallback',
      warning: 'Missing OPENAI_API_KEY; using keyword fallback search',
    }
  }

  let lastError: string | null = null

  for (let attempt = 1; attempt <= EMBEDDING_RETRY_ATTEMPTS; attempt += 1) {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), OPENAI_TIMEOUT_MS)

    let embeddingResponse: Response
    try {
      embeddingResponse = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input: query,
          dimensions: 512,
        }),
        signal: controller.signal,
      })
    } catch (error) {
      clearTimeout(timeout)
      lastError = error instanceof Error ? error.message : 'Embedding request failed'
      if (attempt < EMBEDDING_RETRY_ATTEMPTS) {
        await sleep(EMBEDDING_RETRY_DELAY_MS * attempt)
      }
      continue
    }
    clearTimeout(timeout)

    if (!embeddingResponse.ok) {
      const errorBody = await embeddingResponse.text().catch(() => '')
      lastError = `Embedding request failed (${embeddingResponse.status})`
      if (errorBody) {
        lastError = `${lastError}: ${errorBody.slice(0, 200)}`
      }
      if (attempt < EMBEDDING_RETRY_ATTEMPTS) {
        await sleep(EMBEDDING_RETRY_DELAY_MS * attempt)
      }
      continue
    }

    let embeddingData: unknown
    try {
      embeddingData = await embeddingResponse.json()
    } catch {
      lastError = 'Invalid embedding response payload'
      if (attempt < EMBEDDING_RETRY_ATTEMPTS) {
        await sleep(EMBEDDING_RETRY_DELAY_MS * attempt)
      }
      continue
    }

    const embedding = (embeddingData as { data?: Array<{ embedding?: number[] }> })?.data?.[0]?.embedding
    if (Array.isArray(embedding) && embedding.length > 0) {
      return { embedding, mode: 'semantic', warning: null }
    }

    lastError = 'Empty embedding response from OpenAI'
    if (attempt < EMBEDDING_RETRY_ATTEMPTS) {
      await sleep(EMBEDDING_RETRY_DELAY_MS * attempt)
    }
  }

  return {
    embedding: null,
    mode: 'text_fallback',
    warning: lastError ?? 'Embedding unavailable; using keyword fallback search',
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: corsHeaders })
  }

  const key = getRateLimitKey(req)
  if (isRateLimited(key)) {
    return new Response(JSON.stringify({
      error: 'Rate limit exceeded',
      retry_after_seconds: Math.floor(RATE_LIMIT_WINDOW_MS / 1000),
    }), {
      status: 429,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  let query: string
  let lat: number | null = null
  let lng: number | null = null
  let radiusMeters = 10000
  try {
    const body = await req.json()
    query = body.query
    if (typeof body.lat === 'number' && Number.isFinite(body.lat)) lat = body.lat
    if (typeof body.lng === 'number' && Number.isFinite(body.lng)) lng = body.lng
    if (typeof body.radius_meters === 'number' && Number.isFinite(body.radius_meters)) {
      radiusMeters = Math.max(250, Math.min(50000, Math.floor(body.radius_meters)))
    }
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  if (!query || typeof query !== 'string') {
    return new Response(JSON.stringify({ error: 'query is required' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  const trimmedQuery = query.trim()
  if (trimmedQuery.length < 3) {
    return new Response(JSON.stringify({ error: 'query must be at least 3 characters' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  if (trimmedQuery.length > MAX_QUERY_LENGTH) {
    return new Response(JSON.stringify({ error: `query must be <= ${MAX_QUERY_LENGTH} characters` }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
  const embeddingOutcome = await embedQuery(trimmedQuery)

  // 2. Call the search_posts RPC
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

  const { data, error } = await supabase.rpc('search_posts', {
    query_embedding: embeddingOutcome.embedding ? JSON.stringify(embeddingOutcome.embedding) : null,
    query_text: trimmedQuery,
    match_count: 30,
    similarity_threshold: 0.3,
    query_lat: lat,
    query_lng: lng,
    max_distance_m: radiusMeters,
  })

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({
    results: data,
    search_mode: embeddingOutcome.mode,
    warning: embeddingOutcome.warning,
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
})
