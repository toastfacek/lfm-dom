import { useEffect, useMemo, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useMapStore } from '../../stores/map'
import { useSearchStore } from '../../stores/search'
import type { GenderFilter, DateFilter } from '../../lib/types'

const GENDER_OPTIONS: { value: GenderFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'female', label: 'Looking for women' },
  { value: 'male', label: 'Looking for men' },
  { value: 'na', label: 'N/A' },
]

const DATE_OPTIONS: { value: DateFilter; label: string }[] = [
  { value: 'all', label: 'All dates' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '3d', label: 'Last 3 days' },
  { value: '7d', label: 'Last 7 days' },
]

export function FilterDropdown() {
  const genderFilter = useMapStore((s) => s.genderFilter)
  const setGenderFilter = useMapStore((s) => s.setGenderFilter)
  const selectedDate = useMapStore((s) => s.selectedDate)
  const setSelectedDate = useMapStore((s) => s.setSelectedDate)
  const locationFilter = useMapStore((s) => s.locationFilter)
  const setLocationFilter = useMapStore((s) => s.setLocationFilter)
  const showFilterMenu = useMapStore((s) => s.showFilterMenu)
  const setShowFilterMenu = useMapStore((s) => s.setShowFilterMenu)
  const keywordQuery = useSearchStore((s) => s.query)
  const setKeywordQuery = useSearchStore((s) => s.setQuery)
  const clearSearch = useSearchStore((s) => s.clearSearch)

  const containerRef = useRef<HTMLDivElement>(null)

  const hasActiveFilter = useMemo(() => {
    return (
      genderFilter !== 'all'
      || selectedDate !== 'all'
      || locationFilter.trim().length > 0
      || keywordQuery.trim().length > 0
    )
  }, [genderFilter, selectedDate, locationFilter, keywordQuery])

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

  const clearAll = () => {
    setGenderFilter('all')
    setSelectedDate('all')
    setLocationFilter('')
    clearSearch()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setShowFilterMenu(!showFilterMenu)}
        className="w-10 h-10 rounded-xl border border-warm-200 bg-white shadow-warm text-warm-600 hover:text-teal hover:border-teal/30 active:text-teal transition-colors relative flex items-center justify-center"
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
            className="absolute top-full right-0 z-30 mt-2 bg-white rounded-xl shadow-warm-lg border border-warm-200 p-4 min-w-[300px]"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <p className="text-sm font-semibold text-warm-800">Filters</p>
              <button
                type="button"
                onClick={clearAll}
                className="text-xs font-medium text-teal hover:text-teal-light transition-colors"
              >
                Clear all
              </button>
            </div>

            <div className="text-[11px] font-semibold text-warm-400 uppercase tracking-wider mb-2">
              Seeking
            </div>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {GENDER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setGenderFilter(opt.value)}
                  className={`text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                    genderFilter === opt.value
                      ? 'text-teal font-semibold bg-pink-50 border border-pink-200'
                      : 'text-warm-700 bg-warm-50 border border-warm-200 hover:bg-warm-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="text-[11px] font-semibold text-warm-400 uppercase tracking-wider mb-2">
              Time
            </div>
            <div className="grid grid-cols-2 gap-2 mb-4">
              {DATE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedDate(opt.value)}
                  className={`text-left px-3 py-2 rounded-lg text-xs transition-colors ${
                    selectedDate === opt.value
                      ? 'text-teal font-semibold bg-pink-50 border border-pink-200'
                      : 'text-warm-700 bg-warm-50 border border-warm-200 hover:bg-warm-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="text-[11px] font-semibold text-warm-400 uppercase tracking-wider mb-2">
              Location
            </div>
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Neighborhood, venue, city..."
              className="w-full rounded-lg border border-warm-200 bg-warm-50 px-3 py-2 text-sm text-warm-700 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/20 focus:border-teal/40 mb-4"
            />

            <div className="text-[11px] font-semibold text-warm-400 uppercase tracking-wider mb-2">
              Keyword
            </div>
            <input
              type="text"
              value={keywordQuery}
              onChange={(e) => setKeywordQuery(e.target.value)}
              placeholder="Match posts by content..."
              className="w-full rounded-lg border border-warm-200 bg-warm-50 px-3 py-2 text-sm text-warm-700 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/20 focus:border-teal/40"
            />
            <p className="text-[11px] text-warm-400 mt-2">
              Keyword search starts at 3+ characters.
            </p>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowFilterMenu(false)}
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-warm-700 bg-warm-100 hover:bg-warm-200 transition-colors"
              >
                Done
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
