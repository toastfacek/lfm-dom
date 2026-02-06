export type Seeking = 'male' | 'female' | 'na'
export type GenderFilter = 'all' | 'male' | 'female' | 'na'
export type DateFilter = 'all' | '24h' | '3d' | '7d'
export type PostType = 'location' | 'transit'
export type TransitMode = 'subway' | 'bus' | 'rail' | 'plane'
export type ShareResult = 'shared' | 'copied' | 'failed'

export type SubwayColor =
  | 'red' | 'lightgreen' | 'blue' | 'orange' | 'green'
  | 'gray' | 'brown' | 'yellow' | 'purple' | 'cyan'

export type Borough = 'Brooklyn' | 'Queens' | 'Manhattan' | 'The Bronx' | 'Staten Island'
export type RailStation = 'Grand Central Terminal' | 'LIRR'
export type AirportCode = 'LGA' | 'JFK' | 'EWR'

export interface Post {
  id: string
  author: string
  seeking: Seeking
  location: string
  lat: number
  lng: number
  date: string
  createdAt?: string
  content: string
  header?: string
  postType: PostType
  transit?: SubwayColor | 'bus' | 'rail' | 'plane'
  line?: string
  busNumber?: string
  borough?: Borough
  station?: RailStation
  flightNumber?: string
  verificationQuestion?: string
}

export interface PostCluster {
  lat: number
  lng: number
  posts: Post[]
  isCluster: boolean
}

export interface Message {
  id: string
  text: string
  isFromMe: boolean
  timestamp: string
}

export interface Conversation {
  id: string
  otherPerson: string
  location: string
  lastMessage: string
  isFromMe: boolean
  timestamp: string
  unreadCount: number
  originalPost: {
    author: string
    content: string
  }
  messages: Message[]
}

export type Tab = 'discover' | 'post' | 'messages' | 'profile'
