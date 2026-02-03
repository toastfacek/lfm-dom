import { useEffect } from 'react'
import { useSearchStore } from '../stores/search'
import { searchPostsLocally } from '../lib/searchUtils'
import type { Post } from '../lib/types'

export function useSearch(posts: Post[]) {
  const query = useSearchStore((s) => s.query)
  const setResults = useSearchStore((s) => s.setResults)
  const setIsSearching = useSearchStore((s) => s.setIsSearching)
  const setError = useSearchStore((s) => s.setError)

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults(null)
      return
    }

    setIsSearching(true)

    const timer = setTimeout(() => {
      try {
        const results = searchPostsLocally(posts, query)
        setResults(results)
        setError(null)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Search failed')
        setResults([])
      } finally {
        setIsSearching(false)
      }
    }, 150)

    return () => clearTimeout(timer)
  }, [query, posts, setResults, setIsSearching, setError])
}
