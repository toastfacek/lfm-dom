import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { Button } from '../components/ui/Button'
import { usePostCreationStore } from '../stores/postCreation'
import { useAuthStore } from '../stores/auth'
import { searchPlaces, type GeocodedPlace } from '../lib/mapbox-geocoding'
import { supabase } from '../lib/supabase'
import { embedPost } from '../lib/embed-post'

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || ''

// ---------------------------------------------------------------------------
// PostEstablishmentPage — search for a venue, then fill out the post form
// ---------------------------------------------------------------------------
export function PostEstablishmentPage() {
  const navigate = useNavigate()

  // Store
  const locationName = usePostCreationStore((s) => s.locationName)
  const setLocationName = usePostCreationStore((s) => s.setLocationName)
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

  // Local state
  const [selectedVenue, setSelectedVenue] = useState<GeocodedPlace | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GeocodedPlace[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Reset form on unmount
  useEffect(() => {
    return () => { resetForm() }
  }, [resetForm])

  // Auto-focus search input
  useEffect(() => {
    if (!selectedVenue) {
      // Small delay to let animation settle
      const t = setTimeout(() => inputRef.current?.focus(), 100)
      return () => clearTimeout(t)
    }
  }, [selectedVenue])

  // Debounced search
  /* eslint-disable react-hooks/set-state-in-effect -- clearing state when query empties */
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!query.trim()) {
      setResults([])
      setHasSearched(false)
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    debounceRef.current = setTimeout(async () => {
      const places = await searchPlaces(query)
      setResults(places)
      setHasSearched(true)
      setIsSearching(false)
    }, 300)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [query])
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleSelectVenue = useCallback(
    (place: GeocodedPlace) => {
      setSelectedVenue(place)
      setLocationName(place.name)
      setDroppedPin({ lat: place.lat, lng: place.lng })
    },
    [setLocationName, setDroppedPin],
  )

  const handleBackToSearch = useCallback(() => {
    setSelectedVenue(null)
    setLocationName('')
    setDroppedPin(null)
  }, [setLocationName, setDroppedPin])

  const charLimit = 500
  const [isPublishing, setIsPublishing] = useState(false)
  const user = useAuthStore((s) => s.user)

  const canPublish =
    selectedVenue && locationName.trim().length > 0 && content.trim().length > 0 && !isPublishing

  const handlePublish = useCallback(async () => {
    if (!canPublish || !user || !selectedVenue) return

    setIsPublishing(true)

    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: newPost, error } = await (supabase
        .from('posts')
        .insert({
          author_id: user.id,
          content: content.trim(),
          seeking: seeking,
          location_name: locationName.trim(),
          location_point: `POINT(${selectedVenue.lng} ${selectedVenue.lat})`,
          post_type: 'establishment',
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
  }, [canPublish, user, selectedVenue, content, seeking, locationName, verificationQuestion, verificationAnswer, resetForm, navigate])

  // Static map image URL
  const staticMapUrl = selectedVenue
    ? `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/pin-s+2f4f4f(${selectedVenue.lng},${selectedVenue.lat})/${selectedVenue.lng},${selectedVenue.lat},15,0/400x200@2x?access_token=${MAPBOX_TOKEN}`
    : ''

  // ---- Search phase ----
  if (!selectedVenue) {
    return (
      <div className="flex flex-col h-full bg-warm-50">
        <Header title="Search Establishment" onBack={() => navigate('/post')} />

        <div className="px-5 pt-5 pb-3">
          <div className="relative">
            <svg
              width="18"
              height="18"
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
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for a restaurant, bar, shop..."
              className="w-full rounded-xl border border-warm-200 bg-white pl-11 pr-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
            />
            {isSearching && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                <div className="w-4 h-4 border-2 border-warm-300 border-t-teal rounded-full animate-spin" />
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          <AnimatePresence mode="wait">
            {/* Results */}
            {results.length > 0 && (
              <motion.ul
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-1"
              >
                {results.map((place, i) => (
                  <motion.li
                    key={`${place.lat}-${place.lng}-${i}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <button
                      onClick={() => handleSelectVenue(place)}
                      className="w-full text-left px-4 py-3.5 rounded-xl hover:bg-white active:bg-white transition-colors"
                    >
                      <p className="text-[15px] font-medium text-warm-900">{place.name}</p>
                      <p className="text-sm text-warm-500 mt-0.5">{place.fullAddress}</p>
                      {place.category && (
                        <span className="inline-block text-[11px] text-warm-400 bg-warm-100 px-2 py-0.5 rounded mt-1">
                          {place.category}
                        </span>
                      )}
                    </button>
                  </motion.li>
                ))}
              </motion.ul>
            )}

            {/* No results */}
            {hasSearched && results.length === 0 && !isSearching && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-12"
              >
                <p className="text-warm-500 text-[15px]">No places found in NYC</p>
                <p className="text-warm-400 text-sm mt-2">
                  Try a different search, or{' '}
                  <button
                    onClick={() => navigate('/post/pin')}
                    className="text-teal underline underline-offset-2"
                  >
                    pin it on the map
                  </button>
                </p>
              </motion.div>
            )}

            {/* Initial empty state */}
            {!hasSearched && !isSearching && results.length === 0 && query.length === 0 && (
              <motion.div
                key="prompt"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-12"
              >
                <p className="text-warm-400 text-sm">
                  Search for a restaurant, bar, cafe, or any venue in NYC
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    )
  }

  // ---- Form phase (venue selected) ----
  return (
    <div className="flex flex-col h-full bg-warm-50">
      <Header title="Create Post" onBack={handleBackToSearch} />

      <div className="flex-1 overflow-y-auto">
        {/* Static map preview */}
        <div className="relative">
          <img
            src={staticMapUrl}
            alt={`Map showing ${selectedVenue.name}`}
            className="w-full h-[200px] object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        </div>

        <div className="px-6 pt-6 pb-8 space-y-6">
          {/* Location name (editable, pre-filled) */}
          <div>
            <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">
              Location
            </label>
            <input
              type="text"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              className="w-full rounded-xl border border-warm-200 bg-warm-50 px-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
            />
            {selectedVenue.fullAddress && (
              <p className="text-xs text-warm-400 mt-1.5 px-1">{selectedVenue.fullAddress}</p>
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
        </div>
      </div>
    </div>
  )
}
