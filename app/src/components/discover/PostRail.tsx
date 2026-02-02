import { useState, useMemo, useEffect, useRef } from 'react'
import { FeedPostCard } from '../ui/FeedPostCard'
import { Button } from '../ui/Button'
import type { Post } from '../../lib/types'

interface PostRailProps {
  posts: Post[]
  selectedPost: Post | null
  onSelectPost: (post: Post) => void
  onFocusPost: (post: Post) => void
  onWasThisYou: () => void
}

export function PostRail({
  posts,
  selectedPost,
  onSelectPost,
  onFocusPost,
  onWasThisYou,
}: PostRailProps) {
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest')
  const scrollRef = useRef<HTMLDivElement>(null)

  const sortedPosts = useMemo(() => {
    if (sortBy === 'latest') return [...posts]
    return [...posts].reverse()
  }, [posts, sortBy])

  // IntersectionObserver: when a card enters the center "focus zone", call onFocusPost
  useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const postId = Number(
              (entry.target as HTMLElement).dataset.postId,
            )
            const post = posts.find((p) => p.id === postId)
            if (post) onFocusPost(post)
            break
          }
        }
      },
      {
        root: container,
        rootMargin: '-40% 0px -40% 0px',
        threshold: 0,
      },
    )

    const cards = container.querySelectorAll<HTMLElement>('[data-post-id]')
    cards.forEach((card) => observer.observe(card))

    return () => observer.disconnect()
  }, [sortedPosts, posts, onFocusPost])

  // Scroll selected post into view
  useEffect(() => {
    if (!selectedPost || !scrollRef.current) return
    const card = scrollRef.current.querySelector(
      `[data-post-id="${selectedPost.id}"]`,
    )
    card?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selectedPost])

  return (
    <div className="w-[420px] shrink-0 border-l border-warm-200 flex flex-col bg-[#fffcf8]">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-warm-200 shrink-0">
        <h3 className="font-brand font-semibold text-warm-900 text-[15px]">
          Feed{' '}
          <span className="text-warm-400 font-normal text-sm">({posts.length})</span>
        </h3>

        <div className="flex bg-warm-100 rounded-lg p-1">
          <button
            onClick={() => setSortBy('latest')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              sortBy === 'latest'
                ? 'bg-[#fffcf8] text-teal shadow-sm'
                : 'text-warm-500 hover:text-warm-700'
            }`}
          >
            Latest
          </button>
          <button
            onClick={() => setSortBy('popular')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              sortBy === 'popular'
                ? 'bg-[#fffcf8] text-teal shadow-sm'
                : 'text-warm-500 hover:text-warm-700'
            }`}
          >
            Popular
          </button>
        </div>
      </div>

      {/* Post list */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain">
        {sortedPosts.map((post) => (
          <FeedPostCard
            key={post.id}
            post={post}
            isSelected={selectedPost?.id === post.id}
            onSelect={onSelectPost}
          />
        ))}

        {sortedPosts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <p className="text-warm-500 text-sm">No posts match your filters</p>
          </div>
        )}
      </div>

      {/* Selected post detail */}
      {selectedPost && (
        <div className="border-t border-warm-200 px-5 py-5 shrink-0 space-y-4 max-h-[40%] overflow-y-auto">
          <PostRailDetail post={selectedPost} onWasThisYou={onWasThisYou} />
        </div>
      )}
    </div>
  )
}

function PostRailDetail({
  post,
  onWasThisYou,
}: {
  post: Post
  onWasThisYou: () => void
}) {
  const seekingLabel = post.seeking === 'female' ? 'a woman' : 'a man'
  const tagColor =
    post.seeking === 'female'
      ? 'bg-pink/20 text-pink-dark'
      : 'bg-blue-pin/20 text-blue-600'

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <h4 className="font-brand font-semibold text-warm-900 text-base leading-tight">
          {post.location}
        </h4>
        <span
          className={`px-3 py-1 rounded-full text-[11px] font-medium shrink-0 ${tagColor}`}
        >
          Looking for {seekingLabel}
        </span>
      </div>

      <p className="font-brand italic text-warm-700 text-[15px] leading-relaxed">
        &ldquo;{post.content}&rdquo;
      </p>

      <div className="flex items-center gap-2 text-xs text-warm-400">
        <span>{post.date}</span>
        <span>&middot;</span>
        <span>Posted by {post.author}</span>
      </div>

      <Button
        variant="primary"
        size="lg"
        fullWidth
        onClick={onWasThisYou}
        className="font-brand text-base shadow-warm-lg mt-1"
      >
        Was This You?
      </Button>
    </>
  )
}
