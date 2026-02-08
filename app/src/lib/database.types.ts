// Auto-generated types will replace this file once the Supabase project is live.
// Run: npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          created_at: string
          username: string
          display_name: string | null
          avatar_url: string | null
          seeking: 'male' | 'female' | 'all' | null
          is_anonymous: boolean
          posts_this_week: number
          week_reset_at: string
          subscription_tier: 'free' | 'premium'
        }
        Insert: {
          id?: string
          created_at?: string
          username?: string
          display_name?: string | null
          avatar_url?: string | null
          seeking?: 'male' | 'female' | 'all' | null
          is_anonymous?: boolean
          posts_this_week?: number
          week_reset_at?: string
          subscription_tier?: 'free' | 'premium'
        }
        Update: {
          id?: string
          created_at?: string
          username?: string
          display_name?: string | null
          avatar_url?: string | null
          seeking?: 'male' | 'female' | 'all' | null
          is_anonymous?: boolean
          posts_this_week?: number
          week_reset_at?: string
          subscription_tier?: 'free' | 'premium'
        }
        Relationships: []
      }
      posts: {
        Row: {
          id: string
          author_id: string
          created_at: string
          expires_at: string | null
          content: string
          pseudonym: string | null
          header: string | null
          seeking: 'male' | 'female' | 'na'
          location_name: string | null
          location_point: unknown | null // PostGIS geography type
          post_type: 'location' | 'transit'
          transit_mode: 'subway' | 'bus' | 'rail' | 'plane' | null
          transit_line: string | null
          transit_color: string | null
          bus_number: string | null
          borough: string | null
          rail_station: string | null
          airport_code: 'LGA' | 'JFK' | 'EWR' | null
          flight_number: string | null
          verification_question: string | null
          verification_answer_hash: string | null
          search_vector: unknown | null
          is_expired: boolean
        }
        Insert: {
          id?: string
          author_id: string
          created_at?: string
          expires_at?: string | null
          content: string
          pseudonym?: string | null
          header?: string | null
          seeking: 'male' | 'female' | 'na'
          location_name?: string | null
          location_point?: unknown | null
          post_type: 'location' | 'transit'
          transit_mode?: 'subway' | 'bus' | 'rail' | 'plane' | null
          transit_line?: string | null
          transit_color?: string | null
          bus_number?: string | null
          borough?: string | null
          rail_station?: string | null
          airport_code?: 'LGA' | 'JFK' | 'EWR' | null
          flight_number?: string | null
          verification_question?: string | null
          verification_answer_hash?: string | null
          is_expired?: boolean
        }
        Update: {
          id?: string
          author_id?: string
          created_at?: string
          expires_at?: string | null
          content?: string
          pseudonym?: string | null
          header?: string | null
          seeking?: 'male' | 'female' | 'na'
          location_name?: string | null
          location_point?: unknown | null
          post_type?: 'location' | 'transit'
          transit_mode?: 'subway' | 'bus' | 'rail' | 'plane' | null
          transit_line?: string | null
          transit_color?: string | null
          bus_number?: string | null
          borough?: string | null
          rail_station?: string | null
          airport_code?: 'LGA' | 'JFK' | 'EWR' | null
          flight_number?: string | null
          verification_question?: string | null
          verification_answer_hash?: string | null
          is_expired?: boolean
        }
        Relationships: []
      }
      verification_attempts: {
        Row: {
          id: string
          post_id: string
          user_id: string
          answer_given: string
          was_correct: boolean
          status: 'pending' | 'matched' | 'rejected'
          matched_at: string | null
          attempted_at: string
        }
        Insert: {
          id?: string
          post_id: string
          user_id: string
          answer_given: string
          was_correct: boolean
          status?: 'pending' | 'matched' | 'rejected'
          matched_at?: string | null
          attempted_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          user_id?: string
          answer_given?: string
          was_correct?: boolean
          status?: 'pending' | 'matched' | 'rejected'
          matched_at?: string | null
          attempted_at?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          id: string
          post_id: string
          participant_1: string
          participant_2: string
          created_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          post_id: string
          participant_1: string
          participant_2: string
          created_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          post_id?: string
          participant_1?: string
          participant_2?: string
          created_at?: string
          is_active?: boolean
        }
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          conversation_id: string
          sender_id: string
          content: string
          content_type: 'text' | 'image' | 'contact_share'
          created_at: string
          read_at: string | null
        }
        Insert: {
          id?: string
          conversation_id: string
          sender_id: string
          content: string
          content_type?: 'text' | 'image' | 'contact_share'
          created_at?: string
          read_at?: string | null
        }
        Update: {
          id?: string
          conversation_id?: string
          sender_id?: string
          content?: string
          content_type?: 'text' | 'image' | 'contact_share'
          created_at?: string
          read_at?: string | null
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          id: string
          post_id: string
          author_id: string
          parent_comment_id: string | null
          created_at: string
          updated_at: string
          body: string
          link_url: string | null
          deleted_at: string | null
        }
        Insert: {
          id?: string
          post_id: string
          author_id: string
          parent_comment_id?: string | null
          created_at?: string
          updated_at?: string
          body: string
          link_url?: string | null
          deleted_at?: string | null
        }
        Update: {
          id?: string
          post_id?: string
          author_id?: string
          parent_comment_id?: string | null
          created_at?: string
          updated_at?: string
          body?: string
          link_url?: string | null
          deleted_at?: string | null
        }
        Relationships: []
      }
      post_comment_media: {
        Row: {
          id: string
          comment_id: string
          created_at: string
          media_type: 'image'
          public_url: string
          width: number | null
          height: number | null
        }
        Insert: {
          id?: string
          comment_id: string
          created_at?: string
          media_type?: 'image'
          public_url: string
          width?: number | null
          height?: number | null
        }
        Update: {
          id?: string
          comment_id?: string
          created_at?: string
          media_type?: 'image'
          public_url?: string
          width?: number | null
          height?: number | null
        }
        Relationships: []
      }
      message_hidden_users: {
        Row: {
          message_id: string
          user_id: string
          hidden_at: string
        }
        Insert: {
          message_id: string
          user_id: string
          hidden_at?: string
        }
        Update: {
          message_id?: string
          user_id?: string
          hidden_at?: string
        }
        Relationships: []
      }
      contact_channels: {
        Row: {
          id: string
          user_id: string
          channel_type: 'instagram' | 'phone' | 'snapchat' | 'email'
          channel_value: string
        }
        Insert: {
          id?: string
          user_id: string
          channel_type: 'instagram' | 'phone' | 'snapchat' | 'email'
          channel_value: string
        }
        Update: {
          id?: string
          user_id?: string
          channel_type?: 'instagram' | 'phone' | 'snapchat' | 'email'
          channel_value?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_posts: {
        Row: Omit<Database['public']['Tables']['posts']['Row'], 'verification_answer_hash' | 'search_vector'> & {
          author_username: string
        }
        Relationships: []
      }
      public_post_comments: {
        Row: {
          id: string
          post_id: string
          parent_comment_id: string | null
          author_id: string
          author_username: string
          body: string
          link_url: string | null
          created_at: string
          updated_at: string
          media: Json
        }
        Relationships: []
      }
    }
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}

// Convenience type aliases
export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row']

export type InsertTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert']

export type UpdateTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update']
