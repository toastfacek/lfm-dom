import { create } from 'zustand'
import type { Seeking } from '../lib/types'

interface PostCreationState {
  droppedPin: { lat: number; lng: number } | null
  selectedPlace: { name: string; lat: number; lng: number } | null
  content: string
  seeking: Seeking
  header: string
  locationName: string
  verificationQuestion: string
  verificationAnswer: string
}

interface PostCreationActions {
  setDroppedPin: (pin: { lat: number; lng: number } | null) => void
  setSelectedPlace: (
    place: { name: string; lat: number; lng: number } | null,
  ) => void
  setContent: (content: string) => void
  setSeeking: (seeking: Seeking) => void
  setHeader: (header: string) => void
  setLocationName: (name: string) => void
  setVerificationQuestion: (question: string) => void
  setVerificationAnswer: (answer: string) => void
  resetForm: () => void
}

const initialState: PostCreationState = {
  droppedPin: null,
  selectedPlace: null,
  content: '',
  seeking: 'female',
  header: '',
  locationName: '',
  verificationQuestion: '',
  verificationAnswer: '',
}

export const usePostCreationStore = create<
  PostCreationState & PostCreationActions
>((set) => ({
  ...initialState,

  setDroppedPin: (pin) => set({ droppedPin: pin }),
  setSelectedPlace: (place) => set({ selectedPlace: place }),
  setContent: (content) => set({ content }),
  setSeeking: (seeking) => set({ seeking }),
  setHeader: (header) => set({ header }),
  setLocationName: (name) => set({ locationName: name }),
  setVerificationQuestion: (question) =>
    set({ verificationQuestion: question }),
  setVerificationAnswer: (answer) => set({ verificationAnswer: answer }),
  resetForm: () => set(initialState),
}))
