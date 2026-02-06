import type { Post } from './types'
import { supabase } from './supabase'

/**
 * Submit a verification response to a post.
 *
 * Soft-signal model: every response is forwarded to the poster.
 * No bcrypt, no pass/fail — the poster decides who to engage with.
 */
export async function submitVerification(
  post: Post,
  answer: string,
): Promise<{ status: 'pending' | 'matched'; conversationId: string | null }> {
  // Call the real edge function for all posts.
  const { data, error } = await supabase.functions.invoke('verify-answer', {
    body: { post_id: post.id, answer },
  })

  if (error) {
    console.error('Verification error:', error)
    // On non-2xx, the response body is still in `data`
    const detail = (data && typeof data === 'object' && data.error)
      ? data.error
      : (error.message || 'Failed to submit verification')
    throw new Error(detail)
  }

  if (!data || typeof data !== 'object') {
    throw new Error('Unexpected response from verification service')
  }

  if (!data.success) {
    throw new Error(data.error || 'Verification failed')
  }

  const status = data.status === 'matched' || data.conversation_id
    ? 'matched'
    : 'pending'

  return {
    status,
    conversationId: data.conversation_id ?? null,
  }
}
