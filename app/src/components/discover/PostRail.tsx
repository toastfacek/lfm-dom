import { useState, useMemo, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FeedPostCard } from '../ui/FeedPostCard'
import { Button } from '../ui/Button'
import type { Post, ShareResult } from '../../lib/types'

interface PostRailProps {
  posts: Post[]
  selectedPost: Post | null
  onSelectPost: (post: Post) => void
  onFocusPost: (post: Post) => void
  onSharePost?: (post: Post) => Promise<ShareResult>
  onWasThisYou: () => void
  /** Controls mobile overlay visibility. */
  showOnMobile: boolean
  onClose: () => void
  /** When set, indicates an active search query for header display. */
  searchQuery?: string
}

export function PostRail({
  posts,
  selectedPost,
  onSelectPost,
  onFocusPost,
  onSharePost,
  onWasThisYou,
  showOnMobile,
  onClose,
  searchQuery,
}: PostRailProps) {
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest')
  const scrollRef = useRef<HTMLDivElement>(null)

  const sortedPosts = useMemo(() => {
    if (sortBy === 'latest') return [...posts]
    return [...posts].reverse()
  }, [posts, sortBy])

  // IntersectionObserver: scroll-to-focus on desktop only
  useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const postId = (entry.target as HTMLElement).dataset.postId
            if (!postId) continue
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
    <>
      {/* Mobile backdrop */}
      <AnimatePresence>
        {showOnMobile && (
          <motion.div
            className="fixed inset-0 z-20 bg-black/20"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Feed container — mobile overlay from bottom */}
      <div
        className={`
          fixed inset-x-0 bottom-0 z-30 flex flex-col bg-white rounded-t-3xl shadow-warm-lg max-h-[60vh]
          transition-transform duration-300 ease-out
          ${showOnMobile ? 'translate-y-0' : 'translate-y-full'}
        `}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-2 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-warm-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-warm-200 shrink-0">
          <h3 className="font-semibold text-warm-900 text-sm">
            {searchQuery ? (
              <>
                Results for &lsquo;{searchQuery}&rsquo;{' '}
                <span className="text-warm-400 font-normal text-[13px]">
                  ({posts.length})
                </span>
              </>
            ) : (
              <>
                Feed{' '}
                <span className="text-warm-400 font-normal text-[13px]">
                  ({posts.length})
                </span>
              </>
            )}
          </h3>

          <div className="flex items-center gap-2">
            {/* Sort toggle */}
            <div className="flex bg-warm-100 rounded-lg p-1">
              <button
                onClick={() => setSortBy('latest')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  sortBy === 'latest'
                    ? 'bg-white text-teal shadow-sm'
                    : 'text-warm-500 hover:text-warm-700'
                }`}
              >
                Latest
              </button>
              <button
                onClick={() => setSortBy('popular')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  sortBy === 'popular'
                    ? 'bg-white text-teal shadow-sm'
                    : 'text-warm-500 hover:text-warm-700'
                }`}
              >
                Popular
              </button>
            </div>

            {/* Close */}
            <button
              onClick={onClose}
              className="p-1 text-warm-400 active:text-warm-600"
              aria-label="Close feed"
            >
              <svg
                width="18"
                height="18"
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
          </div>
        </div>

        {/* Post list */}
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto overscroll-contain space-y-3 px-4 py-4"
        >
          {sortedPosts.map((post) => (
            <FeedPostCard
              key={post.id}
              post={post}
              isSelected={selectedPost?.id === post.id}
              onSelect={onSelectPost}
              onShare={onSharePost}
            />
          ))}

          {sortedPosts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
              <p className="text-warm-500 text-sm">
                {searchQuery
                  ? `No posts match '${searchQuery}'`
                  : 'No posts match your filters'}
              </p>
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
    </>
  )
}

function PostRailDetail({
  post,
  onWasThisYou,
}: {
  post: Post
  onWasThisYou: () => void
}) {
  const seekingLabel = post.seeking === 'female' ? 'a woman' : post.seeking === 'male' ? 'a man' : 'N/A'
  const tagColor =
    post.seeking === 'female'
      ? 'bg-pink/20 text-pink-dark'
      : post.seeking === 'male'
        ? 'bg-blue-pin/20 text-blue-600'
        : 'bg-yellow-pin/20 text-yellow-dark'

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <h4 className="font-semibold text-warm-900 text-base leading-tight">
          {post.location}
        </h4>
        <span
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${tagColor}`}
        >
          Looking for {seekingLabel}
        </span>
      </div>

      <p className="text-warm-700 text-[15px] leading-relaxed">
        {post.content}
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
        className="text-base shadow-warm-lg mt-1"
      >
        Was This You?
      </Button>
    </>
  )
}
