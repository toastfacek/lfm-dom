import { useRef, useCallback, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '../ui/Button'
import type { Post, ShareResult } from '../../lib/types'

const SWIPE_THRESHOLD = 50
const SWIPE_VELOCITY = 0.3

interface MapPostCardProps {
  post: Post
  currentIndex: number
  totalPosts: number
  onPrev: () => void
  onNext: () => void
  onClose: () => void
  onShare: (post: Post) => Promise<ShareResult>
  onWasThisYou: () => void
  /** Enable swipe left/right to navigate between posts (mobile) */
  swipeable?: boolean
}

const springConfig = { type: 'spring' as const, damping: 26, stiffness: 300 }

export function MapPostCard({
  post,
  currentIndex,
  totalPosts,
  onPrev,
  onNext,
  onClose,
  onShare,
  onWasThisYou,
  swipeable = false,
}: MapPostCardProps) {
  const touchStart = useRef<{ x: number; t: number } | null>(null)
  const resetShareLabelTimerRef = useRef<number | null>(null)
  const [shareState, setShareState] = useState<{ postId: string; label: string } | null>(null)

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!swipeable) return
      const touch = e.touches[0]
      touchStart.current = { x: touch.clientX, t: Date.now() }
    },
    [swipeable],
  )

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!swipeable || !touchStart.current) return
      const touch = e.changedTouches[0]
      const dx = touch.clientX - touchStart.current.x
      const dt = Date.now() - touchStart.current.t
      const velocity = dt > 0 ? Math.abs(dx) / dt : 0
      const shouldSwipe = Math.abs(dx) > SWIPE_THRESHOLD || velocity > SWIPE_VELOCITY
      touchStart.current = null
      if (shouldSwipe) {
        if (dx > 0) onPrev()
        else onNext()
      }
    },
    [swipeable, onPrev, onNext],
  )

  const setShareLabelTemporarily = useCallback((postId: string, label: string) => {
    setShareState({ postId, label })
    if (resetShareLabelTimerRef.current) {
      window.clearTimeout(resetShareLabelTimerRef.current)
    }
    resetShareLabelTimerRef.current = window.setTimeout(() => {
      setShareState(null)
      resetShareLabelTimerRef.current = null
    }, 2000)
  }, [])

  const handleShare = useCallback(async () => {
    const result = await onShare(post)
    if (result === 'copied') {
      setShareLabelTemporarily(post.id, 'Link copied')
      return
    }
    if (result === 'failed') {
      setShareLabelTemporarily(post.id, 'Share unavailable')
      return
    }
    setShareState(null)
  }, [onShare, post, setShareLabelTemporarily])

  useEffect(() => {
    return () => {
      if (resetShareLabelTimerRef.current) {
        window.clearTimeout(resetShareLabelTimerRef.current)
      }
    }
  }, [])

  const seekingLabel =
    post.seeking === 'female' ? 'a woman' : post.seeking === 'male' ? 'a man' : 'N/A'
  const tagColor =
    post.seeking === 'female'
      ? 'bg-pink/20 text-pink-dark'
      : post.seeking === 'male'
        ? 'bg-blue-pin/20 text-blue-600'
        : 'bg-yellow-pin/20 text-yellow-dark'
  const shareLabel = shareState?.postId === post.id ? shareState.label : 'Share'

  return (
    <motion.div
      className="absolute bottom-6 left-1/2 z-10 w-full max-w-[480px] -translate-x-1/2"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={springConfig}
      onClick={(e) => e.stopPropagation()}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="bg-white rounded-2xl shadow-warm-lg border border-warm-200 px-6 py-5 relative">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 p-1.5 text-warm-400 hover:text-warm-600 transition-colors rounded-lg hover:bg-warm-100"
          aria-label="Close post card"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        {/* Content — keyed on post.id for crossfade */}
        <AnimatePresence mode="wait">
          <motion.div
            key={post.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 pr-8">
              <h4 className="font-semibold text-warm-900 text-base leading-tight">
                {post.location}
              </h4>
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${tagColor}`}
              >
                Looking for {seekingLabel}
              </span>
            </div>

            {/* Content */}
            <p className="text-warm-700 text-[15px] leading-relaxed mt-3">
              {post.content}
            </p>

            {/* Meta */}
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-warm-400">
                <span>{post.date}</span>
                <span>&middot;</span>
                <span>Posted by {post.author}</span>
              </div>
              <button
                type="button"
                onClick={handleShare}
                className="px-3 py-1.5 rounded-lg border border-warm-200 text-xs font-medium text-warm-600 hover:text-teal hover:border-teal/50 hover:bg-warm-50 transition-colors"
                aria-label="Share post"
              >
                {shareLabel}
              </button>
            </div>

            {/* Was This You? */}
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={onWasThisYou}
              className="text-base shadow-warm-lg mt-4"
            >
              Was This You?
            </Button>
          </motion.div>
        </AnimatePresence>

        {/* Navigation footer */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-warm-100">
          <button
            onClick={onPrev}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-warm-500 hover:text-teal transition-colors rounded-lg hover:bg-warm-50"
            aria-label="Previous post"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Prev
          </button>

          <span className="text-xs text-warm-400" aria-live="polite">
            {currentIndex + 1} of {totalPosts}
          </span>

          <button
            onClick={onNext}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-warm-500 hover:text-teal transition-colors rounded-lg hover:bg-warm-50"
            aria-label="Next post"
          >
            Next
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      </div>
    </motion.div>
  )
}
