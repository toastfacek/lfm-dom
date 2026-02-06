import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { User } from '@supabase/supabase-js'

// Mock supabase before importing the store
const mockSupabase = {
  auth: {
    getUser: vi.fn(),
  },
  from: vi.fn(),
  channel: vi.fn(),
}

vi.mock('../../lib/supabase', () => ({
  supabase: mockSupabase,
}))

vi.mock('../../lib/constants', () => ({
  SAMPLE_CONVERSATIONS: [],
}))

// Import after mocks are set up
const { useConversationsStore } = await import('../conversations')
const { useAuthStore } = await import('../auth')

function makeAuthUser(id: string): User {
  return { id } as User
}

function createHiddenTableStub(hiddenRows: Array<{ message_id: string }> = []) {
  const eq = vi.fn().mockResolvedValue({ data: hiddenRows, error: null })
  const select = vi.fn().mockReturnValue({ eq })
  return { select, eq }
}

beforeEach(() => {
  vi.clearAllMocks()
  // Reset store state
  useConversationsStore.setState({
    conversations: [],
    selectedConversation: null,
    replyText: '',
    isLoading: false,
    error: null,
  })
  useAuthStore.setState({ user: null })
})

describe('fetchConversations', () => {
  it('maps conversations correctly when current user is participant_1', async () => {
    const userId = 'user-1'
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: userId } },
    })

    const dbConversation = {
      id: 'conv-1',
      participant_1: userId,
      participant_2: 'user-2',
      created_at: '2025-01-15T10:00:00Z',
      p1_user: { display_name: 'Me' },
      p2_user: { display_name: 'Alice' },
      post: {
        location_name: 'Central Park',
        content: 'Saw you reading',
        pseudonym: 'Reader in Green',
      },
      last_messages: [
        { content: 'Hello', created_at: '2025-01-15T10:00:00Z', sender_id: userId },
        { content: 'Hi back', created_at: '2025-01-15T11:00:00Z', sender_id: 'user-2' },
      ],
    }

    const mockUnreadIs = vi.fn().mockResolvedValue({ data: [], error: null })
    const mockUnreadNeq = vi.fn().mockReturnValue({ is: mockUnreadIs })
    const mockUnreadIn = vi.fn().mockReturnValue({ neq: mockUnreadNeq })
    const mockUnreadSelect = vi.fn().mockReturnValue({ in: mockUnreadIn })
    const hiddenStub = createHiddenTableStub()

    const mockSelect = vi.fn().mockReturnValue({
      or: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: [dbConversation],
          error: null,
        }),
      }),
    })
    mockSupabase.from.mockImplementation((table) => {
      if (table === 'conversations') return { select: mockSelect }
      if (table === 'messages') return { select: mockUnreadSelect }
      if (table === 'message_hidden_users') return { select: hiddenStub.select }
      return {}
    })

    await useConversationsStore.getState().fetchConversations()

    const state = useConversationsStore.getState()
    expect(state.conversations).toHaveLength(1)
    expect(state.conversations[0].otherPerson).toBe('Alice')
    expect(state.conversations[0].location).toBe('Central Park')
    expect(state.conversations[0].originalPost.author).toBe('Reader in Green')
    // Last message is the last element of the array
    expect(state.conversations[0].lastMessage).toBe('Hi back')
    expect(state.conversations[0].isFromMe).toBe(false)
  })

  it('maps conversations correctly when current user is participant_2', async () => {
    const userId = 'user-2'
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: userId } },
    })

    const dbConversation = {
      id: 'conv-1',
      participant_1: 'user-1',
      participant_2: userId,
      created_at: '2025-01-15T10:00:00Z',
      p1_user: { display_name: 'Bob' },
      p2_user: { display_name: 'Me' },
      post: {
        location_name: 'Union Square',
        content: 'Coffee shop encounter',
        pseudonym: 'Blue Beanie',
      },
      last_messages: [
        { content: 'Hey there', created_at: '2025-01-15T10:00:00Z', sender_id: 'user-1' },
      ],
    }

    const mockUnreadIs = vi.fn().mockResolvedValue({ data: [], error: null })
    const mockUnreadNeq = vi.fn().mockReturnValue({ is: mockUnreadIs })
    const mockUnreadIn = vi.fn().mockReturnValue({ neq: mockUnreadNeq })
    const mockUnreadSelect = vi.fn().mockReturnValue({ in: mockUnreadIn })
    const hiddenStub = createHiddenTableStub()

    const mockSelect = vi.fn().mockReturnValue({
      or: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: [dbConversation],
          error: null,
        }),
      }),
    })
    mockSupabase.from.mockImplementation((table) => {
      if (table === 'conversations') return { select: mockSelect }
      if (table === 'messages') return { select: mockUnreadSelect }
      if (table === 'message_hidden_users') return { select: hiddenStub.select }
      return {}
    })

    await useConversationsStore.getState().fetchConversations()

    const state = useConversationsStore.getState()
    expect(state.conversations).toHaveLength(1)
    // When current user is participant_2, other person is p1_user
    expect(state.conversations[0].otherPerson).toBe('Bob')
    expect(state.conversations[0].originalPost.author).toBe('Blue Beanie')
  })

  it('handles missing user data gracefully', async () => {
    const userId = 'user-1'
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: userId } },
    })

    const dbConversation = {
      id: 'conv-1',
      participant_1: userId,
      participant_2: 'user-2',
      created_at: '2025-01-15T10:00:00Z',
      p1_user: null,
      p2_user: null,
      post: null,
      last_messages: [],
    }

    const mockUnreadIs = vi.fn().mockResolvedValue({ data: [], error: null })
    const mockUnreadNeq = vi.fn().mockReturnValue({ is: mockUnreadIs })
    const mockUnreadIn = vi.fn().mockReturnValue({ neq: mockUnreadNeq })
    const mockUnreadSelect = vi.fn().mockReturnValue({ in: mockUnreadIn })
    const hiddenStub = createHiddenTableStub()

    const mockSelect = vi.fn().mockReturnValue({
      or: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: [dbConversation],
          error: null,
        }),
      }),
    })
    mockSupabase.from.mockImplementation((table) => {
      if (table === 'conversations') return { select: mockSelect }
      if (table === 'messages') return { select: mockUnreadSelect }
      if (table === 'message_hidden_users') return { select: hiddenStub.select }
      return {}
    })

    await useConversationsStore.getState().fetchConversations()

    const state = useConversationsStore.getState()
    expect(state.conversations).toHaveLength(1)
    expect(state.conversations[0].otherPerson).toBe('Unknown')
    expect(state.conversations[0].location).toBe('Unknown location')
    expect(state.conversations[0].lastMessage).toBe('')
  })

  it('returns early when user is not authenticated', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
    })

    await useConversationsStore.getState().fetchConversations()

    // Should not have called supabase.from since there's no user
    expect(mockSupabase.from).not.toHaveBeenCalled()
  })

  it('handles supabase query errors', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: 'user-1' } },
    })

    const mockSelect = vi.fn().mockReturnValue({
      or: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: null,
          error: { message: 'DB error' },
        }),
      }),
    })
    mockSupabase.from.mockReturnValue({ select: mockSelect })

    await useConversationsStore.getState().fetchConversations()

    const state = useConversationsStore.getState()
    expect(state.error).toBe('Failed to load conversations')
    expect(state.isLoading).toBe(false)
  })

  it('excludes hidden messages from previews and unread counts', async () => {
    const userId = 'user-1'
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: userId } },
    })

    const dbConversation = {
      id: 'conv-1',
      participant_1: userId,
      participant_2: 'user-2',
      created_at: '2025-01-15T10:00:00Z',
      p1_user: { display_name: 'Me' },
      p2_user: { display_name: 'Alice' },
      post: {
        location_name: 'Central Park',
        content: 'Saw you reading',
        author: { display_name: 'Me' },
      },
      last_messages: [
        { id: 'm1', content: 'older visible', created_at: '2025-01-15T10:00:00Z', sender_id: 'user-2' },
        { id: 'm2', content: 'latest hidden', created_at: '2025-01-15T11:00:00Z', sender_id: 'user-2' },
      ],
    }

    const mockUnreadIs = vi.fn().mockResolvedValue({
      data: [
        { id: 'm2', conversation_id: 'conv-1' },
        { id: 'm3', conversation_id: 'conv-1' },
      ],
      error: null,
    })
    const mockUnreadNeq = vi.fn().mockReturnValue({ is: mockUnreadIs })
    const mockUnreadIn = vi.fn().mockReturnValue({ neq: mockUnreadNeq })
    const mockUnreadSelect = vi.fn().mockReturnValue({ in: mockUnreadIn })

    const hiddenStub = createHiddenTableStub([{ message_id: 'm2' }])

    const mockSelect = vi.fn().mockReturnValue({
      or: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({
          data: [dbConversation],
          error: null,
        }),
      }),
    })

    mockSupabase.from.mockImplementation((table) => {
      if (table === 'conversations') return { select: mockSelect }
      if (table === 'messages') return { select: mockUnreadSelect }
      if (table === 'message_hidden_users') return { select: hiddenStub.select }
      return {}
    })

    await useConversationsStore.getState().fetchConversations()

    const state = useConversationsStore.getState()
    expect(state.conversations).toHaveLength(1)
    expect(state.conversations[0].lastMessage).toBe('older visible')
    expect(state.conversations[0].unreadCount).toBe(1)
  })
})

describe('sendMessageToSupabase', () => {
  it('inserts message with correct fields', async () => {
    const userId = 'user-1'
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: userId } },
    })

    const mockInsert = vi.fn().mockResolvedValue({ error: null })
    mockSupabase.from.mockReturnValue({ insert: mockInsert })

    await useConversationsStore.getState().sendMessageToSupabase('conv-1', 'Hello!')

    expect(mockSupabase.from).toHaveBeenCalledWith('messages')
    expect(mockInsert).toHaveBeenCalledWith({
      conversation_id: 'conv-1',
      sender_id: userId,
      content: 'Hello!',
    })
  })

  it('throws when not authenticated', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
    })

    await expect(
      useConversationsStore.getState().sendMessageToSupabase('conv-1', 'Hello!'),
    ).rejects.toThrow('Not authenticated')
  })
})

describe('markMessagesAsRead', () => {
  it('updates messages with correct filters', async () => {
    const userId = 'user-1'
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: userId } },
    })

    const mockIs = vi.fn().mockResolvedValue({ error: null })
    const mockNeq = vi.fn().mockReturnValue({ is: mockIs })
    const mockEq = vi.fn().mockReturnValue({ neq: mockNeq })
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockEq })
    mockSupabase.from.mockReturnValue({ update: mockUpdate })

    await useConversationsStore.getState().markMessagesAsRead('conv-1')

    expect(mockSupabase.from).toHaveBeenCalledWith('messages')
    expect(mockUpdate).toHaveBeenCalledWith({ read_at: expect.any(String) })
    expect(mockEq).toHaveBeenCalledWith('conversation_id', 'conv-1')
    expect(mockNeq).toHaveBeenCalledWith('sender_id', userId)
    expect(mockIs).toHaveBeenCalledWith('read_at', null)
  })

  it('is a no-op when not authenticated', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
    })

    await useConversationsStore.getState().markMessagesAsRead('conv-1')

    expect(mockSupabase.from).not.toHaveBeenCalled()
  })
})

describe('hideInboundMessage', () => {
  it('inserts a hidden-message row for the authenticated user', async () => {
    const userId = 'user-1'
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: { id: userId } },
    })

    const mockInsert = vi.fn().mockResolvedValue({ error: null })
    mockSupabase.from.mockImplementation((table) => {
      if (table === 'message_hidden_users') return { insert: mockInsert }
      return {}
    })

    await useConversationsStore.getState().hideInboundMessage('msg-1')

    expect(mockSupabase.from).toHaveBeenCalledWith('message_hidden_users')
    expect(mockInsert).toHaveBeenCalledWith({
      message_id: 'msg-1',
      user_id: userId,
    })
  })

  it('throws when user is not authenticated', async () => {
    mockSupabase.auth.getUser.mockResolvedValue({
      data: { user: null },
    })

    await expect(
      useConversationsStore.getState().hideInboundMessage('msg-1'),
    ).rejects.toThrow('Not authenticated')
  })
})

describe('receiveMessagePreview', () => {
  it('bumps conversation to top and increments unread for incoming messages', () => {
    useAuthStore.setState({ user: makeAuthUser('user-1') })
    useConversationsStore.setState({
      conversations: [
        {
          id: 'conv-1',
          otherPerson: 'A',
          location: 'Loc 1',
          lastMessage: 'old',
          isFromMe: false,
          timestamp: 'old',
          unreadCount: 0,
          originalPost: { author: 'A', content: 'x' },
          messages: [],
        },
        {
          id: 'conv-2',
          otherPerson: 'B',
          location: 'Loc 2',
          lastMessage: 'old',
          isFromMe: false,
          timestamp: 'old',
          unreadCount: 0,
          originalPost: { author: 'B', content: 'y' },
          messages: [],
        },
      ],
    })

    useConversationsStore.getState().receiveMessagePreview('conv-2', {
      text: 'new inbound',
      senderId: 'user-2',
      createdAt: '2025-01-15T11:00:00Z',
    })

    const state = useConversationsStore.getState()
    expect(state.conversations[0].id).toBe('conv-2')
    expect(state.conversations[0].lastMessage).toBe('new inbound')
    expect(state.conversations[0].isFromMe).toBe(false)
    expect(state.conversations[0].unreadCount).toBe(1)
  })

  it('does not increment unread when selected conversation is active', () => {
    useAuthStore.setState({ user: makeAuthUser('user-1') })
    const activeConversation = {
      id: 'conv-2',
      otherPerson: 'B',
      location: 'Loc 2',
      lastMessage: 'old',
      isFromMe: false,
      timestamp: 'old',
      unreadCount: 0,
      originalPost: { author: 'B', content: 'y' },
      messages: [],
    }

    useConversationsStore.setState({
      conversations: [activeConversation],
      selectedConversation: activeConversation,
    })

    useConversationsStore.getState().receiveMessagePreview('conv-2', {
      text: 'active chat message',
      senderId: 'user-2',
      createdAt: '2025-01-15T11:05:00Z',
    })

    const state = useConversationsStore.getState()
    expect(state.conversations[0].unreadCount).toBe(0)
    expect(state.selectedConversation?.lastMessage).toBe('active chat message')
  })

  it('does not increment unread for current user messages', () => {
    useAuthStore.setState({ user: makeAuthUser('user-1') })
    useConversationsStore.setState({
      conversations: [
        {
          id: 'conv-1',
          otherPerson: 'A',
          location: 'Loc 1',
          lastMessage: 'old',
          isFromMe: false,
          timestamp: 'old',
          unreadCount: 0,
          originalPost: { author: 'A', content: 'x' },
          messages: [],
        },
      ],
    })

    useConversationsStore.getState().receiveMessagePreview('conv-1', {
      text: 'my own message',
      senderId: 'user-1',
      createdAt: '2025-01-15T11:10:00Z',
    })

    const state = useConversationsStore.getState()
    expect(state.conversations[0].isFromMe).toBe(true)
    expect(state.conversations[0].unreadCount).toBe(0)
  })
})
