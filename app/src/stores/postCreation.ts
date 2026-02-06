import { create } from 'zustand'
import type { Seeking, PostType, TransitMode, SubwayColor, Borough, RailStation } from '../lib/types'

export interface TransitMeta {
  mode: TransitMode
  line?: string
  color?: SubwayColor
  busNumber?: string
  borough?: Borough
  station?: RailStation
}

interface PostCreationState {
  droppedPin: { lat: number; lng: number } | null
  selectedPlace: { name: string; lat: number; lng: number } | null
  content: string
  pseudonym: string
  seeking: Seeking
  header: string
  locationName: string
  verificationQuestion: string
  verificationAnswer: string
  postType: PostType
  transitMeta: TransitMeta | null
}

interface PostCreationActions {
  setDroppedPin: (pin: { lat: number; lng: number } | null) => void
  setSelectedPlace: (
    place: { name: string; lat: number; lng: number } | null,
  ) => void
  setContent: (content: string) => void
  setPseudonym: (pseudonym: string) => void
  setSeeking: (seeking: Seeking) => void
  setHeader: (header: string) => void
  setLocationName: (name: string) => void
  setVerificationQuestion: (question: string) => void
  setVerificationAnswer: (answer: string) => void
  setPostType: (postType: PostType) => void
  setTransitMeta: (meta: TransitMeta | null) => void
  resetForm: () => void
}

const initialState: PostCreationState = {
  droppedPin: null,
  selectedPlace: null,
  content: '',
  pseudonym: '',
  seeking: 'female',
  header: '',
  locationName: '',
  verificationQuestion: '',
  verificationAnswer: '',
  postType: 'location',
  transitMeta: null,
}

export const usePostCreationStore = create<
  PostCreationState & PostCreationActions
>((set) => ({
  ...initialState,

  setDroppedPin: (pin) => set({ droppedPin: pin }),
  setSelectedPlace: (place) => set({ selectedPlace: place }),
  setContent: (content) => set({ content }),
  setPseudonym: (pseudonym) => set({ pseudonym }),
  setSeeking: (seeking) => set({ seeking }),
  setHeader: (header) => set({ header }),
  setLocationName: (name) => set({ locationName: name }),
  setVerificationQuestion: (question) =>
    set({ verificationQuestion: question }),
  setVerificationAnswer: (answer) => set({ verificationAnswer: answer }),
  setPostType: (postType) => set({ postType }),
  setTransitMeta: (meta) => set({ transitMeta: meta }),
  resetForm: () => set(initialState),
}))
