import { useNavigate } from 'react-router-dom'
import { useNavigationStore } from '../../stores/navigation'
import { useAuthStore } from '../../stores/auth'
import { useConversationsStore } from '../../stores/conversations'
import type { Tab } from '../../lib/types'

const tabs: { id: Tab; label: string; path: string; icon: (active: boolean) => React.ReactNode }[] = [
  {
    id: 'discover',
    label: 'Discover',
    path: '/discover',
    icon: (active) => (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke={active ? '#2f4f4f' : '#98a1ab'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
      </svg>
    ),
  },
  {
    id: 'post',
    label: 'Post',
    path: '/post',
    icon: (active) => (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke={active ? '#2f4f4f' : '#98a1ab'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
        <line x1="12" y1="7" x2="12" y2="13" />
        <line x1="9" y1="10" x2="15" y2="10" />
      </svg>
    ),
  },
  {
    id: 'messages',
    label: 'Messages',
    path: '/messages',
    icon: (active) => (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke={active ? '#2f4f4f' : '#98a1ab'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    id: 'profile',
    label: 'Profile',
    path: '/profile',
    icon: (active) => (
      <svg
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke={active ? '#2f4f4f' : '#98a1ab'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
]

export function TabBar() {
  const activeTab = useNavigationStore((s) => s.activeTab)
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const isLoading = useAuthStore((s) => s.isLoading)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)
  const fetchConversations = useConversationsStore((s) => s.fetchConversations)

  function handleTap(tab: (typeof tabs)[number]) {
    // Gate messages tab with auth
    if (tab.id === 'messages' && !user && !isLoading) {
      openAuthSheet({ type: 'viewMessages' })
      return
    }
    if (tab.id === 'messages' && user) {
      void fetchConversations()
    }
    setActiveTab(tab.id)
    navigate(tab.path)
  }

  return (
    <nav
      className="flex items-center justify-around bg-white border-t border-warm-200 gap-1 py-2.5 px-4"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id
        return (
          <button
            key={tab.id}
            onClick={() => handleTap(tab)}
            className={`flex flex-col items-center justify-center gap-0.5 py-0 px-3 flex-1 transition-colors ${
              isActive ? 'text-teal' : 'text-warm-400'
            }`}
          >
            {tab.icon(isActive)}
            <span className={`text-[11px] leading-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>{tab.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
