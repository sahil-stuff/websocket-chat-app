# V3-014 Runtime Polish

**Date**: 2026-06-06  
**Branch**: feature/location_services  
**Status**: Complete  
**Build**: Pass (77.12 KB raw / 22.45 KB gzip — within 80KB budget)

---

## Summary

Eliminate remaining viewport scrollbar, make detail cards viewport-aware (no off-screen rendering), and implement Discovery Surface state management — hide when search/selection/navigation is active, restore when returning to home/browsing state.

---

## Objectives & Acceptance Criteria

| Objective | Status |
|-----------|--------|
| Remove remaining page scrollbar completely | Done |
| Make detail cards viewport-aware | Done |
| Prevent cards rendering off-screen | Done |
| Hide Discovery Surface when search active | Done |
| Hide Discovery Surface when marker selected | Done |
| Hide Discovery Surface when navigation active | Done |
| Restore Discovery Surface on home state | Done |
| Restore Discovery Surface when no active selection | Done |
| Restore Discovery Surface when no active route | Done |
| No page scrolling | Pass |
| Cards fully visible | Pass |
| No clipped cards | Pass |
| Discovery Surface only visible during browsing state | Pass |
| Build passes | Pass |

---

## Changes Made

### 1. `pages/Map.jsx` — Viewport Lock

- Added `useEffect` to set `document.documentElement.style.overflow = 'hidden'` and `document.body.style.overflow = 'hidden'` on mount
- Cleanup restores original overflow on unmount (navigating away from map)
- Container changed to `position: fixed; inset: 0; width: 100vw; height: 100dvh; overflow: hidden`
- Triple-layer scrollbar prevention: html, body, and container element

### 2. `AdvancedMapV2.jsx` — Discovery Surface State Machine

Added computed state booleans:
```javascript
const isNavigating = state.routeWaypoints.length >= 2;
const hasSelection = !!state.selectedMarker;
const hasSearch = !!(state.searchQuery && state.searchQuery.length >= 2);
const showDiscoverySurface = !hasSelection && !isNavigating && !hasSearch;
```

**Behavior**:
- MapAccordion only renders when `showDiscoverySurface === true`
- Selecting a marker → accordion unmounts (detail card takes over)
- Starting navigation → accordion unmounts (route overlay takes over)
- Active search (≥2 chars) → accordion unmounts (search results take over)
- Closing detail / clearing route / clearing search → accordion re-mounts

**Detail card rendering**:
- Changed from always-render ImmersiveBottomSheet to conditional: only renders when `state.selectedMarker` is truthy
- Removes redundant "Nearby Places" list that was duplicating accordion content
- FriendCard renders for friend-type markers, ImmersiveBottomSheet for others, null for no selection

### 3. `advancedMapV2.css` — Card Viewport Constraints

- `.v2-desktop-bottom-card`: Changed `max-height: 70vh` → `max-height: calc(100% - 90px)` (stays within parent container bounds)
- `.v2-mobile-bottom-sheet.expanded`: Added `max-height: 70vh; overflow-y: auto` (prevents overflow in expanded state)

### 4. `v3-social-presence.css` — FriendCard Viewport Constraints

- `.v3-friend-card`: Added `max-height: calc(100% - 90px); overflow-y: auto` (desktop)
- `.v3-friend-card-mobile`: Added `max-height: calc(100% - 80px)` (mobile)

---

## State Machine: Discovery Surface Visibility

```
┌─────────────────────────────────────────────────────────────────┐
│                    BROWSING STATE                                 │
│  showDiscoverySurface = true                                     │
│  MapAccordion renders (hub / places / people sections)           │
│  Detail cards: null                                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  User selects marker ──────────► SELECTION STATE                 │
│  │                                hasSelection = true            │
│  │                                MapAccordion hidden            │
│  │                                Detail card renders            │
│  │                                                               │
│  │  User closes detail ◄──────── returns to BROWSING            │
│                                                                   │
│  User starts search ──────────► SEARCH STATE                    │
│  │                                hasSearch = true               │
│  │                                MapAccordion hidden            │
│  │                                Search results overlay         │
│  │                                                               │
│  │  User clears search ◄──────── returns to BROWSING            │
│                                                                   │
│  User starts navigation ──────► NAVIGATION STATE                │
│  │                                isNavigating = true            │
│  │                                MapAccordion hidden            │
│  │                                RouteOverlay renders           │
│  │                                                               │
│  │  User closes route ◄──────── returns to BROWSING             │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## Scrollbar Prevention Strategy

Three layers prevent page scroll on the map:

| Layer | Mechanism | Target |
|-------|-----------|--------|
| 1 | `document.documentElement.style.overflow = 'hidden'` | `<html>` element |
| 2 | `document.body.style.overflow = 'hidden'` | `<body>` element |
| 3 | Container `position: fixed; inset: 0; overflow: hidden` | Map wrapper div |
| 4 | `.map-v2 { overflow: hidden }` | AdvancedMapV2 root |

Layer 1+2 are applied via `useEffect` (cleaned up on unmount so other pages scroll normally).  
Layer 3+4 are CSS-based (always active when map renders).

---

## Card Viewport Safety

| Card | Desktop Constraint | Mobile Constraint |
|------|-------------------|-------------------|
| ImmersiveBottomSheet | `max-height: calc(100% - 90px)` at `bottom: 24px` | `max-height: 70vh` in expanded state |
| FriendCard | `max-height: calc(100% - 90px)` at `bottom: 24px` | `max-height: calc(100% - 80px)` at `bottom: 12px` |

The `calc(100% - 90px)` ensures 66px clearance at top (for search bar) + 24px bottom offset = card never exceeds viewport bounds.

---

## Files Changed

| File | Change |
|------|--------|
| `client/src/pages/Map.jsx` | Added useEffect for html/body overflow lock, fixed container positioning |
| `client/src/components/map/v2/AdvancedMapV2.jsx` | Discovery surface state machine, conditional detail card rendering |
| `client/src/components/map/v2/advancedMapV2.css` | Desktop card max-height, mobile expanded max-height |
| `client/src/components/map/v3/v3-social-presence.css` | FriendCard max-height + overflow constraints |

---

## Bundle Impact

| Metric | Before (V3-013) | After (V3-014) | Delta |
|--------|-----------------|----------------|-------|
| AdvancedMapV2 chunk (raw) | 76.98 KB | 77.12 KB | +0.14 KB |
| AdvancedMapV2 chunk (gzip) | 22.40 KB | 22.45 KB | +0.05 KB |

Negligible impact — logic is 5 computed booleans + one conditional wrapper.

---

## Regression Considerations

- **Nearby Places list**: Previously rendered by ImmersiveBottomSheet when no marker selected. Now handled exclusively by MapAccordion's NowTab/ExploreTab sections. Users get the same information in a better-organized accordion format.
- **State transitions**: All state changes that affect `showDiscoverySurface` are already handled by existing action dispatchers. No new actions or reducer changes needed.
- **Route close**: `handleCloseRoute` removes all waypoints → `isNavigating` becomes false → accordion re-appears.
- **Detail close**: `handleCloseDetail` dispatches `DESELECT_MARKER` → `hasSelection` becomes false → accordion re-appears.

---

*Implementation complete.*
