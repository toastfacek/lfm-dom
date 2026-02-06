import { forwardRef, useCallback, useEffect, useRef, useState } from 'react'
import type { Post, ShareResult } from '../../lib/types'

interface FeedPostCardProps {
  post: Post
  isSelected: boolean
  onSelect: (post: Post) => void
  onShare?: (post: Post) => Promise<ShareResult>
}

export const FeedPostCard = forwardRef<HTMLDivElement, FeedPostCardProps>(
  function FeedPostCard({ post, isSelected, onSelect, onShare }, ref) {
    const resetShareLabelTimerRef = useRef<number | null>(null)
    const [shareState, setShareState] = useState<{ postId: string; label: string } | null>(null)

    const seekingLabel = post.seeking === 'female' ? 'Woman' : post.seeking === 'male' ? 'Man' : 'N/A'
    const tagColor =
      post.seeking === 'female'
        ? 'bg-pink/15 text-pink-dark border border-pink/20'
        : post.seeking === 'male'
          ? 'bg-blue-pin/15 text-blue-600 border border-blue-pin/20'
          : 'bg-yellow-pin/15 text-yellow-dark border border-yellow-pin/20'
    const shareLabel = shareState?.postId === post.id ? shareState.label : 'Share'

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

    const handleCardKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onSelect(post)
      }
    }, [onSelect, post])

    const handleShare = useCallback(async (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation()
      if (!onShare) return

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

    return (
      <div
        ref={ref}
        data-post-id={post.id}
        role="button"
        tabIndex={0}
        aria-pressed={isSelected}
        onClick={() => onSelect(post)}
        onKeyDown={handleCardKeyDown}
        className={`w-full text-left px-5 py-5 rounded-2xl border transition-all ${
          isSelected
            ? 'bg-pink-50 border-pink/30 ring-1 ring-pink/20 shadow-sm'
            : 'bg-white border-warm-200/80 hover:border-warm-300 hover:shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-warm-400">{post.date}</span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${tagColor}`}
          >
            {seekingLabel}
          </span>
        </div>

        <p className="text-[15px] font-semibold text-warm-800 leading-snug">
          {post.location}
        </p>

        <p className="text-warm-600 text-sm leading-snug mt-2 line-clamp-2">
          {post.content}
        </p>

        {onShare && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={handleShare}
              className="px-3 py-1.5 rounded-lg border border-warm-200 text-xs font-medium text-warm-600 hover:text-teal hover:border-teal/50 hover:bg-warm-50 transition-colors"
              aria-label="Share post"
            >
              {shareLabel}
            </button>
          </div>
        )}
      </div>
    )
  },
)
