import { forwardRef } from 'react'
import type { Post } from '../../lib/types'

interface FeedPostCardProps {
  post: Post
  isSelected: boolean
  onSelect: (post: Post) => void
}

export const FeedPostCard = forwardRef<HTMLButtonElement, FeedPostCardProps>(
  function FeedPostCard({ post, isSelected, onSelect }, ref) {
    const seekingLabel = post.seeking === 'female' ? 'Woman' : post.seeking === 'male' ? 'Man' : 'N/A'
    const tagColor =
      post.seeking === 'female'
        ? 'bg-pink/15 text-pink-dark border border-pink/20'
        : post.seeking === 'male'
          ? 'bg-blue-pin/15 text-blue-600 border border-blue-pin/20'
          : 'bg-yellow-pin/15 text-yellow-dark border border-yellow-pin/20'

    return (
      <button
        ref={ref}
        data-post-id={post.id}
        onClick={() => onSelect(post)}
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
      </button>
    )
  },
)
