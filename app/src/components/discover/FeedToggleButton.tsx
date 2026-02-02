import { motion } from 'framer-motion'

interface FeedToggleButtonProps {
  postCount: number
  isOpen: boolean
  onToggle: () => void
}

export function FeedToggleButton({
  postCount,
  isOpen,
  onToggle,
}: FeedToggleButtonProps) {
  return (
    <motion.button
      onClick={onToggle}
      className="absolute right-3 bottom-4 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#fffcf8] shadow-md flex items-center justify-center border border-warm-200"
      whileTap={{ scale: 0.92 }}
      animate={{ opacity: isOpen ? 0 : 1, scale: isOpen ? 0.8 : 1 }}
      transition={{ duration: 0.15 }}
      style={{ pointerEvents: isOpen ? 'none' : 'auto' }}
      aria-label={isOpen ? 'Close feed' : 'Open feed'}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#2f4f4f"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="8" y1="6" x2="21" y2="6" />
        <line x1="8" y1="12" x2="21" y2="12" />
        <line x1="8" y1="18" x2="21" y2="18" />
        <line x1="3" y1="6" x2="3.01" y2="6" />
        <line x1="3" y1="12" x2="3.01" y2="12" />
        <line x1="3" y1="18" x2="3.01" y2="18" />
      </svg>

      {postCount > 0 && (
        <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] rounded-full bg-pink text-white text-[10px] font-bold flex items-center justify-center px-1">
          {postCount > 99 ? '99+' : postCount}
        </span>
      )}
    </motion.button>
  )
}
