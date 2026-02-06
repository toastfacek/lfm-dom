import { useNavigate } from 'react-router-dom'
import { useNavigationStore } from '../../stores/navigation'
import { useAuthStore } from '../../stores/auth'
import { SearchBar } from '../discover/SearchBar'

export function DesktopTopBar() {
  const navigate = useNavigate()
  const messagesDrawerOpen = useNavigationStore((s) => s.messagesDrawerOpen)
  const openMessagesDrawer = useNavigationStore((s) => s.openMessagesDrawer)
  const closeMessagesDrawer = useNavigationStore((s) => s.closeMessagesDrawer)
  const user = useAuthStore((s) => s.user)
  const isLoading = useAuthStore((s) => s.isLoading)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)

  return (
    <header className="flex items-center h-[64px] px-8 bg-white border-b border-warm-200 shrink-0">
      {/* Wordmark */}
      <button
        onClick={() => navigate('/discover')}
        className="font-brand text-[22px] text-teal font-bold tracking-tight shrink-0 mr-8"
      >
        LookForMe
      </button>

      {/* Spacer */}
      <div className="flex-1 min-w-6" />

      {/* Search */}
      <SearchBar className="w-full max-w-lg shrink-0" />

      {/* Spacer */}
      <div className="flex-1 min-w-6" />

      {/* Actions */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Create Post */}
        <button
          onClick={() => {
            if (!user && !isLoading) {
              openAuthSheet({ type: 'createPost' })
              return
            }
            navigate('/post')
          }}
          className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl text-sm font-semibold text-teal bg-pink-50 border border-pink-100 hover:bg-pink-100 transition-colors"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Create Post
        </button>

        {/* Messages */}
        <button
          onClick={() => {
            if (!user && !isLoading) {
              openAuthSheet({ type: 'viewMessages' })
              return
            }
            if (messagesDrawerOpen) closeMessagesDrawer()
            else openMessagesDrawer()
          }}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
            messagesDrawerOpen
              ? 'text-teal bg-warm-100'
              : 'text-warm-500 hover:text-teal hover:bg-warm-100'
          }`}
          aria-label="Messages"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>

        {/* Profile */}
        <button
          onClick={() => navigate('/profile')}
          className="w-10 h-10 rounded-full bg-teal flex items-center justify-center hover:bg-teal-light transition-colors"
          aria-label="Profile"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
        </button>
      </div>
    </header>
  )
}
