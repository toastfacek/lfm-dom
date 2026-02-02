import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { useNavigationStore } from '../stores/navigation'
import { useAuthStore } from '../stores/auth'

// ---------------------------------------------------------------------------
// Post creation method cards
// ---------------------------------------------------------------------------
interface MethodCard {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  disabled: boolean
  path: string | null
}

const methods: MethodCard[] = [
  {
    id: 'pin',
    title: 'Pin on Map',
    description: 'Drop a pin at parks, sidewalks, street corners',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
    disabled: false,
    path: '/post/pin',
  },
  {
    id: 'establishment',
    title: 'Search Establishment',
    description: 'Find a restaurant, bar, shop, or venue',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
    disabled: false,
    path: '/post/establishment',
  },
  {
    id: 'transit',
    title: 'Transit',
    description: 'Subway, bus, rail, or airport',
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="4" y="3" width="16" height="16" rx="2" />
        <path d="M4 11h16" />
        <path d="M12 3v8" />
        <circle cx="8" cy="15" r="1" />
        <circle cx="16" cy="15" r="1" />
        <path d="M8 19l-2 3" />
        <path d="M16 19l2 3" />
      </svg>
    ),
    disabled: true,
    path: null,
  },
]

// ---------------------------------------------------------------------------
// PostPage
// ---------------------------------------------------------------------------
export function PostPage() {
  const navigate = useNavigate()
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  const user = useAuthStore((s) => s.user)
  const isLoading = useAuthStore((s) => s.isLoading)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)

  useEffect(() => { setActiveTab('post') }, [setActiveTab])

  const handleMethodClick = (method: MethodCard) => {
    if (method.disabled) {
      alert('Coming soon')
      return
    }
    if (!method.path) return
    
    if (!user && !isLoading) {
      openAuthSheet({ type: 'createPost' })
      return
    }
    
    navigate(method.path)
  }

  return (
    <div className="flex flex-col h-full bg-warm-50">
      <Header title="Create Post" />

      <div className="flex-1 overflow-y-auto px-6 py-8 space-y-4 lg:max-w-2xl lg:w-full lg:mx-auto lg:py-10">
        {methods.map((method, index) => (
          <motion.button
            key={method.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.07, duration: 0.25 }}
            onClick={() => handleMethodClick(method)}
            className={`w-full flex items-center gap-5 bg-white border border-warm-200 rounded-2xl px-6 py-5 text-left transition-colors shadow-warm-sm ${
              method.disabled ? 'opacity-60' : 'active:bg-pink-50'
            }`}
          >
            {/* Icon circle */}
            <div className="w-12 h-12 rounded-full bg-pink-50 flex items-center justify-center shrink-0">
              {method.icon}
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-warm-900 text-[15px]">
                  {method.title}
                </span>
                {method.disabled && (
                  <span className="text-[11px] uppercase tracking-wide font-semibold bg-warm-100 text-warm-500 px-2.5 py-1 rounded-lg">
                    Coming Soon
                  </span>
                )}
              </div>
              <p className="text-sm text-warm-500 mt-0.5">
                {method.description}
              </p>
            </div>

            {/* Chevron */}
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#98a1ab"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="shrink-0"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </motion.button>
        ))}
      </div>
    </div>
  )
}
