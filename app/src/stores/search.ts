import { create } from 'zustand'

export interface SearchResult {
  id: string
  similarity: number
}

interface SearchState {
  query: string
  results: SearchResult[] | null // null = no active search, [] = no matches
  isSearching: boolean
  error: string | null
}

interface SearchActions {
  setQuery: (query: string) => void
  setResults: (results: SearchResult[] | null) => void
  setIsSearching: (loading: boolean) => void
  setError: (error: string | null) => void
  clearSearch: () => void
}

export const useSearchStore = create<SearchState & SearchActions>((set) => ({
  query: '',
  results: null,
  isSearching: false,
  error: null,

  setQuery: (query) => set({ query }),
  setResults: (results) => set({ results }),
  setIsSearching: (isSearching) => set({ isSearching }),
  setError: (error) => set({ error }),
  clearSearch: () => set({ query: '', results: null, isSearching: false, error: null }),
}))
