import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { Conversation, Message } from '../lib/types'
import { SAMPLE_CONVERSATIONS } from '../lib/constants'
import { supabase } from '../lib/supabase'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface ConversationsState {
  conversations: Conversation[]
  selectedConversation: Conversation | null
  replyText: string
  isLoading: boolean
  error: string | null
}

interface ConversationsActions {
  setSelectedConversation: (conversation: Conversation | null) => void
  setReplyText: (text: string) => void
  sendMessage: (conversationId: string, message: Omit<Message, 'id'>) => void
  addConversation: (conversation: Conversation) => void
  
  // Supabase actions
  fetchConversations: () => Promise<void>
  sendMessageToSupabase: (conversationId: string, content: string) => Promise<void>
  subscribeToMessages: (conversationId: string) => RealtimeChannel | null
  markMessagesAsRead: (conversationId: string) => Promise<void>
}

// Generate next message ID as string (for local fallback)
function getNextMessageId(messages: Message[]): string {
  if (messages.length === 0) return '1'
  const maxId = Math.max(...messages.map((m) => parseInt(m.id, 10)))
  return String(maxId + 1)
}

// Map DB conversation to frontend type
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapDbConversation(dbConv: Record<string, any>, currentUserId: string): Conversation {
  // Resolve the "other" participant — current user could be either side
  const isParticipant1 = dbConv.participant_1 === currentUserId
  const otherUser = isParticipant1 ? dbConv.p2_user : dbConv.p1_user

  // last_messages is an array from the join; grab the most recent one
  const lastMsg = Array.isArray(dbConv.last_messages) && dbConv.last_messages.length > 0
    ? dbConv.last_messages[dbConv.last_messages.length - 1]
    : null

  return {
    id: dbConv.id,
    otherPerson: otherUser?.display_name || 'Unknown',
    location: dbConv.post?.location_name || 'Unknown location',
    lastMessage: lastMsg?.content || '',
    isFromMe: lastMsg?.sender_id === currentUserId,
    timestamp: lastMsg?.created_at
      ? new Date(lastMsg.created_at).toLocaleDateString()
      : new Date(dbConv.created_at).toLocaleDateString(),
    originalPost: {
      author: dbConv.post?.author?.display_name || 'Unknown',
      content: dbConv.post?.content || '',
    },
    messages: [], // Loaded separately
  }
}

// Map DB message to frontend type
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapDbMessage(dbMsg: Record<string, any>): Message {
  return {
    id: dbMsg.id,
    text: dbMsg.content,
    isFromMe: dbMsg.is_from_me,
    timestamp: new Date(dbMsg.created_at).toLocaleTimeString([], { 
      hour: 'numeric', 
      minute: '2-digit' 
    }),
  }
}

export const useConversationsStore = create<
  ConversationsState & ConversationsActions
>()(
  immer((set, get) => ({
    conversations: SAMPLE_CONVERSATIONS,
    selectedConversation: null,
    replyText: '',
    isLoading: false,
    error: null,

    setSelectedConversation: (conversation) =>
      set((state) => {
        state.selectedConversation = conversation
      }),

    setReplyText: (text) =>
      set((state) => {
        state.replyText = text
      }),

    // Local message sending (fallback for sample data)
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

    // Fetch conversations from Supabase
    fetchConversations: async () => {
      set((state) => { state.isLoading = true })

      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        // Fetch conversations with both participants, post, and recent messages
        const { data: dbConversations, error } = await supabase
          .from('conversations')
          .select(`
            *,
            post:posts(location_name, content, author:users(display_name)),
            p1_user:users!conversations_participant_1_fkey(display_name),
            p2_user:users!conversations_participant_2_fkey(display_name),
            last_messages:messages(content, created_at, sender_id)
          `)
          .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`)
          .order('created_at', { ascending: false })

        if (error) throw error

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const conversations = (dbConversations || []).map((conv: Record<string, any>) =>
          mapDbConversation(conv, user.id)
        )

        set((state) => {
          state.conversations = conversations
          state.isLoading = false
        })
      } catch (error) {
        console.error('Fetch conversations error:', error)
        set((state) => {
          state.error = 'Failed to load conversations'
          state.isLoading = false
        })
      }
    },

    // Send message to Supabase
    sendMessageToSupabase: async (conversationId: string, content: string) => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('Not authenticated')
        const { error } = await supabase
          .from('messages')
          .insert({
            conversation_id: conversationId,
            sender_id: user.id,
            content,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          } as any)

        if (error) throw error

        // Optimistic local update
        get().sendMessage(conversationId, {
          text: content,
          isFromMe: true,
          timestamp: 'Just now',
        })
      } catch (error) {
        console.error('Send message error:', error)
        throw error
      }
    },

    // Subscribe to realtime messages
    subscribeToMessages: (conversationId: string) => {
      const channel = supabase
        .channel(`messages:${conversationId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${conversationId}`,
          },
          (payload) => {
            const newMessage = mapDbMessage(payload.new)
            
            set((state) => {
              const conversation = state.conversations.find(
                (c) => c.id === conversationId
              )
              if (conversation) {
                conversation.messages.push(newMessage)
                conversation.lastMessage = newMessage.text
                conversation.isFromMe = newMessage.isFromMe
                conversation.timestamp = newMessage.timestamp
              }
            })
          }
        )
        .subscribe()

      return channel
    },

    // Mark messages as read
    markMessagesAsRead: async (_conversationId: string) => {
      // TODO: Implement read receipts
      // Type issues with supabase client - needs proper typing
    },
  })),
)
