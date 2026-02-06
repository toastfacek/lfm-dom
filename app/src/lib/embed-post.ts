import { supabase } from './supabase'

/**
 * Fire-and-forget: generate a pgvector embedding for a newly created post.
 * Calls the deployed `embed-text` edge function which embeds via OpenAI
 * and updates the post's `embedding` column.
 */
const RETRY_DELAYS_MS = [0, 800, 2000]

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function embedPost(postId: string, content: string): Promise<void> {
  let lastError: unknown = null

  for (let attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt += 1) {
    const delayMs = RETRY_DELAYS_MS[attempt]
    if (delayMs > 0) {
      await sleep(delayMs)
    }

    try {
      const { error } = await supabase.functions.invoke('embed-text', {
        body: { id: postId, text: content },
      })
      if (!error) {
        return
      }
      lastError = error
    } catch (err) {
      lastError = err
    }
  }

  console.error('embed-post error after retries:', lastError)
}
