import { useNavigate, useLocation } from 'react-router-dom'
import { useMapStore } from '../../stores/map'
import { AVAILABLE_DATES } from '../../lib/constants'
import type { GenderFilter } from '../../lib/types'

const FILTER_OPTIONS: { value: GenderFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'female', label: 'Looking for women' },
  { value: 'male', label: 'Looking for men' },
]

export function DesktopTopBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const isDiscover = location.pathname === '/discover' || location.pathname === '/'

  const selectedDate = useMapStore((s) => s.selectedDate)
  const setSelectedDate = useMapStore((s) => s.setSelectedDate)
  const genderFilter = useMapStore((s) => s.genderFilter)
  const setGenderFilter = useMapStore((s) => s.setGenderFilter)

  return (
    <header className="flex items-center h-[60px] px-8 bg-[#fffcf8] border-b border-warm-200 shrink-0">
      {/* Wordmark */}
      <button
        onClick={() => navigate('/discover')}
        className="font-brand text-[22px] text-teal font-bold tracking-tight shrink-0 relative mr-8"
      >
        LookForMe
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-pink rounded-full" />
      </button>

      {/* Search (placeholder) */}
      <div className="flex-1 max-w-lg">
        <div className="flex items-center bg-warm-100/80 rounded-full px-5 py-2.5 border border-warm-200/50">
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
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Search locations..."
            disabled
            className="bg-transparent border-none outline-none text-sm text-warm-500 placeholder:text-warm-400 ml-3 w-full cursor-not-allowed"
          />
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1 min-w-6" />

      {/* Filters (only on Discover) */}
      {isDiscover && (
        <>
          <div className="flex items-center gap-3 shrink-0 mr-6">
            {/* Date filter */}
            <select
              value={selectedDate ?? ''}
              onChange={(e) => setSelectedDate(e.target.value || null)}
              className="text-[13px] bg-warm-50 border border-warm-200 rounded-lg px-3.5 py-2 text-warm-700 focus:outline-none focus:ring-2 focus:ring-teal/30 cursor-pointer"
            >
              <option value="">All dates</option>
              {AVAILABLE_DATES.map((date) => (
                <option key={date} value={date}>
                  {date}
                </option>
              ))}
            </select>

            {/* Gender filter */}
            <select
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value as GenderFilter)}
              className="text-[13px] bg-warm-50 border border-warm-200 rounded-lg px-3.5 py-2 text-warm-700 focus:outline-none focus:ring-2 focus:ring-teal/30 cursor-pointer"
            >
              {FILTER_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Divider */}
          <div className="h-7 w-px bg-warm-200 shrink-0 mr-6" />
        </>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Drop Pin */}
        <button
          onClick={() => navigate('/post/pin')}
          className="flex items-center gap-2.5 px-7 py-3 rounded-xl text-sm font-semibold text-teal bg-pink-50 border border-pink-100 hover:bg-pink-100 transition-colors"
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
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          Drop Pin
        </button>

        {/* Messages */}
        <button
          onClick={() => navigate('/messages')}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-warm-500 hover:text-teal hover:bg-warm-100 transition-colors"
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
