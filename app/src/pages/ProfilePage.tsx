import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Header } from '../components/layout/Header'
import { useNavigationStore } from '../stores/navigation'
import { useAuthStore } from '../stores/auth'
import { Button } from '../components/ui/Button'
import { supabase } from '../lib/supabase'

// ---------------------------------------------------------------------------
// ProfilePage -- user profile with auth, editable fields, and about section
// ---------------------------------------------------------------------------
export function ProfilePage() {
  const setActiveTab = useNavigationStore((s) => s.setActiveTab)
  const user = useAuthStore((s) => s.user)
  const profile = useAuthStore((s) => s.profile)
  const openAuthSheet = useAuthStore((s) => s.openAuthSheet)
  const signOut = useAuthStore((s) => s.signOut)

  // Edit mode state
  const [isEditing, setIsEditing] = useState(false)
  const [editUsername, setEditUsername] = useState('')
  const [editSeeking, setEditSeeking] = useState<'male' | 'female' | 'all'>('all')
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  // About section
  const [showAbout, setShowAbout] = useState(false)

  useEffect(() => { setActiveTab('profile') }, [setActiveTab])

  // Initialize edit fields when entering edit mode
  const startEditing = useCallback(() => {
    setEditUsername(profile?.username || '')
    setEditSeeking((profile?.seeking as 'male' | 'female' | 'all') || 'all')
    setSaveError(null)
    setIsEditing(true)
  }, [profile])

  const cancelEditing = useCallback(() => {
    setIsEditing(false)
    setSaveError(null)
  }, [])

  const handleSave = useCallback(async () => {
    if (!user) return
    const normalizedUsername = editUsername.trim().toLowerCase()
    if (!/^[a-z0-9_]{3,32}$/.test(normalizedUsername)) {
      setSaveError('Username must be 3-32 chars: lowercase letters, numbers, underscore.')
      return
    }

    setIsSaving(true)
    setSaveError(null)

    try {
      const { error } = await supabase
        .from('users')
        .update({
          username: normalizedUsername,
          seeking: editSeeking,
        })
        .eq('id', user.id)

      if (error) throw error

      // Update local profile state
      useAuthStore.setState((state) => {
        if (state.profile) {
          state.profile.username = normalizedUsername
          state.profile.seeking = editSeeking
        }
      })

      setIsEditing(false)
    } catch (err) {
      console.error('Profile save error:', err)
      setSaveError('Failed to save. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }, [user, editUsername, editSeeking])

  // Show auth prompt if not signed in
  if (!user) {
    return (
      <div className="flex flex-col h-full bg-warm-50">
        <Header title="Profile" />
        <div className="flex-1 flex flex-col items-center justify-center px-8">
          <p className="text-warm-600 text-center mb-4">
            Sign in to view your profile
          </p>
          <Button onClick={() => openAuthSheet()} variant="primary">
            Sign In
          </Button>
        </div>
      </div>
    )
  }

  const handleSettingsTap = (id: string) => {
    if (id === 'edit') startEditing()
    else if (id === 'about') setShowAbout(!showAbout)
    else if (id === 'notifications') alert('Notifications will be available in a future update.')
    else if (id === 'safety') alert('Safety & Support will be available in a future update.')
  }

  const settingsItems = [
    { id: 'edit', label: isEditing ? 'Cancel Edit' : 'Edit Profile' },
    { id: 'notifications', label: 'Notifications' },
    { id: 'safety', label: 'Safety & Support' },
    { id: 'about', label: showAbout ? 'Hide About' : 'About LookForMe' },
  ]

  return (
    <div className="flex flex-col h-full bg-warm-50">
      <Header title="Profile" />

      <div className="flex-1 overflow-y-auto">
        <div className="lg:max-w-2xl lg:w-full lg:mx-auto">
        {/* Avatar + name */}
        <div className="flex flex-col items-center pt-10 pb-8">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="w-24 h-24 rounded-full bg-teal flex items-center justify-center mb-3"
          >
            <svg
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </motion.div>
          <h2 className="text-xl font-bold text-warm-900">
            @{profile?.username || 'username'}
          </h2>
          <p className="text-sm text-warm-500 mt-0.5">{user.email}</p>
        </div>

        {/* Edit profile form */}
        {isEditing && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-6 mb-6 bg-white rounded-xl border border-warm-200 p-5 shadow-warm-sm space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-2">
                Username
              </label>
              <input
                type="text"
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                placeholder="your_username"
                className="w-full rounded-xl border border-warm-200 bg-warm-50 px-4 py-3 text-[15px] text-warm-800 placeholder:text-warm-400 focus:outline-none focus:ring-2 focus:ring-teal/30"
              />
              <p className="text-xs text-warm-400 mt-1">
                Lowercase letters, numbers, and underscores only.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-warm-500 uppercase tracking-wider mb-2">
                I'm looking for
              </label>
              <div className="flex gap-2">
                {(['female', 'male', 'all'] as const).map((opt) => (
                  <button
                    key={opt}
                    onClick={() => setEditSeeking(opt)}
                    className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                      editSeeking === opt
                        ? opt === 'female'
                          ? 'bg-pink text-white'
                          : opt === 'male'
                            ? 'bg-blue-pin text-white'
                            : 'bg-teal text-white'
                        : 'bg-warm-100 text-warm-600'
                    }`}
                  >
                    {opt === 'female' ? 'Women' : opt === 'male' ? 'Men' : 'Everyone'}
                  </button>
                ))}
              </div>
            </div>

            {saveError && (
              <p className="text-red-500 text-sm">{saveError}</p>
            )}

            <div className="flex gap-3 pt-1">
              <Button variant="secondary" fullWidth onClick={cancelEditing} disabled={isSaving}>
                Cancel
              </Button>
              <Button variant="primary" fullWidth onClick={handleSave} disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </motion.div>
        )}

        {/* Inspirational quote card */}
        {!isEditing && (
          <div className="mx-6 mb-8 px-6 py-5 bg-pink-50 rounded-2xl">
            <p className="text-warm-700 text-sm leading-relaxed text-center">
              The city is full of people you almost met.
            </p>
          </div>
        )}

        {/* Settings list */}
        <div className="px-6">
          <h3 className="text-xs uppercase tracking-wider font-semibold text-warm-500 mb-3 px-1">
            Settings
          </h3>

          <div className="bg-white rounded-xl border border-warm-200 overflow-hidden shadow-warm-sm">
            {settingsItems.map((item, index) => (
              <motion.button
                key={item.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05, duration: 0.2 }}
                onClick={() => {
                  if (item.id === 'edit' && isEditing) {
                    cancelEditing()
                  } else {
                    handleSettingsTap(item.id)
                  }
                }}
                className={`w-full flex items-center justify-between px-6 py-5 text-left active:bg-pink-50 hover:bg-warm-50/50 transition-colors ${
                  index < settingsItems.length - 1
                    ? 'border-b border-warm-100'
                    : ''
                }`}
              >
                <span className="text-[15px] text-warm-900">{item.label}</span>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#98a1ab"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </motion.button>
            ))}
          </div>
        </div>

        {/* About section */}
        {showAbout && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mx-6 mt-4 bg-white rounded-xl border border-warm-200 p-5 shadow-warm-sm"
          >
            <h4 className="font-brand text-lg text-teal font-semibold mb-2">LookForMe</h4>
            <p className="text-warm-600 text-sm leading-relaxed mb-3">
              A location-based missed connections app for the people of New York City.
              Post about meaningful encounters, find your person, and connect privately
              through our verification system.
            </p>
            <div className="space-y-1 text-sm text-warm-500">
              <p>Version 1.0.0</p>
              <p>Made in NYC</p>
            </div>
          </motion.div>
        )}

        {/* Sign Out */}
        <div className="px-6 mt-8 pb-8">
          <Button variant="secondary" fullWidth onClick={signOut}>
            Sign Out
          </Button>
        </div>
        </div>
      </div>
    </div>
  )
}
