import { useState, useEffect, useRef, useCallback } from 'react'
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

  // Form visibility — show immediately, dismiss on drag-down (mobile)
  const [formVisible, setFormVisible] = useState(true)

  // Auth — gate form on pin drop, not on page load
  const user = useAuthStore((s) => s.user)
  const isLoading = useAuthStore((s) => s.isLoading)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)

  // Track if we're waiting for auth to complete before showing form
  const pendingPinRef = useRef<{ lat: number; lng: number } | null>(null)

  // Reverse geocode
  const { place: geocodedPlace, isLoading: isGeocoding } = useReverseGeocode(droppedPin)

  // Reset form on unmount
  useEffect(() => {
    return () => { resetForm() }
  }, [resetForm])

  // Re-show form when user drops a pin (e.g. after dismissing on mobile)
  useEffect(() => {
    if (droppedPin) setFormVisible(true)
  }, [droppedPin])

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
      setDroppedPin({ lat: lngLat.lat, lng: lngLat.lng })
    })

    pinMarkerRef.current = marker
  }, [droppedPin, setDroppedPin])

  // Location change callback for LocationField — moves pin + map
  const handleLocationChange = useCallback((lat: number, lng: number) => {
    setDroppedPin({ lat, lng })
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 15, duration: 800 })
  }, [setDroppedPin])

  // Cancel: clear pin + hide form
  const handleCancel = useCallback(() => {
    setDroppedPin(null)
    setLocationName('')
    usePostCreationStore.getState().setPostType('location')
    usePostCreationStore.getState().setTransitMeta(null)
    setFormVisible(false)
  }, [setDroppedPin, setLocationName])

  // Dismiss sheet (drag down on mobile) — keep pin on map
  const handleDismiss = useCallback(() => {
    setFormVisible(false)
  }, [])

  return (
    <div className="flex flex-col h-full lg:flex-row">
      {/* Map */}
      <div className="flex-1 relative">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Instruction overlay — shown when form is dismissed */}
        <AnimatePresence>
          {!formVisible && (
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
            {formVisible && (
              <PostFormSheet
                geocodedAddress={geocodedPlace?.fullAddress}
                geocodedPlace={geocodedPlace}
                isGeocoding={isGeocoding}
                onCancel={handleCancel}
                onLocationChange={handleLocationChange}
                onDismiss={handleDismiss}
              />
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Desktop: Side panel — always visible */}
      {isDesktop && (
        <PostFormSheet
          geocodedAddress={geocodedPlace?.fullAddress}
          geocodedPlace={geocodedPlace}
          isGeocoding={isGeocoding}
          onCancel={handleCancel}
          onLocationChange={handleLocationChange}
          onDismiss={handleDismiss}
        />
      )}
    </div>
  )
}
