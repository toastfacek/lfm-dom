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
  sendMessage: (conversationId: number, message: Omit<Message, 'id'>) => void
  addConversation: (conversation: Conversation) => void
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
          id:
            conversation.messages.length > 0
              ? Math.max(...conversation.messages.map((m) => m.id)) + 1
              : 1,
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
