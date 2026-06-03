# Runtime Reality Audit — Location Services V2

**Date:** 2026-06-03  
**Branch:** `feature/location_services`  
**Route Audited:** `http://localhost:5173/location`  
**Method:** Source-code trace of render paths, data flows, conditional logic, and CSS positioning

---

## Executive Summary

The V2 map architecture is well-designed and comprehensive, but **a single critical bug prevents ALL markers from rendering**, making most features invisible at runtime. Additionally, several components reference files that don't exist (crash on activation), CSS is missing for key UI elements, and the map doesn't auto-center on the user's position.

---

## Audit Findings

### 1. Marker Visibility

| Item | Status | Details |
|------|--------|---------|
| Marker data pipeline | **BROKEN** | ServiceMarkerV2 receives the full marker object as `data` prop but position extraction logic never checks `data.position.lat`/`data.position.lng` |

**Root Cause:** `ServiceMarkerV2.jsx:33-45` — The `position` useMemo checks:
1. `data?.latitude` / `data?.longitude` — not present on marker objects
2. `data?.location?.coordinates` — not present at top level
3. `data?.lat` / `data?.lng` — not present at top level

But marker objects from the pipeline have position at `data.position = { lat, lng }`. This path is never checked.

**Result:** `position = null` → component returns `null` → **ZERO markers render on the map**

- **Severity:** P0 / Critical
- **User Impact:** Map is completely empty (except tiles). All 50 mock markers and any real API data are invisible.
- **Blocking:** YES — blocks all marker-dependent features (click, search results showing on map, clustering, nearby list accuracy)

---

### 2. Marker Clustering

| Item | Status | Details |
|------|--------|---------|
| MarkerClusterGroup config | Correct | CLUSTER_RADIUS=60, CLUSTER_DISABLE_ZOOM=13, chunkedLoading=true |
| createClusterIcon | Correct | Uses dominant type emoji with gradient background |
| getDominantType | Correct | Reads `m.options.serviceType` set by ServiceMarkerV2 useEffect |

**Runtime reality:** Clustering CANNOT be evaluated because zero markers render (blocked by Issue #1).

- **Severity:** Unknown (blocked)
- **Blocking:** Blocked by Issue #1

---

### 3. Marker Click Behaviour

| Item | Status | Details |
|------|--------|---------|
| handleMarkerClick | Correct | Resolves position from multiple formats, dispatches SELECT_MARKER |
| handleClusterClick | Correct | Builds preview popup with marker names |
| ServiceMarkerV2 eventHandlers | Correct | click/mouseover/mouseout properly wired |

**Runtime reality:** Click handlers cannot fire because markers don't render.

- **Severity:** N/A (blocked by #1)
- **Blocking:** Blocked by Issue #1

---

### 4. Category Filtering

| Item | Status | Details |
|------|--------|---------|
| MapCategoryHub categories | Working | 7 categories defined, proper type arrays |
| mapCategoryIncludesMarker | Correct | Checks marker.layer against category.types |
| categoryFilteredMarkers | Correct | Filters based on selected category |
| markerPipeline filterByLayer | Correct | Uses activeLayers from useMapLayers |

**Secondary Issue:** The pipeline's `filterByLayer` returns `[]` if `activeLayers` is empty. Default is ALL layers active, so this shouldn't be an issue in normal usage.

- **Severity:** Low (logic correct, blocked by #1)
- **Blocking:** No

---

### 5. Search Results

| Item | Status | Details |
|------|--------|---------|
| FloatingSearch rendering | Working | Input renders, debounce works, dropdown appears on 2+ chars |
| Search matching | Working | Matches against name, type, tags |
| Result selection | Partially working | `handleSearchSelect` calls `mapInstance.flyTo` but marker won't be visible after flying |
| Distance display | Working | haversineDistance correctly imported from distanceUtils |

**Issue:** Search results display correctly in the dropdown (using marker.name, marker.data.name etc.) and selecting one flies the map to the right location. BUT the marker itself won't appear after flying (Position extraction bug #1). The user sees an empty area.

- **Severity:** Medium
- **User Impact:** Search appears functional but the result is invisible on the map
- **Blocking:** Partially blocked by Issue #1

---

### 6. Ghost Mode

| Item | Status | Details |
|------|--------|---------|
| GhostModeBanner logic | Correct | Shows when isActive or isLoading |
| GhostModeBanner CSS | **MISSING** | Class `.v2-ghost-banner` is not defined in any CSS file |
| Ghost mode toggle API call | Working | POSTs to `/location/privacy` with abort timeout |
| Ghost mode toggle UI | **MISSING** | No button existed in the UI (now fixed via QuickActions FAB) |

**Root Cause:** `GhostModeBanner.jsx` uses className `v2-ghost-banner` but this class is never defined in `advancedMapV2.css` or any other stylesheet.

**Result:** When active, ghost mode renders unstyled raw text "👻 Ghost Mode Active" — no positioning, no background, no visibility above map.

- **Severity:** P2 / Medium
- **User Impact:** Ghost mode banner is invisible or renders as unstyled floating text at document flow position (under the map div)
- **Blocking:** No (cosmetic)

---

### 7. Mobile Layout

| Item | Status | Details |
|------|--------|---------|
| Mobile detection | Working | ResizeObserver at width < 768 dispatches SET_MOBILE |
| Mobile bottom sheet | Partially broken | Starts in 'hidden' state, only transitions to 'peek' when marker is selected — but no markers can be selected (#1) |
| Mobile pill bar | Working | Positioned at bottom: 86px on mobile, scrollable |
| Mobile controls | Working | Repositioned to right:12px, top:86px |
| Mobile search | Working | Full width at top:14px |

**Issue:** The mobile bottom sheet is effectively invisible:
- Starts in 'hidden' state = `translateY(calc(100% - 12px))` — only 12px of the handle visible
- The "Nearby Places" list only shows on desktop (the `!isMobile` branch renders it)
- On mobile, the sheet only activates when a marker is selected — impossible due to #1
- Even the handle (12px) is hard to discover without visual cue

- **Severity:** P1 / High
- **User Impact:** Mobile users see only: search bar, category pills, and zoom controls. No nearby places, no detail panel, no discoverability.
- **Blocking:** Partially blocked by #1, partially by design (no initial content on mobile)

---

### 8. Desktop Layout

| Item | Status | Details |
|------|--------|---------|
| Desktop bottom card | **Empty** | Shows "Nearby Places" with `nearbyMarkers` list, but relies on `markerDistance()` which checks `marker.position` — this WORKS because ImmersiveBottomSheet's `markerPosition()` checks `marker?.position?.lat` |
| Category hub sidebar | Working | Renders at top-left, now collapsible |
| HUD position | Fixed | Moved to top-right (was overlapping with category hub) |
| QuickActions FAB | New | Bottom-right, provides access to all features |

**Key insight:** ImmersiveBottomSheet's internal `markerPosition()` function correctly checks `marker?.position?.lat` (line 19-21 of ImmersiveBottomSheet.jsx), so the "Nearby Places" list DOES show markers with distances! But clicking a nearby card calls `onSelectMarker(marker)` → `handleSearchSelect` → `flyTo` position extracted from `marker?.position` — this WORKS.

However, after flying to the marker, it won't be visible on the map (position bug #1). The bottom card does display the selected marker's details correctly though.

- **Severity:** P1 / High (misleading — users see nearby places listed but can't find them on the map)
- **User Impact:** Desktop users see the nearby list and can interact with it, but the map itself appears empty
- **Blocking:** Partially — list works, map markers don't

---

### 9. Overlay Stacking

| Item | Z-Index | Status |
|------|---------|--------|
| FloatingSearch | 1000 | Correct — always on top |
| QuickActions FAB | 970 | Correct — above pills |
| Category pill bar | 960 | Correct — above controls |
| Mobile bottom sheet | 920 | Correct |
| Floating controls | 900 | Correct |
| Desktop bottom card | 900 | Correct — non-overlapping position |
| Category hub | 880 | Correct |
| HUD | 850 | Correct (moved to top-right) |
| Map canvas | 1 | Correct — base layer |
| MarkerTooltip (inline) | 2000 | Correct — above everything |

**No stacking issues found.** All overlays are properly ordered and don't overlap.

- **Severity:** None
- **Blocking:** No

---

### 10. Sidebar Interactions

| Item | Status | Details |
|------|--------|---------|
| Category hub sidebar click | Working | onSelectCategory updates state → refilters markers |
| Collapse toggle | Working | New feature — toggles grid visibility |
| Layer toggle (controls) | Working | Opens popover, toggleLayer updates localStorage |
| QuickActions menu | Working | Click-outside closes, actions dispatch correctly |

- **Severity:** None
- **Blocking:** No

---

### 11. Floating Controls

| Item | Status | Details |
|------|--------|---------|
| Zoom In/Out | Working | Calls mapInstance.zoomIn/Out() |
| Center on Me | Partially working | Calls mapInstance.flyTo(userLocation) — works IF geolocation resolved |
| Heatmap toggle | **CRASHES** | HeatmapOverlay.jsx does not exist — lazy import will throw chunk load error |
| Layers popover | Working | Renders SERVICE_TYPES list, toggles layers |

**Root Cause:** `AdvancedMapV2.jsx:39` — `const HeatmapOverlay = lazy(() => import('./HeatmapOverlay'))` — file `HeatmapOverlay.jsx` does NOT exist in the v2 directory.

**Result:** Clicking the heatmap button (🔥) sets `heatmapEnabled=true`, Suspense tries to load the chunk, import fails with module-not-found error. React error boundary should catch it, but there's no error boundary around this Suspense — it will crash the entire map.

- **Severity:** P1 / High
- **User Impact:** Clicking 🔥 crashes the map view entirely
- **Blocking:** Yes (destroys the UI when triggered)

**Same issue for RouteOverlay.jsx** — also doesn't exist. Adding 2+ waypoints would crash.

---

### 12. Responsive Breakpoints

| Item | Status | Details |
|------|--------|---------|
| CSS @media (max-width: 767px) | Correct | Controls, search, pills, HUD repositioned |
| JS ResizeObserver (width < 768) | Correct | Sets isMobile state |
| Category hub hidden on mobile | Correct | `!isMobile &&` condition |
| Pill bar always visible | Correct | Rendered outside the `!isMobile` block |

**Issue:** The CSS media query and the JS breakpoint both use 767/768px, which is correct. However, the ResizeObserver watches the `.map-v2` container width (not window width), while CSS uses viewport width. On pages with sidebars or padding, these could disagree. In the current fullscreen layout (`100vh` height), this isn't an issue.

- **Severity:** None currently
- **Blocking:** No

---

## Additional Findings

### 13. Map Does NOT Auto-Center on User Location

**Root Cause:** `MapContainer` (react-leaflet v4) only reads the `center` prop on first render. When geolocation resolves and updates `viewportCenter`, the prop change is IGNORED by MapContainer. There is no `<SetViewOnUpdate />` component inside MapCore.

**Result:** Map always opens at the localStorage-saved position (or NYC default). User must manually click "Center on Me" (📍) to fly to their location.

- **Severity:** P2 / Medium
- **User Impact:** First-time users see NYC instead of their actual location. Confusing.
- **Blocking:** No (workaround exists via button)

---

### 14. MarkerTooltip Fixed-Position Bug

**Root Cause:** MarkerTooltip uses `position: fixed; top: 50%; left: 50%; transform: translate(-50%, -120%)` — placing it at the CENTER of the viewport regardless of where the marker is.

**Result:** If tooltip were to show (it can't because markers don't render), it would appear in the wrong location.

- **Severity:** P3 / Low (blocked by #1 anyway)
- **User Impact:** Tooltip appears at viewport center, not near the marker
- **Blocking:** No

---

### 15. Missing Files Referenced by Lazy Imports

| File | Referenced In | Effect |
|------|--------------|--------|
| `HeatmapOverlay.jsx` | AdvancedMapV2.jsx:39 | Crash on heatmap toggle |
| `RouteOverlay.jsx` | AdvancedMapV2.jsx:40 | Crash on adding 2+ waypoints |

- **Severity:** P1 / High
- **User Impact:** Feature activation crashes the entire map
- **Blocking:** Yes (when triggered)

---

## Planned State vs. Actual Runtime State

| Feature | Planned | Actual Runtime |
|---------|---------|----------------|
| 16-service-type markers | Visible on map with clustering | **INVISIBLE** — zero render due to position extraction bug |
| Marker clustering | Dominant-type emoji clusters | Never activates (no markers) |
| Search with highlight | Results in dropdown, fly to on select | Dropdown works, fly-to works, but marker invisible at destination |
| Category hub + filtering | Filter markers by category | Hub renders, filters work in memory, but map stays empty |
| Heatmap overlay | Toggle via 🔥 button | **CRASHES** — file doesn't exist |
| Route overlay | Multi-waypoint routing | **CRASHES** — file doesn't exist |
| Ghost mode | Visual banner + API toggle | Banner unstyled (no CSS), API call works |
| Location sharing | Broadcast via WebSocket | Toggle works (now exposed via FAB), but position not visible |
| Mobile bottom sheet | Swipeable nearby list | Hidden state, no content unless marker selected (impossible) |
| Desktop bottom card | Nearby places list | Renders correctly — shows mock markers with distances |
| Auto-center on user | Fly to geolocation | Map stays at last saved/default center |
| Marker tooltip | Shows on hover near marker | Would render at viewport center (wrong position), but blocked by #1 |
| QuickActions FAB | Access all features | **NEW** — just added, provides access to previously hidden features |
| Collapsible sidebar | Save screen real estate | **NEW** — just added |

---

## Completion Metrics

### Architecture Completion: **85%**

All major architectural components exist and are properly structured:
- Reducer-based UI state management ✓
- Hook-based data pipeline ✓ 
- Marker pipeline (viewport filter → layer filter → sort → limit) ✓
- Service type system (16 types with visual config) ✓
- Lazy-loaded overlays (architecture exists, files missing) ✗
- Glassmorphism design system ✓
- Real-time WebSocket integration ✓
- Centralized geolocation ✓

### Feature Completion: **60%**

Features coded but many non-functional at runtime:
- Map tiles & dark theme: ✓ Working
- Search: ✓ Dropdown works (map markers invisible)
- Category filter: ✓ Logic works (map markers invisible)
- Floating controls: ⚠️ 3/5 work, heatmap crashes
- Nearby places (desktop): ✓ List displays correctly
- Marker rendering: ✗ Zero markers visible
- Clustering: ✗ Blocked
- Ghost mode: ⚠️ API works, UI unstyled
- Heatmap: ✗ File missing
- Route overlay: ✗ File missing
- Mobile sheet: ⚠️ Hidden, no content
- QuickActions: ✓ New addition, functional

### Runtime Usability: **25%**

What an actual user can do right now:
1. See a dark map with tiles ✓
2. Pan and zoom the map ✓
3. Use the search bar (results show, but nothing visible on map) ⚠️
4. See the desktop "Nearby Places" list (if mock data loads) ✓
5. Toggle category pills (visual change only, no map impact) ⚠️
6. Click zoom/center controls ✓
7. Click heatmap → CRASH ✗
8. Access QuickActions FAB → navigate to sub-pages ✓

**The map is fundamentally broken because markers don't render.**

---

## Priority Fix Order

1. **P0:** Fix ServiceMarkerV2 position extraction — add `data?.position?.lat` check
2. **P1:** Create stub HeatmapOverlay.jsx and RouteOverlay.jsx (prevent crash)
3. **P1:** Add auto-center on geolocation resolve (MapCenterUpdater component)
4. **P2:** Add CSS for `.v2-ghost-banner` 
5. **P2:** Fix MarkerTooltip positioning (use cursor position or marker screen coords)
6. **P2:** Show nearby list on mobile bottom sheet by default (not just when marker selected)
7. **P3:** Fix `console.error` lint violations in non-V2 files that import V2 components

---

*End of Runtime Reality Audit*
