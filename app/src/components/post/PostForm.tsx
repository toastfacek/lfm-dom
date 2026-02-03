import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import { LocationField, type LocationSelection } from './LocationField'
import { usePostCreationStore } from '../../stores/postCreation'
import { useAuthStore } from '../../stores/auth'
import { supabase } from '../../lib/supabase'
import { embedPost } from '../../lib/embed-post'
import type { GeocodedPlace } from '../../lib/mapbox-geocoding'

// ---------------------------------------------------------------------------
// PostForm — shared form for the unified post creation flow
// ---------------------------------------------------------------------------

interface PostFormProps {
  geocodedAddress?: string
  geocodedPlace?: GeocodedPlace | null
  isGeocoding?: boolean
  onCancel: () => void
  onLocationChange: (lat: number, lng: number) => void
}

export function PostForm({ geocodedAddress, geocodedPlace, isGeocoding, onCancel, onLocationChange }: PostFormProps) {
  const navigate = useNavigate()
  const [isPublishing, setIsPublishing] = useState(false)

  // Store
  const droppedPin = usePostCreationStore((s) => s.droppedPin)
  const content = usePostCreationStore((s) => s.content)
  const setContent = usePostCreationStore((s) => s.setContent)
  const seeking = usePostCreationStore((s) => s.seeking)
  const setSeeking = usePostCreationStore((s) => s.setSeeking)
  const locationName = usePostCreationStore((s) => s.locationName)
  const setLocationName = usePostCreationStore((s) => s.setLocationName)
  const verificationQuestion = usePostCreationStore((s) => s.verificationQuestion)
  const setVerificationQuestion = usePostCreationStore((s) => s.setVerificationQuestion)
  const verificationAnswer = usePostCreationStore((s) => s.verificationAnswer)
  const setVerificationAnswer = usePostCreationStore((s) => s.setVerificationAnswer)
  const postType = usePostCreationStore((s) => s.postType)
  const setPostType = usePostCreationStore((s) => s.setPostType)
  const transitMeta = usePostCreationStore((s) => s.transitMeta)
  const setTransitMeta = usePostCreationStore((s) => s.setTransitMeta)
  const resetForm = usePostCreationStore((s) => s.resetForm)

  // Auth
  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)

  // Publish error state
  const [publishError, setPublishError] = useState<string | null>(null)

  const charLimit = 500
  const canPublish = droppedPin && content.trim().length > 0 && locationName.trim().length > 0 && !isPublishing

  const handleLocationSelect = useCallback((selection: LocationSelection) => {
    setLocationName(selection.name)
    onLocationChange(selection.lat, selection.lng)

    if (selection.type === 'transit' && selection.transitResult) {
      const t = selection.transitResult
      setPostType('transit')
      setTransitMeta({
        mode: t.mode,
        line: t.line,
        color: t.color,
        busNumber: t.busNumber,
        borough: t.borough,
      })
    } else {
      setPostType('location')
      setTransitMeta(null)
    }
  }, [setLocationName, setPostType, setTransitMeta, onLocationChange])

  const handlePublish = useCallback(async () => {
    if (!canPublish || !user || !droppedPin) return

    // If profile hasn't loaded yet, try fetching it once before giving up.
    // This covers race conditions where ensureProfile hasn't completed or
    // failed silently during initialize().
    let currentProfile = profile
    if (!currentProfile) {
      console.warn('[LFM Publish] profile is null — refreshing session and retrying')

      // Force token refresh — an expired JWT causes all Supabase queries to 401
      const { error: refreshError } = await supabase.auth.refreshSession()
      if (refreshError) {
        console.error('[LFM Publish] session refresh failed:', refreshError.message)
      }

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()

      if (error) {
        console.error('[LFM Publish] inline profile fetch failed:', error.message, error.code)
      }

      if (data) {
        // Update the store so future publishes don't need this fallback
        useAuthStore.setState({ profile: data })
        currentProfile = data
      } else {
        console.error('[LFM Publish] no user row exists for', user.id, '— ensureProfile likely failed')
        setPublishError('Your profile could not be loaded. Try signing out and back in.')
        return
      }
    }

    setIsPublishing(true)
    setPublishError(null)

    try {
      // Build the insert payload
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const payload: Record<string, any> = {
        author_id: user.id,
        content: content.trim(),
        seeking,
        location_name: locationName.trim(),
        location_point: `POINT(${droppedPin.lng} ${droppedPin.lat})`,
        post_type: postType,
        verification_question: verificationQuestion.trim() || null,
        verification_answer_hash: verificationAnswer.trim() || null,
      }

      // Add transit metadata if applicable
      if (postType === 'transit' && transitMeta) {
        payload.transit_mode = transitMeta.mode
        if (transitMeta.line) payload.transit_line = transitMeta.line
        if (transitMeta.color) payload.transit_color = transitMeta.color
        if (transitMeta.busNumber) payload.bus_number = transitMeta.busNumber
        if (transitMeta.borough) payload.borough = transitMeta.borough
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: newPost, error } = await (supabase
        .from('posts')
        .insert(payload as any)
        .select('id')
        .single() as unknown as Promise<{ data: { id: string } | null; error: any }>)

      if (error) throw error

      // Fire-and-forget: generate embedding for search
      if (newPost?.id) {
        embedPost(newPost.id, content.trim())
      }

      resetForm()
      navigate('/discover')
    } catch (error: unknown) {
      console.error('Publish error:', error)

      // Map Supabase/network errors to user-friendly messages
      const supaError = error as { code?: string; message?: string }
      if (supaError.code === '23503') {
        setPublishError('Your profile is still loading. Please wait a moment and try again.')
      } else if (supaError.code === '23514') {
        setPublishError('Invalid selection. Please update your choices and try again.')
      } else if (supaError.code === '42501') {
        setPublishError('Session expired. Please sign in again.')
      } else if (supaError.message?.includes('fetch') || supaError.message?.includes('network') || supaError.message?.includes('Failed to fetch')) {
        setPublishError('Network error. Check your connection and try again.')
      } else {
        setPublishError('Failed to publish. Please try again.')
      }
    } finally {
      setIsPublishing(false)
    }
  }, [canPublish, user, profile, droppedPin, content, seeking, locationName, postType, transitMeta, verificationQuestion, verificationAnswer, resetForm, navigate])

  return (
    <div className="space-y-6">
      {/* Header + cancel */}
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-warm-700">New Post</span>
        <button
          onClick={onCancel}
          className="p-1.5 -mr-1.5 text-warm-400 hover:text-warm-600 transition-colors rounded-lg hover:bg-warm-100"
          aria-label="Cancel"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      {/* Directional heading — shown until a location is set */}
      {!droppedPin && (
        <p className="text-sm text-warm-500 -mt-2">
          Tap the map or search location
        </p>
      )}

      {/* Location field with search */}
      <LocationField
        value={locationName}
        isGeocoding={isGeocoding}
        fullAddress={geocodedAddress}
        geocodedPlace={geocodedPlace}
        onSelect={handleLocationSelect}
      />

      {/* Seeking toggle */}
      <div>
        <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-3">
          Looking for
        </label>
        <div className="flex gap-3">
          <button
            onClick={() => { setSeeking('female'); setPublishError(null) }}
            className={`flex-1 py-3.5 rounded-xl text-base font-semibold transition-colors ${
              seeking === 'female'
                ? 'bg-pink text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            A woman
          </button>
          <button
            onClick={() => { setSeeking('male'); setPublishError(null) }}
            className={`flex-1 py-3.5 rounded-xl text-base font-semibold transition-colors ${
              seeking === 'male'
                ? 'bg-blue-pin text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            A man
          </button>
          <button
            onClick={() => { setSeeking('na'); setPublishError(null) }}
            className={`flex-1 py-3.5 rounded-xl text-base font-semibold transition-colors ${
              seeking === 'na'
                ? 'bg-yellow-pin text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            Open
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
            if (e.target.value.length <= charLimit) {
              setContent(e.target.value)
              setPublishError(null)
            }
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

      {/* Publish error */}
      {publishError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {publishError}
        </div>
      )}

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
  )
}
