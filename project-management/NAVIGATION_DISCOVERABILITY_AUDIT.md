# Navigation Discoverability Audit — Location Services V2

**Date:** 2026-06-03  
**Auditors:** Product Designer / UX Architect / QA Agent  
**Scope:** Routing, Navigation, Destination Selection usability  
**Method:** Code-level trace of user journeys + screenshot reference comparison  
**Boundary:** V2-compatible fixes only (per `V2_V3_BOUNDARY.md`)

---

## Executive Summary

The OSRM routing backend works. The `RouteOverlay` component renders real road-following routes. **But no user can reach this functionality through discoverable interaction.** The navigation feature is technically complete but experientially invisible.

---

## Questions Answered

### 1. How does a user currently start navigation?

**Journey (7 steps minimum):**

1. Pan/zoom map to find a destination marker
2. Click the marker → ImmersiveBottomSheet opens with detail card
3. Find the "Navigate" or "Route" button in the action row
4. Click it → `handleNavigate` fires → `ADD_WAYPOINT` dispatched
5. **Nothing visible happens** — 1 waypoint is added to an invisible array
6. Repeat steps 1-4 for a SECOND marker (or somehow add own location)
7. Only when `routeWaypoints.length >= 2` does `RouteOverlay` render

**Critical gap:** There is no mechanism to add user's current location as waypoint 1. The user must click "Navigate" on TWO different markers, accumulating waypoints with zero feedback.

---

### 2. Is the navigation entry point discoverable?

**No.** There are two entry points, both deeply hidden:

| Entry Point | Location | Discovery Depth | Issue |
|-------------|----------|-----------------|-------|
| Detail panel "Navigate" button | Bottom sheet → select marker → find button | 3 clicks deep | Only adds 1 waypoint silently |
| QuickActions "Route Planner" | FAB → expand menu → click Route Planner | 2 clicks deep | **Navigates to `/maps/route-planner` (a separate page, not V2)** |

Neither provides a route from the user's current position to a destination in a single action.

---

### 3. Is destination selection obvious?

**No.** There is no destination-selection mode. Users cannot:
- Long-press the map to set a destination
- Type an address (geocoding not implemented)
- Select "Navigate here" from search results
- See any prompt like "Tap a place to navigate"

The only way to "select a destination" is the indirect path: click marker → open panel → click Navigate.

---

### 4. Is route preview visible?

**Only after 2+ waypoints are accumulated** (which requires the non-obvious 7-step flow above). When visible, `RouteOverlay` renders a solid violet polyline on the map and a summary bar at the top. The route is clear — but getting to it is the problem.

---

### 5. Is route summary visible?

**Yes, conditionally.** When `routeWaypoints >= 2`, the overlay shows: travel mode emoji + distance (km) + duration (min) + close button. If the OSRM API fails, it shows "(approx)" with Haversine estimates.

---

### 6. Is there a clear "Navigate" action?

**Partially.** The "Navigate" button exists in the detail panel for 12 of 16 service types (all except `dating` and `groups`). However:
- It's labeled "Route" for `friends` and `userLocation` types (inconsistent)
- Clicking it produces NO visible feedback
- It does not start navigation — it silently adds one waypoint
- There is no "Start Navigation" button that opens native maps

---

### 7. Can a first-time user successfully start navigation without documentation?

**No.** A first-time user will:
1. Click a marker
2. See "Navigate" button → click it
3. See **nothing happen** (no toast, no visual change, no route)
4. Assume the feature is broken
5. Give up

The mental model violation: users expect "Navigate" = "show me how to get there NOW." Instead, it means "add one waypoint to a hidden list that needs a second entry before anything renders."

---

## Issues Identified

### Issue 1: Navigate button adds waypoint with zero user feedback

| Field | Value |
|-------|-------|
| **Severity** | P0 — Critical |
| **User Impact** | 100% of navigation attempts appear broken. User clicks Navigate, nothing happens. Feature reads as non-functional. |
| **Root Cause** | `handleNavigate` dispatches `ADD_WAYPOINT` with no toast, no visual indicator, no state change in the bottom sheet. Reducer silently appends to array. |
| **Proposed Fix** | When user clicks "Navigate" on a marker: (1) auto-insert user's current location as waypoint 0, (2) add destination as waypoint 1, (3) route renders immediately. Show toast: "Route calculated". |
| **Effort** | Small (4-6 hours). Modify `handleNavigate` in AdvancedMapV2.jsx. |

---

### Issue 2: User's location never auto-added as route origin

| Field | Value |
|-------|-------|
| **Severity** | P0 — Critical |
| **User Impact** | Even if a user clicks "Navigate" twice on different markers, the route is point-to-point between those markers — NOT from the user's current position. The most common use case (navigate from HERE to THERE) is impossible. |
| **Root Cause** | `handleNavigate` only pushes `marker.position` into waypoints. It never checks if the user's location is already a waypoint and never auto-inserts it. |
| **Proposed Fix** | On first navigate action: if `routeWaypoints` is empty, prepend `{ lat: userLocation.lat, lng: userLocation.lng, name: 'My Location' }` before adding destination. |
| **Effort** | Trivial (1-2 hours). 5-line change in `handleNavigate`. |

---

### Issue 3: No single-action "Navigate to here" flow

| Field | Value |
|-------|-------|
| **Severity** | P1 — High |
| **User Impact** | Users expect one tap on "Navigate" to show a route from their location to the destination. The current 7-step flow violates every navigation UX convention (Google Maps, Apple Maps, Waze all do this in 1 tap). |
| **Root Cause** | Architecture assumes multi-stop route building. No "quick navigate" shortcut exists. |
| **Proposed Fix** | "Navigate" button should: clear existing waypoints → insert user location → insert destination → route renders. This is the "navigate TO this place" mental model. Multi-stop can remain available via QuickActions "Route Planner". |
| **Effort** | Small (4-6 hours). Rewrite `handleNavigate` + add confirmation toast. |

---

### Issue 4: QuickActions "Route Planner" navigates away from V2 map

| Field | Value |
|-------|-------|
| **Severity** | P1 — High |
| **User Impact** | Users who discover the Route Planner in QuickActions are sent to `/maps/route-planner` — a legacy page using `LeafletMapContainer` and the old Google Maps DirectionsService (broken). They leave the functional V2 map for a broken legacy page. |
| **Root Cause** | QuickActions defines `path: '/maps/route-planner'` which routes to the old RoutePlanner component. V2's RouteOverlay (which now has real OSRM routing) has no dedicated entry point for multi-stop planning. |
| **Proposed Fix** | Remove the navigation to `/maps/route-planner`. Instead, open an inline route-building mode within V2 (add a "route mode" state to the reducer that shows waypoint list + add-stop prompt). |
| **Effort** | Medium (8-12 hours). New inline UI component + reducer state. |

---

### Issue 5: No feedback after waypoint addition

| Field | Value |
|-------|-------|
| **Severity** | P1 — High |
| **User Impact** | If a user does figure out the multi-waypoint system, each "Navigate" click produces zero acknowledgment. No toast, no badge count, no visual change. User has no idea their action registered. |
| **Root Cause** | `handleNavigate` dispatches to reducer and returns. No side effects. |
| **Proposed Fix** | After `ADD_WAYPOINT`: show toast with waypoint count ("Waypoint added (2/8)"). If waypoints >= 2, also show "Route calculated" toast. |
| **Effort** | Trivial (1 hour). Add toast after dispatch. |

---

### Issue 6: No "Navigate" action from search results

| Field | Value |
|-------|-------|
| **Severity** | P2 — Medium |
| **User Impact** | Users who search for a destination and find it in FloatingSearch can only select it (pans map + opens detail). They must then click it AGAIN in the detail panel to hit "Navigate". Two unnecessary extra steps. |
| **Root Cause** | `FloatingSearch` only exposes `onSearchSelect` which dispatches `SELECT_MARKER`. No navigate shortcut exists in search results. |
| **Proposed Fix** | Add a small navigation icon (🧭) on each search result item that directly triggers `handleNavigate` for that marker without needing to open the detail panel first. |
| **Effort** | Small (3-4 hours). Add button to search result items. |

---

### Issue 7: Route mode not signaled in UI state

| Field | Value |
|-------|-------|
| **Severity** | P2 — Medium |
| **User Impact** | When a route IS active (2+ waypoints), there's no indication in the bottom sheet, search bar, or floating controls that the user is "in routing mode." The only indicator is the polyline on the map and the summary bar at top. Users may not notice these. |
| **Root Cause** | `routeWaypoints` state is invisible to all UI components except RouteOverlay. No "routing mode" banner or panel exists. |
| **Proposed Fix** | When `routeWaypoints.length >= 1`, show a small "Route" badge on the QuickActions FAB or add a persistent route chip below the search bar showing waypoint count + clear button. |
| **Effort** | Small (3-4 hours). Conditional UI element. |

---

### Issue 8: No travel mode selector exposed to user

| Field | Value |
|-------|-------|
| **Severity** | P2 — Medium |
| **User Impact** | The reducer supports `SET_TRAVEL_MODE` (walking/cycling/driving) and RouteOverlay re-fetches routes when it changes. But NO UI element allows the user to change the travel mode. It's permanently stuck on "walking". |
| **Root Cause** | No component dispatches `ACTIONS.SET_TRAVEL_MODE`. The action exists, the reducer handles it, the overlay responds to it — but no button triggers it. |
| **Proposed Fix** | Add travel mode toggle (🚶/🚴/🚗 icons) to the RouteOverlay summary bar. On tap, dispatch `SET_TRAVEL_MODE`. |
| **Effort** | Small (2-3 hours). 3 buttons in the overlay bar. |

---

### Issue 9: "Dating" and "Groups" markers have no Navigate action

| Field | Value |
|-------|-------|
| **Severity** | P3 — Low |
| **User Impact** | Users viewing dating profiles or group locations cannot navigate to them directly — they only see "Like"/"Message" (dating) or "Join"/"View" (groups). Must manually find the marker on the map and figure out coordinates. |
| **Root Cause** | `DETAIL_ACTIONS.dating` and `DETAIL_ACTIONS.groups` don't include a `navigate` action entry. |
| **Proposed Fix** | Add `{ id: 'navigate', label: 'Navigate', emoji: '🧭', style: 'secondary' }` to both action arrays. |
| **Effort** | Trivial (15 minutes). 2 lines in constants.js. |

---

## V2-Compatible Improvement Plan

### Phase A: Critical Path (fixes the broken experience)

| # | Fix | Issues Resolved | Effort | Files Changed |
|---|-----|-----------------|--------|---------------|
| A1 | Auto-insert user location as waypoint 0 when navigating | #1, #2, #3 | 4h | `AdvancedMapV2.jsx` |
| A2 | Show toast feedback on waypoint add / route calculated | #5 | 1h | `AdvancedMapV2.jsx` |
| A3 | Add travel mode selector to RouteOverlay | #8 | 3h | `RouteOverlay.jsx`, `AdvancedMapV2.jsx` |

**Phase A outcome:** Clicking "Navigate" on any marker immediately shows a route from user → destination with correct travel mode. User sees confirmation. **5 of 9 issues resolved.**

---

### Phase B: Discoverability (makes routing findable)

| # | Fix | Issues Resolved | Effort | Files Changed |
|---|-----|-----------------|--------|---------------|
| B1 | Add navigate shortcut icon to search results | #6 | 4h | `FloatingSearch.jsx` |
| B2 | Show route-active badge/chip when waypoints exist | #7 | 3h | `AdvancedMapV2.jsx` or new component |
| B3 | Replace QuickActions route navigation with inline mode | #4 | 10h | `QuickActions.jsx`, new `RouteMode.jsx` |
| B4 | Add navigate action to dating + groups | #9 | 0.5h | `constants.js` |

**Phase B outcome:** Users can discover and activate routing from search, detail panels, and quick actions without leaving the V2 map. **All 9 issues resolved.**

---

### Effort Summary

| Phase | Total Effort | Issues Resolved | Priority |
|-------|-------------|-----------------|----------|
| A (Critical) | ~8 hours | 5/9 (all P0 + P1) | Immediate |
| B (Discovery) | ~17.5 hours | 4/9 (remaining) | Next sprint |
| **Total** | **~25.5 hours** | **9/9** | — |

---

## Comparison: Reference Design vs Current V2 Runtime

The provided screenshot shows an ideal navigation experience with:

| Feature in Reference | V2 Current State |
|---------------------|------------------|
| "Navigate" button prominent in detail card | Exists but adds silent waypoint (no route) |
| Route Preview panel on right side | RouteOverlay bar exists but only after 2 waypoints |
| "Your Location → Destination" clearly shown | User location never auto-added |
| Distance + time + via road displayed | OSRM returns this data; shown when route active |
| "Start Navigation" CTA button | Does not exist in V2 |
| Travel mode icons (car/walk/bike/transit) | Reducer supports it; NO UI to switch |
| Search bar with "Navigate >" button | FloatingSearch has no navigate action |
| Nearby Highlights with distance | Bottom sheet nearby list shows distance |

**Gap:** The reference shows 1-click navigation. V2 requires a minimum of 7 interactions for the same result — and even then, the origin is wrong (not user's location).

---

## Conclusion

The routing platform works. OSRM integration is complete. Route visualization renders correctly. The blocker is purely at the **interaction design level within V2's existing components**. Phase A (8 hours) transforms the experience from "appears broken" to "works as users expect" without any V3 redesign.
