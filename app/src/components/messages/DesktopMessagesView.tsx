import { useRef, useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigationStore } from '../../stores/navigation'
import { useConversationsStore } from '../../stores/conversations'
import { useAuthStore } from '../../stores/auth'
import { EmptyMessages } from '../illustrations/EmptyMessages'
import { VerificationInbox } from './VerificationInbox'
import { supabase } from '../../lib/supabase'
import type { Tables } from '../../lib/database.types'
import type { Conversation, Message } from '../../lib/types'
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
// MessagesDrawer — right-side drawer overlay for desktop
//   Single column: conversation list → chat view (internal navigation)
//   Floats over the map, controlled by navigation store
// ---------------------------------------------------------------------------

export function MessagesDrawer() {
  const open = useNavigationStore((s) => s.messagesDrawerOpen)
  const close = useNavigationStore((s) => s.closeMessagesDrawer)
  const drawerConversationId = useNavigationStore((s) => s.drawerConversationId)
  const openDrawer = useNavigationStore((s) => s.openMessagesDrawer)

  const conversations = useConversationsStore((s) => s.conversations)
  const fetchConversations = useConversationsStore((s) => s.fetchConversations)
  const replyText = useConversationsStore((s) => s.replyText)
  const setReplyText = useConversationsStore((s) => s.setReplyText)
  const sendMessageToSupabase = useConversationsStore((s) => s.sendMessageToSupabase)
  const user = useAuthStore((s) => s.user)

  // Fetch conversations on mount if authenticated
  useEffect(() => {
    if (user && open) {
      fetchConversations()
    }
  }, [user, open, fetchConversations])

  const activeConversation = drawerConversationId
    ? conversations.find((c) => c.id === drawerConversationId) ?? null
    : null

  // Escape to close
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, close])

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop — click to close */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-black/10"
            onClick={close}
          />

          {/* Drawer panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed top-[64px] right-0 bottom-0 z-50 w-[400px] bg-white border-l border-warm-200 shadow-xl flex flex-col"
          >
            {activeConversation ? (
              <ChatPanel
                conversation={activeConversation}
                replyText={replyText}
                onReplyTextChange={setReplyText}
                onSend={async (msg) => {
                  try {
                    await sendMessageToSupabase(activeConversation.id, msg.text)
                  } catch (error) {
                    console.error('Send message error:', error)
                  }
                }}
                onBack={() => openDrawer()}
                onClose={close}
              />
            ) : (
              <ConversationListPanel
                conversations={conversations}
                onSelect={(id) => openDrawer(id)}
                onClose={close}
              />
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

// ---------------------------------------------------------------------------
// ConversationListPanel — the list view inside the drawer
// ---------------------------------------------------------------------------

function ConversationListPanel({
  conversations,
  onSelect,
  onClose,
}: {
  conversations: Conversation[]
  onSelect: (id: string) => void
  onClose: () => void
}) {
  const [hasVerificationItems, setHasVerificationItems] = useState(false)

  return (
    <>
      <div className="h-[52px] flex items-center justify-between px-5 border-b border-warm-100 shrink-0">
        <h2 className="font-semibold text-warm-900 text-[17px]">Messages</h2>
        <button
          onClick={onClose}
          className="p-1.5 text-warm-400 hover:text-warm-700 rounded-lg hover:bg-warm-100 transition-colors"
          aria-label="Close"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        <VerificationInbox
          compact
          onOpenConversation={onSelect}
          onHasDataChange={setHasVerificationItems}
        />

        {conversations.length === 0 && !hasVerificationItems ? (
          <div className="flex flex-col items-center justify-center h-full px-6 text-center">
            <EmptyMessages />
            <h3 className="font-bold text-warm-900 text-base mt-4 mb-1">
              No messages yet
            </h3>
            <p className="text-warm-500 text-sm leading-relaxed">
              Reply to a post to start a conversation.
            </p>
          </div>
        ) : (
          conversations.map((conv) => {
            const initial = conv.otherPerson.charAt(0).toUpperCase()
            const unreadCount = conv.unreadCount ?? 0
            return (
              <button
                key={conv.id}
                onClick={() => onSelect(conv.id)}
                className="w-full flex items-center gap-3 px-5 py-4 text-left transition-colors border-b border-warm-100 hover:bg-warm-50/50"
              >
                <div className="w-10 h-10 rounded-full bg-teal flex items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-white">{initial}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-warm-900 text-sm truncate">
                      {conv.otherPerson}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-pink-dark text-white text-[10px] leading-[18px] text-center">
                          {unreadCount}
                        </span>
                      )}
                      <span className="text-[11px] text-warm-400 whitespace-nowrap">
                        {conv.timestamp}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-pink-dark truncate mt-0.5">
                    {conv.location}
                  </p>
                  <p className="text-xs text-warm-600 truncate mt-0.5">
                    {conv.isFromMe ? 'You: ' : ''}
                    {conv.lastMessage}
                  </p>
                </div>
              </button>
            )
          })
        )}
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------
// ChatPanel — the chat view inside the drawer
// ---------------------------------------------------------------------------

function ChatPanel({
  conversation,
  replyText,
  onReplyTextChange,
  onSend,
  onBack,
  onClose,
}: {
  conversation: Conversation
  replyText: string
  onReplyTextChange: (text: string) => void
  onSend: (msg: Omit<Message, 'id'>) => Promise<void>
  onBack: () => void
  onClose: () => void
}) {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const realtimeChannelRef = useRef<RealtimeChannel | null>(null)
  
  const [messages, setMessages] = useState<Message[]>(conversation.messages)
  const [hidingMessageIds, setHidingMessageIds] = useState<Set<string>>(new Set())
  const user = useAuthStore((s) => s.user)
  const receiveMessagePreview = useConversationsStore((s) => s.receiveMessagePreview)
  const markMessagesAsRead = useConversationsStore((s) => s.markMessagesAsRead)
  const hideInboundMessage = useConversationsStore((s) => s.hideInboundMessage)
  const fetchConversations = useConversationsStore((s) => s.fetchConversations)

  // Fetch messages from Supabase
  useEffect(() => {
    if (!conversation.id || !user) {
      setMessages([])
      return
    }
    const currentUserId = user.id

    async function fetchMessages() {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', conversation.id)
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

      void markMessagesAsRead(conversation.id)
    }

    fetchMessages()
  }, [conversation.id, user, markMessagesAsRead])

  // Subscribe to realtime messages
  useEffect(() => {
    if (!conversation.id || !user) return

    const channel = supabase
      .channel(`drawer-messages:${conversation.id}`)
      .on<Tables<'messages'>>(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversation.id}`,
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
          receiveMessagePreview(conversation.id, {
            text: newMsg.content,
            senderId: newMsg.sender_id,
            createdAt,
          })
          if (newMsg.sender_id !== user?.id) {
            void markMessagesAsRead(conversation.id)
          }
        }
      )
      .subscribe()

    realtimeChannelRef.current = channel

    return () => {
      channel.unsubscribe()
    }
  }, [conversation.id, user, receiveMessagePreview, markMessagesAsRead])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  useEffect(() => {
    onReplyTextChange('')
    inputRef.current?.focus()
  }, [conversation.id, onReplyTextChange])

  const handleSend = useCallback(async () => {
    if (!replyText.trim()) return

    const tempId = `temp-${Date.now()}`
    const msg: Omit<Message, 'id'> = { text: replyText.trim(), isFromMe: true, timestamp: 'Just now' }
    
    // Optimistic update
    setMessages((prev) => [...prev, { ...msg, id: tempId }])
    try {
      await onSend(msg)
    } catch {
      setMessages((prev) => prev.filter((message) => message.id !== tempId))
    }
    onReplyTextChange('')
    inputRef.current?.focus()
  }, [replyText, onSend, onReplyTextChange])

  const handleHideMessage = useCallback(async (message: Message) => {
    if (message.isFromMe) return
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
  }, [hideInboundMessage, fetchConversations])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend],
  )

  return (
    <>
      {/* Header with back + close */}
      <div className="flex items-center h-[52px] px-4 bg-white border-b border-warm-100 shrink-0 gap-2">
        <button
          onClick={onBack}
          className="p-1.5 text-warm-400 hover:text-warm-700 rounded-lg hover:bg-warm-100 transition-colors shrink-0"
          aria-label="Back to messages"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
        <div className="flex-1 min-w-0">
          <h2 className="font-semibold text-warm-900 text-[15px] truncate">
            {conversation.otherPerson}
          </h2>
          <p className="text-[11px] text-pink-dark truncate">
            {conversation.location}
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 text-warm-400 hover:text-warm-700 rounded-lg hover:bg-warm-100 transition-colors shrink-0"
          aria-label="Close"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <div className="space-y-3">
          {messages.map((msg, index) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02, duration: 0.15 }}
              className={`flex ${msg.isFromMe ? 'justify-end' : 'justify-start'}`}
            >
              <div className="max-w-[80%]">
                <div
                  className={`px-3.5 py-2.5 text-[14px] leading-relaxed ${
                    msg.isFromMe
                      ? 'bg-teal text-white rounded-2xl rounded-br-md'
                      : 'bg-pink-50 border border-pink-100 text-warm-800 rounded-2xl rounded-bl-md'
                  }`}
                >
                  {msg.text}
                </div>
                <p
                  className={`text-[10px] text-warm-400 mt-0.5 ${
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
                    className="text-[10px] text-warm-400 hover:text-warm-600 mt-0.5 disabled:opacity-60"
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

      {/* Input */}
      <div className="bg-white border-t border-warm-100 px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={replyText}
            onChange={(e) => onReplyTextChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 rounded-full bg-warm-100 px-4 py-2.5 text-[14px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
          />
          <button
            onClick={handleSend}
            disabled={!replyText.trim()}
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
              replyText.trim()
                ? 'bg-teal text-white active:bg-teal-dark'
                : 'bg-warm-200 text-warm-400'
            }`}
            aria-label="Send"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </>
  )
}
