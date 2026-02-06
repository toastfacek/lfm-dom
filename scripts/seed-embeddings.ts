/**
 * Backfill embeddings for active posts that don't have one yet.
 *
 * Usage (from repo root):
 *   deno run --allow-env --allow-net scripts/seed-embeddings.ts
 *
 * Required env vars:
 *   SUPABASE_URL          — e.g. https://btjcqshfvnzmlcylhzsd.supabase.co
 *   SUPABASE_SERVICE_KEY  — service_role key (not anon)
 *   OPENAI_API_KEY        — OpenAI API key
 */

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_KEY")
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY")
const BATCH_SIZE = Number(Deno.env.get("EMBED_BATCH_SIZE") ?? "100")
const MAX_RETRIES = Number(Deno.env.get("EMBED_MAX_RETRIES") ?? "3")

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !OPENAI_API_KEY) {
  console.error(
    "Missing env vars. Set SUPABASE_URL, SUPABASE_SERVICE_KEY, and OPENAI_API_KEY."
  )
  Deno.exit(1)
}

if (!Number.isFinite(BATCH_SIZE) || BATCH_SIZE < 1 || BATCH_SIZE > 2048) {
  console.error("EMBED_BATCH_SIZE must be between 1 and 2048.")
  Deno.exit(1)
}

if (!Number.isFinite(MAX_RETRIES) || MAX_RETRIES < 1 || MAX_RETRIES > 10) {
  console.error("EMBED_MAX_RETRIES must be between 1 and 10.")
  Deno.exit(1)
}

// ---------- Fetch posts without embeddings ----------

const postsRes = await fetch(
  `${SUPABASE_URL}/rest/v1/posts?is_expired=eq.false&embedding=is.null&select=id,location_name,header,pseudonym,content,transit_line,bus_number,borough,rail_station,flight_number`,
  {
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    },
  }
)

if (!postsRes.ok) {
  console.error("Failed to fetch posts:", await postsRes.text())
  Deno.exit(1)
}

interface PostRow {
  id: string
  location_name: string | null
  header: string | null
  pseudonym: string | null
  content: string
  transit_line: string | null
  bus_number: string | null
  borough: string | null
  rail_station: string | null
  flight_number: string | null
}

const posts: PostRow[] = await postsRes.json()
console.log(`Found ${posts.length} active posts without embeddings.`)

if (posts.length === 0) {
  console.log("Nothing to do.")
  Deno.exit(0)
}

// ---------- Build text inputs ----------

const inputs = posts.map(
  (p) =>
    [
      p.location_name,
      p.transit_line,
      p.bus_number,
      p.borough,
      p.rail_station,
      p.flight_number,
      p.header,
      p.pseudonym,
      p.content,
    ]
      .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
      .join("\n\n")
)

// ---------- Embed in batches of 100 (API limit is 2048) ----------

const allEmbeddings: number[][] = []

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function embedBatch(batch: string[], batchIndex: number, totalBatches: number): Promise<number[][]> {
  let lastError = "Unknown embedding error"

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    console.log(
      `Embedding batch ${batchIndex}/${totalBatches} (${batch.length} items), attempt ${attempt}/${MAX_RETRIES}...`
    )

    const embRes = await fetch("https://api.openai.com/v1/embeddings", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "text-embedding-3-small",
        input: batch,
        dimensions: 512,
      }),
    })

    if (embRes.ok) {
      const embData = await embRes.json()
      if (!Array.isArray(embData?.data) || embData.data.length !== batch.length) {
        lastError = "OpenAI response shape mismatch"
      } else {
        const embeddings = embData.data.map((item: { embedding: number[] }) => item.embedding)
        return embeddings
      }
    } else {
      const errorBody = await embRes.text()
      lastError = `OpenAI error (${embRes.status}): ${errorBody}`
    }

    if (attempt < MAX_RETRIES) {
      await sleep(500 * attempt)
    }
  }

  throw new Error(
    `Failed to embed batch ${batchIndex}/${totalBatches} after ${MAX_RETRIES} attempts: ${lastError}`
  )
}

for (let i = 0; i < inputs.length; i += BATCH_SIZE) {
  const batch = inputs.slice(i, i + BATCH_SIZE)
  const batchIndex = Math.floor(i / BATCH_SIZE) + 1
  const totalBatches = Math.ceil(inputs.length / BATCH_SIZE)
  const batchEmbeddings = await embedBatch(batch, batchIndex, totalBatches)
  for (const embedding of batchEmbeddings) {
    allEmbeddings.push(embedding)
  }
}

console.log(`Generated ${allEmbeddings.length} embeddings. Updating posts...`)

// ---------- Update each post with its embedding ----------

let updated = 0
const failedUpdates: string[] = []
for (let i = 0; i < posts.length; i++) {
  const post = posts[i]
  const embedding = allEmbeddings[i]
  const vectorLiteral = `[${embedding.join(",")}]`
  let updateOk = false

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    const updateRes = await fetch(
      `${SUPABASE_URL}/rest/v1/posts?id=eq.${post.id}`,
      {
        method: "PATCH",
        headers: {
          apikey: SUPABASE_SERVICE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ embedding: vectorLiteral }),
      }
    )

    if (updateRes.ok) {
      updateOk = true
      updated += 1
      break
    }

    const body = await updateRes.text()
    console.error(`Failed to update post ${post.id} (attempt ${attempt}/${MAX_RETRIES}): ${body}`)
    if (attempt < MAX_RETRIES) {
      await sleep(300 * attempt)
    }
  }

  if (!updateOk) {
    failedUpdates.push(post.id)
  }
}

console.log(`Done. Updated ${updated}/${posts.length} posts with embeddings.`)
if (failedUpdates.length > 0) {
  console.error(`Failed post IDs (${failedUpdates.length}): ${failedUpdates.join(", ")}`)
  Deno.exit(1)
}
