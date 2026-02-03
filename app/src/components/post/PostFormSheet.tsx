import { useRef } from 'react'
import { motion, useMotionValue, useTransform, animate, type PanInfo } from 'framer-motion'
import { PostForm } from './PostForm'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import type { GeocodedPlace } from '../../lib/mapbox-geocoding'

// ---------------------------------------------------------------------------
// PostFormSheet — mobile bottom sheet / desktop side panel wrapper
// ---------------------------------------------------------------------------

interface PostFormSheetProps {
  geocodedAddress?: string
  geocodedPlace?: GeocodedPlace | null
  isGeocoding?: boolean
  onCancel: () => void
  onLocationChange: (lat: number, lng: number) => void
  onDismiss: () => void
}

export function PostFormSheet({ geocodedAddress, geocodedPlace, isGeocoding, onCancel, onLocationChange, onDismiss }: PostFormSheetProps) {
  const isDesktop = useIsDesktop()

  if (isDesktop) {
    return (
      <motion.div
        className="w-[480px] shrink-0 border-l border-warm-200 bg-white px-8 pt-8 pb-10 overflow-y-auto"
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      >
        <PostForm
          geocodedAddress={geocodedAddress}
          geocodedPlace={geocodedPlace}
          isGeocoding={isGeocoding}
          onCancel={onCancel}
          onLocationChange={onLocationChange}
        />
      </motion.div>
    )
  }

  return (
    <MobileSheet
      geocodedAddress={geocodedAddress}
      geocodedPlace={geocodedPlace}
      isGeocoding={isGeocoding}
      onCancel={onCancel}
      onLocationChange={onLocationChange}
      onDismiss={onDismiss}
    />
  )
}

// ---------------------------------------------------------------------------
// Mobile bottom sheet with drag-to-dismiss
// ---------------------------------------------------------------------------
function MobileSheet({ geocodedAddress, geocodedPlace, isGeocoding, onCancel, onLocationChange, onDismiss }: PostFormSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const y = useMotionValue(0)
  const opacity = useTransform(y, [0, 300], [1, 0.3])

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 500) {
      // Dismiss
      animate(y, 600, { type: 'spring', damping: 30, stiffness: 300 })
      onDismiss()
    } else {
      // Snap back
      animate(y, 0, { type: 'spring', damping: 30, stiffness: 300 })
    }
  }

  return (
    <motion.div
      ref={sheetRef}
      className="absolute bottom-0 left-0 right-0 bg-white border-t border-warm-200 rounded-t-2xl shadow-warm-lg z-20"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 300 }}
      style={{ y, opacity, maxHeight: '65vh' }}
      drag="y"
      dragConstraints={{ top: 0 }}
      dragElastic={0.2}
      onDragEnd={handleDragEnd}
    >
      {/* Drag handle */}
      <div className="flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing">
        <div className="w-10 h-1 rounded-full bg-warm-300" />
      </div>

      {/* Scrollable form */}
      <div
        className="overflow-y-auto px-6 pb-8"
        style={{ maxHeight: 'calc(65vh - 24px)' }}
        onPointerDownCapture={(e) => {
          // Prevent sheet drag when scrolling the form content
          const el = e.currentTarget
          if (el.scrollTop > 0) {
            e.stopPropagation()
          }
        }}
      >
        <PostForm
          geocodedAddress={geocodedAddress}
          geocodedPlace={geocodedPlace}
          isGeocoding={isGeocoding}
          onCancel={onCancel}
          onLocationChange={onLocationChange}
        />
      </div>
    </motion.div>
  )
}
