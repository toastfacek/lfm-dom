import { useEffect, useRef, useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { AnimatePresence, motion } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { Button } from '../components/ui/Button'
import { usePostCreationStore } from '../stores/postCreation'
import { useAuthStore } from '../stores/auth'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { useReverseGeocode } from '../hooks/useReverseGeocode'
import { supabase } from '../lib/supabase'
import { embedPost } from '../lib/embed-post'

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || ''

// ---------------------------------------------------------------------------
// PostPinPage -- drop a pin on the map, then fill out the post form
// ---------------------------------------------------------------------------
export function PostPinPage() {
  const navigate = useNavigate()
  const isDesktop = useIsDesktop()

  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const pinMarkerRef = useRef<mapboxgl.Marker | null>(null)

  // Post-creation store
  const droppedPin = usePostCreationStore((s) => s.droppedPin)
  const setDroppedPin = usePostCreationStore((s) => s.setDroppedPin)
  const content = usePostCreationStore((s) => s.content)
  const setContent = usePostCreationStore((s) => s.setContent)
  const seeking = usePostCreationStore((s) => s.seeking)
  const setSeeking = usePostCreationStore((s) => s.setSeeking)
  const verificationQuestion = usePostCreationStore((s) => s.verificationQuestion)
  const setVerificationQuestion = usePostCreationStore((s) => s.setVerificationQuestion)
  const verificationAnswer = usePostCreationStore((s) => s.verificationAnswer)
  const setVerificationAnswer = usePostCreationStore((s) => s.setVerificationAnswer)
  const locationName = usePostCreationStore((s) => s.locationName)
  const setLocationName = usePostCreationStore((s) => s.setLocationName)
  const resetForm = usePostCreationStore((s) => s.resetForm)

  // Reverse geocode on pin drop / drag
  const { place: geocodedPlace, isLoading: isGeocoding } = useReverseGeocode(droppedPin)

  // Track whether user has manually edited the location name
  const userEditedRef = useRef(false)

  // Auto-populate location name from geocode result (unless user already edited)
  useEffect(() => {
    if (geocodedPlace && !userEditedRef.current) {
      setLocationName(geocodedPlace.name)
    }
  }, [geocodedPlace, setLocationName])

  // Reset the user-edited flag when pin changes (new drop or drag)
  useEffect(() => {
    userEditedRef.current = false
  }, [droppedPin?.lat, droppedPin?.lng])

  // Reset form when unmounting
  useEffect(() => {
    return () => { resetForm() }
  }, [resetForm])

  // ----- initialize map -----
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

    // Tap to drop a pin
    map.on('click', (e) => {
      const { lng, lat } = e.lngLat
      setDroppedPin({ lat, lng })
    })

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
    // setDroppedPin is stable (zustand)
  }, [setDroppedPin])

  // ----- resize map when layout changes -----
  useEffect(() => {
    const timer = setTimeout(() => {
      mapRef.current?.resize()
    }, 50)
    return () => clearTimeout(timer)
  }, [isDesktop])

  // ----- render / update pin marker when droppedPin changes -----
  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    // Remove old marker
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

  // ----- publish handler -----
  const [isPublishing, setIsPublishing] = useState(false)
  const user = useAuthStore((s) => s.user)
  
  const canPublish = droppedPin && content.trim().length > 0 && locationName.trim().length > 0 && !isPublishing
  
  const handlePublish = useCallback(async () => {
    if (!canPublish || !user) return
    
    setIsPublishing(true)
    
    try {
      // Create the post in Supabase
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: newPost, error } = await (supabase
        .from('posts')
        .insert({
          author_id: user.id,
          content: content.trim(),
          seeking: seeking,
          location_name: locationName.trim(),
          location_point: `POINT(${droppedPin!.lng} ${droppedPin!.lat})`,
          post_type: 'location',
          verification_question: verificationQuestion.trim() || null,
          verification_answer_hash: verificationAnswer.trim() || null,
        } as any)
        .select('id')
        .single() as unknown as Promise<{ data: { id: string } | null; error: any }>)

      if (error) throw error

      // Fire-and-forget: generate embedding for search
      if (newPost?.id) {
        embedPost(newPost.id, content.trim())
      }
      
      resetForm()
      navigate('/discover')
    } catch (error) {
      console.error('Publish error:', error)
      alert('Failed to publish post. Please try again.')
    } finally {
      setIsPublishing(false)
    }
  }, [canPublish, user, content, seeking, locationName, droppedPin, verificationQuestion, verificationAnswer, resetForm, navigate])

  const charLimit = 500

  const handleCancelPin = useCallback(() => {
    setDroppedPin(null)
    setLocationName('')
    userEditedRef.current = false
  }, [setDroppedPin, setLocationName])

  // Shared form content
  const formContent = (
    <>
      {/* Cancel / close button */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-warm-700">New Post</span>
        <button
          onClick={handleCancelPin}
          className="p-1.5 -mr-1.5 text-warm-400 hover:text-warm-600 transition-colors rounded-lg hover:bg-warm-100"
          aria-label="Cancel pin"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Location name */}
      <div>
        <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">
          Location
        </label>
        <div className="relative">
          <input
            type="text"
            value={locationName}
            onChange={(e) => {
              userEditedRef.current = true
              setLocationName(e.target.value)
            }}
            placeholder={isGeocoding ? 'Resolving location...' : 'e.g., Washington Square Park'}
            className="w-full rounded-xl border border-warm-200 bg-warm-50 px-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
          />
          {isGeocoding && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2">
              <div className="w-4 h-4 border-2 border-warm-300 border-t-teal rounded-full animate-spin" />
            </div>
          )}
        </div>
        {geocodedPlace?.fullAddress && !isGeocoding && (
          <p className="text-xs text-warm-400 mt-1.5 px-1">{geocodedPlace.fullAddress}</p>
        )}
      </div>

      {/* Seeking toggle */}
      <div>
        <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">
          Looking for
        </label>
        <div className="flex gap-3">
          <button
            onClick={() => setSeeking('female')}
            className={`flex-1 py-3.5 rounded-xl text-base font-semibold transition-colors ${
              seeking === 'female'
                ? 'bg-pink text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            A woman
          </button>
          <button
            onClick={() => setSeeking('male')}
            className={`flex-1 py-3.5 rounded-xl text-base font-semibold transition-colors ${
              seeking === 'male'
                ? 'bg-blue-pin text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            A man
          </button>
          <button
            onClick={() => setSeeking('na')}
            className={`flex-1 py-3.5 rounded-xl text-base font-semibold transition-colors ${
              seeking === 'na'
                ? 'bg-yellow-pin text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            N/A
          </button>
        </div>
      </div>

      {/* Content */}
      <div>
        <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">
          What happened?
        </label>
        <textarea
          value={content}
          onChange={(e) => {
            if (e.target.value.length <= charLimit) setContent(e.target.value)
          }}
          placeholder="Describe your encounter..."
          rows={4}
          className="w-full rounded-xl border border-warm-200 bg-warm-50 px-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30 resize-none"
        />
        <p className="text-right text-xs text-warm-400 mt-1">
          {content.length}/{charLimit}
        </p>
      </div>

      {/* Verification question */}
      <div>
        <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">
          Verification Question
        </label>
        <input
          type="text"
          value={verificationQuestion}
          onChange={(e) => setVerificationQuestion(e.target.value)}
          placeholder="e.g., What was on my hat?"
          className="w-full rounded-xl border border-warm-200 bg-warm-50 px-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
        />
      </div>

      {/* Verification answer */}
      <div>
        <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">
          Answer
        </label>
        <input
          type="text"
          value={verificationAnswer}
          onChange={(e) => setVerificationAnswer(e.target.value)}
          placeholder="e.g., Garfield"
          className="w-full rounded-xl border border-warm-200 bg-warm-50 px-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
        />
      </div>

      {/* Publish */}
      <Button
        variant="primary"
        size="lg"
        fullWidth
        disabled={!canPublish}
        onClick={handlePublish}
      >
        {isPublishing ? 'Publishing...' : 'Publish'}
      </Button>
    </>
  )

  return (
    <div className="flex flex-col h-full lg:flex-row">
      <Header title="Drop a Pin" onBack={() => navigate('/post')} />

      {/* Map */}
      <div className="flex-1 relative">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Instruction overlay -- shown until pin is placed */}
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
      </div>

      {/* Desktop: Side panel form (always visible once pin placed) */}
      {isDesktop && (
        <AnimatePresence>
          {droppedPin && (
            <motion.div
              className="w-[480px] shrink-0 border-l border-warm-200 bg-white px-8 pt-8 pb-10 space-y-7 overflow-y-auto"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            >
              {formContent}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Mobile: Bottom slide-up form */}
      {!isDesktop && (
        <AnimatePresence>
          {droppedPin && (
            <motion.div
              className="bg-white border-t border-warm-200 px-6 pt-6 pb-8 space-y-6 shrink-0"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              style={{ maxHeight: '55vh', overflowY: 'auto' }}
            >
              {formContent}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
