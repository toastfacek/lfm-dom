import { create } from 'zustand'
import type { DateFilter, GenderFilter, Post, PostCluster, TransitMode } from '../lib/types'

interface MapState {
  selectedDate: DateFilter
  genderFilter: GenderFilter
  locationFilter: string
  mapCenter: { lat: number; lng: number } | null
  selectedPost: Post | null
  selectedCluster: PostCluster | null
  activePostIndex: number | null
  showFilterMenu: boolean
  showFeedPanel: boolean
  viewTransit: boolean
  transitMode: TransitMode | null
}

interface MapActions {
  setSelectedDate: (date: DateFilter) => void
  setGenderFilter: (filter: GenderFilter) => void
  setLocationFilter: (location: string) => void
  setMapCenter: (center: { lat: number; lng: number } | null) => void
  setSelectedPost: (post: Post | null) => void
  setSelectedCluster: (cluster: PostCluster | null) => void
  setActivePostIndex: (index: number | null) => void
  setShowFilterMenu: (show: boolean) => void
  setShowFeedPanel: (show: boolean) => void
  toggleFeedPanel: () => void
  setViewTransit: (view: boolean) => void
  setTransitMode: (mode: TransitMode | null) => void
  clearSelection: () => void
}

export const useMapStore = create<MapState & MapActions>((set) => ({
  selectedDate: 'all',
  genderFilter: 'all',
  locationFilter: '',
  mapCenter: null,
  selectedPost: null,
  selectedCluster: null,
  activePostIndex: null,
  showFilterMenu: false,
  showFeedPanel: false,
  viewTransit: false,
  transitMode: null,

  setSelectedDate: (date) => set({ selectedDate: date }),
  setGenderFilter: (filter) => set({ genderFilter: filter }),
  setLocationFilter: (location) => set({ locationFilter: location }),
  setMapCenter: (center) => set({ mapCenter: center }),
  setSelectedPost: (post) => set({ selectedPost: post }),
  setSelectedCluster: (cluster) => set({ selectedCluster: cluster }),
  setActivePostIndex: (index) => set({ activePostIndex: index }),
  setShowFilterMenu: (show) => set({ showFilterMenu: show }),
  setShowFeedPanel: (show) => set({ showFeedPanel: show }),
  toggleFeedPanel: () => set((state) => ({ showFeedPanel: !state.showFeedPanel })),
  setViewTransit: (view) => set({ viewTransit: view }),
  setTransitMode: (mode) => set({ transitMode: mode }),
  clearSelection: () => set({ selectedPost: null, selectedCluster: null, activePostIndex: null }),
}))
