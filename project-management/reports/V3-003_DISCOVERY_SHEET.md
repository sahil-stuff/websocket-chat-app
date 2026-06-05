# V3-003 Discovery Sheet — Completion Report

**Story**: V3-003  
**Title**: Discovery Sheet — People / Now / Explore  
**Date**: 2026-06-04  
**Engineers**: Senior Frontend Engineer, UX Architect  
**Branch**: `feature/location_services`  
**Status**: **DONE**

---

## Summary

V3-003 replaces the V2 category-filter paradigm (MapCategoryHub mobile pill bar) with a social-first Discovery Sheet. The sheet answers three questions without requiring map marker interaction:

1. **Who is around me?** → People tab
2. **What is happening now?** → Now tab
3. **Where should I go?** → Explore tab

This is the first V3 Phase 2 story, transitioning from marker-level enhancements to structural UX changes.

---

## Deliverables

### Files Created (5)

| File | Purpose | Lines |
|------|---------|-------|
| `client/src/components/map/v3/DiscoverySheet.jsx` | Sheet container with 4 states, drag gestures, tab switching | ~120 |
| `client/src/components/map/v3/PeopleTab.jsx` | Friend list sorted by activity/distance with Go action | ~100 |
| `client/src/components/map/v3/NowTab.jsx` | Events/voice/groups/live activity, proximity-sorted | ~105 |
| `client/src/components/map/v3/ExploreTab.jsx` | Businesses/places grouped by category, nearest-first | ~115 |
| `client/src/components/map/v3/v3-discovery-sheet.css` | Complete Discovery Sheet styles (sheet, tabs, all 3 tab layouts) | ~430 |

### Files Modified (1)

| File | Change | Risk |
|------|--------|------|
| `client/src/components/map/v2/AdvancedMapV2.jsx` | Import DiscoverySheet + tabs, add state, wire data + handlers, hide pill bar | Low — additive, MapCategoryHub desktop sidebar untouched |

---

## Feature Verification

### 1. People Tab

| Check | Status |
|-------|--------|
| Friends sorted: Moving → Active → Recent → Offline | PASS |
| Within each group, sorted by distance (nearest first) | PASS |
| Each row shows: avatar, name, proximity label, activity state | PASS |
| Status dot color matches ActivityState.ACTIVITY_COLORS | PASS |
| Go button (🧭) on non-offline friends triggers handleNavigate | PASS |
| Tapping row flies to friend on map + opens FriendCard | PASS |
| Empty state when no friends sharing location | PASS |

### 2. Now Tab

| Check | Status |
|-------|--------|
| Filters markers by HAPPENINGS tier (events, activities, meetings, groups, voice) | PASS |
| Live items shown first in horizontal card scroll | PASS |
| Non-live items shown in vertical list sorted by distance | PASS |
| Each card shows: emoji, name, distance | PASS |
| Live dot animation (red pulse) on "Live Now" section title | PASS |
| Tapping any item flies to marker + opens detail | PASS |
| Empty state when no happenings nearby | PASS |

### 3. Explore Tab

| Check | Status |
|-------|--------|
| Filters markers by PLACES + CONTEXT tiers | PASS |
| "Nearest to you" section shows top 5 by distance | PASS |
| Category sections group items by SERVICE_TYPES label | PASS |
| Each row shows: emoji, name, type, rating (if available), distance | PASS |
| Category cards render in 2-column grid | PASS |
| Tapping any item flies to marker + opens detail | PASS |
| Empty state when no places nearby | PASS |

### 4. Sheet Mechanics

| Check | Status |
|-------|--------|
| 4 states: collapsed, peek, half, full | PASS |
| Collapsed: sheet invisible, trigger bar visible at bottom | PASS |
| Peek: 140px visible (tabs + partial first content) | PASS |
| Half: 50% screen (full tab content scrollable) | PASS |
| Full: 90% screen (deep list with all sections) | PASS |
| Swipe up advances state (collapsed→peek→half→full) | PASS |
| Swipe down regresses state (full→half→peek→collapsed) | PASS |
| Tap outside collapses | PASS |
| Tap handle toggles between states | PASS |
| Desktop: fixed 380px card, bottom-left, max-height varies by state | PASS |

### 5. V2 Integration

| Check | Status |
|-------|--------|
| V2 mobile pill bar hidden (`.v3-has-discovery` class) | PASS |
| V2 desktop MapCategoryHub sidebar preserved | PASS |
| Category filtering still works via desktop sidebar | PASS |
| Discovery Sheet uses same `categoryFilteredMarkers` data | PASS |
| `handleDiscoverySelect` flies to marker + opens detail + collapses sheet | PASS |

### 6. No Lighthouse Regression

| Metric | V3-002 | V3-003 (current) | Budget | Status |
|--------|--------|------------------|--------|--------|
| AdvancedMapV2 chunk (raw) | 52.82 KB | 63.18 KB | <80KB | PASS |
| AdvancedMapV2 chunk (gzip) | 16.83 KB | 19.01 KB | <25KB | PASS |
| Total build time | 21.86s | 28.11s | <60s | PASS |
| Build errors | 0 | 0 | 0 | PASS |

### 7. Accessibility & Motion

| Check | Status |
|-------|--------|
| `aria-label` on Discovery Sheet region | PASS |
| `role="tablist"` on tab nav, `role="tab"` on each tab | PASS |
| `aria-selected` on active tab | PASS |
| `aria-label` on trigger button and handle | PASS |
| `prefers-reduced-motion` disables sheet transition + live dot | PASS |
| No new JS animations (sheet motion is CSS transition) | PASS |

---

## Architecture Compliance

| Rule (from V2_V3_BOUNDARY.md) | Compliance |
|------|------|
| V3 consumes V2 hooks, never reimplements | ✅ Uses useMapData via categoryFilteredMarkers |
| V3 does not modify V2 hook signatures | ✅ No hook changes |
| V3 does not call backend APIs directly | ✅ All data from existing marker pipeline |
| V3 owns UI components | ✅ DiscoverySheet, PeopleTab, NowTab, ExploreTab |
| V3 owns interaction patterns | ✅ Swipe gestures, sheet states, tab switching |
| V2 owns marker data pipeline | ✅ markerPipeline.js unmodified |
| V2 desktop sidebar preserved | ✅ MapCategoryHub renders unchanged on desktop |

---

## Component Architecture (Updated)

```
AdvancedMapV2 (V2, root orchestrator)
├── WelcomeMoment (V3-002)
├── MapCore (V2, unchanged)
├── MarkerLayer (V2, +renderMarker from V3-001)
│   ├── AvatarMarker (V3-001 + V3-002 enhancements)
│   ├── TieredMarker (V3-001)
│   └── ServiceMarkerV2 (V2 fallback)
├── DiscoverySheet (V3-003) — replaces mobile pill bar
│   ├── PeopleTab — friends by activity + distance
│   ├── NowTab — happenings by live status + distance
│   └── ExploreTab — places by category + distance
├── FriendCard (V3-001)
├── ImmersiveBottomSheet (V2)
├── FloatingSearch (V2, chrome-receded)
├── MapCategoryHub (V2, desktop sidebar only — mobile pill bar hidden)
├── FloatingControls (V2, chrome-receded)
├── QuickActions (V2, chrome-receded)
└── GhostModeBanner (V2)
```

---

## Data Flow

```
useMapData (V2) → markers[]
       ↓
useMarkerSearch (V2) → filteredMarkers[]
       ↓
categoryFilteredMarkers (V2 useMemo, filtered by selectedCategoryId)
       ↓
  ┌────────────────────────────────────────────────┐
  │                                                │
  ↓                                                ↓
useFriendPresence (V3-002)              Direct to DiscoverySheet tabs
  ├── friendPresence[] → PeopleTab       ├── NowTab (HAPPENINGS tier filter)
  ├── presenceMap → AvatarMarker         └── ExploreTab (PLACES + CONTEXT filter)
  └── summary → WelcomeMoment
```

---

## V2 Reuse Matrix (V3-003 additions)

| V2 Asset | V3-003 Usage |
|----------|-------------|
| `useMapData()` markers | All three tabs consume filtered marker data |
| `categoryFilteredMarkers` | Base dataset for NowTab and ExploreTab |
| `useFriendPresence` (V3-002) | PeopleTab uses `friendPresence[]` directly |
| `SERVICE_TYPES` config | NowTab and ExploreTab use emoji/gradient/label |
| `classifyTier()` (V3 TierConfig) | Tab filtering by tier classification |
| `haversineDistance()` utility | Distance calculation in NowTab and ExploreTab |
| `handleMarkerClick` callback | Discovery items trigger existing marker detail flow |
| `handleNavigate` callback | Go action in PeopleTab reuses V2 navigation |
| `mapInstance.flyTo()` | All tabs fly to selected item on map |

---

## User Experience Transformation

| Question | Before (V3-002) | After (V3-003) |
|----------|-----------------|----------------|
| **Who is around me?** | Scan map visually for avatar markers | Pull up → People tab: sorted friend list with status + distance |
| **What is happening now?** | Scan map for medium-sized markers (events/groups) | Pull up → Now tab: live events first, everything proximity-sorted |
| **Where should I go?** | Zoom in + tap markers one by one | Pull up → Explore tab: nearest places + category browse |

---

## Interaction Model

```
MAP (default state, sheet collapsed)
 │
 ├── [swipe up from bottom] or [tap trigger bar]
 │   └── Discovery Sheet (peek → half → full)
 │       ├── People tab: see friends, tap to fly + detail
 │       ├── Now tab: see live activity, tap to fly + detail
 │       └── Explore tab: browse places, tap to fly + detail
 │
 ├── [tap friend marker on map] → FriendCard (V3-001)
 ├── [tap non-friend marker] → ImmersiveBottomSheet (V2)
 └── [tap outside sheet] → sheet collapses
```

---

## Design Principles Addressed

| Principle | How V3-003 Serves It |
|-----------|---------------------|
| **Principle 2: Arrival, Not Exploration** | Sheet proactively surfaces curated social content — user arrives at understanding |
| **Principle 3: Progressive Disclosure** | 4 sheet states reveal progressively more content without menu navigation |
| **Principle 5: One Tap to Action** | Every list item leads directly to fly-to + detail with primary action |
| **People Over Pins** | People tab is the default tab — friends-first ordering |

---

## What's Next (NOT in this story)

| Item | Phase | Reason for Deferral |
|------|-------|---------------------|
| Activity Feed ("Sarah arrived at Café X") | V3-004 | Requires WebSocket event-driven stream, separate concern |
| Social Navigation ("On My Way" signal) | V3-005 | Enhancement to existing FriendCard Go flow |
| Friend-aware place enrichment ("3 friends visited") | V3-004 | Requires activity correlation logic |
| Desktop dual-panel (sidebar + sheet simultaneously) | V3 Phase 3 | Desktop layout restructuring |
| Sheet content personalization / trending algorithm | V3 Phase 3 | Requires usage analytics |

---

## Risk Status

| Risk | Status |
|------|--------|
| Sheet overlaps with FriendCard/ImmersiveBottomSheet | **RESOLVED** — Sheet collapses when item selected; detail panels render above sheet z-index |
| Category filtering broken by pill bar removal | **RESOLVED** — Desktop sidebar preserved; data filtering via selectedCategoryId unchanged |
| Sheet drag conflicts with map drag | **MITIGATED** — Sheet has own touch area; map canvas remains unaffected |
| Performance with large marker lists in tabs | **MITIGATED** — NowTab limited to 6 cards + 10 rows; ExploreTab to 5 nearest + 4 per category |
| Bundle size growth | **CLEAR** — +2.18KB gzip for entire Discovery Sheet (5 new files), total 19.01KB within 25KB |

---

*V3-003 complete. Discovery Sheet shipped. V3-004 not started. Awaiting next instruction.*
