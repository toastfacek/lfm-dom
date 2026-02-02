import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      signOut: vi.fn().mockResolvedValue({}),
      signInWithOtp: vi.fn(),
      verifyOtp: vi.fn(),
      onAuthStateChange: vi.fn(),
    },
    from: vi.fn(),
  },
}))

const { useAuthStore } = await import('../auth')

beforeEach(() => {
  // Reset to clean state before each test
  useAuthStore.setState({
    user: null,
    session: null,
    profile: null,
    isLoading: true,
    isAuthSheetOpen: false,
    pendingAction: null,
    authError: null,
  })
})

describe('openAuthSheet', () => {
  it('sets isAuthSheetOpen to true', () => {
    useAuthStore.getState().openAuthSheet()

    expect(useAuthStore.getState().isAuthSheetOpen).toBe(true)
  })

  it('stores the pending action', () => {
    useAuthStore.getState().openAuthSheet({ type: 'verify', postId: 'post-1' })

    const state = useAuthStore.getState()
    expect(state.isAuthSheetOpen).toBe(true)
    expect(state.pendingAction).toEqual({ type: 'verify', postId: 'post-1' })
  })

  it('clears any existing authError', () => {
    useAuthStore.setState({ authError: 'Previous error' })

    useAuthStore.getState().openAuthSheet()

    expect(useAuthStore.getState().authError).toBeNull()
  })

  it('preserves existing pendingAction when called without one', () => {
    useAuthStore.setState({ pendingAction: { type: 'createPost' } })

    useAuthStore.getState().openAuthSheet()

    // pendingAction is only set if provided — existing one is preserved
    expect(useAuthStore.getState().pendingAction).toEqual({ type: 'createPost' })
  })
})

describe('closeAuthSheet', () => {
  it('sets isAuthSheetOpen to false', () => {
    useAuthStore.setState({ isAuthSheetOpen: true })

    useAuthStore.getState().closeAuthSheet()

    expect(useAuthStore.getState().isAuthSheetOpen).toBe(false)
  })

  it('clears authError', () => {
    useAuthStore.setState({ isAuthSheetOpen: true, authError: 'Some error' })

    useAuthStore.getState().closeAuthSheet()

    expect(useAuthStore.getState().authError).toBeNull()
  })
})

describe('signOut', () => {
  it('clears all auth state', async () => {
    useAuthStore.setState({
      user: { id: 'user-1' } as unknown as import('@supabase/supabase-js').User,
      session: { access_token: 'tok' } as unknown as import('@supabase/supabase-js').Session,
      profile: { id: 'user-1' } as unknown as import('../../lib/database.types').Tables<'users'>,
      pendingAction: { type: 'createPost' },
    })

    await useAuthStore.getState().signOut()

    const state = useAuthStore.getState()
    expect(state.user).toBeNull()
    expect(state.session).toBeNull()
    expect(state.profile).toBeNull()
    expect(state.pendingAction).toBeNull()
  })
})

describe('clearPendingAction', () => {
  it('sets pendingAction to null', () => {
    useAuthStore.setState({ pendingAction: { type: 'viewMessages' } })

    useAuthStore.getState().clearPendingAction()

    expect(useAuthStore.getState().pendingAction).toBeNull()
  })
})

describe('clearAuthError', () => {
  it('sets authError to null', () => {
    useAuthStore.setState({ authError: 'Invalid code' })

    useAuthStore.getState().clearAuthError()

    expect(useAuthStore.getState().authError).toBeNull()
  })
})
