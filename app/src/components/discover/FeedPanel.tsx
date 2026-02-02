import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import { FeedPostCard } from '../ui/FeedPostCard'
import type { Post } from '../../lib/types'

interface FeedPanelProps {
  posts: Post[]
  selectedPost: Post | null
  onSelectPost: (post: Post) => void
  onClose: () => void
}

function useIsMobile(breakpoint = 640) {
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia(`(max-width: ${breakpoint - 1}px)`).matches,
  )

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`)
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [breakpoint])

  return isMobile
}

export function FeedPanel({
  posts,
  selectedPost,
  onSelectPost,
  onClose,
}: FeedPanelProps) {
  const [sortBy, setSortBy] = useState<'latest' | 'popular'>('latest')
  const isMobile = useIsMobile()

  const sortedPosts = useMemo(() => {
    if (sortBy === 'latest') {
      return [...posts]
    }
    return [...posts].reverse()
  }, [posts, sortBy])

  const motionProps = isMobile
    ? {
        className:
          'absolute bottom-0 left-0 right-0 z-30 flex flex-col bg-[#fffcf8] rounded-t-2xl shadow-warm-lg max-h-[60vh]',
        initial: { y: '100%' as const },
        animate: { y: 0 },
        exit: { y: '100%' as const },
      }
    : {
        className:
          'absolute top-0 right-0 bottom-0 w-[300px] z-30 flex flex-col bg-[#fffcf8] border-l border-warm-200 shadow-warm-lg',
        initial: { x: '100%' as const },
        animate: { x: 0 },
        exit: { x: '100%' as const },
      }

  return (
    <motion.div
      {...motionProps}
      transition={{ type: 'spring', damping: 30, stiffness: 300 }}
    >
      {/* Drag handle (mobile only) */}
      {isMobile && (
        <div className="flex justify-center pt-2 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-warm-300" />
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-warm-200 shrink-0">
        <h3 className="font-brand font-semibold text-warm-900 text-sm">
          Feed{' '}
          <span className="text-warm-400 font-normal">({posts.length})</span>
        </h3>

        <div className="flex items-center gap-2">
          {/* Sort toggle */}
          <div className="flex bg-warm-100 rounded-md p-0.5">
            <button
              onClick={() => setSortBy('latest')}
              className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors ${
                sortBy === 'latest'
                  ? 'bg-[#fffcf8] text-teal shadow-sm'
                  : 'text-warm-500'
              }`}
            >
              Latest
            </button>
            <button
              onClick={() => setSortBy('popular')}
              className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors ${
                sortBy === 'popular'
                  ? 'bg-[#fffcf8] text-teal shadow-sm'
                  : 'text-warm-500'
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
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {sortedPosts.map((post, index) => (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, x: isMobile ? 0 : 20, y: isMobile ? 10 : 0 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ delay: index * 0.02, duration: 0.15 }}
          >
            <FeedPostCard
              post={post}
              isSelected={selectedPost?.id === post.id}
              onSelect={onSelectPost}
            />
          </motion.div>
        ))}

        {sortedPosts.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <p className="text-warm-500 text-sm">No posts match your filters</p>
          </div>
        )}
      </div>
    </motion.div>
  )
}
