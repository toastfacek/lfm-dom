import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/Button'
import { LocationField, type LocationSelection } from './LocationField'
import { usePostCreationStore } from '../../stores/postCreation'
import { useAuthStore } from '../../stores/auth'
import { supabase } from '../../lib/supabase'
import { embedPost } from '../../lib/embed-post'
import type { InsertTables, Tables } from '../../lib/database.types'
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
  const pseudonym = usePostCreationStore((s) => s.pseudonym)
  const setPseudonym = usePostCreationStore((s) => s.setPseudonym)
  const seeking = usePostCreationStore((s) => s.seeking)
  const setSeeking = usePostCreationStore((s) => s.setSeeking)
  const locationName = usePostCreationStore((s) => s.locationName)
  const setLocationName = usePostCreationStore((s) => s.setLocationName)
  const verificationQuestion = usePostCreationStore((s) => s.verificationQuestion)
  const setVerificationQuestion = usePostCreationStore((s) => s.setVerificationQuestion)
  const postType = usePostCreationStore((s) => s.postType)
  const setPostType = usePostCreationStore((s) => s.setPostType)
  const transitMeta = usePostCreationStore((s) => s.transitMeta)
  const setTransitMeta = usePostCreationStore((s) => s.setTransitMeta)
  const resetForm = usePostCreationStore((s) => s.resetForm)

  // Auth
  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)

  // Publish error state
  const [publishError, setPublishError] = useState<string | null>(null)

  const charLimit = 500
  const pseudonymCharLimit = 80
  const effectiveLocationName = (
    locationName.trim()
    || geocodedPlace?.name?.trim()
    || geocodedAddress?.trim()
    || (droppedPin ? `${droppedPin.lat.toFixed(5)}, ${droppedPin.lng.toFixed(5)}` : '')
  )
  const hasPublishFields = !!droppedPin && content.trim().length > 0 && effectiveLocationName.length > 0
  const canPublish = hasPublishFields && !isPublishing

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
    if (!canPublish || !droppedPin) return
    if (!user) {
      openAuthSheet({ type: 'createPost' })
      return
    }

    console.log('[LFM Publish] start', {
      hasProfile: !!profile,
      hasUser: !!user,
      seeking,
      postType,
    })

    setIsPublishing(true)
    setPublishError(null)

    try {
      let currentProfile: Tables<'users'> | null = profile

      // Profile should exist before publishing. If it does not, recover inline
      // so the user is not permanently blocked by initialization races.
      if (!currentProfile) {
        console.warn('[LFM Publish] profile is null — retrying via store')
        await useAuthStore.getState().retryProfile()
        currentProfile = useAuthStore.getState().profile
      }

      if (!currentProfile) {
        console.warn('[LFM Publish] retryProfile did not hydrate profile — attempting direct recovery')

        const { data: existingProfile, error: existingError } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .maybeSingle()
          .overrideTypes<Tables<'users'>, { merge: false }>()

        if (existingError) {
          console.error('[LFM Publish] direct profile fetch failed:', existingError.message, existingError.code)
        }

        if (existingProfile) {
          currentProfile = existingProfile
        } else {
          const { error: upsertError } = await supabase
            .from('users')
            .upsert({ id: user.id, is_anonymous: false }, { onConflict: 'id' })

          if (upsertError) {
            console.error('[LFM Publish] profile upsert failed:', upsertError.message, upsertError.code)
          }

          const { data: recoveredProfile, error: recoveredError } = await supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .maybeSingle()
            .overrideTypes<Tables<'users'>, { merge: false }>()

          if (recoveredError) {
            console.error('[LFM Publish] profile fetch after upsert failed:', recoveredError.message, recoveredError.code)
          }

          currentProfile = recoveredProfile
        }

        if (currentProfile) {
          useAuthStore.setState((state) => {
            state.profile = currentProfile
          })
        } else {
          setPublishError('Your profile could not be loaded. Try signing out and back in.')
          return
        }
      }

      // Build the insert payload
      const trimmedContent = content.trim()
      const trimmedPseudonym = pseudonym.trim()

      const payload: InsertTables<'posts'> = {
        author_id: user.id,
        content: trimmedContent,
        pseudonym: trimmedPseudonym || null,
        seeking,
        location_name: effectiveLocationName,
        location_point: `POINT(${droppedPin.lng} ${droppedPin.lat})`,
        post_type: postType,
        verification_question: verificationQuestion.trim() || null,
      }

      // Add transit metadata if applicable
      if (postType === 'transit' && transitMeta) {
        payload.transit_mode = transitMeta.mode
        if (transitMeta.line) payload.transit_line = transitMeta.line
        if (transitMeta.color) payload.transit_color = transitMeta.color
        if (transitMeta.busNumber) payload.bus_number = transitMeta.busNumber
        if (transitMeta.borough) payload.borough = transitMeta.borough
      }

      const { data: newPost, error } = await supabase
        .from('posts')
        .insert(payload)
        .select('id')
        .single()

      if (error) throw error

      // Fire-and-forget: generate embedding for search
      if (newPost?.id) {
        const transitDescriptor = postType === 'transit' && transitMeta
          ? [transitMeta.mode, transitMeta.line, transitMeta.busNumber, transitMeta.borough]
              .filter(Boolean)
              .join(' ')
          : ''
        const embeddingText = [
          effectiveLocationName,
          transitDescriptor,
          trimmedPseudonym,
          trimmedContent,
        ]
          .filter((part) => typeof part === 'string' && part.trim().length > 0)
          .join('\n\n')
        void embedPost(newPost.id, embeddingText)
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
  }, [canPublish, user, profile, droppedPin, content, pseudonym, seeking, effectiveLocationName, postType, transitMeta, verificationQuestion, resetForm, navigate, openAuthSheet])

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
          Seeking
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
            Woman
          </button>
          <button
            onClick={() => { setSeeking('male'); setPublishError(null) }}
            className={`flex-1 py-3.5 rounded-xl text-base font-semibold transition-colors ${
              seeking === 'male'
                ? 'bg-blue-pin text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            Man
          </button>
          <button
            onClick={() => { setSeeking('na'); setPublishError(null) }}
            className={`flex-1 py-3.5 rounded-xl text-base font-semibold transition-colors ${
              seeking === 'na'
                ? 'bg-yellow-pin text-white'
                : 'bg-warm-100 text-warm-600'
            }`}
          >
            Any
          </button>
        </div>
      </div>

      {/* Pseudonym */}
      <div>
        <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-1.5">
          Your Pseudonym (Optional)
        </label>
        <p className="text-xs text-warm-400 mb-3">
          Add a nickname or descriptor, not your real name.
        </p>
        <input
          type="text"
          value={pseudonym}
          onChange={(e) => {
            if (e.target.value.length <= pseudonymCharLimit) {
              setPseudonym(e.target.value)
              setPublishError(null)
            }
          }}
          placeholder="The guy in the red shirt"
          className="w-full rounded-xl border border-warm-200 bg-warm-50 px-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
        />
        <p className="text-right text-xs text-warm-400 mt-1">
          {pseudonym.length}/{pseudonymCharLimit}
        </p>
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
        <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-1.5">
          Prompt Question (Optional)
        </label>
        <p className="text-xs text-warm-400 mb-3">
          Ask something only the right person would know, or leave it blank for open-ended responses.
        </p>
        <input
          type="text"
          value={verificationQuestion}
          onChange={(e) => setVerificationQuestion(e.target.value)}
          placeholder="What color was my jacket?"
          className="w-full rounded-xl border border-warm-200 bg-warm-50 px-5 py-3.5 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
        />
      </div>

      {/* Publish error */}
      {publishError && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {publishError}
        </div>
      )}

      {hasPublishFields && !user && (
        <div className="rounded-xl bg-warm-50 border border-warm-200 px-4 py-3 text-sm text-warm-700">
          Sign in to publish your post.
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
