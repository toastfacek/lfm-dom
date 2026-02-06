import { useEffect, useRef } from 'react'
import { useSearchStore } from '../stores/search'
import { supabase } from '../lib/supabase'

interface MapCenter {
  lat: number
  lng: number
}

interface SearchFunctionResult {
  id: string
  similarity: number
}

export function useSearch(mapCenter: MapCenter | null) {
  const query = useSearchStore((s) => s.query)
  const setResults = useSearchStore((s) => s.setResults)
  const setIsSearching = useSearchStore((s) => s.setIsSearching)
  const setError = useSearchStore((s) => s.setError)
  const latestRequestRef = useRef(0)

  useEffect(() => {
    const trimmed = query.trim()

    if (trimmed.length < 3) {
      setResults(null)
      setError(null)
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    const requestId = latestRequestRef.current + 1
    latestRequestRef.current = requestId

    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase.functions.invoke('search-posts', {
          body: {
            query: trimmed,
            lat: mapCenter?.lat ?? null,
            lng: mapCenter?.lng ?? null,
            radius_meters: 10000,
          },
        })

        if (requestId !== latestRequestRef.current) return

        if (error) {
          const detail = (data && typeof data === 'object' && 'error' in data)
            ? String(data.error)
            : (error.message || 'Search failed')
          throw new Error(detail)
        }

        const rawResults = data && typeof data === 'object' && Array.isArray(data.results)
          ? data.results as SearchFunctionResult[]
          : []
        const results = rawResults
          .filter((row) => typeof row.id === 'string')
          .map((row) => ({
            id: row.id,
            similarity: typeof row.similarity === 'number' ? row.similarity : 0,
          }))
        setResults(results)
        setError(null)
      } catch (e) {
        if (requestId !== latestRequestRef.current) return
        setError(e instanceof Error ? e.message : 'Search failed')
        setResults([])
      } finally {
        if (requestId === latestRequestRef.current) {
          setIsSearching(false)
        }
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [query, mapCenter, setResults, setIsSearching, setError])
}
