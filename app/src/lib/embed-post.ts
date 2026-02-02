import { supabase } from './supabase'

/**
 * Fire-and-forget: generate a pgvector embedding for a newly created post.
 * Calls the deployed `embed-text` edge function which embeds via OpenAI
 * and updates the post's `embedding` column.
 */
export async function embedPost(postId: string, content: string): Promise<void> {
  try {
    const { error } = await supabase.functions.invoke('embed-text', {
      body: { id: postId, text: content },
    })
    if (error) {
      console.error('embed-post error:', error)
    }
  } catch (err) {
    console.error('embed-post error:', err)
  }
}
