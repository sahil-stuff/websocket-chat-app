# LS2-197 Implementation Report — Navigation UX Completion

**Date:** 2026-06-03  
**Story:** LS2-197  
**Epic:** EPIC-09 (Route Planning)  
**Priority:** P0  
**Effort:** S (4 hours)  
**Status:** Done  
**Branch:** `feature/location_services`

---

## Summary

Made navigation discoverable by implementing single-action routing. Clicking "Navigate" on any marker now immediately shows a route from the user's current location to the destination — reducing the user journey from 7 steps to 1 click.

---

## Problem Statement

Per NAVIGATION_DISCOVERABILITY_AUDIT.md, the OSRM routing backend (implemented in LS2-196) worked correctly but was experientially invisible:

- Clicking "Navigate" silently added one waypoint with zero feedback
- User's location was never auto-inserted as route origin
- Routes only rendered after accumulating 2+ waypoints (7-step flow minimum)
- Travel mode selector had no UI despite full reducer support
- Dating and Groups markers lacked a Navigate action entirely

**Result:** 100% of users perceived navigation as broken.

---

## Changes Made

### 1. `useMapV2Reducer.js` — Added SET_ROUTE action

```javascript
// New action type
SET_ROUTE: 'SET_ROUTE',

// New reducer case — atomic waypoint replacement
case ACTIONS.SET_ROUTE:
  return { ...state, routeWaypoints: action.payload };
```

**Why:** `ADD_WAYPOINT` appends incrementally. Navigation needs atomic replacement (clear old route → set new route in one dispatch).

### 2. `AdvancedMapV2.jsx` — Rewrote handleNavigate

**Before:** Dispatched `ADD_WAYPOINT` with marker position only. No user location. No feedback.

**After:**
- Resolves destination position from multiple data shapes
- If user location available: dispatches `SET_ROUTE` with `[userLocation, destination]` → route renders immediately
- If no user location: dispatches `SET_ROUTE` with `[destination]` → shows prompt toast
- Shows `toast.success("Route to {name}")` on success

### 3. `AdvancedMapV2.jsx` — Added handleTravelModeChange + prop pass

```javascript
const handleTravelModeChange = useCallback((mode) => {
  dispatch({ type: ACTIONS.SET_TRAVEL_MODE, payload: mode });
}, [dispatch]);
```

Passed as `onTravelModeChange={handleTravelModeChange}` to `<RouteOverlay>`.

### 4. `RouteOverlay.jsx` — Added travel mode selector UI

Added `onTravelModeChange` prop and 3-button travel mode selector (🚶 Walk / 🚴 Cycle / 🚗 Drive) in the route summary bar. Active mode gets violet highlight border + background. Buttons include `aria-label` and `aria-pressed` for accessibility.

### 5. `constants.js` — Added navigate action to dating + groups

```javascript
dating: [
  { id: 'like', ... },
  { id: 'message', ... },
  { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },  // NEW
],
groups: [
  { id: 'join', ... },
  { id: 'view', ... },
  { id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' },  // NEW
],
```

---

## Issues Resolved (from NAVIGATION_DISCOVERABILITY_AUDIT.md)

| # | Issue | Severity | Resolution |
|---|-------|----------|------------|
| 1 | Navigate button adds waypoint with zero feedback | P0 | Toast confirms route calculation |
| 2 | User location never auto-added as route origin | P0 | Auto-inserted as waypoint 0 |
| 3 | No single-action "Navigate to here" flow | P1 | SET_ROUTE atomically sets [origin, destination] |
| 5 | No feedback after waypoint addition | P1 | Toast: "Route to {name}" |
| 8 | No travel mode selector exposed to user | P2 | 3-button selector in RouteOverlay bar |
| 9 | Dating + Groups have no Navigate action | P3 | Added to DETAIL_ACTIONS |

**6 of 9 issues resolved.** Remaining (Phase B): search navigate shortcut (#6), route-active badge (#7), inline route planner replacing QuickActions (#4).

---

## User Journey: Before vs After

### Before (7 steps, no feedback)
1. Pan/zoom to find marker
2. Click marker → bottom sheet opens
3. Find "Navigate" button
4. Click it → **nothing happens**
5. Repeat steps 1-4 for second marker
6. User location never included
7. Route renders between two random markers (not from user)

### After (1 step, immediate feedback)
1. Click any marker → see "Navigate" button → click it
2. **Route immediately renders from your location to destination**
3. Toast confirms: "Route to {name}"
4. Travel mode selector visible for switching walk/cycle/drive

---

## Files Changed

| File | Change |
|------|--------|
| `client/src/components/map/v2/useMapV2Reducer.js` | +1 action type, +3 lines reducer case |
| `client/src/components/map/v2/AdvancedMapV2.jsx` | Rewrote `handleNavigate` (~25 lines), added `handleTravelModeChange` (3 lines), added prop to RouteOverlay |
| `client/src/components/map/v2/RouteOverlay.jsx` | Added `onTravelModeChange` prop, added travel mode selector UI (~25 lines) |
| `client/src/components/map/v2/constants.js` | Added navigate action to dating + groups (2 lines) |

---

## Test Results

```
✓ 30 tests passing
  - 9 routing tests (routeUtils: OSRM calls, multi-stop, fallback, profile mapping, haversine, summary)
  - 21 pipeline tests (viewport filter, layer filter, priority sort, safety limit, full pipeline)
```

---

## Build Verification

```
vite v6.3.5 building for production...
✓ 344 modules transformed.
Build time: 25.83s
No errors, no warnings related to changes.
```

---

## Dependency on Prior Work

- **LS2-196** (Real Routing Integration): Provided the OSRM backend wiring, `routeUtils.js`, and working `RouteOverlay` polyline rendering. LS2-197 builds on this by making the feature accessible to users.

---

## Remaining Navigation Work (Phase B — next sprint)

| Issue | Description | Effort |
|-------|-------------|--------|
| #6 | Navigate shortcut in search results | 4h |
| #7 | Route-active badge when waypoints exist | 3h |
| #4 | Inline route planner (replace QuickActions nav-away) | 10h |

These are discoverability enhancements, not blockers. Core navigation now works as users expect.
