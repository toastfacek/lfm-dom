import { useEffect, useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { useConversationsStore } from '../stores/conversations'
import { useNavigationStore } from '../stores/navigation'
import { useAuthStore } from '../stores/auth'
import { Button } from '../components/ui/Button'
import { EmptyMessages } from '../components/illustrations/EmptyMessages'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { VerificationInbox } from '../components/messages/VerificationInbox'

// ---------------------------------------------------------------------------
// MessagesPage -- list of conversations (mobile)
//   Desktop: redirects to /discover and opens the messages drawer
// ---------------------------------------------------------------------------
export function MessagesPage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()
  const conversations = useConversationsStore((s) => s.conversations)
  const setSelectedConversation = useConversationsStore((s) => s.setSelectedConversation)
  const fetchConversations = useConversationsStore((s) => s.fetchConversations)
  const isLoading = useConversationsStore((s) => s.isLoading)
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  const openMessagesDrawer = useNavigationStore((s) => s.openMessagesDrawer)
  const user = useAuthStore((s) => s.user)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)
  const [hasVerificationItems, setHasVerificationItems] = useState(false)

  useEffect(() => { setActiveTab('messages') }, [setActiveTab])

  // Fetch conversations on mount if authenticated
  useEffect(() => {
    if (user) {
      fetchConversations()
    }
  }, [user, fetchConversations])

  // Desktop: redirect to discover and open the drawer overlay
  useEffect(() => {
    if (isDesktop) openMessagesDrawer()
  }, [isDesktop, openMessagesDrawer])

  if (isDesktop) return <Navigate to="/discover" replace />

  if (!user) {
    return (
      <div className="flex flex-col h-full bg-warm-50">
        <Header title="Messages" />
        <div className="flex-1 flex flex-col items-center justify-center px-8 gap-4">
          <p className="text-warm-600 text-center">
            Sign in to view your conversations
          </p>
          <Button variant="primary" onClick={() => openAuthSheet({ type: 'viewMessages' })}>
            Sign In
          </Button>
        </div>
      </div>
    )
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="flex flex-col h-full bg-warm-50">
        <Header title="Messages" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-warm-500">Loading conversations...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-warm-50">
      <Header title="Messages" />

      <div className="flex-1 overflow-y-auto">
        <VerificationInbox
          onOpenConversation={(conversationId) => {
            navigate(`/messages/${conversationId}`)
          }}
          onHasDataChange={setHasVerificationItems}
        />

        {conversations.length === 0 && !hasVerificationItems && (
          <div className="flex flex-col items-center justify-center h-full px-8 text-center">
            <EmptyMessages />
            <h3 className="font-bold text-warm-900 text-lg mt-5 mb-1">
              No messages yet
            </h3>
            <p className="text-warm-500 text-sm leading-relaxed">
              The city&rsquo;s still talking&hellip; reply to a post and start a conversation.
            </p>
          </div>
        )}

        {conversations.map((conv, index) => {
          const initial = conv.otherPerson.charAt(0).toUpperCase()
          const unreadCount = conv.unreadCount ?? 0

          return (
            <motion.button
              key={conv.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05, duration: 0.2 }}
              onClick={() => {
                setSelectedConversation(conv)
                navigate(`/messages/${conv.id}`)
              }}
              className="w-full flex items-center gap-4 px-5 py-5 border-b border-warm-100 text-left active:bg-pink-50 hover:bg-warm-50/50 transition-colors"
            >
              {/* Avatar — teal circle with white initial */}
              <div className="w-12 h-12 rounded-full bg-teal flex items-center justify-center shrink-0">
                <span className="text-sm font-semibold text-white">
                  {initial}
                </span>
              </div>

              {/* Name + location + last message */}
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold text-warm-900 text-base truncate">
                    {conv.otherPerson}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {unreadCount > 0 && (
                      <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-pink-dark text-white text-[10px] leading-[18px] text-center">
                        {unreadCount}
                      </span>
                    )}
                    <span className="text-xs text-warm-400 whitespace-nowrap">
                      {conv.timestamp}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-pink-dark truncate mt-1">
                  {conv.location}
                </p>
                <p className="text-sm text-warm-600 truncate mt-0.5">
                  {conv.isFromMe ? 'You: ' : ''}
                  {conv.lastMessage}
                </p>
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
