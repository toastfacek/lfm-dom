import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { Button } from '../ui/Button'
import { useAuthStore } from '../../stores/auth'
import type { PendingAction } from '../../stores/auth'

const spring = { type: 'spring' as const, damping: 28, stiffness: 300 }

function getContextualTitle(action: PendingAction | null): string {
  if (!action) return 'Sign in'
  switch (action.type) {
    case 'verify':
      return 'Sign in to respond'
    case 'createPost':
      return 'Sign in to post'
    case 'viewMessages':
      return 'Sign in to view messages'
    default:
      return 'Sign in'
  }
}

function getContextualSubtitle(action: PendingAction | null): string {
  if (!action) return 'Enter your email to continue'
  switch (action.type) {
    case 'verify':
      return 'Sign in to respond to this post'
    case 'createPost':
      return 'Sign in to create a missed connection'
    case 'viewMessages':
      return 'Sign in to view your conversations'
    default:
      return 'Enter your email to continue'
  }
}

export function AuthSheet() {
  const isDesktop = useIsDesktop()
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)

  const isOpen = useAuthStore((s) => s.isAuthSheetOpen)
  const pendingAction = useAuthStore((s) => s.pendingAction)
  const authError = useAuthStore((s) => s.authError)
  const closeAuthSheet = useAuthStore((s) => s.closeAuthSheet)
  const signInWithOtp = useAuthStore((s) => s.signInWithOtp)
  const verifyOtp = useAuthStore((s) => s.verifyOtp)
  const clearAuthError = useAuthStore((s) => s.clearAuthError)

  // Reset state when sheet opens
  /* eslint-disable react-hooks/set-state-in-effect -- intentional modal reset on open */
  useEffect(() => {
    if (isOpen) {
      setStep('email')
      setEmail('')
      setCode('')
      setIsSending(false)
      setIsVerifying(false)
      clearAuthError()
    }
  }, [isOpen, clearAuthError])
  /* eslint-enable react-hooks/set-state-in-effect */

  // Desktop: close on Escape
  useEffect(() => {
    if (!isOpen || !isDesktop) return
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') closeAuthSheet()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, isDesktop, closeAuthSheet])

  const handleSendCode = useCallback(async () => {
    if (!email.trim() || isSending) return
    setIsSending(true)
    await signInWithOtp(email.trim())
    setIsSending(false)
    // Read current error from store (not stale closure value)
    if (!useAuthStore.getState().authError) {
      setStep('code')
    }
  }, [email, isSending, signInWithOtp])

  const handleVerifyCode = useCallback(async () => {
    if (!code.trim() || !email.trim() || isVerifying) return
    setIsVerifying(true)
    await verifyOtp(email.trim(), code.trim())
    setIsVerifying(false)
  }, [code, email, isVerifying, verifyOtp])

  const title = getContextualTitle(pendingAction)
  const subtitle = getContextualSubtitle(pendingAction)

  // ---- Shared content ----
  const content = (
    <AnimatePresence mode="wait">
      {step === 'email' ? (
        <motion.div
          key="email"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <h3 className="text-warm-900 font-semibold text-lg mb-1">{title}</h3>
          <p className="text-warm-500 text-sm mb-4">{subtitle}</p>

          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            className="w-full rounded-xl border border-warm-200 bg-warm-50 px-4 py-3 text-[15px] text-warm-900 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSendCode()
            }}
          />

          {authError && (
            <p className="text-red-500 text-sm mt-2">{authError}</p>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={!email.trim() || isSending}
            onClick={handleSendCode}
            className="text-base shadow-warm-lg mt-4"
          >
            {isSending ? 'Sending...' : 'Continue'}
          </Button>
        </motion.div>
      ) : (
        <motion.div
          key="code"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <h3 className="text-warm-900 font-semibold text-lg mb-1">
            Check your email
          </h3>
          <p className="text-warm-500 text-sm mb-4">
            We sent a code to {email}
          </p>

          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="00000000"
            maxLength={8}
            className="w-full rounded-xl border border-warm-200 bg-warm-50 px-4 py-3 text-[15px] text-warm-900 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30 focus:border-teal text-center tracking-widest font-mono text-lg"
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleVerifyCode()
            }}
          />

          {authError && (
            <p className="text-red-500 text-sm mt-2">{authError}</p>
          )}

          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled={code.length < 6 || isVerifying}
            onClick={handleVerifyCode}
            className="text-base shadow-warm-lg mt-4"
          >
            {isVerifying ? 'Verifying...' : 'Verify'}
          </Button>

          <button
            onClick={() => setStep('email')}
            className="w-full text-center text-warm-500 text-sm mt-3 hover:text-warm-700"
          >
            Use a different email
          </button>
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
              onClick={closeAuthSheet}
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
                  onClick={closeAuthSheet}
                  className="absolute top-3 right-3 p-1.5 text-warm-400 hover:text-warm-600 transition-colors rounded-lg hover:bg-warm-100"
                  aria-label="Close auth"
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

  // ---- Mobile: bottom sheet ----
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
            onClick={closeAuthSheet}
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
                closeAuthSheet()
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
