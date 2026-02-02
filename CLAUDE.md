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
/discover      → DiscoverPage (map + pin card popover on desktop, bottom sheet feed on mobile)
/post          → PostPage (creation method: Pin / Establishment / Transit)
/post/pin      → PostPinPage (pin-on-map + post form)
/messages      → MessagesPage (conversation list)
/messages/:id  → ChatPage (threaded chat)
/profile       → ProfilePage (placeholder)
```

### State (Zustand stores in `src/stores/`)

Four stores keep state separate from components (designed to be React Native portable):

- **`navigation.ts`** — `activeTab`, `createPostMode`
- **`map.ts`** — `selectedDate` (nullable, null = all dates), `genderFilter`, `selectedPost`, `activePostIndex`, `showFeedPanel`, `transitMode`, `viewTransit`
- **`postCreation.ts`** — `droppedPin`, `selectedPlace`, `content`, `seeking`, verification Q&A
- **`conversations.ts`** — Message threads and conversation state

### Layout

`AppShell` wraps all routes in a flex container with `TabBar` always rendered at the bottom. The tab bar reads and writes `activeTab` from the navigation store and syncs with React Router location.

### Discover Page (Desktop vs Mobile)

**Desktop (>=1024px):** Map-first layout — the map fills the full viewport with no sidebar. Clicking a pin opens a `MapPostCard` popover fixed at bottom-center of the map (Apple Maps style). Arrow keys cycle through posts (wrapping), map pans to follow. Escape or click-outside dismisses. A floating `FilterDropdown` sits at top-right of the map. Active pin scales up with a drop shadow. Components: `MapPostCard` (card popover), `FilterDropdown` (floating filter).

**Mobile (<1024px):** `PostRail` slides up as a bottom sheet (`max-h-[60vh]`, rounded top) toggled by a `FeedToggleButton` on the map. Contains a scrollable card list (`FeedPostCard` items) with sort toggle. Selected post detail + "Was This You?" button appears at bottom of the sheet. `FilterDropdown` lives in the mobile brand header.

The `useIsDesktop` hook (`src/hooks/useMediaQuery.ts`, 1024px breakpoint) gates which experience renders. Both read from the same Zustand `map` store, so resizing across the breakpoint is seamless.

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

## CSS / Tailwind v4 Gotcha

**Never add unlayered CSS resets in `index.css`.** Tailwind v4 puts all utilities inside CSS cascade layers (`@layer base`, `@layer utilities`). Per the CSS spec, unlayered styles always beat layered styles regardless of specificity. An unlayered `* { padding: 0 }` will silently kill every Tailwind spacing class in the entire app.

All custom styles in `index.css` must go inside `@layer base` (resets, element defaults) or `@layer utilities` (custom utility classes like `.shadow-warm-*`). Tailwind v4's preflight already handles `box-sizing: border-box` and margin/padding resets within its layer system — do not duplicate them.

## Known Issues

- **Post > Transit flow** — Bottom nav bar disappears (blocked development on the prototype)
- **Pin on Map** — Map pin interaction is incomplete
- **Search Establishment** — Google Places integration not implemented
- **Discover search bar** — Intentionally nonfunctional (privacy scope undecided)

## Roadmap

### Verification Flow (soft-signal model)

**Status**: Frontend complete (mocked), backend stubbed.

"Was This You?" opens a `VerificationSheet` — bottom sheet on mobile, centered modal on desktop. The poster sets a verification question; the responder answers it. All responses are forwarded to the poster (no bcrypt pass/fail gate). The poster decides who to engage with.

**What exists today**:
- `src/components/discover/VerificationSheet.tsx` — two-step UI (form → success), drag-to-dismiss, Escape on desktop
- `src/lib/verification.ts` — mock `submitVerification()` that creates a conversation in the Zustand store with 600ms simulated delay
- `supabase/functions/verify-answer/index.ts` — Deno Edge Function stub (returns 501), documents the request/response contract
- 15 sample posts have `verificationQuestion` strings; posts without one get a fallback prompt

**What's next** (requires Supabase Auth):
- Wire `verify-answer` Edge Function to insert `verification_attempts` row + create `conversations` row
- Replace `src/lib/verification.ts` mock with a real Supabase RPC call
- Add rate limiting (one attempt per user per post, enforced by DB unique constraint)
- Push notification to poster when a new verification response arrives

## Key Files

- **`spec.md`** — Full product and technical specification (features, phases, data model, design philosophy)
- **`convo.md`** — Creator's original context and requirements
- **`.playwright-mcp/`** — Reference screenshots of each tab/view (discover, post, transit, messages, chat)
