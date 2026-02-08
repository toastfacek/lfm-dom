import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { supabase } from '../lib/supabase'
import type { User, Session } from '@supabase/supabase-js'
import type { Database, InsertTables } from '../lib/database.types'

type Tables = Database['public']['Tables']

export type PendingAction =
  | { type: 'verify'; postId?: string }
  | { type: 'createPost' }
  | { type: 'viewMessages' }

interface AuthState {
  user: User | null
  session: Session | null
  profile: Tables['users']['Row'] | null
  isLoading: boolean
  isAuthSheetOpen: boolean
  pendingAction: PendingAction | null
  authError: string | null
}

interface AuthActions {
  initialize: () => Promise<void>
  signInWithOtp: (email: string) => Promise<void>
  verifyOtp: (email: string, token: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  openAuthSheet: (pendingAction?: PendingAction) => void
  closeAuthSheet: () => void
  clearPendingAction: () => void
  clearAuthError: () => void
  retryProfile: () => Promise<boolean>
}

function normalizeUsernameCandidate(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')

  const base = cleaned.length > 0 ? cleaned : 'user'
  if (base.length >= 3) return base.slice(0, 32)
  return `${base}${'0'.repeat(3 - base.length)}`
}

function deriveInitialUsername(user: User): string {
  const metadata = user.user_metadata as Record<string, unknown> | undefined
  const metaCandidates = [
    metadata?.username,
    metadata?.preferred_username,
    metadata?.user_name,
    metadata?.name,
  ]
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)

  const emailPrefix = user.email?.split('@')[0] ?? ''
  const seed = metaCandidates[0] ?? emailPrefix ?? ''
  const normalized = normalizeUsernameCandidate(seed)
  if (normalized !== 'user') return normalized

  return `user_${user.id.replace(/-/g, '').slice(0, 10)}`
}

// Helper: ensure user row exists + fetch profile (module-level so all
// actions can call it — verifyOtp, onAuthStateChange, getSession, etc.)
// Returns true if profile was set, false otherwise.
async function ensureProfile(
  user: User,
  set: (fn: (state: AuthState) => void) => void,
): Promise<boolean> {
  const userId = user.id
  const { data: existingProfile, error: existingError } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
    .overrideTypes<Tables['users']['Row'], { merge: false }>()

  if (existingError) {
    console.error('[LFM Auth] ensureProfile initial fetch failed:', existingError.message, existingError.code)
    return false
  }

  if (existingProfile) {
    if (!existingProfile.username || existingProfile.username.trim().length < 3) {
      const fallbackUsername = `user_${user.id.replace(/-/g, '').slice(0, 10)}`
      const { error: usernamePatchError } = await supabase
        .from('users')
        .update({ username: fallbackUsername })
        .eq('id', user.id)

      if (usernamePatchError) {
        console.error('[LFM Auth] ensureProfile username patch failed:', usernamePatchError.message, usernamePatchError.code)
      } else {
        existingProfile.username = fallbackUsername
      }
    }
    set((state) => { state.profile = existingProfile })
    return true
  }

  const desiredUsername = deriveInitialUsername(user)
  const profileInsert: InsertTables<'users'> = {
    id: userId,
    username: desiredUsername,
    display_name: (typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim().length > 0)
      ? user.user_metadata.name.trim()
      : null,
    is_anonymous: false,
  }
  const { error: insertError } = await supabase.from('users').insert(profileInsert)

  if (insertError && insertError.code !== '23505') {
    console.error('[LFM Auth] ensureProfile insert failed:', insertError.message, insertError.code)
    return false
  }

  if (insertError?.code === '23505') {
    const fallbackUsername = `user_${user.id.replace(/-/g, '').slice(0, 10)}`
    const { error: retryInsertError } = await supabase.from('users').upsert(
      {
        id: userId,
        username: fallbackUsername,
        is_anonymous: false,
      },
      { onConflict: 'id' },
    )

    if (retryInsertError && retryInsertError.code !== '23505') {
      console.error('[LFM Auth] ensureProfile retry insert failed:', retryInsertError.message, retryInsertError.code)
    }
  }

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
    .overrideTypes<Tables['users']['Row'], { merge: false }>()

  if (profileError) {
    console.error('[LFM Auth] ensureProfile fetch failed:', profileError.message, profileError.code)
    return false
  }

  if (profile) {
    set((state) => { state.profile = profile })
    return true
  }

  console.error('[LFM Auth] ensureProfile: no profile after insert for', userId)
  return false
}

/** Race a promise against a timeout. Rejects with an Error on timeout. */
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms),
    ),
  ])
}

export const useAuthStore = create<AuthState & AuthActions>()(
  immer((set) => ({
    user: null,
    session: null,
    profile: null,
    isLoading: true,
    isAuthSheetOpen: false,
    pendingAction: null,
    authError: null,

    initialize: async () => {
      try {
        // 1. Listen for future auth changes (sign-in, sign-out, token refresh).
        //    Note: INITIAL_SESSION fires during createClient() — before this
        //    listener exists — so we cannot rely on catching it here. The
        //    getSession() call below handles the current session instead.
        supabase.auth.onAuthStateChange(async (event, session) => {
          if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
            set((state) => {
              state.session = session
              state.user = session.user
              state.isAuthSheetOpen = false
            })
            try {
              const ok = await withTimeout(
                ensureProfile(session.user, set),
                5000,
                'ensureProfile',
              )
              if (!ok) {
                console.warn('[LFM Auth] ensureProfile failed in onAuthStateChange — retrying once')
                await useAuthStore.getState().retryProfile()
              }
            } catch (error) {
              console.error('[LFM Auth] ensureProfile failed in onAuthStateChange:', error)
              await useAuthStore.getState().retryProfile()
            }
          } else if (event === 'SIGNED_OUT') {
            set((state) => {
              state.session = null
              state.user = null
              state.profile = null
            })
          }
        })

        // 2. Check if SDK initialization had errors (e.g. PKCE exchange failure).
        //    supabase.auth.initialize() returns the cached initializePromise —
        //    if the PKCE code exchange failed, the error is here (getSession
        //    won't surface it).
        const { error: initError } = await supabase.auth.initialize()
        if (initError) {
          console.error('[LFM Auth] SDK init error:', initError.message)
        }

        // 3. Get current session.
        const { data: { session }, error: sessionError } = await supabase.auth.getSession()

        if (sessionError) {
          console.error('[LFM Auth] getSession error:', sessionError.message)
        }

        if (session) {
          set((state) => {
            state.session = session
            state.user = session.user
            state.isAuthSheetOpen = false
          })
          try {
            const ok = await withTimeout(
              ensureProfile(session.user, set),
              5000,
              'ensureProfile',
            )
            if (!ok) {
              console.warn('[LFM Auth] ensureProfile failed during initialize — retrying once')
              await useAuthStore.getState().retryProfile()
            }
          } catch (error) {
            console.error('[LFM Auth] ensureProfile failed during initialize:', error)
            await useAuthStore.getState().retryProfile()
          }
        } else if (initError) {
          // PKCE exchange failed — clear the stale ?code= from URL to prevent
          // the user from getting stuck (the code is single-use anyway)
          const url = new URL(window.location.href)
          if (url.searchParams.has('code')) {
            url.searchParams.delete('code')
            window.history.replaceState(null, '', url.toString())
          }
        }
      } catch (error) {
        console.error('[LFM Auth] initialization error:', error)
      } finally {
        set((state) => { state.isLoading = false })
      }
    },

    signInWithOtp: async (email: string) => {
      try {
        set((state) => { state.authError = null })
        
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: {
            shouldCreateUser: true,
          },
        })
        
        if (error) {
          console.error('Supabase OTP error:', error.message, error.status, error)
          const lower = error.message.toLowerCase()
          const msg = lower.includes('rate') || lower.includes('limit')
            ? 'Too many attempts. Please wait a few minutes and try again.'
            : error.message
          set((state) => { state.authError = msg })
        }
      } catch {
        set((state) => { state.authError = 'Failed to send code. Please try again.' })
      }
    },

    verifyOtp: async (email: string, token: string) => {
      try {
        set((state) => { state.authError = null })
        
        const { data, error } = await supabase.auth.verifyOtp({
          email,
          token,
          type: 'email',
        })
        
        if (error) {
          set((state) => { state.authError = error.message })
        } else if (data.session) {
          set((state) => {
            state.session = data.session
            state.user = data.session?.user ?? null
            state.isAuthSheetOpen = false
          })
          await ensureProfile(data.session.user, set)
        }
      } catch {
        set((state) => { state.authError = 'Invalid code' })
      }
    },

    signInWithGoogle: async () => {
      try {
        set((state) => { state.authError = null })

        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin + '/discover',
          },
        })

        if (error) {
          set((state) => { state.authError = error.message })
        }
      } catch {
        set((state) => { state.authError = 'Failed to sign in with Google' })
      }
    },

    signOut: async () => {
      // Clear local state IMMEDIATELY — instant UI feedback
      set((state) => {
        state.user = null
        state.session = null
        state.profile = null
        state.pendingAction = null
      })
      // Drop local tokens + stop refresh timer (no network call)
      try {
        await supabase.auth.signOut({ scope: 'local' })
      } catch (error) {
        console.error('[LFM Auth] signOut error:', error)
      }
    },

    openAuthSheet: (pendingAction) => {
      set((state) => {
        state.isAuthSheetOpen = true
        if (pendingAction) {
          state.pendingAction = pendingAction
        }
        state.authError = null
      })
    },

    closeAuthSheet: () => {
      set((state) => {
        state.isAuthSheetOpen = false
        state.authError = null
      })
    },

    clearPendingAction: () => {
      set((state) => { state.pendingAction = null })
    },

    clearAuthError: () => {
      set((state) => { state.authError = null })
    },

    retryProfile: async (): Promise<boolean> => {
      const state = useAuthStore.getState() as AuthState
      if (!state.user) return false
      if (state.profile) return true

      try {
        // Refresh the session with a timeout so we don't hang
        const { error: refreshError } = await withTimeout(
          supabase.auth.refreshSession(),
          5000,
          'refreshSession',
        )
        if (refreshError) {
          console.error('[LFM Auth] retryProfile refresh failed:', refreshError.message)
        }
      } catch (err) {
        console.error('[LFM Auth] retryProfile refresh error:', err)
      }

      try {
        return await withTimeout(
          ensureProfile(state.user, set),
          5000,
          'ensureProfile',
        )
      } catch (err) {
        console.error('[LFM Auth] retryProfile ensureProfile error:', err)
        return false
      }
    },
  })),
)
