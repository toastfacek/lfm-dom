import { useEffect, useRef } from 'react'
import { useSearchStore, type SearchResult } from '../stores/search'
import { supabase } from '../lib/supabase'

interface MapCenter {
  lat: number
  lng: number
}

interface SearchFunctionResult {
  id: string
  similarity: number
}

function areResultsEqual(a: SearchResult[] | null, b: SearchResult[] | null): boolean {
  if (a === b) return true
  if (a === null || b === null) return a === b
  if (a.length !== b.length) return false

  for (let i = 0; i < a.length; i += 1) {
    if (a[i].id !== b[i].id) return false
    if (a[i].similarity !== b[i].similarity) return false
  }

  return true
}

export function useSearch(mapCenter: MapCenter | null) {
  const query = useSearchStore((s) => s.query)
  const setResults = useSearchStore((s) => s.setResults)
  const setIsSearching = useSearchStore((s) => s.setIsSearching)
  const setError = useSearchStore((s) => s.setError)
  const latestRequestRef = useRef(0)
  const mapCenterRef = useRef<MapCenter | null>(mapCenter)

  useEffect(() => {
    mapCenterRef.current = mapCenter
  }, [mapCenter])

  useEffect(() => {
    const trimmed = query.trim()

    if (trimmed.length < 3) {
      latestRequestRef.current += 1
      if (useSearchStore.getState().results !== null) {
        setResults(null)
      }
      setError(null)
      setIsSearching(false)
      return
    }

    setIsSearching(true)
    const requestId = latestRequestRef.current + 1
    latestRequestRef.current = requestId

    const timer = setTimeout(async () => {
      try {
        const activeCenter = mapCenterRef.current
        const { data, error } = await supabase.functions.invoke('search-posts', {
          body: {
            query: trimmed,
            lat: activeCenter?.lat ?? null,
            lng: activeCenter?.lng ?? null,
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
        if (!areResultsEqual(useSearchStore.getState().results, results)) {
          setResults(results)
        }
        setError(null)
      } catch (e) {
        if (requestId !== latestRequestRef.current) return
        setError(e instanceof Error ? e.message : 'Search failed')
      } finally {
        if (requestId === latestRequestRef.current) {
          setIsSearching(false)
        }
      }
    }, 400)

    return () => clearTimeout(timer)
  }, [query, setResults, setIsSearching, setError])
}
