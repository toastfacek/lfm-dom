import { create } from 'zustand'
import type { Tab } from '../lib/types'

type CreatePostMode = 'pinMap' | 'establishment' | 'transit' | null

interface NavigationState {
  activeTab: Tab
  createPostMode: CreatePostMode
}

interface NavigationActions {
  setActiveTab: (tab: Tab) => void
  setCreatePostMode: (mode: CreatePostMode) => void
  resetPostFlow: () => void
}

export const useNavigationStore = create<NavigationState & NavigationActions>(
  (set) => ({
    activeTab: 'discover',
    createPostMode: null,

    setActiveTab: (tab) => set({ activeTab: tab }),
    setCreatePostMode: (mode) => set({ createPostMode: mode }),
    resetPostFlow: () => set({ createPostMode: null }),
  }),
)
