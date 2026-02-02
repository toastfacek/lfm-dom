# LookForMe — Product & Technical Specification

## What Is It

LookForMe is a mobile-first web app for location-based missed connections in NYC. You had a moment with someone — a smile at a coffee shop, a conversation at a bar, eye contact on the subway — but didn't get their name. You post about it on LookForMe, tagged to the exact location or transit line, and hope they find it.

Think of it as a dating app on a map. Not Craigslist missed connections. This is curated, intimate, and premium — closer to Hinge than to a bulletin board.

## Core User Flow

```
See someone → Post about them (pinned to location) → They find it on the map
    → Answer a verification question → Private chat opens → Exchange contact info
```

## Target Audience

NYC residents, 22–35, who have frequent serendipitous encounters at bars, coffee shops, parks, subway platforms, and bookstores. People who are comfortable with dating apps but want something that feels more organic and story-driven.

## Design Philosophy

- **Premium, not clinical.** Warm teal and pink palette, Spectral serif for branding, soft rounded UI.
- **Intimate, not broadcast.** Posts are short stories about moments, not profiles or selfies.
- **Zero friction.** Anonymous browsing, no account required until you take action. Magic link auth, no passwords.
- **Snappy.** Instant transitions, optimistic updates, spring-physics animations. Should feel native on an iPhone.

---

## Features

### 1. Discover (Map View)

The home screen. A full-viewport map of NYC showing pins for missed connection posts.

**Map behavior:**
- Centered on Williamsburg/LES area by default (lat: 40.7218, lng: -73.9872, zoom 13)
- Custom Mapbox style using the LFM color palette (dark teal water, muted buildings)
- Pink pins for "looking for a woman," blue pins for "looking for a man"
- Tapping a pin opens a bottom sheet with the post detail

**Filters:**
- **Date selector:** Horizontal pill row — Today, Jan 27, Jan 26, Jan 25, Jan 24. Only show posts from the selected date.
- **Gender filter:** Dropdown — All, Looking for women, Looking for men.

**Post detail bottom sheet:**
- Location name (bold)
- "Looking for a [man/woman]" tag (color-coded)
- The post content (the story, up to 500 characters)
- Date and author pseudonym
- "Was This You?" button → triggers verification gate

**Transit sub-view (Phase 2):**
- Toggle between map and transit mode
- Browse by: Subway (by line color → individual lines → posts), Bus (by borough → route number → posts), Rail (Metro-North / LIRR → line → posts), Plane (LGA / JFK / EWR → posts)

### 2. Post Creation

Three methods to create a post:

**Pin on Map (MVP):**
- Full-screen map in "drop pin" mode
- Tap anywhere to place a pin (parks, sidewalks, street corners, general open spaces)
- Pin placement opens a form:
  - Seeking toggle: "A woman" (pink) / "A man" (blue)
  - "What happened?" textarea (500 char limit)
  - Verification question: e.g., "What was on my hat?"
  - Verification answer: e.g., "Garfield" (hashed, stored server-side)
  - Publish button

**Search Establishment (Phase 2):**
- Search for a venue by name (Google Places API)
- Select from results → opens post form
- For places like restaurants, bars, shops, laundromats, gyms

**Transit (Phase 2):**
- Select transport type → line/route → fill post form
- Covers: Subway (10 color groups, all line letters), Bus (5 boroughs, individual routes), Rail (Metro-North from Grand Central: New Haven/Hudson/Harlem; LIRR: 10 branch lines), Plane (LGA/JFK/EWR)

### 3. Security Gating (Verification)

The core differentiator from Craigslist. Posts are anonymous. To claim "this was me," the viewer must prove they were actually there.

**Flow:**
1. Poster writes a verification question when creating the post (e.g., "What was on my hat?")
2. Viewer taps "Was This You?" → sees the question + a text input
3. Answer is submitted to a server-side Edge Function
4. Server compares answer (case-insensitive, trimmed) against a bcrypt hash
5. **Correct:** Creates a private conversation between the two users
6. **Incorrect:** Records the failed attempt. One attempt per user per post (prevents brute-forcing)

### 4. Private Messaging

After passing verification, two users can chat.

**Chat features:**
- Real-time messaging via Supabase Realtime (Postgres change stream)
- Message bubbles: teal (sent) / white with border (received)
- Timestamp on each message
- Send on enter or tap send button
- Auto-scroll to latest message

**Contact sharing (Phase 2):**
- Users choose which contact channels to reveal: Instagram, phone, Snapchat, email
- Shared via a special "contact card" message type
- Neither user's real identity is exposed until they choose to share

### 5. User Profiles

Minimal by design. This is not a profile-driven app.

**Profile contains:**
- Display name (pseudonym, user-chosen)
- Avatar (optional, Phase 3)
- "Looking for" preference
- Contact channels (private, shared per-conversation)
- My posts list
- Settings (notifications, safety, about)

### 6. Search (Phase 2)

**Semantic search across post content:**
- Search "Patriots jersey" → find posts mentioning a Patriots jersey
- Search "Whole Foods Bowery" → find posts at or near that location
- Powered by PostgreSQL full-text search (tsvector) at launch
- Upgrade to vector embeddings (pgvector) for true semantic matching later

### 7. Monetization (Phase 2)

**Free tier:**
- 2 posts per week
- Posts expire after 3–5 days
- Browse current posts on the map

**Paid features:**
- Extra posts: $1.99 for 3 additional, $3.99 for 10
- View expired posts: $2.99/month or $0.99 day pass
- Posts stay in the database but become invisible to free users after expiry

---

## Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Frontend | Vite + React 18 + TypeScript | SPA, no SSR needed; map is client-only |
| Styling | Tailwind CSS v4 | Replaces 3,800 lines of inline styles from prototype |
| State | Zustand | Lightweight slices, React Native compatible |
| Maps | Mapbox GL JS | Custom brand styling, native clustering, cheaper than Google |
| Establishment search | Google Places API (Phase 2) | Best POI data for NYC venues |
| Animation | Framer Motion | Bottom sheet physics, page transitions, gestures |
| Routing | React Router v7 | URL-based nav, back button, lazy loading |
| Backend | Supabase | Postgres + PostGIS + Realtime + Auth + Storage + Edge Functions |
| Search | PostgreSQL tsvector (v1), pgvector (v2) | Full-text at launch, semantic later |
| Payments | Stripe Checkout (Phase 2) | Subscriptions and one-time purchases |
| PWA | vite-plugin-pwa + Workbox | Add-to-homescreen, offline, push notifications |
| Hosting | Vercel | Zero-config for Vite SPA |

### Why Vite + React, not Next.js
The app is a fully interactive SPA — map, chat, forms. No page benefits from server-side rendering. Next.js would add server/client component complexity for zero gain. If marketing pages are needed later, they can be a separate project.

### Why Mapbox, not Google Maps
Custom styling is critical for a premium feel. Mapbox Studio lets you make the map match the brand (dark teal water, muted buildings, pink POI markers). Google Maps styling is limited. Mapbox is also cheaper at scale (50,000 free map loads/month vs Google's $7/1000 after free tier).

### Future Native Port
Zustand, TypeScript types, and business logic hooks are all React Native-compatible. The main rework for native would be swapping UI components and the map library (react-native-mapbox-gl). Keeping logic and presentation separated now saves significant effort later.

---

## Design Tokens

```
Colors:
  teal:        #2f4f4f   (primary — nav, buttons, sent messages, brand)
  teal-light:  #3d6363
  teal-dark:   #243d3d
  pink:        #fc9dce   (accent — seeking-female pins, highlights)
  pink-light:  #fdb8db
  pink-dark:   #f07bb5
  blue-pin:    #7cb6f7   (seeking-male pins)
  purple-pin:  #c319f7   (cluster markers)
  grays:       #f9fafb → #1f2937 (8 shades for text, borders, backgrounds)

MTA subway colors (official):
  red:         #ee352e   (1, 2, 3)
  lightgreen:  #00933c   (4, 5, 6)
  blue:        #0039a6   (A, C, E)
  orange:      #ff6319   (B, D, F, M)
  green:       #6cbe45   (G)
  gray:        #a7a9ac   (L)
  brown:       #996633   (J, Z)
  yellow:      #fccc0a   (N, Q, R, W)
  purple:      #b933ad   (7)
  cyan:        #808183   (S)

Fonts:
  brand: Spectral 700 (wordmark only)
  body:  system-ui, -apple-system, sans-serif

Viewport:
  max-width: 393px (iPhone 16)
  mobile-first, centered on desktop
```

---

## Database Schema (Supabase + PostGIS)

### users
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| created_at | timestamptz | |
| display_name | text | Optional pseudonym |
| avatar_url | text | Optional photo |
| seeking | text | male / female / all |
| is_anonymous | boolean | True until account upgrade |
| posts_this_week | int | Counter for rate limiting |
| week_reset_at | timestamptz | When weekly counter resets |
| subscription_tier | text | free / premium |

### posts
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| author_id | uuid FK→users | |
| created_at | timestamptz | |
| expires_at | timestamptz | created_at + 3 days |
| content | text | 500 char max |
| header | text | Short title (transit posts) |
| seeking | text | male / female |
| location_name | text | Venue name or description |
| location_point | geography(Point, 4326) | PostGIS geospatial |
| post_type | text | location / transit |
| transit_mode | text | subway / bus / rail / plane |
| transit_line | text | L, A, F, New Haven, Babylon, etc. |
| transit_color | text | gray, blue, orange (subway grouping) |
| bus_number | text | B48, Q54, M14, etc. |
| borough | text | Brooklyn, Queens, etc. |
| rail_station | text | Grand Central Terminal / LIRR |
| airport_code | text | LGA / JFK / EWR |
| flight_number | text | |
| verification_question | text | "What was on my hat?" |
| verification_answer_hash | text | bcrypt hash, never sent to client |
| search_vector | tsvector | Auto-populated, full-text search |
| is_expired | boolean | Set by cron job |

**Indexes:** GIST on location_point, GIN on search_vector, composite on (post_type, transit_mode)

### verification_attempts
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| post_id | uuid FK→posts | |
| user_id | uuid FK→users | |
| answer_given | text | |
| was_correct | boolean | |
| attempted_at | timestamptz | |

Unique constraint on (post_id, user_id) — one attempt per user per post.

### conversations
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| post_id | uuid FK→posts | |
| participant_1 | uuid FK→users | Post author |
| participant_2 | uuid FK→users | Claimer |
| created_at | timestamptz | |
| is_active | boolean | |

### messages
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| conversation_id | uuid FK→conversations | |
| sender_id | uuid FK→users | |
| content | text | |
| content_type | text | text / image / contact_share |
| created_at | timestamptz | |
| read_at | timestamptz | Null until read |

### contact_channels (Phase 2)
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| user_id | uuid FK→users | |
| channel_type | text | instagram / phone / snapchat / email |
| channel_value | text | Handle or number |

### Row-Level Security
- Posts: public read, author-only write/delete
- Messages: only conversation participants can read/write
- Verification answer hashes: never exposed to clients
- Contact channels: only the owner can read/write

---

## Authentication Flow

1. **Anonymous browsing** — Supabase anonymous session. Browse map, read posts. Zero friction.
2. **Action requiring identity** (posting or claiming) — Bottom sheet prompts for phone/email. Supabase sends magic link or OTP. Anonymous session upgrades to persistent account. No password.
3. **Returning users** — JWT auto-refresh from localStorage.

---

## Route Structure

```
/                    → redirect to /discover
/discover            → Map view with pins
/discover/transit    → Transit browser (Phase 2)
/post                → Creation method selector
/post/pin            → Pin on Map flow
/post/establishment  → Search Establishment (Phase 2)
/post/transit        → Transit post creation (Phase 2)
/messages            → Conversation list
/messages/:id        → Chat view
/profile             → User profile + settings
/auth                → Sign in / sign up
```

---

## Project Structure

```
app/
  src/
    main.tsx                  # React root + BrowserRouter
    App.tsx                   # Route definitions + AppShell
    index.css                 # Tailwind + @theme design tokens

    lib/
      types.ts                # All TypeScript types and interfaces
      constants.ts            # Sample posts, transit data, conversations
      supabase.ts             # Supabase client (Phase 2)

    stores/
      navigation.ts           # Active tab, post creation mode
      map.ts                  # Date filter, gender filter, selected post
      postCreation.ts         # Pin, place, form content, verification Q&A
      conversations.ts        # Conversations, messages, reply state

    components/
      layout/
        AppShell.tsx           # Viewport container + TabBar
        TabBar.tsx             # Bottom nav (always visible)
        Header.tsx             # Page header with back button
      ui/
        BottomSheet.tsx        # Animated, drag-to-dismiss
        Button.tsx             # Primary/secondary/ghost variants
      map/                     # (Phase 2: MapView, MapPin, ClusterMarker)
      posts/                   # (Phase 2: PostCard, PostForm, VerificationGate)
      messages/                # (Phase 2: ConversationList, ChatBubble)

    pages/
      DiscoverPage.tsx         # Mapbox map + pins + filters + post detail
      PostPage.tsx             # Creation method selector
      PostPinPage.tsx          # Pin-on-map + post form
      MessagesPage.tsx         # Conversation list
      ChatPage.tsx             # Chat view
      ProfilePage.tsx          # Settings placeholder

  supabase/                    # Phase 2
    migrations/
      001_initial_schema.sql
      002_rls_policies.sql
    functions/
      create-post/
      verify-answer/
    seed.sql
```

---

## Implementation Phases

### Phase 1: Scaffold + Static UI ✅ COMPLETE
- Vite + React + TypeScript project
- Tailwind with design tokens
- All 145 sample posts extracted and typed
- 4 Zustand stores
- AppShell + TabBar (nav-disappearing bug fixed)
- Mapbox map with colored pins and date/gender filters
- Post creation via Pin on Map with verification Q&A fields
- Messages list + chat view with real-time-ready message sending
- Profile placeholder
- React Router with all MVP routes

### Phase 2: Backend Integration
- Set up Supabase project, run schema migration, seed data
- Supabase Auth (anonymous + magic link upgrade)
- PostGIS queries replacing sample data
- Post creation via Edge Function (rate limiting)
- Verification gate via Edge Function (bcrypt answer check)
- Real-time messaging via Supabase Realtime
- Transit browse + creation flows
- Search Establishment (Google Places API)
- Full-text search on Discover

### Phase 3: Monetization + Polish
- Framer Motion animations (page transitions, pin entrances, sheet physics)
- Post expiry cron + paywall for expired posts
- 2-posts-per-week limit + Stripe payments
- Contact channel sharing in chat
- PWA manifest + service worker + push notifications
- Image uploads (profile, chat)
- Skeleton loading states, error handling, empty states

### Phase 4: Growth
- Semantic search via pgvector + OpenAI embeddings
- Profile customization
- Photo verification
- Notification preferences
- Analytics / admin dashboard
- React Native port

---

## Transit Data Reference

**Subway lines by color:**
| Color | Lines | Hex |
|-------|-------|-----|
| Red | 1, 2, 3 | #ee352e |
| Light Green | 4, 5, 6 | #00933c |
| Blue | A, C, E | #0039a6 |
| Orange | B, D, F, M | #ff6319 |
| Green | G | #6cbe45 |
| Gray | L | #a7a9ac |
| Brown | J, Z | #996633 |
| Yellow | N, Q, R, W | #fccc0a |
| Purple | 7 | #b933ad |
| Cyan | S | #808183 |

**Rail:**
- Metro-North (Grand Central Terminal): New Haven, Hudson, Harlem
- LIRR: Babylon, Belmont Park, Far Rockaway, Hempstead, Long Beach, Montauk, Oyster Bay, Port Jefferson, Port Washington, Ronkonkoma/Greenport

**Bus boroughs:** Brooklyn, Queens, Manhattan, The Bronx, Staten Island

**Airports:** LGA (LaGuardia), JFK (JFK), EWR (Newark)

---

## Setup Requirements

**To run the app:**
```bash
cd app
npm install
npm run dev
```

**Required API keys:**
- **Mapbox**: Replace `pk.placeholder` in `src/pages/DiscoverPage.tsx` and `src/pages/PostPinPage.tsx` with a real Mapbox public token from [mapbox.com/account](https://account.mapbox.com/)
- **Supabase** (Phase 2): Project URL + anon key
- **Stripe** (Phase 3): Publishable key + webhook secret
- **Google Places** (Phase 2): API key for establishment search

---

## Sample Data

The app ships with 145 hardcoded sample posts covering:
- 35 location posts for "Today" (bars, restaurants, parks, museums across NYC)
- 25 location posts for "Jan 27"
- 20 location posts for "Jan 26"
- 15 location posts for "Jan 25"
- 5 location posts for "Jan 24"
- 23 subway transit posts (L, 4/5/6, A/C/E, B/D/F/M, N/Q/R/W, 1, 7, G, J, S)
- 12 bus transit posts (Brooklyn, Queens, Manhattan, The Bronx, Staten Island)
- 10 rail transit posts (Metro-North: New Haven/Hudson/Harlem; LIRR: Belmont Park/Long Beach/Babylon/Montauk)

Plus 2 sample conversations with threaded messages.

All sample data is in `app/src/lib/constants.ts`.
