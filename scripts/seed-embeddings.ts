/**
 * Backfill embeddings for all posts that don't have one yet.
 *
 * Usage (from repo root):
 *   deno run --allow-env --allow-net scripts/seed-embeddings.ts
 *
 * Required env vars:
 *   SUPABASE_URL          — e.g. https://btjcqshfvnzmlcylhzsd.supabase.co
 *   SUPABASE_SERVICE_KEY  — service_role key (not anon)
 *   OPENAI_API_KEY        — OpenAI API key
 */

const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_KEY");
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !OPENAI_API_KEY) {
  console.error(
    "Missing env vars. Set SUPABASE_URL, SUPABASE_SERVICE_KEY, and OPENAI_API_KEY."
  );
  Deno.exit(1);
}

// ---------- Fetch posts without embeddings ----------

const postsRes = await fetch(
  `${SUPABASE_URL}/rest/v1/posts?embedding=is.null&select=id,location_name,header,content`,
  {
    headers: {
      apikey: SUPABASE_SERVICE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_KEY}`,
    },
  }
);

if (!postsRes.ok) {
  console.error("Failed to fetch posts:", await postsRes.text());
  Deno.exit(1);
}

interface PostRow {
  id: string;
  location_name: string | null;
  header: string | null;
  content: string;
}

const posts: PostRow[] = await postsRes.json();
console.log(`Found ${posts.length} posts without embeddings.`);

if (posts.length === 0) {
  console.log("Nothing to do.");
  Deno.exit(0);
}

// ---------- Build text inputs ----------

const inputs = posts.map(
  (p) =>
    [p.location_name, p.header, p.content].filter(Boolean).join(" ")
);

// ---------- Embed in batches of 100 (API limit is 2048) ----------

const BATCH_SIZE = 100;
const allEmbeddings: number[][] = [];

for (let i = 0; i < inputs.length; i += BATCH_SIZE) {
  const batch = inputs.slice(i, i + BATCH_SIZE);
  console.log(
    `Embedding batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(inputs.length / BATCH_SIZE)} (${batch.length} items)...`
  );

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
  });

  if (!embRes.ok) {
    console.error("OpenAI error:", await embRes.text());
    Deno.exit(1);
  }

  const embData = await embRes.json();
  for (const item of embData.data) {
    allEmbeddings.push(item.embedding);
  }
}

console.log(`Generated ${allEmbeddings.length} embeddings. Updating posts...`);

// ---------- Update each post with its embedding ----------

let updated = 0;
for (let i = 0; i < posts.length; i++) {
  const post = posts[i];
  const embedding = allEmbeddings[i];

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
      body: JSON.stringify({ embedding: JSON.stringify(embedding) }),
    }
  );

  if (!updateRes.ok) {
    console.error(`Failed to update post ${post.id}:`, await updateRes.text());
  } else {
    updated++;
  }
}

console.log(`Done. Updated ${updated}/${posts.length} posts with embeddings.`);
