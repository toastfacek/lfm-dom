import { forwardRef } from 'react'
import type { Post } from '../../lib/types'

interface FeedPostCardProps {
  post: Post
  isSelected: boolean
  onSelect: (post: Post) => void
}

export const FeedPostCard = forwardRef<HTMLButtonElement, FeedPostCardProps>(
  function FeedPostCard({ post, isSelected, onSelect }, ref) {
    const seekingLabel = post.seeking === 'female' ? 'W' : 'M'
    const tagColor =
      post.seeking === 'female'
        ? 'bg-pink/20 text-pink-dark'
        : 'bg-blue-pin/20 text-blue-600'

    return (
      <button
        ref={ref}
        data-post-id={post.id}
        onClick={() => onSelect(post)}
        className={`w-full text-left px-5 py-4 border-b border-warm-100 transition-colors hover:bg-warm-50/50 ${
          isSelected
            ? 'bg-pink-50 border-l-[3px] border-l-pink'
            : 'border-l-[3px] border-l-transparent'
        }`}
      >
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-xs text-warm-400">{post.date}</span>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${tagColor}`}
          >
            {seekingLabel}
          </span>
        </div>

        <p className="text-sm font-semibold text-warm-800 truncate">
          {post.location}
        </p>

        <p className="font-brand italic text-warm-500 text-[13px] leading-snug mt-1.5 line-clamp-2">
          &ldquo;{post.content}&rdquo;
        </p>
      </button>
    )
  },
)
