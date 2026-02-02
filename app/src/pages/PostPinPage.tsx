import { useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { AnimatePresence, motion } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { Button } from '../components/ui/Button'
import { usePostCreationStore } from '../stores/postCreation'
import { useIsDesktop } from '../hooks/useMediaQuery'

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
  const resetForm = usePostCreationStore((s) => s.resetForm)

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
    el.innerHTML = `<svg width="32" height="42" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0z" fill="#2f4f4f"/>
      <circle cx="14" cy="14" r="6" fill="white" fill-opacity="0.9"/>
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
  const canPublish = droppedPin && content.trim().length > 0
  const handlePublish = useCallback(() => {
    alert('Post published! (Backend coming soon)')
    resetForm()
    navigate('/discover')
  }, [resetForm, navigate])

  const charLimit = 500

  // Shared form content
  const formContent = (
    <>
      {/* Seeking toggle */}
      <div>
        <label className="block text-[11px] font-medium text-warm-500 uppercase tracking-wider mb-2.5">
          Looking for
        </label>
        <div className="flex gap-3">
          <button
            onClick={() => setSeeking('female')}
            className={`flex-1 py-3 rounded-lg text-base font-semibold transition-colors ${
              seeking === 'female'
                ? 'bg-pink text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            A woman
          </button>
          <button
            onClick={() => setSeeking('male')}
            className={`flex-1 py-3 rounded-lg text-base font-semibold transition-colors ${
              seeking === 'male'
                ? 'bg-blue-pin text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            A man
          </button>
        </div>
      </div>

      {/* Content */}
      <div>
        <label className="block text-[11px] font-brand font-medium text-warm-500 uppercase tracking-wider mb-2.5">
          What happened?
        </label>
        <textarea
          value={content}
          onChange={(e) => {
            if (e.target.value.length <= charLimit) setContent(e.target.value)
          }}
          placeholder="Describe your encounter..."
          rows={4}
          className="w-full rounded-lg border border-warm-200 bg-warm-50 px-4 py-3 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30 resize-none"
        />
        <p className="text-right text-xs text-warm-400 mt-1">
          {content.length}/{charLimit}
        </p>
      </div>

      {/* Verification question */}
      <div>
        <label className="block text-[11px] font-medium text-warm-500 uppercase tracking-wider mb-2.5">
          Verification Question
        </label>
        <input
          type="text"
          value={verificationQuestion}
          onChange={(e) => setVerificationQuestion(e.target.value)}
          placeholder="e.g., What was on my hat?"
          className="w-full rounded-lg border border-warm-200 bg-warm-50 px-4 py-3 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
        />
      </div>

      {/* Verification answer */}
      <div>
        <label className="block text-[11px] font-medium text-warm-500 uppercase tracking-wider mb-2.5">
          Answer
        </label>
        <input
          type="text"
          value={verificationAnswer}
          onChange={(e) => setVerificationAnswer(e.target.value)}
          placeholder="e.g., Garfield"
          className="w-full rounded-lg border border-warm-200 bg-warm-50 px-4 py-3 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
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
        Publish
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
              <span className="bg-[#fffcf8]/90 backdrop-blur-sm text-warm-700 text-sm font-medium px-4 py-2 rounded-full shadow-warm border border-warm-200">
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
              className="w-[480px] shrink-0 border-l border-warm-200 bg-[#fffcf8] px-8 pt-8 pb-10 space-y-6 overflow-y-auto"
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
              className="bg-[#fffcf8] border-t border-warm-200 px-6 pt-6 pb-8 space-y-6 shrink-0"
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
