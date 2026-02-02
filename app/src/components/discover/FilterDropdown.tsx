import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMapStore } from '../../stores/map'
import { AVAILABLE_DATES } from '../../lib/constants'
import type { GenderFilter } from '../../lib/types'

const FILTER_OPTIONS: { value: GenderFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'female', label: 'Looking for women' },
  { value: 'male', label: 'Looking for men' },
  { value: 'na', label: 'N/A' },
]

export function FilterDropdown() {
  const genderFilter = useMapStore((s) => s.genderFilter)
  const setGenderFilter = useMapStore((s) => s.setGenderFilter)
  const selectedDate = useMapStore((s) => s.selectedDate)
  const setSelectedDate = useMapStore((s) => s.setSelectedDate)
  const showFilterMenu = useMapStore((s) => s.showFilterMenu)
  const setShowFilterMenu = useMapStore((s) => s.setShowFilterMenu)

  const containerRef = useRef<HTMLDivElement>(null)

  const hasActiveFilter = genderFilter !== 'all' || selectedDate !== null

  // Click-outside to dismiss (used on desktop; mobile uses map overlay)
  useEffect(() => {
    if (!showFilterMenu) return

    function handleMouseDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowFilterMenu(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [showFilterMenu, setShowFilterMenu])

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setShowFilterMenu(!showFilterMenu)}
        className="p-1 text-warm-500 active:text-teal hover:text-teal transition-colors relative"
        aria-label="Filter"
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
          <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
        </svg>
        {hasActiveFilter && (
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-pink rounded-full" />
        )}
      </button>

      <AnimatePresence>
        {showFilterMenu && (
          <motion.div
            className="absolute top-full right-0 z-30 mt-2 bg-white rounded-xl shadow-warm-lg border border-warm-200 py-1 min-w-[180px]"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {/* Gender section */}
            <div className="px-5 pt-2 pb-1 text-[11px] font-semibold text-warm-400 uppercase tracking-wider">
              Seeking
            </div>
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setGenderFilter(opt.value)
                  setShowFilterMenu(false)
                }}
                className={`w-full text-left px-5 py-3 text-sm transition-colors ${
                  genderFilter === opt.value
                    ? 'text-teal font-semibold bg-pink-50'
                    : 'text-warm-700 active:bg-warm-50'
                }`}
              >
                {opt.label}
              </button>
            ))}

            {/* Date section */}
            <div className="border-t border-warm-100 mt-1" />
            <div className="px-5 pt-2 pb-1 text-[11px] font-semibold text-warm-400 uppercase tracking-wider">
              Date
            </div>
            <button
              onClick={() => {
                setSelectedDate(null)
                setShowFilterMenu(false)
              }}
              className={`w-full text-left px-5 py-3 text-sm transition-colors ${
                selectedDate === null
                  ? 'text-teal font-semibold bg-pink-50'
                  : 'text-warm-700 active:bg-warm-50'
              }`}
            >
              All dates
            </button>
            {AVAILABLE_DATES.map((date) => (
              <button
                key={date}
                onClick={() => {
                  setSelectedDate(date)
                  setShowFilterMenu(false)
                }}
                className={`w-full text-left px-5 py-3 text-sm transition-colors ${
                  selectedDate === date
                    ? 'text-teal font-semibold bg-pink-50'
                    : 'text-warm-700 active:bg-warm-50'
                }`}
              >
                {date}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
