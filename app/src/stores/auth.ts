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
        const isOAuthCallback =
          window.location.hash.includes('access_token') ||
          window.location.search.includes('code=')

        let resolveAuthReady: () => void
        const authReady = new Promise<void>((r) => { resolveAuthReady = r })

        // 1. Listener FIRST (per Supabase docs)
        supabase.auth.onAuthStateChange(async (event, session) => {
          if (event === 'SIGNED_IN' && session) {
            set((state) => {
              state.session = session
              state.user = session.user
              state.isAuthSheetOpen = false
            })

            const { data: existingProfile } = await supabase
              .from('users')
              .select('id')
              .eq('id', session.user.id)
              .single()

            if (!existingProfile) {
              await supabase.from('users').insert({
                id: session.user.id,
                is_anonymous: false,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
              } as any)
            }

            const { data: profile } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .single()

            if (profile) {
              set((state) => { state.profile = profile })
            }

            resolveAuthReady!()
          } else if (event === 'SIGNED_OUT') {
            set((state) => {
              state.session = null
              state.user = null
              state.profile = null
            })
            resolveAuthReady!()
          } else if (event === 'INITIAL_SESSION') {
            if (session) {
              set((state) => {
                state.session = session
                state.user = session.user
              })
            }
            resolveAuthReady!()
          } else if (event === 'TOKEN_REFRESHED' && session) {
            set((state) => {
              state.session = session
              state.user = session.user
            })
            resolveAuthReady!()
          }
        })

        // 2. getSession() SECOND — handles returning users with stored session
        const { data: { session } } = await supabase.auth.getSession()

        if (session) {
          set((state) => {
            state.session = session
            state.user = session.user
          })

          const { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .single()

          if (profile) {
            set((state) => { state.profile = profile })
          }
        }

        // 3. On OAuth redirect, wait for SDK to process URL tokens
        if (isOAuthCallback && !session) {
          await Promise.race([
            authReady,
            new Promise<void>((r) => setTimeout(r, 3000)),
          ])
        }
      } catch (error) {
        console.error('Auth initialization error:', error)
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
            redirectTo: window.location.origin,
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
      await supabase.auth.signOut()
      set((state) => {
        state.user = null
        state.session = null
        state.profile = null
        state.pendingAction = null
      })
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
