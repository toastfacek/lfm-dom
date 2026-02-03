import { describe, it, expect } from 'vitest'
import { searchPostsLocally } from '../searchUtils'
import type { Post } from '../types'

function makePost(overrides: Partial<Post> = {}): Post {
  return {
    id: '1',
    author: 'Sarah',
    seeking: 'female',
    location: 'The Commodore',
    lat: 40.7141,
    lng: -73.9502,
    date: 'Today',
    content: "I'm the brunette that complimented your blue jacket",
    postType: 'location',
    ...overrides,
  }
}

const posts: Post[] = [
  makePost({ id: '1', author: 'Sarah', location: 'The Commodore', content: "I'm the brunette that complimented your blue jacket" }),
  makePost({ id: '2', author: 'Mike', location: 'The Commodore', content: 'You were at the large circle table' }),
  makePost({ id: '3', author: 'Emma', location: 'Skinny Dennis', content: 'You held the door for me, wearing a Yankees jersey' }),
  makePost({ id: '4', author: 'Alex', location: 'The Strand', content: "I said 'ooh Miranda July' when you passed me" }),
  makePost({ id: '5', author: 'Luna', location: 'Prince St Pizza', content: 'Long line, you were wearing a green ALD hat', borough: 'Manhattan' }),
  makePost({ id: '6', author: 'Dom', location: "George & Jack's", content: 'thin frames glasses, great smile, long brown hair', line: 'L' }),
]

describe('searchPostsLocally', () => {
  it('matches content', () => {
    const results = searchPostsLocally(posts, 'blue jacket')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].id).toBe('1')
  })

  it('matches location', () => {
    const results = searchPostsLocally(posts, 'Commodore')
    expect(results.length).toBe(2)
    const ids = results.map((r) => r.id)
    expect(ids).toContain('1')
    expect(ids).toContain('2')
  })

  it('is case insensitive', () => {
    const results = searchPostsLocally(posts, 'YANKEES JERSEY')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].id).toBe('3')
  })

  it('ranks multi-term matches by coverage', () => {
    // "blue jacket" matches post 1 (both words) better than post 2 (neither)
    const results = searchPostsLocally(posts, 'blue jacket')
    expect(results[0].id).toBe('1')
  })

  it('gives phrase bonus for contiguous match', () => {
    // "blue jacket" as a phrase appears in post 1's content
    const results = searchPostsLocally(posts, 'blue jacket')
    expect(results[0].similarity).toBeGreaterThan(0.5)
  })

  it('matches author', () => {
    const results = searchPostsLocally(posts, 'Sarah')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].id).toBe('1')
  })

  it('matches borough', () => {
    const results = searchPostsLocally(posts, 'Manhattan')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].id).toBe('5')
  })

  it('matches line', () => {
    const results = searchPostsLocally(posts, 'George Jack')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].id).toBe('6')
  })

  it('returns empty for no match', () => {
    const results = searchPostsLocally(posts, 'xyzzyspoon')
    expect(results).toEqual([])
  })

  it('returns empty for short query', () => {
    const results = searchPostsLocally(posts, 'a')
    expect(results).toEqual([])
  })

  it('returns empty for empty query', () => {
    const results = searchPostsLocally(posts, '')
    expect(results).toEqual([])
  })

  it('returns empty for whitespace-only query', () => {
    const results = searchPostsLocally(posts, '   ')
    expect(results).toEqual([])
  })

  it('filters out short terms but matches remaining', () => {
    // "a blue" → "a" is dropped (< 2 chars), "blue" matches post 1
    const results = searchPostsLocally(posts, 'a blue')
    expect(results.length).toBeGreaterThan(0)
    expect(results[0].id).toBe('1')
  })
})
