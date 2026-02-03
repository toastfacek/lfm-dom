import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
      initialize: vi.fn().mockResolvedValue({ error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      signInWithOtp: vi.fn(),
      verifyOtp: vi.fn(),
      onAuthStateChange: vi.fn().mockReturnValue({
        data: { subscription: { unsubscribe: vi.fn() } },
      }),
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

  it('clears state immediately even if supabase.auth.signOut is slow', async () => {
    const { supabase } = await import('../../lib/supabase')

    // Make signOut hang forever (never resolves)
    vi.mocked(supabase.auth.signOut).mockReturnValue(new Promise(() => {}))

    useAuthStore.setState({
      user: { id: 'user-1' } as unknown as import('@supabase/supabase-js').User,
      session: { access_token: 'tok' } as unknown as import('@supabase/supabase-js').Session,
      profile: { id: 'user-1' } as unknown as import('../../lib/database.types').Tables<'users'>,
      pendingAction: { type: 'createPost' },
    })

    // Fire without awaiting — signOut will hang, but state should clear synchronously
    void useAuthStore.getState().signOut()

    const state = useAuthStore.getState()
    expect(state.user).toBeNull()
    expect(state.session).toBeNull()
    expect(state.profile).toBeNull()
    expect(state.pendingAction).toBeNull()

    // Restore the mock so other tests aren't affected
    vi.mocked(supabase.auth.signOut).mockResolvedValue({ error: null })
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

describe('initialize', () => {
  it('sets user from getSession and closes auth sheet', async () => {
    // After PKCE OAuth redirect, createClient() has already exchanged the
    // code — getSession() returns the session. initialize() should pick it up,
    // close the auth sheet, and set isLoading to false.
    const { supabase } = await import('../../lib/supabase')

    const mockSession = {
      access_token: 'tok',
      user: { id: 'user-oauth' },
    } as unknown as import('@supabase/supabase-js').Session

    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
      data: { session: mockSession },
      error: null,
    })

    const fromStub = {
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: { id: 'user-oauth' }, error: null }),
        }),
      }),
      insert: vi.fn().mockResolvedValue({ error: null }),
    }

    vi.mocked(supabase.from).mockReturnValue(fromStub as unknown as ReturnType<typeof supabase.from>)

    // Auth sheet was open before (e.g. user tried a protected action)
    useAuthStore.setState({ isAuthSheetOpen: true })

    await useAuthStore.getState().initialize()

    const state = useAuthStore.getState()
    expect(state.isLoading).toBe(false)
    expect(state.user).toEqual({ id: 'user-oauth' })
    expect(state.isAuthSheetOpen).toBe(false)
  })

  it('sets isLoading false when no session exists', async () => {
    const { supabase } = await import('../../lib/supabase')

    vi.mocked(supabase.auth.getSession).mockResolvedValueOnce({
      data: { session: null },
      error: null,
    })

    await useAuthStore.getState().initialize()

    const state = useAuthStore.getState()
    expect(state.isLoading).toBe(false)
    expect(state.user).toBeNull()
  })
})
