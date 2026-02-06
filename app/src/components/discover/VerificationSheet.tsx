import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { Button } from '../ui/Button'
import { submitVerification } from '../../lib/verification'
import type { Post } from '../../lib/types'

interface VerificationSheetProps {
  post: Post
  isOpen: boolean
  onClose: () => void
  onSuccess: (result: { status: 'pending' | 'matched'; conversationId: string | null }) => void
}

const spring = { type: 'spring' as const, damping: 28, stiffness: 300 }

export function VerificationSheet({
  post,
  isOpen,
  onClose,
  onSuccess,
}: VerificationSheetProps) {
  const isDesktop = useIsDesktop()
  const [step, setStep] = useState<'form' | 'success'>('form')
  const [answer, setAnswer] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState<{ status: 'pending' | 'matched'; conversationId: string | null } | null>(null)
  const [verificationError, setVerificationError] = useState<string | null>(null)

  // Reset state when sheet opens
  /* eslint-disable react-hooks/set-state-in-effect -- intentional modal reset on open */
  useEffect(() => {
    if (isOpen) {
      setStep('form')
      setAnswer('')
      setIsSubmitting(false)
      setResult(null)
      setVerificationError(null)
    }
  }, [isOpen])
  /* eslint-enable react-hooks/set-state-in-effect */

  // Desktop: close on Escape
  useEffect(() => {
    if (!isOpen || !isDesktop) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isDesktop, onClose])

  const handleSubmit = useCallback(async () => {
    if (!answer.trim() || isSubmitting) return
    setIsSubmitting(true)
    setVerificationError(null)
    try {
      const result = await submitVerification(post, answer)
      setResult(result)
      setStep('success')
    } catch (err) {
      console.error('Verification submit error:', err)
      setVerificationError(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }, [answer, isSubmitting, post])

  const handleContinue = useCallback(() => {
    if (!result) return
    onSuccess(result)
  }, [result, onSuccess])

  const seekingLabel =
    post.seeking === 'female' ? 'a woman' : post.seeking === 'male' ? 'a man' : 'N/A'
  const tagColor =
    post.seeking === 'female'
      ? 'bg-pink/20 text-pink-dark'
      : post.seeking === 'male'
        ? 'bg-blue-pin/20 text-blue-600'
        : 'bg-yellow-pin/20 text-yellow-dark'

  const question =
    post.verificationQuestion ||
    `Tell ${post.author} something only you two would know`

  // ---- Shared content ----
  const content = (
    <AnimatePresence mode="wait">
      {step === 'form' ? (
        <motion.div
          key="form"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          {/* Post context */}
          <div className="flex items-center gap-2 mb-4">
            <span className="text-warm-500 text-sm">{post.location}</span>
            <span className="text-warm-300">&middot;</span>
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-semibold ${tagColor}`}
            >
              Looking for {seekingLabel}
            </span>
          </div>

          {/* Question */}
          <h3 className="text-warm-900 font-semibold text-lg leading-snug mb-1">
            {post.verificationQuestion ? 'Verification question' : 'Your response'}
          </h3>
          <p className="text-warm-700 text-[15px] leading-relaxed mb-4">
            {question}
          </p>

          {/* Answer input */}
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Your answer..."
            rows={3}
            className="w-full rounded-xl border border-warm-200 bg-warm-50 px-4 py-3 text-[15px] text-warm-900 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal resize-none"
          />

          {/* Submit */}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={!answer.trim() || isSubmitting}
            onClick={handleSubmit}
            className="text-base shadow-warm-lg mt-4"
          >
            {isSubmitting ? 'Sending...' : 'That Was Me'}
          </Button>

          {verificationError && (
            <p className="text-red-500 text-sm text-center mt-2">{verificationError}</p>
          )}
        </motion.div>
      ) : (
        <motion.div
          key="success"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="flex flex-col items-center text-center py-4"
        >
          {/* Animated checkmark */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.1 }}
            className="w-16 h-16 rounded-full bg-teal/10 flex items-center justify-center mb-4"
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-teal"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </motion.div>

          <h3 className="text-warm-900 font-semibold text-lg mb-1">
            {result?.status === 'matched' ? 'You are matched!' : 'Response sent'}
          </h3>
          <p className="text-warm-500 text-sm mb-6">
            {result?.status === 'matched'
              ? `${post.author} matched with you. You can chat now.`
              : `Your response has been sent to ${post.author}. You will see a chat unlock in Messages if they match with you.`}
          </p>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleContinue}
            className="text-base shadow-warm-lg"
          >
            {result?.status === 'matched' ? 'Open chat' : 'View messages'}
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  )

  // ---- Desktop: centered modal ----
  if (isDesktop) {
    return (
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Overlay */}
            <motion.div
              className="fixed inset-0 bg-black/40 z-40"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
            />

            {/* Modal */}
            <motion.div
              className="fixed inset-0 z-50 flex items-center justify-center p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="bg-white rounded-2xl shadow-warm-lg border border-warm-200 w-full max-w-md p-6 relative"
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                transition={spring}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Close button */}
                <button
                  onClick={onClose}
                  className="absolute top-3 right-3 p-1.5 text-warm-400 hover:text-warm-600 transition-colors rounded-lg hover:bg-warm-100"
                  aria-label="Close verification"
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

                {content}
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    )
  }

  // ---- Mobile: bottom sheet (matches BottomSheet.tsx patterns) ----
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />

          {/* Sheet */}
          <motion.div
            className="fixed inset-x-0 bottom-0 z-50 max-w-lg mx-auto"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={spring}
            drag="y"
            dragConstraints={{ top: 0 }}
            dragElastic={0.2}
            onDragEnd={(_e, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) {
                onClose()
              }
            }}
          >
            <div className="bg-white rounded-t-3xl max-h-[85vh] flex flex-col shadow-warm-lg">
              {/* Drag handle */}
              <div className="flex justify-center pt-3 pb-2 shrink-0">
                <div className="w-12 h-1.5 rounded-full bg-warm-300" />
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
                {content}
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
