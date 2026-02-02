import { useRef, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigationStore } from '../../stores/navigation'
import { useConversationsStore } from '../../stores/conversations'
import { EmptyMessages } from '../illustrations/EmptyMessages'
import type { Conversation, Message } from '../../lib/types'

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
  const replyText = useConversationsStore((s) => s.replyText)
  const setReplyText = useConversationsStore((s) => s.setReplyText)
  const sendMessage = useConversationsStore((s) => s.sendMessage)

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
                onSend={(msg) => sendMessage(activeConversation.id, msg)}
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
        {conversations.length === 0 ? (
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
                    <span className="text-[11px] text-warm-400 whitespace-nowrap shrink-0">
                      {conv.timestamp}
                    </span>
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
  onSend: (msg: Omit<Message, 'id'>) => void
  onBack: () => void
  onClose: () => void
}) {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation.messages.length])

  useEffect(() => {
    onReplyTextChange('')
    inputRef.current?.focus()
  }, [conversation.id, onReplyTextChange])

  const handleSend = useCallback(() => {
    if (!replyText.trim()) return
    onSend({ text: replyText.trim(), isFromMe: true, timestamp: 'Just now' })
    onReplyTextChange('')
    inputRef.current?.focus()
  }, [replyText, onSend, onReplyTextChange])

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
          {conversation.messages.map((msg, index) => (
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
