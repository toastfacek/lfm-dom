---
module: Discover
date: 2026-02-03
problem_type: ui_bug
component: map-interaction
symptoms:
  - "Tapping a pin on mobile does not open the post card"
  - "Pins work on desktop (mouse click) but not on touch devices"
  - "No visual feedback on tap"
root_cause: touch_action_none
resolution_type: code_fix
severity: high
tags: [mapbox, touch-events, mobile, css, touch-action, markers, ios, android]
commit: cc643a5
---

# Mobile Pin Tapping Not Working on Mapbox Map

## Problem

Tapping a map pin on mobile devices does not open the post card popup. The same pins work correctly on desktop via mouse click.

## Environment

- Module: Discover Page (map markers)
- Stack: React 19, Mapbox GL JS 3.18, Touch Events API
- Affected Components: `app/src/pages/DiscoverPage.tsx` (marker creation block)
- Date: 2026-02-03

## Symptoms

1. User taps a pin on mobile — nothing happens
2. Same pin works when clicked with a mouse on desktop
3. No error in console

## Root Cause

Mapbox GL JS sets `touch-action: none` on `.mapboxgl-canvas-container` to handle its own gesture processing (pan, zoom, rotate). This CSS property tells the browser to skip default touch behaviors, which **also prevents touch-to-click synthesis**.

Custom marker DOM elements added via `new mapboxgl.Marker({ element })` sit inside this container. Their `click` event listeners never fire from touch input because the browser never synthesizes click events when `touch-action: none` is set on an ancestor.

**Debugging steps that confirmed this**:
1. Playwright `evaluate`: `marker.click()` (JS-dispatched) worked — card appeared
2. Playwright touch simulation (before fix): `touchstart` + `touchend` dispatched — card did NOT appear
3. `getComputedStyle` confirmed `touch-action: none` on `.mapboxgl-canvas-container`

## Solution

Add direct `touchstart`/`touchend` handlers on marker elements alongside the existing `click` handler. Extract the selection logic into a shared `selectPin()` function.

`app/src/pages/DiscoverPage.tsx` (line ~322):

```typescript
const selectPin = () => {
  setSelectedPost(post)
  const idx = geoSortedPosts.findIndex((p) => p.id === post.id)
  setActivePostIndex(idx >= 0 ? idx : null)
  map.flyTo({
    center: [post.lng, post.lat],
    zoom: 15,
    duration: 800,
    ...(!isDesktopRef.current && { offset: [0, -140] }),
  })
}

// Desktop: standard click handler
el.addEventListener('click', (e) => {
  e.stopPropagation()
  selectPin()
})

// Mobile: handle taps directly via touchend
let touchStart: { x: number; y: number } | null = null
el.addEventListener('touchstart', (e) => {
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY }
}, { passive: true })
el.addEventListener('touchend', (e) => {
  if (!touchStart) return
  const touch = e.changedTouches[0]
  const dx = Math.abs(touch.clientX - touchStart.x)
  const dy = Math.abs(touch.clientY - touchStart.y)
  touchStart = null
  // < 10px movement = tap (not drag/scroll)
  if (dx < 10 && dy < 10) {
    e.preventDefault()
    e.stopPropagation()
    selectPin()
  }
})
```

**Key details:**
- `touchstart` is `{ passive: true }` to avoid scroll-blocking warnings
- 10px dead zone distinguishes taps from drags
- `e.preventDefault()` + `e.stopPropagation()` on touchend prevents duplicate click firing
- Both handlers call the same `selectPin()` function

## Prevention

- **When using Mapbox GL (or any map library that sets `touch-action: none`)**: always add explicit touch handlers on custom marker elements. Do not rely on click synthesis.
- **Test mobile interactions in CI**: use Playwright with mobile viewports and touch event simulation.
- **General pattern for touch-action:none containers**: if a parent sets `touch-action: none`, child elements need their own `touchstart`/`touchend` listeners for tap detection.

## Related

- Mapbox GL JS source: `touch-action: none` is set in `src/css/mapbox-gl.css` on `.mapboxgl-canvas-container`
- `MapPostCard` component (`src/components/discover/MapPostCard.tsx`) renders the popup card
- The offset `[0, -140]` on mobile `flyTo` accounts for the card height at the bottom of the viewport
