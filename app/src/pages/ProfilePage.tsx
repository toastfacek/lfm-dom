import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { useNavigationStore } from '../stores/navigation'

// ---------------------------------------------------------------------------
// Settings menu items
// ---------------------------------------------------------------------------
const settingsItems = [
  { id: 'edit', label: 'Edit Profile' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'safety', label: 'Safety & Support' },
  { id: 'about', label: 'About LookForMe' },
]

// ---------------------------------------------------------------------------
// ProfilePage -- placeholder profile with settings list
// ---------------------------------------------------------------------------
export function ProfilePage() {
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)

  useEffect(() => { setActiveTab('profile') }, [setActiveTab])

  return (
    <div className="flex flex-col h-full bg-warm-50">
      <Header title="Profile" />

      <div className="flex-1 overflow-y-auto">
        <div className="lg:max-w-2xl lg:w-full lg:mx-auto">
        {/* Avatar + name */}
        <div className="flex flex-col items-center pt-10 pb-8">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="w-20 h-20 rounded-full bg-teal flex items-center justify-center mb-3"
          >
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </motion.div>
          <h2 className="font-brand text-xl font-bold text-warm-900">Your Profile</h2>
          <p className="text-sm text-warm-500 mt-0.5">Every connection starts with a story</p>
        </div>

        {/* Inspirational quote card */}
        <div className="mx-5 mb-6 px-6 py-5 bg-pink-50 rounded-xl">
          <p className="font-brand italic text-warm-700 text-sm leading-relaxed text-center">
            &ldquo;The city is full of people you almost met.&rdquo;
          </p>
        </div>

        {/* Settings list */}
        <div className="px-5">
          <h3 className="font-brand text-warm-600 text-sm mb-3 px-1">
            Settings
          </h3>

          <div className="bg-[#fffcf8] rounded-xl border border-warm-200 overflow-hidden shadow-warm-sm">
            {settingsItems.map((item, index) => (
              <motion.button
                key={item.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05, duration: 0.2 }}
                onClick={() => alert('Coming soon')}
                className={`w-full flex items-center justify-between px-5 py-4 text-left active:bg-pink-50 hover:bg-warm-50/50 transition-colors ${
                  index < settingsItems.length - 1
                    ? 'border-b border-warm-100'
                    : ''
                }`}
              >
                <span className="text-[15px] text-warm-900">{item.label}</span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#b5a898"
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
        </div>
      </div>
    </div>
  )
}
