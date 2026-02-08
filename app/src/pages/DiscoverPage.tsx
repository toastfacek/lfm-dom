import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { AnimatePresence, motion } from 'framer-motion'
import { useMapStore } from '../stores/map'
import { useNavigationStore } from '../stores/navigation'
import { useSearchStore } from '../stores/search'
import { useAuthStore } from '../stores/auth'
import { useSearch } from '../hooks/useSearch'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { MapPostCard } from '../components/discover/MapPostCard'
import { SearchBar } from '../components/discover/SearchBar'
import { VerificationSheet } from '../components/discover/VerificationSheet'
import { MapToolsMenu } from '../components/discover/MapToolsMenu'
import { supabase } from '../lib/supabase'
import { createMapPinSvg, getSeekingPinColor } from '../lib/map-pins'
import type { Database, Tables } from '../lib/database.types'
import type { Post, ShareResult } from '../lib/types'
import type { RealtimeChannel } from '@supabase/supabase-js'

type PublicPostRow = Database['public']['Views']['public_posts']['Row']

// ---------------------------------------------------------------------------
// Relative date formatting for post timestamps
// ---------------------------------------------------------------------------
function formatPostDate(createdAt: string): string {
  const date = new Date(createdAt)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60_000)

  if (diffMins < 60) return 'Just now'

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const postDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diffDays = Math.floor((today.getTime() - postDay.getTime()) / 86_400_000)

  if (diffDays === 0) return 'Today'
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return date.toLocaleDateString('en-US', { weekday: 'long' })
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// ---------------------------------------------------------------------------
// Mapbox access token -- replace with your own token
// ---------------------------------------------------------------------------
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || ''

// ---------------------------------------------------------------------------
// Parse location_point from either GeoJSON (REST/PostgREST) or WKT (realtime)
// ---------------------------------------------------------------------------
function parseLocationPoint(point: unknown): { lat: number; lng: number } | null {
  if (!point) return null
  if (typeof point === 'object' && 'coordinates' in (point as object)) {
    const coords = (point as { coordinates: number[] }).coordinates
    return { lat: coords[1], lng: coords[0] }
  }
  if (typeof point === 'string') {
    const m = point.match(/POINT\(([-\d.]+)\s+([-\d.]+)\)/)
    if (m) return { lat: parseFloat(m[2]), lng: parseFloat(m[1]) }

    // EWKB hex string from Supabase Realtime
    if (/^[0-9a-fA-F]+$/.test(point) && point.length >= 50) {
      try {
        const buf = new Uint8Array(point.length / 2)
        for (let i = 0; i < buf.length; i++) {
          buf[i] = parseInt(point.substring(i * 2, i * 2 + 2), 16)
        }
        const view = new DataView(buf.buffer)
        const isLE = buf[0] === 1
        const typeWord = view.getUint32(1, isLE)
        const hasSRID = (typeWord & 0x20000000) !== 0
        const off = hasSRID ? 9 : 5
        const lng = view.getFloat64(off, isLE)
        const lat = view.getFloat64(off + 8, isLE)
        if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
          return { lat, lng }
        }
      } catch { /* fall through */ }
    }
  }
  return null
}

// ---------------------------------------------------------------------------
// DiscoverPage
// ---------------------------------------------------------------------------
export function DiscoverPage() {
  const basePinShadow = 'drop-shadow(0 8px 12px rgba(9, 20, 35, 0.32))'
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markersByIdRef = useRef<Map<string, mapboxgl.Marker>>(new Map())
  const markerElementsRef = useRef<Map<string, HTMLDivElement>>(new Map())
  const postByIdRef = useRef<Map<string, Post>>(new Map())
  const geoSortedIdsRef = useRef<string[]>([])
  const usernameByUserIdRef = useRef<Map<string, string>>(new Map())
  const isDesktopRef = useRef(false)

  const isDesktop = useIsDesktop()
  useEffect(() => { isDesktopRef.current = isDesktop }, [isDesktop])
  const [verifyingPost, setVerifyingPost] = useState<Post | null>(null)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [isMapReady, setIsMapReady] = useState(false)
  
  // Live posts from Supabase
  const [livePosts, setLivePosts] = useState<Post[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(true)
  const realtimeChannelRef = useRef<RealtimeChannel | null>(null)

  // Fetch posts from Supabase
  const fetchPosts = useCallback(async () => {
    setIsLoadingPosts(true)
    try {
      const { data, error } = await supabase
        .from('public_posts')
        .select('*')
        .eq('is_expired', false)
        .order('created_at', { ascending: false })
        .limit(2000)

      if (error) {
        console.error('Fetch posts error:', error)
        setLivePosts([])
      } else if (data) {
        const rows = (data ?? []) as PublicPostRow[]
        const mappedPosts: Post[] = rows.map((p) => {
          const loc = parseLocationPoint(p.location_point)
          const transit: Post['transit'] | undefined = p.transit_mode === 'subway'
            ? (p.transit_color ? (p.transit_color as Post['transit']) : undefined)
            : (p.transit_mode ?? undefined)
          const username = typeof p.author_username === 'string' && p.author_username.trim().length > 0
            ? p.author_username.trim()
            : (p.pseudonym?.trim() || 'anonymous')

          usernameByUserIdRef.current.set(p.author_id, username)
          return {
            id: p.id,
            author: `@${username}`,
            seeking: p.seeking,
            location: p.location_name || 'Unknown location',
            lat: loc?.lat ?? 0,
            lng: loc?.lng ?? 0,
            date: p.created_at ? formatPostDate(p.created_at) : 'Today',
            createdAt: p.created_at || undefined,
            content: p.content,
            header: p.header ?? undefined,
            postType: p.post_type,
            transit,
            line: p.transit_line ?? undefined,
            busNumber: p.bus_number ?? undefined,
            borough: (p.borough as Post['borough']) ?? undefined,
            station: (p.rail_station as Post['station']) ?? undefined,
            flightNumber: p.flight_number ?? undefined,
            verificationQuestion: p.verification_question ?? undefined,
          }
        })
        setLivePosts(mappedPosts)
      }
    } catch (error) {
      console.error('Fetch posts error:', error)
      setLivePosts([])
    } finally {
      setIsLoadingPosts(false)
    }
  }, [])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  // Subscribe to new posts
  useEffect(() => {
    const channel = supabase
      .channel('posts-changes')
      .on<Tables<'posts'>>(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'posts',
        },
        async (payload) => {
          const newPost = payload.new
          let username = usernameByUserIdRef.current.get(newPost.author_id) || ''
          if (!username) {
            const { data: authorRow } = await supabase
              .from('users')
              .select('username')
              .eq('id', newPost.author_id)
              .maybeSingle()

            username = authorRow?.username?.trim() || `user_${newPost.author_id.replace(/-/g, '').slice(0, 10)}`
            usernameByUserIdRef.current.set(newPost.author_id, username)
          }

          // Add new post to the list
          const loc = parseLocationPoint(newPost.location_point)
          setLivePosts((prev) => [{
            id: newPost.id,
            author: `@${username}`,
            seeking: newPost.seeking,
            location: newPost.location_name || 'Unknown location',
            lat: loc?.lat ?? 0,
            lng: loc?.lng ?? 0,
            date: 'Just now',
            createdAt: newPost.created_at || new Date().toISOString(),
            content: newPost.content,
            header: newPost.header ?? undefined,
            postType: newPost.post_type,
            verificationQuestion: newPost.verification_question ?? undefined,
          }, ...prev])
        }
      )
      .subscribe()

    realtimeChannelRef.current = channel

    return () => {
      channel.unsubscribe()
    }
  }, [])

  // Search
  const mapCenter = useMapStore((s) => s.mapCenter)
  useSearch(mapCenter)
  const searchResults = useSearchStore((s) => s.results)
  const searchQuery = useSearchStore((s) => s.query)
  const isSearchActive = searchResults !== null

  // Map store
  const selectedDate = useMapStore((s) => s.selectedDate)
  const genderFilter = useMapStore((s) => s.genderFilter)
  const locationFilter = useMapStore((s) => s.locationFilter)
  const selectedPost = useMapStore((s) => s.selectedPost)
  const selectedPostId = selectedPost?.id ?? null
  const urlPostId = searchParams.get('post')
  const setSelectedPost = useMapStore((s) => s.setSelectedPost)
  const activePostIndex = useMapStore((s) => s.activePostIndex)
  const setActivePostIndex = useMapStore((s) => s.setActivePostIndex)
  const setMapCenter = useMapStore((s) => s.setMapCenter)

  const [currentTimeMs, setCurrentTimeMs] = useState(() => Date.now())
  useEffect(() => {
    if (selectedDate === 'all') return
    setCurrentTimeMs(Date.now())
    const interval = window.setInterval(() => setCurrentTimeMs(Date.now()), 60_000)
    return () => window.clearInterval(interval)
  }, [selectedDate])

  // Keep navigation store in sync + clear stale search on mount
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  const clearSearch = useSearchStore((s) => s.clearSearch)
  useEffect(() => {
    setActiveTab('discover')
    clearSearch()
  }, [setActiveTab, clearSearch])

  // ----- filtered posts (search-aware) -----
  const filteredPosts = useMemo(() => {
    let base: Post[]

    if (isSearchActive && searchResults.length > 0) {
      // Map search result UUIDs to post IDs
      const resultIds = new Set(searchResults.map((r) => r.id))
      base = livePosts.filter((p) => resultIds.has(p.id))
      const idOrder = searchResults.map((r) => r.id)
      base.sort((a, b) => idOrder.indexOf(a.id) - idOrder.indexOf(b.id))
    } else if (isSearchActive && searchResults.length === 0) {
      base = []
    } else {
      base = [...livePosts]
    }

    return base.filter((p) => {
      if (selectedDate !== 'all' && p.createdAt) {
        const postTime = new Date(p.createdAt).getTime()
        const hours = selectedDate === '24h' ? 24 : selectedDate === '3d' ? 72 : 168
        if (currentTimeMs - postTime > hours * 3_600_000) return false
      }

      if (genderFilter !== 'all' && p.seeking !== genderFilter) return false

      const normalizedLocation = locationFilter.trim().toLowerCase()
      if (normalizedLocation.length > 0) {
        const terms = normalizedLocation.split(/\s+/).filter(Boolean)
        const locationText = [
          p.location,
          p.borough,
          p.station,
          p.line,
          p.busNumber,
          p.flightNumber,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()

        if (!terms.every((term) => locationText.includes(term))) return false
      }

      return true
    })
  }, [searchResults, isSearchActive, selectedDate, genderFilter, locationFilter, livePosts, currentTimeMs])

  // ----- geo-sorted posts: west→east for arrow key cycling -----
  const geoSortedPosts = useMemo(() => {
    return [...filteredPosts].sort((a, b) => {
      if (a.lng !== b.lng) return a.lng - b.lng
      return a.lat - b.lat
    })
  }, [filteredPosts])

  useEffect(() => {
    postByIdRef.current = new Map(filteredPosts.map((post) => [post.id, post]))
    geoSortedIdsRef.current = geoSortedPosts.map((post) => post.id)
  }, [filteredPosts, geoSortedPosts])

  const focusPostOnMap = useCallback((post: Post, mode: 'fly' | 'ease' = 'ease') => {
    const map = mapRef.current
    if (!map) return

    const move = () => {
      const options = {
        center: [post.lng, post.lat] as [number, number],
        zoom: 15,
        duration: mode === 'fly' ? 800 : 400,
        ...(!isDesktopRef.current && { offset: [0, -140] as [number, number] }),
      }

      if (mode === 'fly') {
        map.flyTo(options)
      } else {
        map.easeTo(options)
      }
    }

    if (map.loaded()) {
      move()
    } else {
      map.once('load', move)
    }
  }, [])

  // Keep selected post in the URL so links can deep-link to a specific card.
  useEffect(() => {
    if (selectedPostId === urlPostId || (!selectedPostId && !urlPostId)) return

    const nextParams = new URLSearchParams(searchParams)
    if (selectedPostId) {
      nextParams.set('post', selectedPostId)
    } else {
      nextParams.delete('post')
    }
    setSearchParams(nextParams, { replace: true })
  }, [selectedPostId, urlPostId, searchParams, setSearchParams])

  // Hydrate selection from shared links like /discover?post=<uuid>.
  useEffect(() => {
    if (!urlPostId) return

    const postFromUrl = livePosts.find((p) => p.id === urlPostId)
    if (!postFromUrl) {
      if (!isLoadingPosts) {
        const nextParams = new URLSearchParams(searchParams)
        nextParams.delete('post')
        setSearchParams(nextParams, { replace: true })
      }
      return
    }

    const currentSelectedId = useMapStore.getState().selectedPost?.id
    if (currentSelectedId === postFromUrl.id) return

    setSelectedPost(postFromUrl)
    setActivePostIndex(null)
    focusPostOnMap(postFromUrl)
  }, [urlPostId, livePosts, isLoadingPosts, searchParams, setSearchParams, setSelectedPost, setActivePostIndex, focusPostOnMap])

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

    let disposed = false
    const handleMapReady = () => {
      if (disposed) return
      const center = map.getCenter()
      setMapCenter({ lat: center.lat, lng: center.lng })
      setIsMapReady(true)
    }

    if (map.loaded()) {
      handleMapReady()
    } else {
      map.once('load', handleMapReady)
    }

    map.on('moveend', () => {
      const center = map.getCenter()
      setMapCenter({ lat: center.lat, lng: center.lng })
    })

    mapRef.current = map

    return () => {
      disposed = true
      markersByIdRef.current.forEach((marker) => marker.remove())
      markersByIdRef.current.clear()
      markerElementsRef.current.clear()
      map.remove()
      mapRef.current = null
      setIsMapReady(false)
      setMapCenter(null)
    }
  }, [setMapCenter])

  // ----- render markers whenever filteredPosts changes -----
  const renderMarkers = useCallback(() => {
    const map = mapRef.current
    if (!map) return

    const validPosts = filteredPosts.filter((post) => {
      const invalidCoordinate =
        !Number.isFinite(post.lat) ||
        !Number.isFinite(post.lng) ||
        Math.abs(post.lat) > 90 ||
        Math.abs(post.lng) > 180
      return !invalidCoordinate
    })
    const validIds = new Set(validPosts.map((post) => post.id))

    // Remove markers that are no longer in the current filtered set.
    markersByIdRef.current.forEach((marker, postId) => {
      if (validIds.has(postId)) return
      marker.remove()
      markersByIdRef.current.delete(postId)
      markerElementsRef.current.delete(postId)
    })

    validPosts.forEach((post) => {
      const color = getSeekingPinColor(post.seeking)
      const existingMarker = markersByIdRef.current.get(post.id)
      const existingEl = markerElementsRef.current.get(post.id)

      if (existingMarker && existingEl) {
        if (existingEl.dataset.pinColor !== color) {
          existingEl.innerHTML = createMapPinSvg(color)
          existingEl.dataset.pinColor = color
        }

        const lngLat = existingMarker.getLngLat()
        if (lngLat.lng !== post.lng || lngLat.lat !== post.lat) {
          existingMarker.setLngLat([post.lng, post.lat])
        }
        return
      }

      const postId = post.id

      // Create custom HTML element for the marker
      const el = document.createElement('div')
      el.innerHTML = createMapPinSvg(color)
      el.dataset.pinColor = color
      el.style.cursor = 'pointer'
      el.style.width = '34px'
      el.style.height = '48px'
      el.style.transition = 'filter 0.2s ease, opacity 0.2s ease'
      el.style.willChange = 'filter, opacity'
      el.style.transformOrigin = '50% 100%'
      el.style.filter = basePinShadow

      const selectPin = () => {
        const latestPost = postByIdRef.current.get(postId)
        if (!latestPost) return
        setSelectedPost(latestPost)
        const idx = geoSortedIdsRef.current.indexOf(postId)
        setActivePostIndex(idx >= 0 ? idx : null)
        focusPostOnMap(latestPost, 'fly')
      }

      el.addEventListener('click', (e) => {
        e.stopPropagation()
        selectPin()
      })

      // Mobile: Mapbox sets touch-action:none on its container, which can
      // prevent touch-to-click synthesis. Handle taps directly via touchend.
      let touchStart: { x: number; y: number } | null = null
      el.addEventListener('touchstart', (e) => {
        touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY }
      }, { passive: true })
      el.addEventListener('touchend', (e) => {
        if (!touchStart) return
        const touch = e.changedTouches[0]
        const dx = Math.abs(touch.clientX - touchStart.x)
        const dy = Math.abs(touch.clientY - touchStart.y)
        touchStart = null
        if (dx < 10 && dy < 10) {
          e.preventDefault()
          e.stopPropagation()
          selectPin()
        }
      })

      markerElementsRef.current.set(postId, el)

      const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom' })
        .setLngLat([post.lng, post.lat])
        .addTo(map)

      markersByIdRef.current.set(postId, marker)
    })
  }, [filteredPosts, setSelectedPost, setActivePostIndex, focusPostOnMap, basePinShadow])

  useEffect(() => {
    if (!isMapReady) return
    renderMarkers()
  }, [isMapReady, renderMarkers])

  // ----- highlight active marker + dim non-matching during search -----
  useEffect(() => {
    const matchingIds = isSearchActive && searchResults.length > 0
      ? new Set(filteredPosts.map((p) => p.id))
      : null

    markerElementsRef.current.forEach((el, postId) => {
      el.style.transform = ''
      el.style.filter = basePinShadow
      el.style.opacity = ''
      const wrapper = el.closest('.mapboxgl-marker') as HTMLElement | null
      if (wrapper) wrapper.style.zIndex = ''

      // Dim non-matching pins during active search
      if (matchingIds && !matchingIds.has(postId)) {
        el.style.opacity = '0.3'
        el.style.filter = `${basePinShadow} grayscale(1) saturate(0.2)`
      }
    })

    if (selectedPost) {
      const el = markerElementsRef.current.get(selectedPost.id)
      if (el) {
        el.style.filter = 'drop-shadow(0 12px 18px rgba(9, 20, 35, 0.4))'
        el.style.opacity = '1'
        const wrapper = el.closest('.mapboxgl-marker') as HTMLElement | null
        if (wrapper) wrapper.style.zIndex = '10'
      }
    }
  }, [selectedPost, searchResults, isSearchActive, filteredPosts, basePinShadow])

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
    focusPostOnMap(post)
  }, [activePostIndex, geoSortedPosts, setSelectedPost, setActivePostIndex, focusPostOnMap])

  const handleNextPost = useCallback(() => {
    if (geoSortedPosts.length === 0) return
    const current = activePostIndex ?? -1
    const newIndex = (current + 1) % geoSortedPosts.length
    const post = geoSortedPosts[newIndex]
    setSelectedPost(post)
    setActivePostIndex(newIndex)
    focusPostOnMap(post)
  }, [activePostIndex, geoSortedPosts, setSelectedPost, setActivePostIndex, focusPostOnMap])

  const handleCloseCard = useCallback(() => {
    setSelectedPost(null)
    setActivePostIndex(null)
  }, [setSelectedPost, setActivePostIndex])

  const handleLocateMe = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const map = mapRef.current
        if (!map) return

        const center: [number, number] = [coords.longitude, coords.latitude]
        map.easeTo({ center, zoom: 14, duration: 700 })
        setMapCenter({ lat: coords.latitude, lng: coords.longitude })
      },
      (error) => {
        console.error('Locate me error:', error)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }, [setMapCenter])

  const handleSharePost = useCallback(async (post: Post): Promise<ShareResult> => {
    const shareUrl = new URL('/discover', window.location.origin)
    shareUrl.searchParams.set('post', post.id)

    const shareData: ShareData = {
      title: `LookForMe: ${post.location}`,
      text: post.content,
      url: shareUrl.toString(),
    }

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share(shareData)
        return 'shared'
      } catch (error) {
        // User canceled the native sheet - do not show failure UI.
        if (error instanceof DOMException && error.name === 'AbortError') {
          return 'shared'
        }
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl.toString())
        return 'copied'
      } catch {
        // Fall through to manual copy prompt.
      }
    }

    if (typeof window !== 'undefined' && typeof window.prompt === 'function') {
      window.prompt('Copy this link to share:', shareUrl.toString())
      return 'copied'
    }

    return 'failed'
  }, [])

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

  // ----- handle "Was This You?" -----
  const user = useAuthStore((s) => s.user)
  const isLoading = useAuthStore((s) => s.isLoading)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)
  const pendingAction = useAuthStore((s) => s.pendingAction)
  const clearPendingAction = useAuthStore((s) => s.clearPendingAction)

  const handleWasThisYou = useCallback(() => {
    if (!user && !isLoading) {
      openAuthSheet({ type: 'verify' })
      return
    }
    setVerifyingPost(selectedPost)
  }, [user, isLoading, selectedPost, openAuthSheet])

  // Resume verification after auth
  useEffect(() => {
    if (user && pendingAction?.type === 'verify' && selectedPost) {
      setVerifyingPost(selectedPost)
      clearPendingAction()
    }
  }, [user, pendingAction, selectedPost, clearPendingAction])

  const handleVerificationSuccess = useCallback((result: { status: 'pending' | 'matched'; conversationId: string | null }) => {
    setVerifyingPost(null)
    setSelectedPost(null)
    setActivePostIndex(null)
    if (result.status === 'matched' && result.conversationId) {
      navigate(`/messages/${result.conversationId}`)
    } else {
      navigate('/messages')
    }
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
              <h1 className="flex-1 text-center font-brand text-xl text-teal font-semibold tracking-tight">
                LookForMe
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
        onClick={() => { if (selectedPost) handleCloseCard() }}
      >
        <div ref={mapContainerRef} className="w-full h-full" />

        <div onClick={(e) => e.stopPropagation()}>
          <MapToolsMenu
            onLocateMe={handleLocateMe}
          />
        </div>

        {/* Card popover at bottom-center — desktop: popover; mobile: swipeable card */}
        <AnimatePresence>
          {selectedPost && (
            <MapPostCard
              post={selectedPost}
              currentIndex={currentIndex}
              totalPosts={geoSortedPosts.length}
              onPrev={handlePrevPost}
              onNext={handleNextPost}
              onClose={handleCloseCard}
              onShare={handleSharePost}
              onWasThisYou={handleWasThisYou}
              swipeable={!isDesktop}
            />
          )}
        </AnimatePresence>

        {/* Empty state */}
        {!isLoadingPosts && filteredPosts.length === 0 && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white/90 backdrop-blur-sm rounded-xl px-6 py-4 shadow-warm border border-warm-200">
            <p className="text-warm-500 text-sm">
              {isSearchActive
                ? `No posts match '${searchQuery}'`
                : 'No posts match your filters'}
            </p>
          </div>
        )}
      </div>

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
