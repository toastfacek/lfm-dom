import { useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { useConversationsStore } from '../stores/conversations'
import { useNavigationStore } from '../stores/navigation'
import { useIsDesktop } from '../hooks/useMediaQuery'
import type { Message } from '../lib/types'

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

  const conversations = useConversationsStore((s) => s.conversations)
  const replyText = useConversationsStore((s) => s.replyText)
  const setReplyText = useConversationsStore((s) => s.setReplyText)
  const sendMessage = useConversationsStore((s) => s.sendMessage)
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  const openMessagesDrawer = useNavigationStore((s) => s.openMessagesDrawer)

  useEffect(() => { setActiveTab('messages') }, [setActiveTab])

  // Desktop: redirect to discover and open drawer to this conversation
  useEffect(() => {
    if (isDesktop && id) openMessagesDrawer(Number(id))
  }, [isDesktop, id, openMessagesDrawer])

  // Find conversation by id
  const conversation = conversations.find((c) => c.id === Number(id))

  // If not found, navigate back
  useEffect(() => {
    if (!conversation && id && !isDesktop) {
      navigate('/messages', { replace: true })
    }
  }, [conversation, id, navigate, isDesktop])

  if (isDesktop) return <Navigate to="/discover" replace />

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.messages.length])

  // Clear reply text on mount
  useEffect(() => {
    setReplyText('')
  }, [setReplyText])

  const handleSend = useCallback(() => {
    if (!conversation || !replyText.trim()) return

    const newMsg: Omit<Message, 'id'> = {
      text: replyText.trim(),
      isFromMe: true,
      timestamp: 'Just now',
    }

    sendMessage(conversation.id, newMsg)
    setReplyText('')
    inputRef.current?.focus()
  }, [conversation, replyText, sendMessage, setReplyText])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend],
  )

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
          {conversation.messages.map((msg, index) => (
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
