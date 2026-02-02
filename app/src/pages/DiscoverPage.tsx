import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { AnimatePresence, motion } from 'framer-motion'
import { useMapStore } from '../stores/map'
import { useNavigationStore } from '../stores/navigation'
import { useSearchStore } from '../stores/search'
import { useSearch } from '../hooks/useSearch'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { SAMPLE_POSTS } from '../lib/constants'
import { FeedToggleButton } from '../components/discover/FeedToggleButton'
import { PostRail } from '../components/discover/PostRail'
import { MapPostCard } from '../components/discover/MapPostCard'
import { FilterDropdown } from '../components/discover/FilterDropdown'
import { SearchBar } from '../components/discover/SearchBar'
import { VerificationSheet } from '../components/discover/VerificationSheet'
import type { Post } from '../lib/types'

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
// DiscoverPage
// ---------------------------------------------------------------------------
export function DiscoverPage() {
  const navigate = useNavigate()
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersRef = useRef<mapboxgl.Marker[]>([])
  const markerElementsRef = useRef<Map<number, HTMLDivElement>>(new Map())
  const isDesktopRef = useRef(false)

  const isDesktop = useIsDesktop()
  isDesktopRef.current = isDesktop
  const [verifyingPost, setVerifyingPost] = useState<Post | null>(null)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)

  // Search
  useSearch()
  const searchResults = useSearchStore((s) => s.results)
  const searchQuery = useSearchStore((s) => s.query)
  const isSearchActive = searchResults !== null

  // Map store
  const selectedDate = useMapStore((s) => s.selectedDate)
  const genderFilter = useMapStore((s) => s.genderFilter)
  const selectedPost = useMapStore((s) => s.selectedPost)
  const setSelectedPost = useMapStore((s) => s.setSelectedPost)
  const activePostIndex = useMapStore((s) => s.activePostIndex)
  const setActivePostIndex = useMapStore((s) => s.setActivePostIndex)
  const showFeedPanel = useMapStore((s) => s.showFeedPanel)
  const toggleFeedPanel = useMapStore((s) => s.toggleFeedPanel)
  const setShowFeedPanel = useMapStore((s) => s.setShowFeedPanel)

  // Keep navigation store in sync
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  useEffect(() => { setActiveTab('discover') }, [setActiveTab])

  // ----- filtered posts (search-aware) -----
  const filteredPosts = useMemo(() => {
    let base: Post[]

    if (isSearchActive && searchResults.length > 0) {
      // Map search result UUIDs → SAMPLE_POST numeric IDs.
      // Seed uses deterministic UUIDs: 10000000-0000-0000-0000-{id padded to 12}.
      // Extract trailing digits to recover the legacy numeric ID.
      const resultIds = new Set(
        searchResults.map((r) => {
          const trailing = r.id.split('-').pop() ?? ''
          return parseInt(trailing, 10)
        }).filter((n) => !isNaN(n))
      )
      const idOrder = searchResults.map((r) => {
        const trailing = r.id.split('-').pop() ?? ''
        return parseInt(trailing, 10)
      })
      base = SAMPLE_POSTS.filter((p) => resultIds.has(p.id))
      base.sort((a, b) => idOrder.indexOf(a.id) - idOrder.indexOf(b.id))
    } else if (isSearchActive && searchResults.length === 0) {
      base = []
    } else {
      base = SAMPLE_POSTS.filter((p) => p.postType === 'location')
    }

    return base.filter((p) => {
      if (selectedDate && p.date !== selectedDate) return false
      if (genderFilter !== 'all' && p.seeking !== genderFilter) return false
      return true
    })
  }, [searchResults, isSearchActive, selectedDate, genderFilter])

  // ----- geo-sorted posts: west→east for arrow key cycling -----
  const geoSortedPosts = useMemo(() => {
    return [...filteredPosts].sort((a, b) => {
      if (a.lng !== b.lng) return a.lng - b.lng
      return a.lat - b.lat
    })
  }, [filteredPosts])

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

  // ----- render markers whenever filteredPosts changes -----
  const renderMarkers = useCallback(() => {
    // Remove existing markers
    markersRef.current.forEach((m) => m.remove())
    markersRef.current = []
    markerElementsRef.current.clear()

    const map = mapRef.current
    if (!map) return

    filteredPosts.forEach((post) => {
      const color = post.seeking === 'female' ? '#fc9dce' : post.seeking === 'male' ? '#7cb6f7' : '#f5c542'

      // Create custom HTML element for the marker
      const el = document.createElement('div')
      el.innerHTML = pinSvg(color)
      el.style.cursor = 'pointer'
      el.style.width = '28px'
      el.style.height = '36px'
      el.style.transition = 'filter 0.2s ease'
      el.style.willChange = 'filter'

      el.addEventListener('click', (e) => {
        e.stopPropagation()
        setSelectedPost(post)
        const idx = geoSortedPosts.findIndex((p) => p.id === post.id)
        setActivePostIndex(idx >= 0 ? idx : null)
        map.flyTo({ center: [post.lng, post.lat], zoom: 15, duration: 800 })
        if (!isDesktopRef.current) setShowFeedPanel(true)
      })

      markerElementsRef.current.set(post.id, el)

      const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([post.lng, post.lat])
        .addTo(map)

      markersRef.current.push(marker)
    })
  }, [filteredPosts, geoSortedPosts, setSelectedPost, setActivePostIndex, setShowFeedPanel])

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

  // ----- highlight active marker + dim non-matching during search -----
  useEffect(() => {
    const matchingIds = isSearchActive && searchResults.length > 0
      ? new Set(filteredPosts.map((p) => p.id))
      : null

    markerElementsRef.current.forEach((el, postId) => {
      el.style.transform = ''
      el.style.filter = ''
      el.style.opacity = ''
      const wrapper = el.closest('.mapboxgl-marker') as HTMLElement | null
      if (wrapper) wrapper.style.zIndex = ''

      // Dim non-matching pins during active search
      if (matchingIds && !matchingIds.has(postId)) {
        el.style.opacity = '0.25'
        el.style.filter = 'grayscale(1)'
      }
    })

    if (selectedPost) {
      const el = markerElementsRef.current.get(selectedPost.id)
      if (el) {
        el.style.transform = 'scale(1.35)'
        el.style.filter = 'drop-shadow(0 2px 6px rgba(0,0,0,0.3))'
        el.style.opacity = '1'
        const wrapper = el.closest('.mapboxgl-marker') as HTMLElement | null
        if (wrapper) wrapper.style.zIndex = '10'
      }
    }
  }, [selectedPost, searchResults, isSearchActive, filteredPosts])

  // ----- auto-open feed panel on mobile when search results arrive -----
  useEffect(() => {
    if (!isDesktop && isSearchActive && searchResults.length > 0) {
      setShowFeedPanel(true)
    }
  }, [isDesktop, isSearchActive, searchResults, setShowFeedPanel])

  // ----- dismiss card if filter removes selected post -----
  useEffect(() => {
    if (selectedPost && !filteredPosts.some((p) => p.id === selectedPost.id)) {
      setSelectedPost(null)
      setActivePostIndex(null)
    }
  }, [filteredPosts, selectedPost, setSelectedPost, setActivePostIndex])

  // ----- desktop: prev/next/close callbacks -----
  const handlePrevPost = useCallback(() => {
    if (geoSortedPosts.length === 0) return
    const current = activePostIndex ?? 0
    const newIndex = (current - 1 + geoSortedPosts.length) % geoSortedPosts.length
    const post = geoSortedPosts[newIndex]
    setSelectedPost(post)
    setActivePostIndex(newIndex)
    mapRef.current?.easeTo({ center: [post.lng, post.lat], zoom: 15, duration: 400 })
  }, [activePostIndex, geoSortedPosts, setSelectedPost, setActivePostIndex])

  const handleNextPost = useCallback(() => {
    if (geoSortedPosts.length === 0) return
    const current = activePostIndex ?? -1
    const newIndex = (current + 1) % geoSortedPosts.length
    const post = geoSortedPosts[newIndex]
    setSelectedPost(post)
    setActivePostIndex(newIndex)
    mapRef.current?.easeTo({ center: [post.lng, post.lat], zoom: 15, duration: 400 })
  }, [activePostIndex, geoSortedPosts, setSelectedPost, setActivePostIndex])

  const handleCloseCard = useCallback(() => {
    setSelectedPost(null)
    setActivePostIndex(null)
  }, [setSelectedPost, setActivePostIndex])

  // ----- desktop: keyboard navigation -----
  useEffect(() => {
    if (!isDesktop || !selectedPost) return

    function handleKeyDown(e: KeyboardEvent) {
      // Don't intercept if user is typing in an input
      const tag = (e.target as HTMLElement).tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'ArrowLeft') { e.preventDefault(); handlePrevPost() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); handleNextPost() }
      else if (e.key === 'Escape') { e.preventDefault(); handleCloseCard() }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isDesktop, selectedPost, handlePrevPost, handleNextPost, handleCloseCard])

  // ----- handle feed post selection (mobile PostRail) -----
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
    setVerifyingPost(selectedPost)
  }, [selectedPost])

  const handleVerificationSuccess = useCallback((conversationId: number) => {
    setVerifyingPost(null)
    setSelectedPost(null)
    setActivePostIndex(null)
    navigate(`/messages/${conversationId}`)
  }, [navigate, setSelectedPost, setActivePostIndex])

  // Compute current index for display
  const currentIndex = useMemo(() => {
    if (activePostIndex !== null) return activePostIndex
    if (!selectedPost) return 0
    const idx = geoSortedPosts.findIndex((p) => p.id === selectedPost.id)
    return idx >= 0 ? idx : 0
  }, [activePostIndex, selectedPost, geoSortedPosts])

  return (
    <div className="flex flex-col h-full">
      {/* Mobile: Brand header with expandable search */}
      <header className="lg:hidden flex items-center h-14 px-5 bg-white border-b border-warm-100 shrink-0 overflow-hidden">
        <AnimatePresence mode="wait">
          {mobileSearchOpen ? (
            <motion.div
              key="search"
              className="flex items-center gap-2 w-full"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.2 }}
            >
              <SearchBar className="flex-1" />
              <button
                onClick={() => setMobileSearchOpen(false)}
                className="shrink-0 text-sm text-teal font-medium px-1"
              >
                Cancel
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="brand"
              className="flex items-center w-full"
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.2 }}
            >
              <div className="w-10" />
              <h1 className="flex-1 text-center font-brand text-xl text-teal font-semibold tracking-tight relative">
                LookForMe
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-12 h-0.5 bg-pink rounded-full" />
              </h1>
              <button
                onClick={() => setMobileSearchOpen(true)}
                className="w-10 flex items-center justify-center text-warm-500"
                aria-label="Search"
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
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Map */}
      <div
        className="flex-1 relative"
        onClick={() => { if (isDesktop && selectedPost) handleCloseCard() }}
      >
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Feed toggle button — mobile only */}
        <FeedToggleButton
          className="lg:hidden"
          postCount={filteredPosts.length}
          isOpen={showFeedPanel}
          onToggle={toggleFeedPanel}
        />

        {/* Desktop: floating filter button on map */}
        {isDesktop && (
          <div className="absolute top-4 right-4 z-10" onClick={(e) => e.stopPropagation()}>
            <FilterDropdown />
          </div>
        )}

        {/* Desktop: card popover at bottom-center */}
        <AnimatePresence>
          {isDesktop && selectedPost && (
            <MapPostCard
              post={selectedPost}
              currentIndex={currentIndex}
              totalPosts={geoSortedPosts.length}
              onPrev={handlePrevPost}
              onNext={handleNextPost}
              onClose={handleCloseCard}
              onWasThisYou={handleWasThisYou}
            />
          )}
        </AnimatePresence>

        {/* Desktop: empty state */}
        {isDesktop && filteredPosts.length === 0 && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-sm rounded-xl px-6 py-4 shadow-warm border border-warm-200">
            <p className="text-warm-500 text-sm">
              {isSearchActive
                ? `No posts match '${searchQuery}'`
                : 'No posts match your filters'}
            </p>
          </div>
        )}
      </div>

      {/* Feed — mobile only */}
      {!isDesktop && (
        <PostRail
          posts={filteredPosts}
          selectedPost={selectedPost}
          onSelectPost={handleFeedPostSelect}
          onFocusPost={handleFocusPost}
          onWasThisYou={handleWasThisYou}
          showOnMobile={showFeedPanel}
          onClose={() => setShowFeedPanel(false)}
          searchQuery={isSearchActive ? searchQuery : undefined}
        />
      )}

      {/* Verification sheet */}
      {verifyingPost && (
        <VerificationSheet
          post={verifyingPost}
          isOpen={!!verifyingPost}
          onClose={() => setVerifyingPost(null)}
          onSuccess={handleVerificationSuccess}
        />
      )}
    </div>
  )
}
