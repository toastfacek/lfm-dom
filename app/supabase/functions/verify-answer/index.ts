import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "jsr:@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface VerifyRequest {
  post_id: string
  answer: string
}

interface VerifyResponse {
  success: boolean
  conversation_id: string | null
  error?: string
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, conversation_id: null, error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }

  try {
    // Get JWT from Authorization header
    const authHeader = req.headers.get('authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ success: false, conversation_id: null, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const token = authHeader.replace('Bearer ', '')

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabasePublishableKey =
      Deno.env.get('SB_PUBLISHABLE_KEY') ??
      Deno.env.get('SUPABASE_ANON_KEY') ??
      supabaseServiceKey

    // Client for DB operations (service role)
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Client for JWT verification (publishable/anon)
    const authClient = createClient(supabaseUrl, supabasePublishableKey)

    const { data: claimsData, error: claimsError } = await authClient.auth.getClaims(token)
    const userId = claimsData?.claims?.sub
    if (claimsError || !userId) {
      return new Response(
        JSON.stringify({ success: false, conversation_id: null, error: 'Invalid token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Parse request body
    let body: VerifyRequest
    try {
      body = await req.json()
    } catch {
      return new Response(
        JSON.stringify({ success: false, conversation_id: null, error: 'Invalid JSON body' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }
    const { post_id, answer } = body

    if (!post_id || !answer) {
      return new Response(
        JSON.stringify({ success: false, conversation_id: null, error: 'Missing post_id or answer' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Fetch post to get author_id
    const { data: post, error: postError } = await supabase
      .from('posts')
      .select('id, author_id')
      .eq('id', post_id)
      .single()

    if (postError || !post) {
      return new Response(
        JSON.stringify({ success: false, conversation_id: null, error: 'Post not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Reject self-verification
    if (post.author_id === userId) {
      return new Response(
        JSON.stringify({ success: false, conversation_id: null, error: 'Cannot verify your own post' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Return existing active conversation (idempotent behavior)
    const { data: existingConversation } = await supabase
      .from('conversations')
      .select('id')
      .eq('post_id', post_id)
      .eq('participant_2', userId)
      .eq('is_active', true)
      .maybeSingle()

    if (existingConversation?.id) {
      const response: VerifyResponse = {
        success: true,
        conversation_id: existingConversation.id,
      }
      return new Response(
        JSON.stringify(response),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Insert verification attempt
    const { error: attemptError } = await supabase
      .from('verification_attempts')
      .insert({
        post_id,
        user_id: userId,
        answer_given: answer,
        was_correct: true, // Soft-signal model: all answers are "correct"
      })

    if (attemptError) {
      // Check for unique constraint violation (already attempted)
      if (attemptError.code !== '23505') {
        throw attemptError
      }
    }

    // Create conversation between poster and responder
    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .insert({
        post_id,
        participant_1: post.author_id,
        participant_2: userId,
      })
      .select('id')
      .single()

    if (convError) {
      if (convError.code === '23505') {
        const { data: existing } = await supabase
          .from('conversations')
          .select('id')
          .eq('post_id', post_id)
          .eq('participant_2', user.id)
          .eq('is_active', true)
          .maybeSingle()

        if (existing?.id) {
          const response: VerifyResponse = {
            success: true,
            conversation_id: existing.id,
          }
          return new Response(
            JSON.stringify(response),
            { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          )
        }
      }
      throw convError
    }

    const response: VerifyResponse = {
      success: true,
      conversation_id: conversation.id,
    }

    return new Response(
      JSON.stringify(response),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Verify answer error:', error)
    return new Response(
      JSON.stringify({ success: false, conversation_id: null, error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
