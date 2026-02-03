import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { Conversation, Message } from '../lib/types'
import { SAMPLE_CONVERSATIONS } from '../lib/constants'
import { supabase } from '../lib/supabase'
import type { InsertTables } from '../lib/database.types'
import type { RealtimeChannel } from '@supabase/supabase-js'
import { useAuthStore } from './auth'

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
  receiveMessagePreview: (conversationId: string, payload: {
    text: string
    senderId: string
    createdAt: string
  }) => void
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

function formatMessageTimestamp(createdAt: string): string {
  return new Date(createdAt).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function bumpConversationToTop(conversations: Conversation[], conversationId: string) {
  const index = conversations.findIndex((c) => c.id === conversationId)
  if (index <= 0) return
  const [conversation] = conversations.splice(index, 1)
  conversations.unshift(conversation)
}

// Map DB conversation to frontend type
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapDbConversation(dbConv: Record<string, any>, currentUserId: string): Conversation {
  // Resolve the "other" participant — current user could be either side
  const isParticipant1 = dbConv.participant_1 === currentUserId
  const otherUser = isParticipant1 ? dbConv.p2_user : dbConv.p1_user

  // last_messages is an array from the join; grab the most recent one
  const lastMsg = Array.isArray(dbConv.last_messages) && dbConv.last_messages.length > 0
    ? dbConv.last_messages.reduce((latest: Record<string, any> | null, msg: Record<string, any>) => {
      if (!latest) return msg
      const latestTime = latest.created_at ? new Date(latest.created_at).getTime() : 0
      const msgTime = msg.created_at ? new Date(msg.created_at).getTime() : 0
      return msgTime >= latestTime ? msg : latest
    }, null)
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
    unreadCount: 0,
    originalPost: {
      author: dbConv.post?.author?.display_name || 'Unknown',
      content: dbConv.post?.content || '',
    },
    messages: [], // Loaded separately
  }
}

// Map DB message to frontend type
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapDbMessage(dbMsg: Record<string, any>, currentUserId: string | null): Message {
  return {
    id: dbMsg.id,
    text: dbMsg.content,
    isFromMe: currentUserId ? dbMsg.sender_id === currentUserId : false,
    timestamp: formatMessageTimestamp(dbMsg.created_at),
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
        if (newMessage.isFromMe) {
          conversation.unreadCount = 0
        }

        if (
          state.selectedConversation &&
          state.selectedConversation.id === conversationId
        ) {
          state.selectedConversation = { ...conversation }
        }

        bumpConversationToTop(state.conversations, conversationId)
      }),

    receiveMessagePreview: (conversationId, payload) =>
      set((state) => {
        const conversation = state.conversations.find((c) => c.id === conversationId)
        if (!conversation) return
        const currentUserId = useAuthStore.getState().user?.id ?? null

        const isFromMe = currentUserId ? payload.senderId === currentUserId : false
        conversation.lastMessage = payload.text
        conversation.isFromMe = isFromMe
        conversation.timestamp = formatMessageTimestamp(payload.createdAt)
        if (!isFromMe) {
          const isActive = state.selectedConversation?.id === conversationId
          if (!isActive) {
            conversation.unreadCount += 1
          }
        }

        if (
          state.selectedConversation &&
          state.selectedConversation.id === conversationId
        ) {
          state.selectedConversation = { ...conversation }
        }

        bumpConversationToTop(state.conversations, conversationId)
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
        if (!user) {
          set((state) => { state.isLoading = false })
          return
        }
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

        const unreadCounts = new Map<string, number>()
        if (conversations.length > 0) {
          const conversationIds = conversations.map((conv) => conv.id)
          const { data: unreadRows, error: unreadError } = await supabase
            .from('messages')
            .select('conversation_id')
            .in('conversation_id', conversationIds)
            .neq('sender_id', user.id)
            .is('read_at', null)

          if (!unreadError && unreadRows) {
            for (const row of unreadRows as Array<{ conversation_id: string }>) {
              unreadCounts.set(
                row.conversation_id,
                (unreadCounts.get(row.conversation_id) ?? 0) + 1,
              )
            }
          }
        }

        for (const conversation of conversations) {
          conversation.unreadCount = unreadCounts.get(conversation.id) ?? 0
        }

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
        const messageInsert: InsertTables<'messages'> = {
          conversation_id: conversationId,
          sender_id: user.id,
          content,
        }
        const { error } = await supabase
          .from('messages')
          .insert(messageInsert)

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
      const currentUserId = useAuthStore.getState().user?.id ?? null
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
            const newMessage = mapDbMessage(payload.new, currentUserId)
            
            set((state) => {
              const conversation = state.conversations.find(
                (c) => c.id === conversationId
              )
              if (conversation) {
                conversation.messages.push(newMessage)
                conversation.lastMessage = newMessage.text
                conversation.isFromMe = newMessage.isFromMe
                conversation.timestamp = newMessage.timestamp
                if (!newMessage.isFromMe) {
                  const isActive = state.selectedConversation?.id === conversationId
                  if (!isActive) {
                    conversation.unreadCount += 1
                  }
                }
                bumpConversationToTop(state.conversations, conversationId)
              }
            })
          }
        )
        .subscribe()

      return channel
    },

    // Mark messages as read
    markMessagesAsRead: async (conversationId: string) => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return

        const { error } = await supabase
          .from('messages')
          .update({ read_at: new Date().toISOString() })
          .eq('conversation_id', conversationId)
          .neq('sender_id', user.id)
          .is('read_at', null)

        if (error) throw error

        set((state) => {
          const conversation = state.conversations.find((c) => c.id === conversationId)
          if (conversation) {
            conversation.unreadCount = 0
          }
          if (
            state.selectedConversation &&
            state.selectedConversation.id === conversationId
          ) {
            state.selectedConversation = {
              ...state.selectedConversation,
              unreadCount: 0,
            }
          }
        })
      } catch (error) {
        console.error('Mark messages read error:', error)
      }
    },
  })),
)
