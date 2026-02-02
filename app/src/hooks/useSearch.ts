import { useEffect } from 'react'
import { useSearchStore } from '../stores/search'
import { supabase } from '../lib/supabase'

export function useSearch() {
  const query = useSearchStore((s) => s.query)
  const setResults = useSearchStore((s) => s.setResults)
  const setIsSearching = useSearchStore((s) => s.setIsSearching)
  const setError = useSearchStore((s) => s.setError)

  useEffect(() => {
    if (query.trim().length < 3) {
      setResults(null)
      return
    }

    const timer = setTimeout(async () => {
      setIsSearching(true)
      setError(null)

      try {
        const { data, error } = await supabase.functions.invoke('search-posts', {
          body: { query: query.trim() },
        })

        if (error) throw error
        setResults(data.results ?? [])
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Search failed')
        setResults([])
      } finally {
        setIsSearching(false)
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [query, setResults, setIsSearching, setError])
}
