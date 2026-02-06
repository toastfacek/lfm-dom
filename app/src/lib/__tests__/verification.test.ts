import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { Post } from '../types'

const mockSupabase = {
  functions: {
    invoke: vi.fn(),
  },
}

vi.mock('../supabase', () => ({
  supabase: mockSupabase,
}))

const { submitVerification } = await import('../verification')

beforeEach(() => {
  vi.clearAllMocks()
})

function makePost(overrides: Partial<Post> = {}): Post {
  return {
    id: '1',
    author: 'Test',
    seeking: 'female',
    location: 'Central Park',
    lat: 40.785091,
    lng: -73.968285,
    date: '2025-01-15',
    content: 'Test post',
    postType: 'location',
    ...overrides,
  }
}

describe('submitVerification', () => {
  it('calls edge function for numeric ids too (no sample fallback)', async () => {
    const post = makePost({ id: '42' })

    mockSupabase.functions.invoke.mockResolvedValue({
      data: { success: true, status: 'pending', conversation_id: null },
      error: null,
    })

    const result = await submitVerification(post, 'red shirt')

    expect(result.status).toBe('pending')
    expect(result.conversationId).toBeNull()
    expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('verify-answer', {
      body: { post_id: '42', answer: 'red shirt' },
    })
  })

  it('calls edge function for real posts (UUID)', async () => {
    const post = makePost({ id: '10000000-0000-0000-0000-000000000001' })

    mockSupabase.functions.invoke.mockResolvedValue({
      data: { success: true, status: 'matched', conversation_id: 'conv-abc' },
      error: null,
    })

    const result = await submitVerification(post, 'blue hat')

    expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('verify-answer', {
      body: { post_id: '10000000-0000-0000-0000-000000000001', answer: 'blue hat' },
    })
    expect(result.status).toBe('matched')
    expect(result.conversationId).toBe('conv-abc')
  })

  it('treats conversation_id as matched even if status is missing', async () => {
    const post = makePost({ id: '10000000-0000-0000-0000-000000000009' })

    mockSupabase.functions.invoke.mockResolvedValue({
      data: { success: true, conversation_id: 'conv-fallback' },
      error: null,
    })

    const result = await submitVerification(post, 'blue hat')

    expect(result.status).toBe('matched')
    expect(result.conversationId).toBe('conv-fallback')
  })

  it('throws on edge function error', async () => {
    const post = makePost({ id: '10000000-0000-0000-0000-000000000001' })

    mockSupabase.functions.invoke.mockResolvedValue({
      data: null,
      error: { message: 'Network error' },
    })

    await expect(submitVerification(post, 'answer')).rejects.toThrow('Network error')
  })

  it('throws on non-success response', async () => {
    const post = makePost({ id: '10000000-0000-0000-0000-000000000001' })

    mockSupabase.functions.invoke.mockResolvedValue({
      data: { success: false, error: 'Wrong answer format' },
      error: null,
    })

    await expect(submitVerification(post, 'answer')).rejects.toThrow('Wrong answer format')
  })

})
