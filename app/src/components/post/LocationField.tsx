import { useState, useEffect, useRef, useCallback } from 'react'
import { searchPlaces, type GeocodedPlace } from '../../lib/mapbox-geocoding'
import { searchTransit, type TransitResult } from '../../lib/transit-search'
import { MTA_COLORS } from '../../lib/constants'

// ---------------------------------------------------------------------------
// LocationField — smart location input with venue + transit search
// ---------------------------------------------------------------------------

export interface LocationSelection {
  type: 'venue' | 'transit'
  name: string
  lat: number
  lng: number
  transitResult?: TransitResult
}

interface LocationFieldProps {
  value: string
  isGeocoding?: boolean
  fullAddress?: string
  geocodedPlace?: GeocodedPlace | null
  onSelect: (selection: LocationSelection) => void
}

export function LocationField({ value, isGeocoding, fullAddress, geocodedPlace, onSelect }: LocationFieldProps) {
  const [isSearching, setIsSearching] = useState(false)
  const [query, setQuery] = useState('')
  const [venueResults, setVenueResults] = useState<GeocodedPlace[]>([])
  const [transitResults, setTransitResults] = useState<TransitResult[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!query.trim()) {
      return
    }

    debounceRef.current = setTimeout(async () => {
      const [venues, transit] = await Promise.all([
        searchPlaces(query).then((r) => r.slice(0, 6)),
        Promise.resolve(searchTransit(query)),
      ])
      setVenueResults(venues)
      setTransitResults(transit)
      setIsSearching(false)
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleOpen = useCallback(() => {
    setIsOpen(true)
    setQuery('')
    setVenueResults([])
    setTransitResults([])
    setIsSearching(false)
    requestAnimationFrame(() => inputRef.current?.focus())
  }, [])

  const handleSelectVenue = useCallback((place: GeocodedPlace) => {
    onSelect({
      type: 'venue',
      name: place.name,
      lat: place.lat,
      lng: place.lng,
    })
    setIsOpen(false)
    setQuery('')
  }, [onSelect])

  const handleSelectTransit = useCallback((result: TransitResult) => {
    onSelect({
      type: 'transit',
      name: result.label,
      lat: result.lat,
      lng: result.lng,
      transitResult: result,
    })
    setIsOpen(false)
    setQuery('')
  }, [onSelect])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setIsOpen(false)
      inputRef.current?.blur()
    }
  }, [])

  const hasResults = venueResults.length > 0 || transitResults.length > 0

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-1.5">
        Location
      </label>
      <p className="text-xs text-warm-400 mb-3">Tap the map or search below</p>

      {/* Default read-only state */}
      {!isOpen && (
        <>
          <button
            type="button"
            onClick={handleOpen}
            className="w-full text-left rounded-xl border border-warm-200 bg-warm-50 px-5 py-3.5 text-[15px] transition-colors hover:border-warm-300 focus:outline-none focus:ring-2 focus:ring-teal/30"
          >
            {isGeocoding ? (
              <span className="flex items-center gap-2 text-warm-400">
                <span className="w-4 h-4 border-2 border-warm-300 border-t-teal rounded-full animate-spin" />
                Resolving location...
              </span>
            ) : value ? (
              <span className="text-warm-800">{value}</span>
            ) : (
              <span className="flex items-center gap-2 text-warm-400">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                Search your location
              </span>
            )}
          </button>

          {/* Suggestion chip: use the reverse-geocoded pin location */}
          {!value && geocodedPlace && !isGeocoding && (
            <button
              type="button"
              onClick={() => onSelect({ type: 'venue', name: geocodedPlace.name, lat: geocodedPlace.lat, lng: geocodedPlace.lng })}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-warm-200 bg-white px-3.5 py-1.5 text-sm text-warm-600 hover:bg-warm-50 hover:border-warm-300 transition-colors"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-warm-400">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              Use pinned location: {geocodedPlace.name}
            </button>
          )}
        </>
      )}

      {/* Search mode */}
      {isOpen && (
        <>
          <div className="relative">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#98a1ab"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                const nextQuery = e.target.value
                setQuery(nextQuery)
                if (!nextQuery.trim()) {
                  setVenueResults([])
                  setTransitResults([])
                  setIsSearching(false)
                } else {
                  setIsSearching(true)
                }
              }}
              onKeyDown={handleKeyDown}
              placeholder="Search venues, addresses, or transit..."
              className="w-full rounded-xl border border-teal/40 bg-white pl-10 pr-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
            />
            {isSearching && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-warm-300 border-t-teal rounded-full animate-spin" />
              </div>
            )}
          </div>

          {/* Results dropdown */}
          {query.trim() && hasResults && (
            <div className="mt-2 max-h-[280px] overflow-y-auto rounded-xl border border-warm-200 bg-white shadow-warm">
              {/* Transit results */}
              {transitResults.length > 0 && (
                <div>
                  <div className="px-4 pt-3 pb-1.5">
                    <span className="text-[11px] font-semibold text-warm-400 uppercase tracking-wider">Transit</span>
                  </div>
                  {transitResults.map((result, i) => (
                    <button
                      key={`transit-${i}`}
                      onClick={() => handleSelectTransit(result)}
                      className="w-full text-left px-4 py-3 hover:bg-warm-50 active:bg-warm-100 transition-colors flex items-center gap-3"
                    >
                      <TransitIcon result={result} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[15px] font-medium text-warm-900 truncate">{result.label}</p>
                        <p className="text-sm text-warm-500">{result.subtitle}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Venue results */}
              {venueResults.length > 0 && (
                <div>
                  {transitResults.length > 0 && (
                    <div className="px-4 pt-3 pb-1.5 border-t border-warm-100">
                      <span className="text-[11px] font-semibold text-warm-400 uppercase tracking-wider">Places</span>
                    </div>
                  )}
                  {venueResults.map((place, i) => (
                    <button
                      key={`venue-${i}`}
                      onClick={() => handleSelectVenue(place)}
                      className="w-full text-left px-4 py-3 hover:bg-warm-50 active:bg-warm-100 transition-colors"
                    >
                      <p className="text-[15px] font-medium text-warm-900 truncate">{place.name}</p>
                      <p className="text-sm text-warm-500 truncate">{place.fullAddress}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Address subtitle when not searching */}
      {!isOpen && fullAddress && !isGeocoding && (
        <p className="text-xs text-warm-400 mt-1.5 px-1">{fullAddress}</p>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Transit icon helper
// ---------------------------------------------------------------------------
function TransitIcon({ result }: { result: TransitResult }) {
  if (result.mode === 'subway' && result.color) {
    return (
      <span
        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
        style={{ backgroundColor: MTA_COLORS[result.color] }}
      >
        {result.line}
      </span>
    )
  }

  if (result.mode === 'bus') {
    return (
      <span className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="14" rx="2" />
          <path d="M3 10h18" />
          <circle cx="7" cy="20" r="1" />
          <circle cx="17" cy="20" r="1" />
        </svg>
      </span>
    )
  }

  // Rail
  return (
    <span className="w-7 h-7 rounded-lg bg-warm-600 flex items-center justify-center shrink-0">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4" y="3" width="16" height="16" rx="2" />
        <path d="M4 11h16" />
        <path d="M12 3v8" />
        <path d="M8 19l-2 3" />
        <path d="M16 19l2 3" />
      </svg>
    </span>
  )
}
