import { useEffect, useRef, useCallback, useState } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { useConversationsStore } from '../stores/conversations'
import { useNavigationStore } from '../stores/navigation'
import { useAuthStore } from '../stores/auth'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { supabase } from '../lib/supabase'
import type { Tables } from '../lib/database.types'
import type { Message } from '../lib/types'
import type { RealtimeChannel } from '@supabase/supabase-js'

interface DbMessageRow {
  id: string
  content: string
  sender_id: string
  created_at: string | null
}

interface DbHiddenMessageRow {
  message_id: string
}

// ---------------------------------------------------------------------------
// ChatPage -- threaded message view for a single conversation
//   Desktop: redirects to /discover and opens the drawer to this conversation
//   Mobile:  renders the full-screen chat
// ---------------------------------------------------------------------------
export function ChatPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const realtimeChannelRef = useRef<RealtimeChannel | null>(null)
  
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [hidingMessageIds, setHidingMessageIds] = useState<Set<string>>(new Set())

  const conversations = useConversationsStore((s) => s.conversations)
  const replyText = useConversationsStore((s) => s.replyText)
  const setReplyText = useConversationsStore((s) => s.setReplyText)
  const sendMessageToSupabase = useConversationsStore((s) => s.sendMessageToSupabase)
  const hideInboundMessage = useConversationsStore((s) => s.hideInboundMessage)
  const fetchConversations = useConversationsStore((s) => s.fetchConversations)
  const markMessagesAsRead = useConversationsStore((s) => s.markMessagesAsRead)
  const receiveMessagePreview = useConversationsStore((s) => s.receiveMessagePreview)
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  const openMessagesDrawer = useNavigationStore((s) => s.openMessagesDrawer)
  const user = useAuthStore((s) => s.user)

  useEffect(() => { setActiveTab('messages') }, [setActiveTab])

  // Desktop: redirect to discover and open drawer to this conversation
  useEffect(() => {
    if (isDesktop && id) openMessagesDrawer(id)
  }, [isDesktop, id, openMessagesDrawer])

  // Find conversation by id
  const conversation = conversations.find((c) => c.id === id)

  // Fetch messages from Supabase
  useEffect(() => {
    if (!id || !user) {
      setIsLoading(false)
      return
    }
    const conversationId = id
    const currentUserId = user.id

    async function fetchMessages() {
      setIsLoading(true)

      // Fetch real messages from Supabase
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })

      const { data: hiddenData, error: hiddenError } = await supabase
        .from('message_hidden_users')
        .select('message_id')
        .eq('user_id', currentUserId)

      if (error) {
        console.error('Fetch messages error:', error)
      } else if (hiddenError) {
        console.error('Fetch hidden messages error:', hiddenError)
      } else if (data) {
        const hiddenMessageIds = new Set(
          ((hiddenData || []) as DbHiddenMessageRow[]).map((row) => row.message_id),
        )
        const mappedMessages: Message[] = (data as DbMessageRow[]).map((msg) => ({
          id: msg.id,
          text: msg.content,
          isFromMe: msg.sender_id === currentUserId,
          timestamp: new Date(msg.created_at ?? new Date().toISOString()).toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          }),
        })).filter((msg) => !hiddenMessageIds.has(msg.id))
        setMessages(mappedMessages)
      }
      
      setIsLoading(false)
      
      // Mark messages as read
      void markMessagesAsRead(conversationId)
    }

    void fetchMessages()
  }, [id, user, markMessagesAsRead])

  // Subscribe to realtime messages
  useEffect(() => {
    if (!id || !user) return

    const conversationId = id
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on<Tables<'messages'>>(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMsg = payload.new
          const createdAt = newMsg.created_at ?? new Date().toISOString()
          const mappedIncoming: Message = {
            id: newMsg.id,
            text: newMsg.content,
            isFromMe: newMsg.sender_id === user?.id,
            timestamp: new Date(createdAt).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            }),
          }
          setMessages((prev) => {
            if (prev.some((msg) => msg.id === mappedIncoming.id)) {
              return prev
            }
            if (mappedIncoming.isFromMe) {
              const optimisticIndex = prev.findIndex(
                (msg) => msg.id.startsWith('temp-') && msg.text === mappedIncoming.text,
              )
              if (optimisticIndex >= 0) {
                const next = [...prev]
                next[optimisticIndex] = mappedIncoming
                return next
              }
            }
            return [...prev, mappedIncoming]
          })
          receiveMessagePreview(conversationId, {
            text: newMsg.content,
            senderId: newMsg.sender_id,
            createdAt,
          })
          if (newMsg.sender_id !== user?.id) {
            void markMessagesAsRead(conversationId)
          }
        }
      )
      .subscribe()

    realtimeChannelRef.current = channel

    return () => {
      channel.unsubscribe()
    }
  }, [id, user, receiveMessagePreview, markMessagesAsRead])

  // If not found, navigate back
  useEffect(() => {
    if (!conversation && id && !isDesktop && !isLoading) {
      navigate('/messages', { replace: true })
    }
  }, [conversation, id, navigate, isDesktop, isLoading])

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  // Clear reply text on mount
  useEffect(() => {
    setReplyText('')
  }, [setReplyText])

  const handleSend = useCallback(async () => {
    if (!id || !replyText.trim()) return

    const content = replyText.trim()

    // Optimistic update
    const optimisticMsg: Message = {
      id: `temp-${Date.now()}`,
      text: content,
      isFromMe: true,
      timestamp: 'Just now',
    }
    setMessages((prev) => [...prev, optimisticMsg])
    setReplyText('')
    inputRef.current?.focus()

    try {
      await sendMessageToSupabase(id, content)
    } catch (error) {
      console.error('Send message error:', error)
      // Remove optimistic message on error
      setMessages((prev) => prev.filter((m) => m.id !== optimisticMsg.id))
    }
  }, [id, replyText, sendMessageToSupabase, setReplyText])

  const handleHideMessage = useCallback(async (message: Message) => {
    if (!id || message.isFromMe) return
    const messageId = message.id

    setHidingMessageIds((prev) => new Set(prev).add(messageId))
    try {
      await hideInboundMessage(messageId)
      setMessages((prev) => prev.filter((msg) => msg.id !== messageId))
      await fetchConversations()
    } catch (error) {
      console.error('Hide message error:', error)
    } finally {
      setHidingMessageIds((prev) => {
        const next = new Set(prev)
        next.delete(messageId)
        return next
      })
    }
  }, [id, hideInboundMessage, fetchConversations])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend],
  )

  if (isDesktop) return <Navigate to="/discover" replace />

  if (isLoading) {
    return (
      <div className="flex flex-col h-full bg-warm-50">
        <Header title="Loading..." onBack={() => navigate('/messages')} />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-warm-500">Loading messages...</div>
        </div>
      </div>
    )
  }

  if (!conversation) return null

  return (
    <div className="flex flex-col h-full bg-warm-50">
      <Header
        title={conversation.otherPerson}
        onBack={() => navigate('/messages')}
        rightAction={
          <span className="text-[10px] text-pink-dark font-medium truncate max-w-[80px]">
            {conversation.location}
          </span>
        }
      />

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-5 py-5">
        <div className="space-y-4">
          {messages.map((msg, index) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.03, duration: 0.2 }}
              className={`flex ${msg.isFromMe ? 'justify-end' : 'justify-start'}`}
            >
              <div className="max-w-[80%]">
                <div
                  className={`px-4 py-3 text-[15px] leading-relaxed ${
                    msg.isFromMe
                      ? 'bg-teal text-white rounded-2xl rounded-br-md'
                      : 'bg-pink-50 border border-pink-100 text-warm-800 rounded-2xl rounded-bl-md'
                  }`}
                >
                  {msg.text}
                </div>
                <p
                  className={`text-xs text-warm-400 mt-1 ${
                    msg.isFromMe ? 'text-right' : 'text-left'
                  }`}
                >
                  {msg.timestamp}
                </p>
                {!msg.isFromMe && (
                  <button
                    type="button"
                    onClick={() => void handleHideMessage(msg)}
                    disabled={hidingMessageIds.has(msg.id)}
                    className="text-[11px] text-warm-400 hover:text-warm-600 mt-0.5 disabled:opacity-60"
                  >
                    {hidingMessageIds.has(msg.id) ? 'Hiding...' : 'Hide'}
                  </button>
                )}
              </div>
            </motion.div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Message input bar */}
      <div className="bg-white border-t border-warm-200 px-5 py-4 shrink-0">
        <div className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="text"
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 rounded-full bg-warm-100 px-5 py-3 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
          />
          <button
            onClick={handleSend}
            disabled={!replyText.trim()}
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              replyText.trim()
                ? 'bg-teal text-white active:bg-teal-dark'
                : 'bg-warm-200 text-warm-400'
            }`}
            aria-label="Send"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
