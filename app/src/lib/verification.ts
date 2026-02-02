import type { Post } from './types'
import { useConversationsStore } from '../stores/conversations'

/**
 * Submit a verification response to a post.
 *
 * Soft-signal model: every response is forwarded to the poster.
 * No bcrypt, no pass/fail — the poster decides who to engage with.
 *
 * Currently mocked with a local conversation. Will be replaced by
 * a Supabase Edge Function (`verify-answer`) once auth lands.
 */
export async function submitVerification(
  post: Post,
  _answer: string,
): Promise<{ conversationId: string }> {
  // Simulate network latency so the loading state is visible
  await new Promise((resolve) => setTimeout(resolve, 600))

  const store = useConversationsStore.getState()
  const maxId = store.conversations.reduce(
    (max, c) => Math.max(max, parseInt(c.id, 10)),
    0,
  )
  const conversationId = String(maxId + 1)

  store.addConversation({
    id: conversationId,
    otherPerson: post.author,
    location: post.location,
    lastMessage: post.content,
    isFromMe: false,
    timestamp: 'Just now',
    originalPost: {
      author: post.author,
      content: post.content,
    },
    messages: [
      {
        id: '1',
        text: post.content,
        isFromMe: false,
        timestamp: 'Just now',
      },
    ],
  })

  return { conversationId }
}
