import { useRef, useCallback } from 'react'
import { useSearchStore } from '../../stores/search'

interface SearchBarProps {
  className?: string
}

export function SearchBar({ className = '' }: SearchBarProps) {
  const query = useSearchStore((s) => s.query)
  const setQuery = useSearchStore((s) => s.setQuery)
  const isSearching = useSearchStore((s) => s.isSearching)
  const error = useSearchStore((s) => s.error)
  const clearSearch = useSearchStore((s) => s.clearSearch)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') {
        clearSearch()
        inputRef.current?.blur()
      }
    },
    [clearSearch],
  )

  return (
    <div className={`relative ${className}`}>
      <div className="flex items-center bg-warm-100/80 rounded-full px-5 py-2.5 border border-warm-200/50 focus-within:border-teal/30 focus-within:bg-white transition-colors">
        {/* Search icon or spinner */}
        {isSearching ? (
          <svg
            className="animate-spin shrink-0 text-warm-400"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="31.42 31.42"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#98a1ab"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        )}

        <input
          ref={inputRef}
          type="text"
          placeholder="Search posts..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          className="bg-transparent border-none outline-none text-sm text-warm-700 placeholder:text-warm-400 ml-3 w-full"
        />

        {/* Clear button */}
        {query.length > 0 && (
          <button
            onClick={clearSearch}
            className="shrink-0 p-1 text-warm-400 hover:text-warm-600 transition-colors"
            aria-label="Clear search"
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        )}
      </div>
      {error && (
        <p className="text-xs text-red-500 mt-1 px-5">{error}</p>
      )}
    </div>
  )
}
