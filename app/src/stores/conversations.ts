import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import type { Conversation, Message } from '../lib/types'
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
  receiveMessagePreview: (conversationId: string, payload: {
    text: string
    senderId: string
    createdAt: string
  }) => void
  addConversation: (conversation: Conversation) => void
  
  // Supabase actions
  fetchConversations: () => Promise<void>
  sendMessageToSupabase: (conversationId: string, content: string) => Promise<void>
  hideInboundMessage: (messageId: string) => Promise<void>
  subscribeToMessages: (conversationId: string) => RealtimeChannel | null
  markMessagesAsRead: (conversationId: string) => Promise<void>
}

interface DbUserRef {
  username: string | null
  display_name: string | null
}

interface DbPostRef {
  location_name: string | null
  content: string | null
}

interface DbLastMessageRef {
  id: string
  content: string
  created_at: string
  sender_id: string
}

interface DbConversation {
  id: string
  participant_1: string
  participant_2: string
  created_at: string
  post: DbPostRef | null
  p1_user: DbUserRef | null
  p2_user: DbUserRef | null
  last_messages: DbLastMessageRef[] | null
}

interface DbMessage {
  id: string
  content: string
  sender_id: string
  created_at: string | null
}

interface DbHiddenMessage {
  message_id: string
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
function mapDbConversation(
  dbConv: DbConversation,
  currentUserId: string,
  hiddenMessageIds: Set<string>,
): Conversation {
  // Resolve the "other" participant — current user could be either side
  const isParticipant1 = dbConv.participant_1 === currentUserId
  const otherUser = isParticipant1 ? dbConv.p2_user : dbConv.p1_user

  // last_messages is an array from the join; grab the most recent one
  const visibleLastMessages = Array.isArray(dbConv.last_messages)
    ? dbConv.last_messages.filter((msg) => !hiddenMessageIds.has(msg.id))
    : []
  const lastMsg = visibleLastMessages.length > 0
    ? visibleLastMessages.reduce((latest: DbLastMessageRef | null, msg: DbLastMessageRef) => {
      if (!latest) return msg
      const latestTime = latest.created_at ? new Date(latest.created_at).getTime() : 0
      const msgTime = msg.created_at ? new Date(msg.created_at).getTime() : 0
      return msgTime >= latestTime ? msg : latest
    }, null)
    : null

  return {
    id: dbConv.id,
    otherPerson: otherUser?.username
      ? `@${otherUser.username}`
      : (otherUser?.display_name || 'Unknown'),
    location: dbConv.post?.location_name || 'Unknown location',
    lastMessage: lastMsg?.content || '',
    isFromMe: lastMsg?.sender_id === currentUserId,
    timestamp: lastMsg?.created_at
      ? new Date(lastMsg.created_at).toLocaleDateString()
      : new Date(dbConv.created_at).toLocaleDateString(),
    unreadCount: 0,
    originalPost: {
      author: dbConv.p1_user?.username
        ? `@${dbConv.p1_user.username}`
        : (dbConv.p1_user?.display_name || 'Unknown'),
      content: dbConv.post?.content || '',
    },
    messages: [], // Loaded separately
  }
}

// Map DB message to frontend type
function mapDbMessage(dbMsg: DbMessage, currentUserId: string | null): Message {
  const createdAt = dbMsg.created_at ?? new Date().toISOString()
  return {
    id: dbMsg.id,
    text: dbMsg.content,
    isFromMe: currentUserId ? dbMsg.sender_id === currentUserId : false,
    timestamp: formatMessageTimestamp(createdAt),
  }
}

export const useConversationsStore = create<
  ConversationsState & ConversationsActions
>()(
  immer((set) => ({
    conversations: [],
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
            post:posts(location_name, content),
            p1_user:users!conversations_participant_1_fkey(username, display_name),
            p2_user:users!conversations_participant_2_fkey(username, display_name),
            last_messages:messages(id, content, created_at, sender_id)
          `)
          .or(`participant_1.eq.${user.id},participant_2.eq.${user.id}`)
          .order('created_at', { ascending: false })

        if (error) throw error

        const { data: hiddenRows, error: hiddenError } = await supabase
          .from('message_hidden_users')
          .select('message_id')
          .eq('user_id', user.id)

        if (hiddenError) {
          console.error('Fetch hidden messages error:', hiddenError)
        }
        const hiddenMessageIds = new Set(
          ((hiddenRows || []) as DbHiddenMessage[]).map((row) => row.message_id),
        )

        const conversations = ((dbConversations || []) as DbConversation[]).map((conv) =>
          mapDbConversation(conv, user.id, hiddenMessageIds)
        )

        const unreadCounts = new Map<string, number>()
        if (conversations.length > 0) {
          const conversationIds = conversations.map((conv) => conv.id)
          const { data: unreadRows, error: unreadError } = await supabase
            .from('messages')
            .select('id, conversation_id')
            .in('conversation_id', conversationIds)
            .neq('sender_id', user.id)
            .is('read_at', null)

          if (!unreadError && unreadRows) {
            for (const row of unreadRows as Array<{ id: string; conversation_id: string }>) {
              if (hiddenMessageIds.has(row.id)) continue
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

      } catch (error) {
        console.error('Send message error:', error)
        throw error
      }
    },

    hideInboundMessage: async (messageId: string) => {
      try {
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) throw new Error('Not authenticated')

        const { error } = await supabase
          .from('message_hidden_users')
          .insert({
            message_id: messageId,
            user_id: user.id,
          })

        if (error && error.code !== '23505') throw error
      } catch (error) {
        console.error('Hide inbound message error:', error)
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
            const newMessage = mapDbMessage(payload.new as unknown as DbMessage, currentUserId)
            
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
