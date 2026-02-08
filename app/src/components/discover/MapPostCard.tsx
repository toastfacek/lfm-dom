import { useRef, useCallback, useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '../ui/Button'
import { useAuthStore } from '../../stores/auth'
import { supabase } from '../../lib/supabase'
import type { Database, InsertTables } from '../../lib/database.types'
import type { Post, ShareResult } from '../../lib/types'

const SWIPE_THRESHOLD = 50
const SWIPE_VELOCITY = 0.3
const springConfig = { type: 'spring' as const, damping: 26, stiffness: 300 }

type CommentRow = Database['public']['Views']['public_post_comments']['Row']

interface CommentMedia {
  id: string
  mediaType: 'image'
  publicUrl: string
}

interface CommentNode {
  id: string
  parentCommentId: string | null
  authorUsername: string
  body: string
  linkUrl: string | null
  createdAt: string
  media: CommentMedia[]
  children: CommentNode[]
}

interface MapPostCardProps {
  post: Post
  currentIndex: number
  totalPosts: number
  onPrev: () => void
  onNext: () => void
  onClose: () => void
  onShare: (post: Post) => Promise<ShareResult>
  onWasThisYou: () => void
  swipeable?: boolean
}

function isHttpUrl(value: string): boolean {
  return /^https?:\/\/.+/i.test(value)
}

function formatCommentTime(createdAt: string): string {
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function parseCommentMedia(media: unknown): CommentMedia[] {
  if (!Array.isArray(media)) return []
  return media
    .map((entry): CommentMedia | null => {
      if (!entry || typeof entry !== 'object') return null
      const candidate = entry as Record<string, unknown>
      const id = typeof candidate.id === 'string' ? candidate.id : ''
      const mediaType = candidate.media_type
      const publicUrl = typeof candidate.public_url === 'string' ? candidate.public_url : ''

      if (!id || mediaType !== 'image' || !publicUrl) return null
      return {
        id,
        mediaType: 'image',
        publicUrl,
      }
    })
    .filter((item): item is CommentMedia => item !== null)
}

function buildCommentTree(rows: CommentRow[]): CommentNode[] {
  const nodeMap = new Map<string, CommentNode>()
  const roots: CommentNode[] = []

  rows.forEach((row) => {
    nodeMap.set(row.id, {
      id: row.id,
      parentCommentId: row.parent_comment_id,
      authorUsername: row.author_username,
      body: row.body,
      linkUrl: row.link_url,
      createdAt: row.created_at,
      media: parseCommentMedia(row.media),
      children: [],
    })
  })

  rows.forEach((row) => {
    const node = nodeMap.get(row.id)
    if (!node) return

    if (row.parent_comment_id) {
      const parent = nodeMap.get(row.parent_comment_id)
      if (parent) {
        parent.children.push(node)
        return
      }
    }

    roots.push(node)
  })

  return roots
}

function countTreeComments(nodes: CommentNode[]): number {
  return nodes.reduce((count, node) => count + 1 + countTreeComments(node.children), 0)
}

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
  const user = useAuthStore((s) => s.user)
  const isAuthLoading = useAuthStore((s) => s.isLoading)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)

  const touchStart = useRef<{ x: number; t: number } | null>(null)
  const resetShareLabelTimerRef = useRef<number | null>(null)

  const [shareState, setShareState] = useState<{ postId: string; label: string } | null>(null)
  const [thread, setThread] = useState<CommentNode[]>([])
  const [isLoadingThread, setIsLoadingThread] = useState(false)
  const [threadError, setThreadError] = useState<string | null>(null)
  const [commentBody, setCommentBody] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [replyTo, setReplyTo] = useState<{ id: string; authorUsername: string } | null>(null)
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)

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

  const fetchThread = useCallback(async () => {
    setIsLoadingThread(true)
    try {
      const { data, error } = await supabase
        .from('public_post_comments')
        .select('*')
        .eq('post_id', post.id)
        .order('created_at', { ascending: true })

      if (error) throw error
      const rows = (data ?? []) as CommentRow[]
      setThread(buildCommentTree(rows))
      setThreadError(null)
    } catch (error) {
      console.error('Fetch post thread error:', error)
      setThreadError('Failed to load thread.')
    } finally {
      setIsLoadingThread(false)
    }
  }, [post.id])

  useEffect(() => {
    void fetchThread()
    setCommentBody('')
    setLinkUrl('')
    setImageUrl('')
    setReplyTo(null)
  }, [fetchThread, post.id])

  useEffect(() => {
    const channel = supabase
      .channel(`post-comments:${post.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'post_comments',
          filter: `post_id=eq.${post.id}`,
        },
        () => {
          void fetchThread()
        },
      )
      .subscribe()

    return () => {
      channel.unsubscribe()
    }
  }, [post.id, fetchThread])

  const commentCount = useMemo(() => countTreeComments(thread), [thread])

  const handleReplyIntent = useCallback((commentId: string, authorUsername: string) => {
    if (!user && !isAuthLoading) {
      openAuthSheet({ type: 'createPost' })
      return
    }
    setReplyTo({ id: commentId, authorUsername })
  }, [user, isAuthLoading, openAuthSheet])

  const handleSubmitComment = useCallback(async () => {
    const trimmedBody = commentBody.trim()
    const trimmedLink = linkUrl.trim()
    const trimmedImage = imageUrl.trim()

    if (!user && !isAuthLoading) {
      openAuthSheet({ type: 'createPost' })
      return
    }
    if (!user) return
    if (trimmedBody.length === 0) {
      setThreadError('Add some text before posting a comment.')
      return
    }
    if (trimmedLink.length > 0 && !isHttpUrl(trimmedLink)) {
      setThreadError('Links must start with http:// or https://.')
      return
    }
    if (trimmedImage.length > 0 && !isHttpUrl(trimmedImage)) {
      setThreadError('Image URL must start with http:// or https://.')
      return
    }

    setIsSubmittingComment(true)
    setThreadError(null)
    try {
      const payload: InsertTables<'post_comments'> = {
        post_id: post.id,
        author_id: user.id,
        parent_comment_id: replyTo?.id ?? null,
        body: trimmedBody,
        link_url: trimmedLink || null,
      }

      const { data: newComment, error: insertError } = await supabase
        .from('post_comments')
        .insert(payload)
        .select('id')
        .single()

      if (insertError) throw insertError

      if (trimmedImage && newComment?.id) {
        const mediaPayload: InsertTables<'post_comment_media'> = {
          comment_id: newComment.id,
          media_type: 'image',
          public_url: trimmedImage,
        }
        const { error: mediaError } = await supabase
          .from('post_comment_media')
          .insert(mediaPayload)
        if (mediaError) throw mediaError
      }

      setCommentBody('')
      setLinkUrl('')
      setImageUrl('')
      setReplyTo(null)
      await fetchThread()
    } catch (error) {
      console.error('Submit comment error:', error)
      setThreadError('Could not post your comment. Please try again.')
    } finally {
      setIsSubmittingComment(false)
    }
  }, [commentBody, linkUrl, imageUrl, user, isAuthLoading, openAuthSheet, post.id, replyTo, fetchThread])

  const seekingLabel =
    post.seeking === 'female' ? 'a woman' : post.seeking === 'male' ? 'a man' : 'N/A'
  const tagColor =
    post.seeking === 'female'
      ? 'bg-pink/20 text-pink-dark'
      : post.seeking === 'male'
        ? 'bg-blue-pin/20 text-blue-600'
        : 'bg-yellow-pin/20 text-yellow-dark'
  const shareLabel = shareState?.postId === post.id ? shareState.label : 'Share'

  const renderThreadNode = (comment: CommentNode, depth = 0) => {
    const isNested = depth > 0
    return (
      <div
        key={comment.id}
        className={`${isNested ? 'ml-4 pl-3 border-l border-warm-200' : ''} space-y-2`}
      >
        <div className="flex items-center gap-2 text-xs text-warm-500">
          <span className="font-semibold text-warm-700">@{comment.authorUsername}</span>
          <span>&middot;</span>
          <span>{formatCommentTime(comment.createdAt)}</span>
        </div>

        <p className="text-sm text-warm-800 whitespace-pre-wrap break-words">
          {comment.body}
        </p>

        {comment.linkUrl && (
          <a
            href={comment.linkUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex max-w-full text-sm text-teal hover:text-teal-light break-all underline"
          >
            {comment.linkUrl}
          </a>
        )}

        {comment.media.length > 0 && (
          <div className="grid grid-cols-1 gap-2">
            {comment.media.map((asset) => (
              <img
                key={asset.id}
                src={asset.publicUrl}
                alt="Comment attachment"
                loading="lazy"
                className="w-full max-h-56 object-cover rounded-xl border border-warm-200 bg-warm-100"
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => handleReplyIntent(comment.id, comment.authorUsername)}
          className="text-xs font-medium text-teal hover:text-teal-light transition-colors"
        >
          Reply
        </button>

        {comment.children.length > 0 && (
          <div className="pt-1 space-y-3">
            {comment.children.map((child) => renderThreadNode(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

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

        <AnimatePresence mode="wait">
          <motion.div
            key={post.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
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

            <p className="text-warm-700 text-[15px] leading-relaxed mt-3">
              {post.content}
            </p>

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

            <div className="mt-4 pt-4 border-t border-warm-100">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-warm-900">Thread</p>
                <span className="text-xs text-warm-500">
                  {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
                </span>
              </div>

              <div className="mt-3 max-h-56 overflow-y-auto space-y-3 pr-1">
                {isLoadingThread && (
                  <p className="text-xs text-warm-500">Loading thread...</p>
                )}
                {!isLoadingThread && thread.length === 0 && (
                  <p className="text-xs text-warm-500">No comments yet. Be the first to add context.</p>
                )}
                {!isLoadingThread && thread.map((comment) => renderThreadNode(comment))}
              </div>

              <div className="mt-3 rounded-xl border border-warm-200 bg-warm-50 p-3 space-y-2">
                {replyTo && (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-2 border border-warm-200">
                    <span className="text-xs text-warm-600">
                      Replying to @{replyTo.authorUsername}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyTo(null)}
                      className="text-xs text-teal hover:text-teal-light transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                )}

                <textarea
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder={user ? 'Add your comment...' : 'Sign in to comment...'}
                  rows={2}
                  className="w-full rounded-lg border border-warm-200 bg-white px-3 py-2 text-sm text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/20"
                />
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="Optional link (https://...)"
                  className="w-full rounded-lg border border-warm-200 bg-white px-3 py-2 text-sm text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/20"
                />
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Optional image URL (https://...)"
                  className="w-full rounded-lg border border-warm-200 bg-white px-3 py-2 text-sm text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/20"
                />
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={handleSubmitComment}
                    disabled={isSubmittingComment}
                    className="px-3 py-1.5 rounded-lg bg-teal text-white text-xs font-semibold hover:bg-teal-light disabled:opacity-60 transition-colors"
                  >
                    {isSubmittingComment ? 'Posting...' : 'Post comment'}
                  </button>
                </div>
              </div>
            </div>

            {threadError && (
              <p className="text-xs text-red-600 mt-2">{threadError}</p>
            )}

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
