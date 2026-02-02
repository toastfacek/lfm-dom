# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

LookForMe (LFM-DOM) is a NYC-focused mobile web app for location-based missed connections. Users post about meaningful encounters at specific places (restaurants, parks, transit) and others can find, match, and connect privately via a verification gate. Think Hinge meets a map, not Craigslist missed connections.

There are two implementations in this repo:
1. **`app/`** — The modern Vite + React + TypeScript app (active development)
2. **`LFMJesse.html`** — The original single-file prototype (~4,500 lines, `React.createElement` without JSX)

## Commands

### Modern app (`app/`)

```bash
cd app
npm install          # Install dependencies
npm run dev          # Dev server on http://localhost:5173
npm run build        # TypeScript check + production build (tsc -b && vite build)
npm run lint         # ESLint
npm run preview      # Preview production build
```

Requires `VITE_MAPBOX_TOKEN`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in `app/.env` (see `app/.env.example`).

### Prototype (legacy)

```bash
open LFMJesse.html                    # Open directly in browser
python3 -m http.server 8000           # Serve locally (needed for Google Maps)
```

No build step. Loads React 18 + Tailwind from CDN. Google Maps API key is embedded in the HTML.

## Architecture (Modern App)

**Stack**: Vite 7, React 19, TypeScript 5.9, Tailwind 4, Mapbox GL 3.18, Zustand 5, Framer Motion 12, React Router 7, Supabase (Postgres + PostGIS + Auth + Realtime).

### Routing (`App.tsx`)

```
/              → redirects to /discover
/discover      → DiscoverPage (map + filters + feed panel + post detail bottom sheet)
/post          → PostPage (creation method: Pin / Establishment / Transit)
/post/pin      → PostPinPage (pin-on-map + post form)
/messages      → MessagesPage (conversation list)
/messages/:id  → ChatPage (threaded chat)
/profile       → ProfilePage (placeholder)
```

### State (Zustand stores in `src/stores/`)

Four stores keep state separate from components (designed to be React Native portable):

- **`navigation.ts`** — `activeTab`, `createPostMode`
- **`map.ts`** — `selectedDate` (nullable, null = all dates), `genderFilter`, `selectedPost`, `showFeedPanel`, `transitMode`, `viewTransit`
- **`postCreation.ts`** — `droppedPin`, `selectedPlace`, `content`, `seeking`, verification Q&A
- **`conversations.ts`** — Message threads and conversation state

### Layout

`AppShell` wraps all routes in a flex container with `TabBar` always rendered at the bottom. The tab bar reads and writes `activeTab` from the navigation store and syncs with React Router location.

### Discover Feed Panel

The Discover page has a collapsible feed panel toggled by a floating button on the map. It's responsive: slides up as a bottom sheet on mobile (<640px, `max-h-[60vh]`, rounded top), slides in as a right rail on wider screens (300px, full height). Components live in `src/components/discover/` (`FeedPanel`, `FeedToggleButton`) and `src/components/ui/FeedPostCard`. Uses a `useIsMobile` hook with `matchMedia` to switch layout and Framer Motion animation direction. The filter dropdown (in the header) handles both gender and date filtering — no persistent date pill bar.

### Data

Frontend data is currently hardcoded in `src/lib/constants.ts` — 145 sample posts across dates and transit modes, 2 sample conversations, subway line/color mappings, MTA colors, borough lists, rail lines. Types live in `src/lib/types.ts`. This will be incrementally replaced by Supabase queries.

### Backend (Supabase)

**Project ref**: `btjcqshfvnzmlcylhzsd` — hosted on Supabase (US East).

**Database schema** (6 tables, all with RLS):
- `users` — profiles, seeking preference, rate limiting, subscription tier
- `posts` — content, PostGIS `geography(Point, 4326)` for location, tsvector for full-text search, auto-expiry trigger (3 days), transit metadata
- `verification_attempts` — one attempt per user per post (unique constraint)
- `conversations` — links two participants after verification passes
- `messages` — text/image/contact_share, read receipts
- `contact_channels` — instagram/phone/snapchat/email (Phase 3)

**Key features**: PostGIS geospatial indexes (GIST), full-text search (GIN on tsvector), `public_posts` view that hides `verification_answer_hash` from clients.

**Supabase CLI commands** (run from `app/`):
```bash
supabase db push           # Push migrations to remote
supabase db pull           # Pull remote schema changes
supabase gen types typescript --project-id btjcqshfvnzmlcylhzsd > src/lib/database.types.ts
```

**Files**:
- `supabase/migrations/` — 8 migration files (extensions, tables, RLS)
- `src/lib/supabase.ts` — typed Supabase client
- `src/lib/database.types.ts` — Row/Insert/Update types for all tables

### Deployment

Hosting target is **Vercel** (free tier). Config in `vercel.json` at repo root — sets root directory to `app/`, SPA rewrites for React Router. Connect via Vercel + Supabase marketplace integration for automatic env var syncing.

### Prototype (`LFMJesse.html`)

Monolithic `LookForMeApp` component using `React.createElement` aliased as `h`. All state in `useState` hooks. Google Maps with custom markers and clustering (`clusterPosts()` groups posts within ~0.01 degrees). Keep `LFMLastGoodOne.html` as a rollback point — copy the working file there before major edits.

## Design Constraints

- **iPhone 16 viewport** (393px width) — `#root` is max-width constrained with `safe-area-inset-bottom`
- **Color palette**: dark teal `#2f4f4f`, accent pink `#fc9dce`, male-seeking blue `#7cb6f7`
- **Font**: Spectral 700 (brand/wordmark only), system-ui for body
- **MTA subway colors** are defined in constants for transit views

## Known Issues

- **Post > Transit flow** — Bottom nav bar disappears (blocked development on the prototype)
- **Pin on Map** — Map pin interaction is incomplete
- **Search Establishment** — Google Places integration not implemented
- **Discover search bar** — Intentionally nonfunctional (privacy scope undecided)

## Key Files

- **`spec.md`** — Full product and technical specification (features, phases, data model, design philosophy)
- **`convo.md`** — Creator's original context and requirements
- **`.playwright-mcp/`** — Reference screenshots of each tab/view (discover, post, transit, messages, chat)
