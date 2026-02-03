import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { supabase } from '../lib/supabase'
import type { User, Session } from '@supabase/supabase-js'
import type { Database } from '../lib/database.types'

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
}

// Helper: ensure user row exists + fetch profile (module-level so all
// actions can call it — verifyOtp, onAuthStateChange, getSession, etc.)
async function ensureProfile(
  userId: string,
  set: (fn: (state: AuthState) => void) => void,
) {
  const { data: existingProfile } = await supabase
    .from('users')
    .select('id')
    .eq('id', userId)
    .single()

  if (!existingProfile) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: insertError } = await supabase.from('users').insert({
      id: userId,
      is_anonymous: false,
    } as any)

    if (insertError) {
      console.error('[LFM Auth] ensureProfile insert failed:', insertError.message, insertError.code)
    }
  }

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single()

  if (profileError) {
    console.error('[LFM Auth] ensureProfile fetch failed:', profileError.message, profileError.code)
  }

  if (profile) {
    set((state) => { state.profile = profile })
  } else {
    console.error('[LFM Auth] ensureProfile: no profile after insert for', userId)
  }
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
              await ensureProfile(session.user.id, set)
            } catch (error) {
              console.error('[LFM Auth] ensureProfile failed in onAuthStateChange:', error)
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
          await ensureProfile(session.user.id, set)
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
          await ensureProfile(data.session.user.id, set)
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
  })),
)
