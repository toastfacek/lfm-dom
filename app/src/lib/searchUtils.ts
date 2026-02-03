import type { Post } from './types'
import type { SearchResult } from '../stores/search'

/**
 * Client-side text search against in-memory posts.
 * Returns results sorted by relevance (highest first).
 */
export function searchPostsLocally(
  posts: Post[],
  query: string,
): SearchResult[] {
  const trimmed = query.trim().toLowerCase()
  if (trimmed.length < 2) return []

  const terms = trimmed.split(/\s+/).filter((t) => t.length >= 2)
  if (terms.length === 0) return []

  const scored: SearchResult[] = []

  for (const post of posts) {
    // Build searchable text from all relevant fields
    const fields = [
      post.content,
      post.location,
      post.header,
      post.author,
      post.line,
      post.station,
      post.borough,
    ]
    const text = fields.filter(Boolean).join(' ').toLowerCase()

    // Count how many terms match
    let matchedTerms = 0
    for (const term of terms) {
      if (text.includes(term)) matchedTerms++
    }

    if (matchedTerms === 0) continue

    // Base score: fraction of terms matched
    let similarity = matchedTerms / terms.length

    // Bonus for full phrase match (contiguous substring)
    if (terms.length > 1 && text.includes(trimmed)) {
      similarity += 0.2
    }

    // Cap at 1.0
    similarity = Math.min(similarity, 1.0)

    scored.push({ id: post.id, similarity })
  }

  // Sort by similarity descending
  scored.sort((a, b) => b.similarity - a.similarity)

  return scored
}
