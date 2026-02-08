import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuthStore } from '../../stores/auth'
import { useConversationsStore } from '../../stores/conversations'

interface VerificationInboxProps {
  compact?: boolean
  onOpenConversation: (conversationId: string) => void
  onHasDataChange?: (hasData: boolean) => void
}

interface PostMeta {
  id: string
  location_name: string | null
  verification_question: string | null
}

interface IncomingAttemptItem {
  attemptId: string
  postId: string
  responderId: string
  responderName: string
  answer: string
  attemptedAt: string
  status: 'pending' | 'matched' | 'rejected'
  conversationId: string | null
}

interface IncomingGroup {
  postId: string
  locationName: string
  prompt: string
  attempts: IncomingAttemptItem[]
  latestAt: string
}

interface OutgoingResponseItem {
  attemptId: string
  postId: string
  locationName: string
  prompt: string
  answer: string
  attemptedAt: string
  status: 'pending' | 'matched' | 'rejected'
  conversationId: string | null
}

function formatRelativeTime(iso: string): string {
  const value = new Date(iso).getTime()
  if (!Number.isFinite(value)) return 'just now'

  const diffMs = Date.now() - value
  if (diffMs < 60_000) return 'just now'

  const diffMin = Math.floor(diffMs / 60_000)
  if (diffMin < 60) return `${diffMin}m ago`

  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`

  const diffDays = Math.floor(diffHr / 24)
  if (diffDays < 7) return `${diffDays}d ago`

  return new Date(iso).toLocaleDateString()
}

function normalizePrompt(question: string | null): string {
  const trimmed = question?.trim()
  return trimmed && trimmed.length > 0
    ? trimmed
    : 'No prompt was set. Review what responders shared and match manually.'
}

export function VerificationInbox({
  compact = false,
  onOpenConversation,
  onHasDataChange,
}: VerificationInboxProps) {
  const user = useAuthStore((s) => s.user)
  const fetchConversations = useConversationsStore((s) => s.fetchConversations)
  const [incomingGroups, setIncomingGroups] = useState<IncomingGroup[]>([])
  const [outgoingResponses, setOutgoingResponses] = useState<OutgoingResponseItem[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isMatchingAttemptId, setIsMatchingAttemptId] = useState<string | null>(null)

  const hasData = incomingGroups.length > 0 || outgoingResponses.length > 0

  useEffect(() => {
    onHasDataChange?.(isLoading || hasData)
  }, [hasData, isLoading, onHasDataChange])

  const fetchVerificationData = useCallback(async () => {
    if (!user) {
      setIncomingGroups([])
      setOutgoingResponses([])
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const { data: authoredPosts, error: authoredPostsError } = await supabase
        .from('posts')
        .select('id, location_name, verification_question')
        .eq('author_id', user.id)
        .order('created_at', { ascending: false })
        .limit(200)

      if (authoredPostsError) throw authoredPostsError

      const authoredPostMap = new Map<string, PostMeta>()
      for (const post of authoredPosts ?? []) {
        authoredPostMap.set(post.id, post)
      }

      const authoredPostIds = Array.from(authoredPostMap.keys())
      let incomingAttemptsRaw: Array<{
        id: string
        post_id: string
        user_id: string
        answer_given: string
        attempted_at: string
        status: 'pending' | 'matched' | 'rejected'
      }> = []
      const incomingConversationByKey = new Map<string, string>()

      if (authoredPostIds.length > 0) {
        const { data: attempts, error: attemptsError } = await supabase
          .from('verification_attempts')
          .select('id, post_id, user_id, answer_given, attempted_at, status')
          .in('post_id', authoredPostIds)
          .order('attempted_at', { ascending: false })

        if (attemptsError) throw attemptsError
        incomingAttemptsRaw = attempts ?? []

        const { data: incomingConversations, error: incomingConversationsError } = await supabase
          .from('conversations')
          .select('id, post_id, participant_2')
          .eq('participant_1', user.id)
          .eq('is_active', true)
          .in('post_id', authoredPostIds)

        if (incomingConversationsError) throw incomingConversationsError
        for (const row of incomingConversations ?? []) {
          incomingConversationByKey.set(`${row.post_id}:${row.participant_2}`, row.id)
        }
      }

      const responderIds = Array.from(new Set(incomingAttemptsRaw.map((a) => a.user_id)))
      const responderNameMap = new Map<string, string>()
      if (responderIds.length > 0) {
        const { data: responderRows, error: responderError } = await supabase
          .from('users')
          .select('id, username, display_name')
          .in('id', responderIds)

        if (responderError) throw responderError
        for (const row of responderRows ?? []) {
          const username = row.username?.trim()
          responderNameMap.set(row.id, username ? `@${username}` : (row.display_name?.trim() || 'Someone'))
        }
      }

      const groupsMap = new Map<string, IncomingGroup>()
      for (const attempt of incomingAttemptsRaw) {
        const post = authoredPostMap.get(attempt.post_id)
        if (!post) continue

        const attemptItem: IncomingAttemptItem = {
          attemptId: attempt.id,
          postId: attempt.post_id,
          responderId: attempt.user_id,
          responderName: responderNameMap.get(attempt.user_id) || 'Someone',
          answer: attempt.answer_given,
          attemptedAt: attempt.attempted_at,
          status: attempt.status,
          conversationId: incomingConversationByKey.get(`${attempt.post_id}:${attempt.user_id}`) ?? null,
        }

        const existingGroup = groupsMap.get(attempt.post_id)
        if (existingGroup) {
          existingGroup.attempts.push(attemptItem)
          if (attempt.attempted_at > existingGroup.latestAt) {
            existingGroup.latestAt = attempt.attempted_at
          }
        } else {
          groupsMap.set(attempt.post_id, {
            postId: attempt.post_id,
            locationName: post.location_name || 'Unknown location',
            prompt: normalizePrompt(post.verification_question),
            attempts: [attemptItem],
            latestAt: attempt.attempted_at,
          })
        }
      }

      const grouped = Array.from(groupsMap.values())
        .map((group) => ({
          ...group,
          attempts: group.attempts.sort(
            (a, b) => new Date(b.attemptedAt).getTime() - new Date(a.attemptedAt).getTime(),
          ),
        }))
        .sort((a, b) => new Date(b.latestAt).getTime() - new Date(a.latestAt).getTime())

      const { data: outgoingAttempts, error: outgoingError } = await supabase
        .from('verification_attempts')
        .select('id, post_id, answer_given, attempted_at, status')
        .eq('user_id', user.id)
        .order('attempted_at', { ascending: false })

      if (outgoingError) throw outgoingError

      const outgoingPostIds = Array.from(new Set((outgoingAttempts ?? []).map((a) => a.post_id)))
      const outgoingPostMap = new Map<string, PostMeta>()
      if (outgoingPostIds.length > 0) {
        const { data: outgoingPosts, error: outgoingPostsError } = await supabase
          .from('posts')
          .select('id, location_name, verification_question')
          .in('id', outgoingPostIds)

        if (outgoingPostsError) throw outgoingPostsError
        for (const post of outgoingPosts ?? []) {
          outgoingPostMap.set(post.id, post)
        }
      }

      const matchedPostIds = Array.from(
        new Set((outgoingAttempts ?? []).filter((a) => a.status === 'matched').map((a) => a.post_id)),
      )
      const outgoingConversationByPost = new Map<string, string>()
      if (matchedPostIds.length > 0) {
        const { data: outgoingConversations, error: outgoingConversationsError } = await supabase
          .from('conversations')
          .select('id, post_id')
          .eq('participant_2', user.id)
          .eq('is_active', true)
          .in('post_id', matchedPostIds)

        if (outgoingConversationsError) throw outgoingConversationsError
        for (const row of outgoingConversations ?? []) {
          outgoingConversationByPost.set(row.post_id, row.id)
        }
      }

      const outgoing: OutgoingResponseItem[] = (outgoingAttempts ?? []).map((attempt) => {
        const post = outgoingPostMap.get(attempt.post_id)
        return {
          attemptId: attempt.id,
          postId: attempt.post_id,
          locationName: post?.location_name || 'Unknown location',
          prompt: normalizePrompt(post?.verification_question ?? null),
          answer: attempt.answer_given,
          attemptedAt: attempt.attempted_at,
          status: attempt.status,
          conversationId: outgoingConversationByPost.get(attempt.post_id) ?? null,
        }
      })

      setIncomingGroups(grouped)
      setOutgoingResponses(outgoing)
    } catch (err) {
      console.error('Verification inbox load error:', err)
      setError('Failed to load response activity.')
    } finally {
      setIsLoading(false)
    }
  }, [user])

  useEffect(() => {
    void fetchVerificationData()
  }, [fetchVerificationData])

  const matchAttempt = useCallback(
    async (attempt: IncomingAttemptItem) => {
      if (!user) return

      setIsMatchingAttemptId(attempt.attemptId)
      setError(null)

      try {
        const { error: updateAttemptError } = await supabase
          .from('verification_attempts')
          .update({
            status: 'matched',
            matched_at: new Date().toISOString(),
          })
          .eq('id', attempt.attemptId)

        if (updateAttemptError) throw updateAttemptError

        let conversationId = attempt.conversationId

        if (!conversationId) {
          const { data: insertedConversation, error: insertConversationError } = await supabase
            .from('conversations')
            .insert({
              post_id: attempt.postId,
              participant_1: user.id,
              participant_2: attempt.responderId,
            })
            .select('id')
            .single()

          if (insertConversationError) {
            if (insertConversationError.code === '23505') {
              const { data: existingConversation, error: existingConversationError } = await supabase
                .from('conversations')
                .select('id')
                .eq('post_id', attempt.postId)
                .eq('participant_2', attempt.responderId)
                .eq('is_active', true)
                .maybeSingle()

              if (existingConversationError) throw existingConversationError
              conversationId = existingConversation?.id ?? null
            } else {
              throw insertConversationError
            }
          } else {
            conversationId = insertedConversation.id
          }
        }

        await fetchVerificationData()
        await fetchConversations()

        if (conversationId) {
          onOpenConversation(conversationId)
        }
      } catch (err) {
        console.error('Match response error:', err)
        setError('Failed to match this response. Please try again.')
      } finally {
        setIsMatchingAttemptId(null)
      }
    },
    [fetchConversations, fetchVerificationData, onOpenConversation, user],
  )

  const openConversation = useCallback(
    async (conversationId: string) => {
      await fetchConversations()
      onOpenConversation(conversationId)
    },
    [fetchConversations, onOpenConversation],
  )

  const hasPendingIncoming = useMemo(
    () => incomingGroups.some((group) => group.attempts.some((attempt) => attempt.status === 'pending')),
    [incomingGroups],
  )

  if (!user) return null

  if (isLoading) {
    return (
      <div className={`${compact ? 'px-4 py-3 text-xs' : 'px-5 py-4 text-sm'} text-warm-500`}>
        Loading responses...
      </div>
    )
  }

  if (!hasData && !error) return null

  return (
    <div className={compact ? 'px-4 py-3 space-y-4 border-b border-warm-100' : 'px-5 py-4 space-y-5 border-b border-warm-100'}>
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </div>
      )}

      {incomingGroups.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-2">
            <h3 className={`${compact ? 'text-xs' : 'text-sm'} font-semibold text-warm-900`}>
              Responses to your posts
            </h3>
            {hasPendingIncoming && (
              <span className="rounded-full bg-yellow-100 text-yellow-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                Needs review
              </span>
            )}
          </div>
          <div className="space-y-3">
            {incomingGroups.map((group) => (
              <div key={group.postId} className="rounded-xl border border-warm-200 bg-white p-3">
                <p className={`${compact ? 'text-xs' : 'text-sm'} font-semibold text-warm-800`}>
                  {group.locationName}
                </p>
                <p className="text-[11px] text-warm-500 mt-1">
                  Prompt: {group.prompt}
                </p>

                <div className="mt-3 space-y-2">
                  {group.attempts.map((attempt) => (
                    <div key={attempt.attemptId} className="rounded-lg border border-warm-100 bg-warm-50 p-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-warm-800 truncate">
                            {attempt.responderName}
                          </p>
                          <p className="text-[11px] text-warm-500">
                            {formatRelativeTime(attempt.attemptedAt)}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            attempt.status === 'matched'
                              ? 'bg-teal/15 text-teal'
                              : attempt.status === 'rejected'
                                ? 'bg-warm-200 text-warm-700'
                                : 'bg-yellow-100 text-yellow-800'
                          }`}
                        >
                          {attempt.status}
                        </span>
                      </div>
                      <p className="text-sm text-warm-900 mt-2 leading-relaxed">
                        {attempt.answer}
                      </p>

                      <div className="mt-2 flex justify-end">
                        {attempt.status === 'matched' && attempt.conversationId ? (
                          <button
                            onClick={() => { void openConversation(attempt.conversationId as string) }}
                            className="rounded-full bg-teal text-white text-[11px] font-semibold px-3 py-1.5 hover:bg-teal-dark transition-colors"
                          >
                            Open chat
                          </button>
                        ) : (
                          <button
                            onClick={() => void matchAttempt(attempt)}
                            disabled={isMatchingAttemptId === attempt.attemptId}
                            className="rounded-full bg-warm-900 text-white text-[11px] font-semibold px-3 py-1.5 hover:bg-black transition-colors disabled:opacity-60"
                          >
                            {isMatchingAttemptId === attempt.attemptId ? 'Matching...' : 'Match & chat'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {outgoingResponses.length > 0 && (
        <section>
          <h3 className={`${compact ? 'text-xs' : 'text-sm'} font-semibold text-warm-900 mb-2`}>
            Your responses
          </h3>
          <div className="space-y-2">
            {outgoingResponses.map((item) => (
              <div key={item.attemptId} className="rounded-lg border border-warm-200 bg-white px-3 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className={`${compact ? 'text-xs' : 'text-sm'} font-medium text-warm-800 truncate`}>
                      {item.locationName}
                    </p>
                    <p className="text-[11px] text-warm-500">
                      {formatRelativeTime(item.attemptedAt)}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      item.status === 'matched'
                        ? 'bg-teal/15 text-teal'
                        : item.status === 'rejected'
                          ? 'bg-warm-200 text-warm-700'
                          : 'bg-blue-100 text-blue-700'
                    }`}
                  >
                    {item.status === 'matched' ? 'Matched' : item.status === 'pending' ? 'Sent' : 'Closed'}
                  </span>
                </div>
                <p className="text-[11px] text-warm-600 mt-1">
                  {item.answer}
                </p>
                {item.status === 'matched' && item.conversationId && (
                  <div className="mt-2 flex justify-end">
                    <button
                      onClick={() => { void openConversation(item.conversationId as string) }}
                      className="rounded-full bg-teal text-white text-[11px] font-semibold px-3 py-1.5 hover:bg-teal-dark transition-colors"
                    >
                      Enter chat
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
