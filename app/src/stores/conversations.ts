import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { Conversation, Message } from '../lib/types'
import { SAMPLE_CONVERSATIONS } from '../lib/constants'

interface ConversationsState {
  conversations: Conversation[]
  selectedConversation: Conversation | null
  replyText: string
}

interface ConversationsActions {
  setSelectedConversation: (conversation: Conversation | null) => void
  setReplyText: (text: string) => void
  sendMessage: (conversationId: string, message: Omit<Message, 'id'>) => void
  addConversation: (conversation: Conversation) => void
}

// Generate next message ID as string
function getNextMessageId(messages: Message[]): string {
  if (messages.length === 0) return '1'
  const maxId = Math.max(...messages.map((m) => parseInt(m.id, 10)))
  return String(maxId + 1)
}

export const useConversationsStore = create<
  ConversationsState & ConversationsActions
>()(
  immer((set) => ({
    conversations: SAMPLE_CONVERSATIONS,
    selectedConversation: null,
    replyText: '',

    setSelectedConversation: (conversation) =>
      set((state) => {
        state.selectedConversation = conversation
      }),

    setReplyText: (text) =>
      set((state) => {
        state.replyText = text
      }),

    sendMessage: (conversationId, message) =>
      set((state) => {
        const conversation = state.conversations.find(
          (c) => c.id === conversationId,
        )
        if (!conversation) return

        const newMessage: Message = {
          ...message,
          id: getNextMessageId(conversation.messages),
        }

        conversation.messages.push(newMessage)
        conversation.lastMessage = newMessage.text
        conversation.isFromMe = newMessage.isFromMe
        conversation.timestamp = newMessage.timestamp

        if (
          state.selectedConversation &&
          state.selectedConversation.id === conversationId
        ) {
          state.selectedConversation = { ...conversation }
        }
      }),

    addConversation: (conversation) =>
      set((state) => {
        state.conversations.unshift(conversation)
      }),
  })),
)
