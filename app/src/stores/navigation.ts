import { create } from 'zustand'
import type { Tab } from '../lib/types'

type CreatePostMode = 'pinMap' | 'establishment' | 'transit' | null

interface NavigationState {
  activeTab: Tab
  createPostMode: CreatePostMode
  messagesDrawerOpen: boolean
  drawerConversationId: string | null
}

interface NavigationActions {
  setActiveTab: (tab: Tab) => void
  setCreatePostMode: (mode: CreatePostMode) => void
  resetPostFlow: () => void
  openMessagesDrawer: (conversationId?: string) => void
  closeMessagesDrawer: () => void
}

export const useNavigationStore = create<NavigationState & NavigationActions>(
  (set) => ({
    activeTab: 'discover',
    createPostMode: null,
    messagesDrawerOpen: false,
    drawerConversationId: null,

    setActiveTab: (tab) => set({ activeTab: tab }),
    setCreatePostMode: (mode) => set({ createPostMode: mode }),
    resetPostFlow: () => set({ createPostMode: null }),
    openMessagesDrawer: (conversationId) =>
      set({ messagesDrawerOpen: true, drawerConversationId: conversationId ?? null }),
    closeMessagesDrawer: () =>
      set({ messagesDrawerOpen: false, drawerConversationId: null }),
  }),
)
