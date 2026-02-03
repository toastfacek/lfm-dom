---
module: Discover
date: 2026-02-03
problem_type: logic_error
component: discover-page
symptoms:
  - "All 145 sample posts disappear when user creates a new post"
  - "Map shows only 1 pin after posting"
  - "Stale search filters hide new posts after navigating back"
  - "Realtime posts from Supabase land at lat:0 lng:0 (invisible on NYC map)"
root_cause: binary_data_source_switch
resolution_type: code_fix
severity: high
tags: [zustand, realtime, postGIS, ewkb, useMemo, sample-data, merge, search-state]
commit: 455825e
---

# Posts Disappear After Creating a New Post

## Problem

After a user creates and publishes a post, all 145 sample posts vanish from the map. Only the newly created post (or nothing) is visible.

## Environment

- Module: Discover Page (map + feed)
- Stack: React 19, Zustand 5, Supabase Realtime, PostGIS, Mapbox GL
- Affected Components: `app/src/pages/DiscoverPage.tsx`
- Date: 2026-02-03

## Symptoms

1. Before posting: map shows ~145 pins (hardcoded `SAMPLE_POSTS`)
2. After posting: map shows 1 pin (or 0 if coordinates fail to parse)
3. Navigating away and back doesn't restore sample posts
4. If search was previously active, even the new post may be hidden

## Root Cause

A binary switch at line 185 of DiscoverPage.tsx:

```typescript
// BAD: all-or-nothing switch
const postsSource = livePosts.length > 0 ? livePosts : SAMPLE_POSTS
```

When `livePosts` was empty (no Supabase data), `postsSource` fell back to `SAMPLE_POSTS`. The moment a single live post appeared (after creation), the condition flipped and **abandoned all 145 sample posts**.

Three compounding issues:

1. **EWKB coordinate parsing**: Supabase Realtime delivers PostGIS `geography` columns as EWKB hex strings. The existing `parseLocationPoint` only handled WKT (`POINT(lng lat)`) and GeoJSON — EWKB hex went unparsed, producing `lat: 0, lng: 0`.

2. **Stale search state**: The Zustand search store (`query`, `results`) persisted across route changes. If the user had searched before navigating to `/post`, returning to `/discover` applied stale filters that excluded new posts.

3. **Missing `createdAt`**: Realtime-inserted posts didn't set `createdAt`, breaking date-filter logic.

## Solution

Four changes, all in `app/src/pages/DiscoverPage.tsx`:

### 1. Merge live + sample posts (line ~206)

```typescript
const postsSource = useMemo(() => {
  if (livePosts.length === 0) return SAMPLE_POSTS

  const liveIds = new Set(livePosts.map(p => p.id))
  const sampleToUuid = (id: string) =>
    `10000000-0000-0000-0000-${id.padStart(12, '0')}`

  const uniqueSamples = SAMPLE_POSTS.filter(
    p => !liveIds.has(sampleToUuid(p.id))
  )
  return [...livePosts, ...uniqueSamples]
}, [livePosts])
```

### 2. EWKB hex parsing in `parseLocationPoint` (line ~71)

```typescript
if (/^[0-9a-fA-F]+$/.test(point) && point.length >= 50) {
  try {
    const buf = new Uint8Array(point.length / 2)
    for (let i = 0; i < buf.length; i++) {
      buf[i] = parseInt(point.substring(i * 2, i * 2 + 2), 16)
    }
    const view = new DataView(buf.buffer)
    const isLE = buf[0] === 1
    const typeWord = view.getUint32(1, isLE)
    const hasSRID = (typeWord & 0x20000000) !== 0
    const off = hasSRID ? 9 : 5
    const lng = view.getFloat64(off, isLE)
    const lat = view.getFloat64(off + 8, isLE)
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng }
    }
  } catch { /* fall through */ }
}
```

### 3. Clear search on mount (line ~237)

```typescript
const clearSearch = useSearchStore((s) => s.clearSearch)

useEffect(() => {
  setActiveTab('discover')
  clearSearch()
}, [setActiveTab, clearSearch])
```

### 4. Add `createdAt` to realtime posts (line ~188)

```typescript
createdAt: newPost.created_at || new Date().toISOString(),
```

## Prevention

- **Merge, don't replace**: When combining live data with fallback/seed data, always merge with deduplication rather than binary switching.
- **Test coordinate formats**: If using PostGIS with Supabase Realtime, test that `parseLocationPoint` handles EWKB hex, WKT, and GeoJSON formats.
- **Reset ephemeral state on mount**: Zustand stores that hold search/filter state should be cleared when the consuming page mounts to avoid stale cross-route state.

## Related

- Deterministic UUID mapping: post ID `N` -> `10000000-0000-0000-0000-{N zero-padded to 12}` (see `supabase/seed.sql`)
- `SAMPLE_POSTS` defined in `src/lib/constants.ts` (145 entries)
