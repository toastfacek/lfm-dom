import { useEffect, useRef, useCallback, useMemo } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { motion, AnimatePresence } from 'framer-motion'
import { useMapStore } from '../stores/map'
import { useNavigationStore } from '../stores/navigation'
import { SAMPLE_POSTS, AVAILABLE_DATES } from '../lib/constants'
import { BottomSheet } from '../components/ui/BottomSheet'
import { Button } from '../components/ui/Button'
import { FeedPanel } from '../components/discover/FeedPanel'
import { FeedToggleButton } from '../components/discover/FeedToggleButton'
import { PostRail } from '../components/discover/PostRail'
import { useIsDesktop } from '../hooks/useMediaQuery'
import type { Post, GenderFilter } from '../lib/types'

// ---------------------------------------------------------------------------
// Mapbox access token -- replace with your own token
// ---------------------------------------------------------------------------
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || ''

// ---------------------------------------------------------------------------
// Pin SVG builders
// ---------------------------------------------------------------------------
function pinSvg(color: string): string {
  return `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0z" fill="${color}"/>
    <circle cx="14" cy="14" r="6" fill="white" fill-opacity="0.9"/>
  </svg>`
}

// ---------------------------------------------------------------------------
// Gender filter labels
// ---------------------------------------------------------------------------
const FILTER_OPTIONS: { value: GenderFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'female', label: 'Looking for women' },
  { value: 'male', label: 'Looking for men' },
]

// ---------------------------------------------------------------------------
// DiscoverPage
// ---------------------------------------------------------------------------
export function DiscoverPage() {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<mapboxgl.Marker[]>([])
  const isDesktop = useIsDesktop()

  // Map store
  const selectedDate = useMapStore((s) => s.selectedDate)
  const setSelectedDate = useMapStore((s) => s.setSelectedDate)
  const genderFilter = useMapStore((s) => s.genderFilter)
  const setGenderFilter = useMapStore((s) => s.setGenderFilter)
  const selectedPost = useMapStore((s) => s.selectedPost)
  const setSelectedPost = useMapStore((s) => s.setSelectedPost)
  const showFilterMenu = useMapStore((s) => s.showFilterMenu)
  const setShowFilterMenu = useMapStore((s) => s.setShowFilterMenu)
  const showFeedPanel = useMapStore((s) => s.showFeedPanel)
  const toggleFeedPanel = useMapStore((s) => s.toggleFeedPanel)
  const setShowFeedPanel = useMapStore((s) => s.setShowFeedPanel)
  const clearSelection = useMapStore((s) => s.clearSelection)

  // Keep navigation store in sync
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  useEffect(() => { setActiveTab('discover') }, [setActiveTab])

  // ----- filtered posts (location-based only) -----
  const filteredPosts = useMemo(() => {
    return SAMPLE_POSTS.filter((p) => {
      if (p.postType !== 'location') return false
      if (selectedDate && p.date !== selectedDate) return false
      if (genderFilter !== 'all' && p.seeking !== genderFilter) return false
      return true
    })
  }, [selectedDate, genderFilter])

  // ----- initialize map -----
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-73.9872, 40.7218],
      zoom: 13,
      attributionControl: false,
    })

    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left')

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // ----- resize map when layout changes (desktop ↔ mobile) -----
  useEffect(() => {
    // Small delay to let the DOM settle after layout change
    const timer = setTimeout(() => {
      mapRef.current?.resize()
    }, 50)
    return () => clearTimeout(timer)
  }, [isDesktop])

  // ----- render markers whenever filteredPosts changes -----
  const renderMarkers = useCallback(() => {
    // Remove existing markers
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []

    const map = mapRef.current
    if (!map) return

    filteredPosts.forEach((post) => {
      const color = post.seeking === 'female' ? '#fc9dce' : '#7cb6f7'

      // Create custom HTML element for the marker
      const el = document.createElement('div')
      el.innerHTML = pinSvg(color)
      el.style.cursor = 'pointer'
      el.style.width = '28px'
      el.style.height = '36px'

      el.addEventListener('click', (e) => {
        e.stopPropagation()
        setSelectedPost(post)
      })

      const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([post.lng, post.lat])
        .addTo(map)

      markersRef.current.push(marker)
    })
  }, [filteredPosts, setSelectedPost])

  useEffect(() => {
    // Wait for map to be loaded before adding markers
    const map = mapRef.current
    if (!map) return

    if (map.loaded()) {
      renderMarkers()
    } else {
      map.once('load', renderMarkers)
    }
  }, [renderMarkers])

  // ----- handle feed post selection -----
  const handleFeedPostSelect = useCallback((post: Post) => {
    setSelectedPost(post)
    const map = mapRef.current
    if (map) {
      map.flyTo({ center: [post.lng, post.lat], zoom: 15, duration: 800 })
    }
  }, [setSelectedPost])

  // ----- handle scroll-based focus (PostRail IntersectionObserver) -----
  const handleFocusPost = useCallback((post: Post) => {
    const map = mapRef.current
    if (map) {
      map.flyTo({ center: [post.lng, post.lat], zoom: 14, duration: 600 })
    }
  }, [])

  // ----- handle "Was This You?" -----
  const handleWasThisYou = useCallback(() => {
    alert('Verification coming soon')
  }, [])

  return (
    <div className="flex flex-col h-full lg:flex-row">
      {/* Mobile: Brand header */}
      <div className="lg:hidden flex flex-col shrink-0">
        <header className="flex items-center h-12 px-4 bg-[#fffcf8] border-b border-warm-100 shrink-0">
          <div className="w-10" />
          <h1 className="flex-1 text-center font-brand text-xl text-teal font-bold tracking-tight relative">
            LookForMe
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-pink rounded-full" />
          </h1>
          <div className="w-10 flex items-center justify-end">
            <button
              onClick={() => setShowFilterMenu(!showFilterMenu)}
              className="p-1 text-warm-500 active:text-teal transition-colors relative"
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
              {(genderFilter !== 'all' || selectedDate !== null) && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-pink rounded-full" />
              )}
            </button>
          </div>
        </header>

        {/* Mobile: Filter dropdown */}
        <AnimatePresence>
          {showFilterMenu && (
            <motion.div
              className="absolute top-12 right-2 z-30 bg-[#fffcf8] rounded-lg shadow-warm-lg border border-warm-200 py-1 min-w-[180px]"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
            >
              {/* Gender section */}
              <div className="px-4 pt-2 pb-1 text-[10px] font-semibold text-warm-400 uppercase tracking-wider">Seeking</div>
              {FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    setGenderFilter(opt.value)
                    setShowFilterMenu(false)
                  }}
                  className={`w-full text-left px-4 py-2 text-sm transition-colors ${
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
              <div className="px-4 pt-2 pb-1 text-[10px] font-semibold text-warm-400 uppercase tracking-wider">Date</div>
              <button
                onClick={() => {
                  setSelectedDate(null)
                  setShowFilterMenu(false)
                }}
                className={`w-full text-left px-4 py-2 text-sm transition-colors ${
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
                  className={`w-full text-left px-4 py-2 text-sm transition-colors ${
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

      {/* Map */}
      <div className="flex-1 relative">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Feed toggle button (mobile only) */}
        {!isDesktop && (
          <FeedToggleButton
            postCount={filteredPosts.length}
            isOpen={showFeedPanel}
            onToggle={toggleFeedPanel}
          />
        )}

        {/* Feed panel (mobile only) */}
        {!isDesktop && (
          <AnimatePresence>
            {showFeedPanel && (
              <FeedPanel
                posts={filteredPosts}
                selectedPost={selectedPost}
                onSelectPost={handleFeedPostSelect}
                onClose={() => setShowFeedPanel(false)}
              />
            )}
          </AnimatePresence>
        )}

        {/* Close filter menu if you tap the map */}
        {showFilterMenu && (
          <div
            className="absolute inset-0 z-20"
            onClick={() => setShowFilterMenu(false)}
          />
        )}
      </div>

      {/* Desktop: PostRail side panel */}
      {isDesktop && (
        <PostRail
          posts={filteredPosts}
          selectedPost={selectedPost}
          onSelectPost={handleFeedPostSelect}
          onFocusPost={handleFocusPost}
          onWasThisYou={handleWasThisYou}
        />
      )}

      {/* Mobile: Post detail bottom sheet */}
      {!isDesktop && (
        <BottomSheet
          isOpen={selectedPost !== null}
          onClose={clearSelection}
          title={selectedPost?.location}
        >
          {selectedPost && (
            <PostDetail post={selectedPost} onWasThisYou={handleWasThisYou} />
          )}
        </BottomSheet>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// PostDetail -- shown inside BottomSheet when a marker is tapped (mobile)
// ---------------------------------------------------------------------------
function PostDetail({
  post,
  onWasThisYou,
}: {
  post: Post
  onWasThisYou: () => void
}) {
  const seekingLabel = post.seeking === 'female' ? 'a woman' : 'a man'
  const tagColor =
    post.seeking === 'female'
      ? 'bg-pink/20 text-pink-dark'
      : 'bg-blue-pin/20 text-blue-600'

  return (
    <div className="space-y-4">
      {/* Seeking tag */}
      <span
        className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${tagColor}`}
      >
        Looking for {seekingLabel}
      </span>

      {/* Content — literary Spectral treatment */}
      <p className="font-brand italic text-warm-800 text-[15px] leading-relaxed">
        &ldquo;{post.content}&rdquo;
      </p>

      {/* Meta */}
      <div className="flex items-center gap-2 text-xs text-warm-400">
        <span>{post.date}</span>
        <span>&middot;</span>
        <span>Posted by {post.author}</span>
      </div>

      {/* CTA */}
      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={onWasThisYou}
        className="font-brand text-lg shadow-warm-lg"
      >
        Was This You?
      </Button>
    </div>
  )
}
