import { useEffect, useRef, useCallback } from 'react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { AnimatePresence, motion } from 'framer-motion'
import { PostFormSheet } from '../components/post/PostFormSheet'
import { usePostCreationStore } from '../stores/postCreation'
import { useAuthStore } from '../stores/auth'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { useReverseGeocode } from '../hooks/useReverseGeocode'

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || ''

// ---------------------------------------------------------------------------
// UnifiedPostPage — single map-based post creation flow
// ---------------------------------------------------------------------------
export function UnifiedPostPage() {
  const isDesktop = useIsDesktop()

  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const pinMarkerRef = useRef<mapboxgl.Marker | null>(null)

  // Store
  const droppedPin = usePostCreationStore((s) => s.droppedPin)
  const setDroppedPin = usePostCreationStore((s) => s.setDroppedPin)
  const setLocationName = usePostCreationStore((s) => s.setLocationName)
  const resetForm = usePostCreationStore((s) => s.resetForm)

  // Auth — gate form on pin drop, not on page load
  const user = useAuthStore((s) => s.user)
  const isLoading = useAuthStore((s) => s.isLoading)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)

  // Track if we're waiting for auth to complete before showing form
  const pendingPinRef = useRef<{ lat: number; lng: number } | null>(null)

  // Reverse geocode
  const { place: geocodedPlace, isLoading: isGeocoding } = useReverseGeocode(droppedPin)
  const userEditedRef = useRef(false)

  // Auto-populate location name from geocode
  useEffect(() => {
    if (geocodedPlace && !userEditedRef.current) {
      setLocationName(geocodedPlace.name)
    }
  }, [geocodedPlace, setLocationName])

  // Reset user-edited flag when pin changes
  useEffect(() => {
    userEditedRef.current = false
  }, [droppedPin?.lat, droppedPin?.lng])

  // Reset form on unmount
  useEffect(() => {
    return () => { resetForm() }
  }, [resetForm])

  // After auth completes, if we had a pending pin, apply it
  useEffect(() => {
    if (user && pendingPinRef.current) {
      setDroppedPin(pendingPinRef.current)
      pendingPinRef.current = null
    }
  }, [user, setDroppedPin])

  // Handle map click — auth gate here
  const handleMapClick = useCallback((lat: number, lng: number) => {
    if (!user && !isLoading) {
      pendingPinRef.current = { lat, lng }
      openAuthSheet({ type: 'createPost' })
      return
    }
    setDroppedPin({ lat, lng })
  }, [user, isLoading, openAuthSheet, setDroppedPin])

  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-73.9872, 40.7218],
      zoom: 14,
      attributionControl: false,
    })

    map.addControl(new mapboxgl.AttributionControl({ compact: true }), 'bottom-left')

    map.on('click', (e) => {
      const { lng, lat } = e.lngLat
      handleMapClick(lat, lng)
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [handleMapClick])

  // Resize map when layout changes (desktop ↔ mobile, side panel open/close)
  useEffect(() => {
    const timer = setTimeout(() => {
      mapRef.current?.resize()
    }, 50)
    return () => clearTimeout(timer)
  }, [isDesktop, droppedPin])

  // Render / update pin marker
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (pinMarkerRef.current) {
      pinMarkerRef.current.remove()
      pinMarkerRef.current = null
    }

    if (!droppedPin) return

    const el = document.createElement('div')
    el.innerHTML = `<svg width="16" height="39" viewBox="0 0 16 39" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M8 38.5C8 38.5 0.5 16 0.5 8A7.5 7.5 0 1 1 15.5 8C15.5 16 8 38.5 8 38.5Z" fill="#2f4f4f" stroke="black" stroke-opacity="0.5" stroke-width="1"/>
      <path d="M8 7L9 8L8 9L7 8Z" fill="white" fill-opacity="0.9"/>
    </svg>`
    el.style.cursor = 'grab'

    const marker = new mapboxgl.Marker({ element: el, anchor: 'bottom', draggable: true })
      .setLngLat([droppedPin.lng, droppedPin.lat])
      .addTo(map)

    marker.on('dragend', () => {
      const lngLat = marker.getLngLat()
      userEditedRef.current = false
      setDroppedPin({ lat: lngLat.lat, lng: lngLat.lng })
    })

    pinMarkerRef.current = marker
  }, [droppedPin, setDroppedPin])

  // Location change callback for LocationField — moves pin + map
  const handleLocationChange = useCallback((lat: number, lng: number) => {
    setDroppedPin({ lat, lng })
    userEditedRef.current = true // location was set via search, not geocode
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 15, duration: 800 })
  }, [setDroppedPin])

  // Cancel: clear pin but stay on page
  const handleCancel = useCallback(() => {
    setDroppedPin(null)
    setLocationName('')
    userEditedRef.current = false
    usePostCreationStore.getState().setPostType('location')
    usePostCreationStore.getState().setTransitMeta(null)
  }, [setDroppedPin, setLocationName])

  // Dismiss sheet (drag down on mobile) — keep pin on map
  const handleDismiss = useCallback(() => {
    // Don't clear pin — user can tap pin or map to reopen
  }, [])

  return (
    <div className="flex flex-col h-full lg:flex-row">
      {/* Map */}
      <div className="flex-1 relative">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Instruction overlay — shown until pin is placed */}
        <AnimatePresence>
          {!droppedPin && (
            <motion.div
              className="absolute top-3 left-0 right-0 flex justify-center z-10 pointer-events-none"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <span className="bg-white/90 backdrop-blur-sm text-warm-700 text-sm font-medium px-5 py-2.5 rounded-full shadow-warm border border-warm-200">
                Tap the map to place your pin
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile: Form sheet overlays the map */}
        {!isDesktop && (
          <AnimatePresence>
            {droppedPin && (
              <PostFormSheet
                geocodedAddress={geocodedPlace?.fullAddress}
                isGeocoding={isGeocoding}
                onCancel={handleCancel}
                onLocationChange={handleLocationChange}
                onDismiss={handleDismiss}
              />
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Desktop: Side panel */}
      {isDesktop && (
        <AnimatePresence>
          {droppedPin && (
            <PostFormSheet
              geocodedAddress={geocodedPlace?.fullAddress}
              isGeocoding={isGeocoding}
              onCancel={handleCancel}
              onLocationChange={handleLocationChange}
              onDismiss={handleDismiss}
            />
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
