# Architecture Recommendations — Location Services V2

**Authority**: This document is a mandatory input to Milestone 1 (Baseline & Audit exit criteria) and Milestone 2 (Foundation Solid). No Phase 1 implementation may begin without this document being reviewed and approved by the Human Operator.

**Created**: 2026-06-02  
**Source**: M0 Full-Stack Audit + Architectural Review  
**Status**: Pending Approval

---

## How to Read This Document

Each recommendation follows a fixed structure:

- **Current Issue** — What is observably wrong or suboptimal
- **Root Cause** — Why it exists (architectural decision, oversight, evolution)
- **Recommended Solution** — What to do about it
- **Priority** — P0 (blocks release) / P1 (required for phase) / P2 (important) / P3 (nice to have)
- **Impact** — What improves if fixed (performance, scalability, reliability, UX, maintainability)
- **Effort** — XS (<1h) / S (1-4h) / M (0.5-2d) / L (3-5d) / XL (>5d)
- **Phase** — When this should be addressed
- **Backlog ref** — Related story ID in `backlog.json`

---

## Architectural Weaknesses

---

### AR-01: Fetch-All-Filter-Client Data Model

**Current Issue**: `useMapData.js` fetches ALL markers within a 20 km radius via a single `GET /api/map/data` request, stores them as a flat `useState([])` array, and filters client-side with `Array.filter()`. In a dense city (Manhattan: ~70,000 POIs within 20 km), this model is unsustainable. The `MAX_VISIBLE_MARKERS` hard cap means the system fetches data it discards.

**Root Cause**: The system was built for a prototype density (~50-200 markers). The single-endpoint-returns-everything pattern is the simplest possible architecture. No density-awareness was designed in.

**Recommended Solution**:
1. **Short-term (Phase 2)**: Add server-side pagination and viewport-bounded queries. API accepts `bounds` (not just radius) and returns only markers within the visible viewport + 20% buffer. Client requests as viewport changes.
2. **Medium-term (Phase 3)**: Introduce geohash-based spatial partitioning. Server precomputes marker density per geohash cell. Client subscribes to cells covering viewport. Only receives markers in subscribed cells.
3. **Long-term (Phase 4+)**: Full spatial streaming — server sends delta updates (add/remove/move) rather than full marker sets. Client maintains an R-tree index for O(log n) queries.

**Priority**: P1  
**Impact**: Scalability (10x marker capacity), Performance (reduced payload, less GC pressure), Network (80% less redundant data)  
**Effort**: Short-term M, Medium-term L, Long-term XL  
**Phase**: 2 (short-term), 3 (medium-term), 4+ (long-term)  
**Backlog ref**: LS2-120

---

### AR-02: No Client-Side Spatial Index

**Current Issue**: All marker operations — filtering (`MarkerLayer.jsx:32`), search (`SearchAutocomplete.jsx`), distance calculation, tooltip proximity — are O(n) linear scans against the full marker array. With 500 markers this costs ~2ms. With 5,000 markers this costs ~20ms per frame, breaking 60fps.

**Root Cause**: The system uses React's `useMemo` + `Array.filter()` as its "index." This is the default pattern when marker count is low. No spatial data structure was introduced because the prototype never hit scale.

**Recommended Solution**:
1. Introduce a lightweight spatial index library (e.g., `rbush` — 6 KB gzipped, R-tree implementation). Insert markers on fetch. Query by viewport bounds instead of filtering all.
2. Move filtering + clustering computation to a Web Worker to unblock the main thread.
3. Replace `markers.filter(m => activeLayers.includes(m.type))` with `spatialIndex.search(viewportBounds).filter(m => activeLayers.includes(m.type))` — spatial filter first (reduces set from thousands to viewport-visible), then type filter on small set.

**Priority**: P2  
**Impact**: Performance (O(n) → O(log n) queries), Scalability (supports 10,000+ markers without frame drop)  
**Effort**: M (rbush integration), L (Web Worker architecture)  
**Phase**: 2 (rbush), 3 (Web Worker)  
**Backlog ref**: LS2-120, LS2-121

---

### AR-03: DOM-per-Marker Rendering Model

**Current Issue**: Leaflet renders each marker as a DOM `<div>` element. `ServiceMarkerV2.jsx` creates a Leaflet `Marker` for every visible marker. With `react-leaflet-cluster`, clustering reduces count at low zoom, but at zoom >= 15, all markers in viewport are individual DOM nodes. Above ~300 simultaneous markers, layout recalculation and composite operations exceed the 16ms frame budget.

**Root Cause**: Leaflet is fundamentally a DOM-based library designed for tens of markers, not thousands. `react-leaflet` adds React's reconciliation overhead on top. This was the correct choice for rapid prototyping but becomes a ceiling at scale.

**Recommended Solution**:
1. **Short-term (Phase 2)**: Enforce viewport-only rendering aggressively — never render markers outside viewport + 20% buffer even if fetched. Current `MAX_VISIBLE_MARKERS` cap is blunt; replace with spatial viewport filter.
2. **Medium-term (Phase 3)**: Add a Canvas renderer (Leaflet supports `L.Canvas` as a renderer for circle markers). Use Canvas at zoom < 14 where markers are small dots. Switch to DOM markers at zoom >= 14 where interactivity matters.
3. **Long-term (Phase 4+)**: Evaluate WebGL rendering (deck.gl or Leaflet.glify) for city-scale views with 10,000+ points.

**Priority**: P2  
**Impact**: Performance (10x marker capacity at 60fps), UX (no frame drops during zoom transitions)  
**Effort**: Short-term S, Medium-term L, Long-term XL  
**Phase**: 2 (viewport filter), 3 (Canvas), 4+ (WebGL)  
**Backlog ref**: LS2-120

---

### AR-04: WebSocket Has No Spatial Awareness

**Current Issue**: `useRealTimeUpdates.js` receives ALL `location:update` events from all friends regardless of whether those friends are in the current viewport. Backend (`locationHandlers.js`) broadcasts to all friends unconditionally. A user with 500 online friends receives up to 50 location updates/second (one per friend per 10s throttle), all processed on the main thread, most for markers not even on screen.

**Root Cause**: The 3D backend has viewport-based rooms (`location:join_room`, `location:leave_room`) but the main backend that the frontend actually uses does not implement this pattern. The main backend broadcasts to the `user:{friendId}` room — which is per-user, not per-viewport.

**Recommended Solution**:
1. **Short-term (Phase 2)**: Client-side viewport filter — `useRealTimeUpdates` receives all updates but discards those outside viewport + buffer before processing state. Cheap filter, reduces render pressure.
2. **Medium-term (Phase 3)**: Implement viewport subscription on main backend. Client emits `viewport:subscribe { bounds }` on pan. Server only broadcasts location updates to clients whose viewport contains the moving user. Reduces WebSocket traffic by 80%+ for users with many friends.
3. **Long-term**: Adopt geohash-cell rooms. Client subscribes to geohash cells covering viewport. Server publishes user movement to the cell rooms. O(1) lookup instead of iterating all friends.

**Priority**: P2  
**Impact**: Performance (90% reduction in unnecessary update processing), Network (80% reduction in WS traffic), Battery (fewer wakeups on mobile)  
**Effort**: Short-term S, Medium-term L, Long-term XL  
**Phase**: 2 (client filter), 3 (server viewport), 4+ (geohash rooms)  
**Backlog ref**: LS2-063, LS2-131

---

### AR-05: State Coupled to Component Lifecycle

**Current Issue**: The four canonical hooks are instantiated inside `AdvancedMapV2.jsx`. When the user navigates away from the map page and returns, all state is destroyed: marker cache, position smoothing history, WebSocket connection, filter preferences (only localStorage persists). The user experiences a full reload every time they return to the map.

**Root Cause**: React hooks are tied to component mount/unmount. The architecture chose hooks as the state layer without a persistent backing store. This is fine for single-page apps where the map never unmounts, but degrades when navigation occurs.

**Recommended Solution**:
1. **Short-term (Phase 1)**: Accept this limitation. The current localStorage persistence for filters/viewport is sufficient for MVP. Cache TTL of 60s means data is stale anyway on return.
2. **Medium-term (Phase 3)**: Introduce a lightweight persistent cache layer (IndexedDB via `idb` library). Store last marker set with timestamp. On remount, show cached markers immediately while fresh data loads. "Stale while revalidate" pattern.
3. **Long-term**: Consider promoting map state to a module-scope singleton (outside React tree) so it survives component unmount. Similar to how `socketService.js` is already a singleton.

**Priority**: P3  
**Impact**: UX (instant map on return), Performance (eliminates redundant API call on remount)  
**Effort**: Short-term XS (no change), Medium-term M, Long-term L  
**Phase**: 3 (IndexedDB cache)  
**Backlog ref**: None yet — create if approved

---

### AR-06: Dual Backend with No Clear Contract

**Current Issue**: Two separate backends exist — main (`/src/`, port 4000) and 3D (`/location-service-3d/backend/`, port 4002). Both have location models, geospatial queries, WebSocket handlers, and REST endpoints. The frontend uses the main backend exclusively. The 3D backend has a simpler schema (6 categories vs 16 service types, no privacy fields, different coordinate format). No document defines which is authoritative.

**Root Cause**: The 3D map was built as an independent experiment with its own backend. It was never consolidated into the main system. The main backend evolved separately.

**Recommended Solution**:
1. **Immediate (Phase 0)**: Document that main backend (`/src/`) is authoritative for all location data. 3D backend is experimental/demo only.
2. **Phase 1**: If 3D map is to be promoted to stable (Epic-15, Phase 4), it must be wired to the main backend API, not its own. The 3D backend becomes a rendering frontend only, not a data backend.
3. **Phase 4**: Either decommission `location-service-3d/backend/` entirely (3D frontend talks to main) or formally extract it as a separate microservice with defined API contract.

**Priority**: P1 (for documentation), P2 (for consolidation)  
**Impact**: Maintainability (single source of truth), Reliability (no schema drift), Security (privacy logic in one place)  
**Effort**: Documentation XS, Consolidation L  
**Phase**: 0 (document), 4 (consolidate)  
**Backlog ref**: LS2-151

---

### AR-07: Privacy Enforcement Is Trust-Based

**Current Issue**: Ghost mode is toggled client-side (`PrivacyToggle.jsx`), stored in `useMapState`, and emitted via WebSocket. But the audit could not verify that: (a) the backend stops broadcasting the user's location BEFORE the UI shows confirmation, (b) location blur for dating profiles (1 km) is enforced server-side rather than just being a client-side rendering offset, (c) a malicious client couldn't receive un-blurred coordinates by calling the API directly.

**Root Cause**: Privacy was added as a feature layer on top of an existing system. The architecture treats privacy as a UI concern ("don't show the marker") rather than a data concern ("don't send the data"). The backend Location model has a `ghostMode` field, but the enforcement path is not verified end-to-end.

**Recommended Solution**:
1. **Phase 1**: Audit and verify the ghost mode enforcement path end-to-end. Confirm that when `ghostMode=true` in the database, the backend NEVER includes this user in ANY response to other users (REST or WebSocket). Document with test.
2. **Phase 2**: Verify dating location blur is server-enforced. The API response for dating profiles must have coordinates randomised within 1 km BEFORE leaving the server. Client must not receive exact coordinates regardless of what it requests.
3. **Phase 2**: Add integration test that attempts to fetch a ghost-mode user's location via API and WebSocket — must return nothing/null.
4. **Long-term**: Implement privacy as a middleware layer on the data pipeline, not scattered through controller logic. Every outbound response passes through a privacy filter that applies blur, redaction, and visibility rules based on the requesting user's relationship to the subject.

**Priority**: P0  
**Impact**: Security (privacy violation is a critical bug), Trust (users depend on ghost mode working), Legal (potential data protection implications)  
**Effort**: Audit S, Verification tests M, Middleware L  
**Phase**: 1 (audit), 2 (verify + test), 3+ (middleware)  
**Backlog ref**: LS2-011, LS2-070

---

## UX Weaknesses

---

### UX-01: No Temporal Intelligence in Marker Display

**Current Issue**: A live event happening right now looks identical to one scheduled 3 days from now. A voice channel with 20 active listeners looks the same as one with zero. Presence state (online/offline) is shown as a small green dot, but temporal urgency (starting in 5 minutes, ending soon, live now) has no visual weight.

**Root Cause**: Markers are rendered based on `serviceType` only. No temporal metadata (start time, end time, active participant count) influences the visual treatment. The data exists in the backend response but isn't used for rendering priority.

**Recommended Solution**:
1. Add a `temporalState` computed field to marker data: `live` (happening now), `imminent` (starting within 1 hour), `upcoming` (starting within 24h), `static` (no time component).
2. Visual treatment by state:
   - `live` → pulsing glow ring, elevated z-index, larger marker (56px vs 44px)
   - `imminent` → subtle glow, countdown badge
   - `upcoming` → standard marker, time badge
   - `static` → standard marker
3. Default sort: `live` markers always rendered on top. `imminent` above `upcoming`. Filter bar can filter by temporal state.

**Priority**: P2  
**Impact**: UX (users find relevant content faster), Engagement (live events get more attention)  
**Effort**: M  
**Phase**: 2  
**Backlog ref**: None — create if approved

---

### UX-02: Flat Information Architecture (All 16 Types Equal Weight)

**Current Issue**: The filter bar presents all 16 service types as equal-weight pills. No contextual intelligence influences what's foregrounded. A user at 11pm sees the same default view as at 9am. A user who only ever uses the map for friends and events sees the same default as a first-time user.

**Root Cause**: The filter bar is a static array defined in `constants.js`. `useMapLayers` stores boolean toggles with no intelligence layer. The system has no concept of user preferences beyond "which layers are toggled on."

**Recommended Solution**:
1. **Short-term (Phase 2)**: Reorder filter pills based on time-of-day heuristics:
   - Morning (6am-11am): transport, workspaces, food, health
   - Afternoon (11am-5pm): businesses, food, events, marketplace
   - Evening (5pm-11pm): events, food, entertainment, dating, voice
   - Night (11pm-6am): friends, dating, transport
2. **Medium-term (Phase 3)**: Track which layers the user toggles most. Auto-promote frequently-used layers to the front of the pill bar.
3. **Long-term**: ML-based personalisation — predict which service types the user wants based on time, location, day, and history.

**Priority**: P3  
**Impact**: UX (relevant content surfaces without user effort), Engagement (higher interaction with promoted types)  
**Effort**: Short-term S, Medium-term M, Long-term XL  
**Phase**: 2 (heuristic), 3 (frequency tracking), 4+ (ML)  
**Backlog ref**: None — create if approved

---

### UX-03: Distance Is Geometric, Not Experiential

**Current Issue**: `MarkerTooltip.jsx` and distance calculations throughout use Haversine formula (straight-line distance). Tooltip shows "0.5 km, 6 min walk." But 0.5 km across a river, highway, or park with no crossing could be a 15-minute walk. The OSRM routing engine exists on the backend (`GET /api/map/route`) but is only used for the full Route Planner, not for tooltips.

**Root Cause**: Haversine is instantaneous (client-side math). OSRM requires a network round-trip. Using OSRM for every tooltip hover would create unacceptable latency (200ms+ per hover). The easy path was chosen.

**Recommended Solution**:
1. **Tooltips stay Haversine** — for hover tooltips (200ms trigger), straight-line distance is acceptable. Label it "straight-line" or use "~" prefix to indicate approximation.
2. **Detail panel uses OSRM** — when a marker is clicked and the DetailPanel opens, fetch real walking/driving/cycling time from OSRM. Show accurate time in the panel.
3. **Precompute for nearby markers** — for markers within 2 km, batch-request OSRM distances on initial load (low priority, background). Cache results. Use cached real distances when available in tooltips.

**Priority**: P2  
**Impact**: UX (users trust distance information), Decision-making (accurate time helps users choose destinations)  
**Effort**: M  
**Phase**: 2 (detail panel OSRM), 3 (precompute)  
**Backlog ref**: LS2-080, LS2-081

---

### UX-04: No Collaborative Map Features

**Current Issue**: Users cannot: share a specific map view with others, create a shared pin/bookmark, co-plan a route for a group outing, or say "meet me here" with a dropped pin visible to friends. The map is a purely individual experience.

**Root Cause**: The map was built as a discovery tool, not a communication tool. Collaboration was never in scope for V1. The data model (Location, markers) has no concept of "shared state between users."

**Recommended Solution**:
1. **Phase 3**: Add "Share View" — generate a deep-link URL encoding map centre + zoom + active filters + selected marker. Recipient opens app to same view.
2. **Phase 3**: Add "Drop Pin" — user long-presses map to create a temporary pin with a message, shareable to specific friends. Uses existing `sharedWith` field in Location model.
3. **Phase 4+**: Shared place lists — users create named collections of markers ("Friday night plan"), shareable with friends or groups.

**Priority**: P3  
**Impact**: UX (social map experience), Engagement (reason to share the app), Retention (collaborative utility)  
**Effort**: Share view S, Drop pin M, Place lists L  
**Phase**: 3 (share/pin), 4+ (lists)  
**Backlog ref**: None — create if approved

---

### UX-05: Search Limited to Fetched Markers

**Current Issue**: `SearchAutocomplete.jsx` searches over the already-fetched marker array. If a user searches for a restaurant 25 km away, it won't appear because it's outside the 20 km fetch radius. There is no server-side search for the map context. The backend has `GET /api/location/search` but the map does not use it.

**Root Cause**: Client-side search was faster to implement and avoids network latency. The existing backend search endpoint was built for a different UI context (the location services pages, not the map).

**Recommended Solution**:
1. **Phase 2**: Wire `SearchAutocomplete` to call `GET /api/location/search` when local search returns fewer than 5 results. Show remote results in a "Beyond your area" section.
2. **Phase 3**: Unified spatial search endpoint that accepts a query string + optional bounds + service type filter. Returns results ranked by relevance × proximity. Map zooms to fit results.

**Priority**: P2  
**Impact**: UX (users find things beyond viewport), Discovery (increases platform value)  
**Effort**: Phase 2 M, Phase 3 L  
**Phase**: 2  
**Backlog ref**: None — create if approved

---

### UX-06: Ghost Mode Feedback Is Abstract

**Current Issue**: Activating ghost mode shows a red banner ("Ghost Mode Active — You're invisible") and a scanning line animation. But it doesn't communicate *what changed*. The user doesn't know: how many friends can no longer see them, whether they disappeared from any shared events, or if their marketplace listings still show their general area.

**Root Cause**: Ghost mode was implemented as a binary switch with a visual indicator. No "impact summary" was designed because it requires counting relationships and visible state before/after the toggle.

**Recommended Solution**:
1. **Phase 2**: On ghost mode activation, show a brief impact toast: "You're now invisible to [N] friends" (count from friends list). Simple, informative.
2. **Phase 3**: Expand to show: "Hidden from [N] friends, [M] events, [K] group maps." Requires backend to return affected counts on privacy change.
3. **Long-term**: "Privacy dashboard" — a panel showing who could see you, when, and at what precision. Full transparency.

**Priority**: P3  
**Impact**: UX (user confidence in privacy), Trust (users understand what ghost mode does)  
**Effort**: Phase 2 S, Phase 3 M  
**Phase**: 2  
**Backlog ref**: LS2-011

---

## Performance Bottlenecks

---

### PF-01: useMemo Dependency Array Bug

**Current Issue**: `useMapData.js` lines 41-42:
```javascript
const layersKey = useMemo(() => layers.join(','), [layers.join(',')]);
const filtersKey = useMemo(() => JSON.stringify(filters), [JSON.stringify(filters)]);
```
The dependency arrays contain *computed values* (strings) that are recomputed every render, causing the memos to always re-execute. This defeats memoisation entirely. Every render recomputes both keys, which triggers downstream effects.

**Root Cause**: Developer error — misunderstanding of React's dependency comparison (reference equality for deps, but computed string literals always create new references).

**Recommended Solution**: Change to:
```javascript
const layersKey = useMemo(() => layers.join(','), [layers]);
const filtersKey = useMemo(() => JSON.stringify(filters), [filters]);
```
Note: `layers` is an array — if it's re-created each render by a parent, it will still cause re-computation. Verify the parent passes a stable reference (useMemo in parent or static constant).

**Priority**: P0  
**Impact**: Performance (eliminates unnecessary re-renders on every frame)  
**Effort**: XS  
**Phase**: 1  
**Backlog ref**: LS2-010

---

### PF-02: O(n) Marker Filtering on Every Render

**Current Issue**: `MarkerLayer.jsx:32` runs `markers.filter()` over the entire marker array on every render. With the useMemo bug (PF-01), this happens every frame. Even with PF-01 fixed, it runs whenever any marker or layer changes.

**Root Cause**: Linear scan is the simplest filter implementation. No spatial pre-filtering reduces the candidate set before the layer type check.

**Recommended Solution**:
1. **Phase 1**: Fix PF-01 so filtering only runs when layers actually change.
2. **Phase 2**: Pre-filter by viewport bounds (spatial index or bounding box check) before filtering by type. Reduces candidate set from "all fetched" to "viewport-visible."
3. **Phase 3**: Move filtering to Web Worker. Return only visible marker IDs to main thread.

**Priority**: P1  
**Impact**: Performance (60fps maintained with 500+ markers)  
**Effort**: Phase 1 XS, Phase 2 M, Phase 3 L  
**Phase**: 1 (fix bug), 2 (viewport pre-filter)  
**Backlog ref**: LS2-010, LS2-120

---

### PF-03: No Web Worker for Clustering Computation

**Current Issue**: `react-leaflet-cluster` performs clustering computation on the main thread. At 500+ markers, clustering recalculation on zoom change can take 10-30ms, causing visible jank.

**Root Cause**: The clustering library (`leaflet.markercluster`) is synchronous and DOM-bound. `react-leaflet-cluster` wraps it without adding threading.

**Recommended Solution**:
1. **Phase 2**: Use `chunkedLoading` option (already enabled in `MarkerLayer.jsx:45`) to spread clustering across multiple frames. Verify it actually works with current marker count.
2. **Phase 3**: Evaluate `supercluster` library — a fast, Web Worker-compatible clustering engine. It can precompute clusters for all zoom levels and return results in <1ms per query.
3. **Phase 4+**: Server-side precomputed clusters. Backend returns cluster data at each zoom level. Client just renders.

**Priority**: P2  
**Impact**: Performance (smooth zoom transitions), UX (no jank on zoom)  
**Effort**: Phase 2 S (verify chunkedLoading), Phase 3 L (supercluster), Phase 4+ XL (server clusters)  
**Phase**: 2 (verify), 3 (supercluster)  
**Backlog ref**: LS2-120

---

### PF-04: Eager Marker Image Loading

**Current Issue**: `ServiceMarkerV2.jsx` renders marker icons/avatars immediately when the marker enters the DOM. With 200+ markers loading simultaneously, this creates a network waterfall of image requests competing with API calls and tile loads.

**Root Cause**: No lazy-loading strategy for marker images. Standard `<img>` tags load immediately.

**Recommended Solution**:
1. **Phase 2**: Add `loading="lazy"` to marker avatar images (native browser lazy loading).
2. **Phase 2**: For custom marker icons (the service-type indicators), use inline SVG or CSS gradients instead of image files. Eliminates network requests for type indicators.
3. **Phase 3**: Implement intersection observer for avatars — only load when marker is actually visible on screen (not just in DOM via cluster expansion).

**Priority**: P2  
**Impact**: Performance (faster initial load, less network contention), UX (tiles load faster when not competing with avatar requests)  
**Effort**: S  
**Phase**: 2  
**Backlog ref**: LS2-120

---

### PF-05: Full Refetch on 100m Movement

**Current Issue**: `useMapData.js:72` triggers a full data refetch when user moves >100m. This means walking at normal pace (5 km/h) triggers a refetch every ~72 seconds. Each refetch is the full 20km radius payload, even though 95%+ of the data hasn't changed.

**Root Cause**: The API has no delta/incremental mode. It always returns the full set. The client has no way to ask "what changed since my last request?"

**Recommended Solution**:
1. **Phase 1**: Accept current behaviour — 100m threshold with 60s TTL means max ~1 refetch per minute while walking. Acceptable for MVP.
2. **Phase 3**: Add `since` parameter to API. Server returns only markers created/updated/deleted since timestamp. Client merges delta into local state. 90% payload reduction on incremental fetches.
3. **Phase 4+**: WebSocket push for new/changed markers. Eliminate polling entirely for real-time marker updates.

**Priority**: P3  
**Impact**: Network (90% reduction in repeated data), Battery (fewer large downloads on mobile)  
**Effort**: Phase 3 L (server-side delta), Phase 4+ L (WS push)  
**Phase**: 3  
**Backlog ref**: None — create if approved

---

### PF-06: Fixed 20km Radius Regardless of Zoom

**Current Issue**: `useMapData.js` fetches markers within a 20 km radius regardless of current zoom level. At zoom 18 (street level, ~200m visible), the API returns markers across 20 km — 99.9% of which are off-screen. At zoom 5 (country level), 20 km is a tiny dot — nothing useful is fetched for the visible area.

**Root Cause**: The radius is a fixed constant passed to the hook. No relationship between zoom level and fetch radius was designed.

**Recommended Solution**:
1. **Phase 2**: Compute adaptive radius from zoom level. Use Leaflet's `map.getBounds()` to determine the visible area. Fetch radius = diagonal of visible bounds + 20% buffer. At zoom 18: ~500m radius. At zoom 10: ~50km radius.
2. **Phase 2**: Pass actual viewport bounds to API instead of centre + radius. More efficient and eliminates the round-earth-in-rectangle mismatch.

**Priority**: P1  
**Impact**: Performance (payload reduced 90%+ at high zoom), Scalability (prevents fetching entire city at street level), Network (proportional data for viewport)  
**Effort**: M  
**Phase**: 2  
**Backlog ref**: LS2-120

---

### PF-07: 37 Console.log Statements in Production Paths

**Current Issue**: The four canonical hooks contain 37 `console.log` statements in hot paths (every fetch, every WS event, every cache check). Each log call serialises objects to strings — measurable cost during rapid interactions.

**Root Cause**: Debugging logs added during development and never removed. No ESLint rule prevents them in map code.

**Recommended Solution**:
1. Remove all 37 console.log statements.
2. Replace critical ones (errors, reconnection events) with a conditional logger: `if (import.meta.env.DEV) logger.debug(...)`.
3. Add ESLint `no-console` rule scoped to `components/map/` and `hooks/useMap*`.

**Priority**: P1  
**Impact**: Performance (eliminates string serialisation in production), Code quality (cleaner output)  
**Effort**: S  
**Phase**: 1  
**Backlog ref**: LS2-040, LS2-043

---

### PF-08: No Offline Support

**Current Issue**: If the user loses network connectivity, the map shows stale markers (from last fetch) until the cache TTL expires, then shows nothing. No service worker exists. No IndexedDB persistence. Tile images disappear as they leave the tile cache.

**Root Cause**: Offline support was never a design goal. The app assumes persistent connectivity.

**Recommended Solution**:
1. **Phase 3**: Add service worker to cache map tile requests (CartoDB dark tiles). Once visited, tiles are available offline.
2. **Phase 3**: Persist last marker set to IndexedDB. On load without network, render from IndexedDB with "offline" indicator.
3. **Phase 4+**: Full offline mode — cached tiles + cached markers + queued location updates that sync when back online.

**Priority**: P3  
**Impact**: UX (map usable in subway, airplane, poor coverage), Reliability (graceful degradation)  
**Effort**: L (service worker + IndexedDB)  
**Phase**: 3  
**Backlog ref**: None — create if approved

---

## Scalability Limitations

---

### SC-01: MAX_VISIBLE_MARKERS Hard Cap

**Current Issue**: `MarkerLayer.jsx:40` applies `.slice(0, MAX_VISIBLE_MARKERS)` — a hard cap on rendered markers regardless of what's available. This means in dense areas, users see an *arbitrary* subset (whatever the API returned first), not the *most relevant* subset.

**Root Cause**: The cap was added as a performance safety valve. Without it, the DOM marker count would grow unbounded and kill frame rate. The cap addresses the symptom (too many DOM nodes) without addressing the cause (no adaptive rendering).

**Recommended Solution**:
1. **Phase 2**: Replace hard cap with viewport-bounded rendering. Only render markers actually visible in the current viewport + 20% buffer. This naturally limits count to what fits on screen.
2. **Phase 2**: Add priority-based rendering. If viewport has >200 markers, render by priority: userLocation > friends > live events > businesses > rest. Lower-priority markers render as dots until zoomed in.
3. **Phase 3**: Canvas renderer for high-density areas. No DOM cap needed when rendering to canvas.

**Priority**: P1  
**Impact**: UX (users see relevant markers, not arbitrary ones), Scalability (dense areas rendered correctly)  
**Effort**: M  
**Phase**: 2  
**Backlog ref**: LS2-120

---

### SC-02: Single API Endpoint for All Service Types

**Current Issue**: `GET /api/map/data` accepts `layers=dating,events,businesses,...` and returns all types in a single response. This means: (a) adding a new service type requires modifying the monolithic handler, (b) one slow service type delays the entire response, (c) cannot independently cache or rate-limit per type.

**Root Cause**: Unified endpoint was the simplest MVP design. One request, one response, one loading state.

**Recommended Solution**:
1. **Phase 2**: Keep the unified endpoint for backward compatibility but add per-type endpoints: `GET /api/map/data/events`, `GET /api/map/data/friends`, etc. Client can fetch types independently.
2. **Phase 3**: Progressive loading — fetch friends and events first (fast, personal), then businesses and services (more data, less urgent). Show each type as it arrives rather than waiting for all.
3. **Long-term**: Each service type is an independent microservice with its own spatial index. Unified endpoint is a gateway that fans out to per-type services.

**Priority**: P2  
**Impact**: Scalability (independent scaling per type), Performance (progressive loading), Reliability (one slow type doesn't block others)  
**Effort**: Phase 2 M (per-type endpoints), Phase 3 L (progressive loading)  
**Phase**: 2  
**Backlog ref**: None — create if approved

---

### SC-03: WebSocket Broadcasts to All Friends

**Current Issue**: Backend `locationHandlers.js` broadcasts location updates to ALL of a user's friends. If User A has 1000 friends online, every 10-second location update goes to 1000 WebSocket connections. If 100 users are simultaneously moving, the server processes 100 × 1000 = 100,000 messages per 10-second window.

**Root Cause**: The broadcast uses friendship as the routing criterion, not proximity or viewport. This was correct at small scale (10-50 friends) but O(n²) at network scale.

**Recommended Solution**:
1. **Phase 2**: Client-side: only process friend location updates for friends in the current viewport. Reduces rendering work.
2. **Phase 3**: Server-side: only broadcast to friends who have User A's geohash cell in their subscribed viewport. If Friend B is looking at a different part of the city, don't send User A's update to Friend B.
3. **Long-term**: Proximity-based update frequency. Friends within 1km: update every 10s. Friends within 5km: every 30s. Friends >5km: every 60s. Reduces traffic proportionally.

**Priority**: P2  
**Impact**: Scalability (O(n²) → O(viewport)), Server load (90% fewer WS messages at scale), Cost (bandwidth)  
**Effort**: Phase 2 S (client filter), Phase 3 L (server viewport filter), Long-term L (proximity frequency)  
**Phase**: 2 (client), 3 (server)  
**Backlog ref**: LS2-063

---

### SC-04: Redis Cache Invalidation Is All-or-Nothing

**Current Issue**: `locationService.js:154-167` — when any location is created/updated/deleted, ALL `bounds:*` cache keys are invalidated. This means a single new restaurant in Brooklyn invalidates the cache for a viewport query in Manhattan.

**Root Cause**: Simple implementation — iterate and delete all keys matching the prefix. No spatial awareness in the cache invalidation logic.

**Recommended Solution**:
1. **Phase 2**: Geohash-based cache keys. Instead of `bounds:{minLng}:{minLat}:{maxLng}:{maxLat}`, use `cell:{geohash}:{category}`. When a location changes, only invalidate the geohash cell it belongs to. 99% reduction in unnecessary invalidation.
2. **Phase 3**: Write-through cache — on location create/update, add to cache directly rather than invalidating. Never invalidate unless data is deleted.

**Priority**: P2  
**Impact**: Scalability (cache hit rate increases from ~30% to ~90%), Performance (fewer cold queries), Cost (fewer MongoDB reads)  
**Effort**: M  
**Phase**: 2  
**Backlog ref**: None — backend work, create if approved

---

## Missing Features (Architectural Impact)

---

### MF-01: No Offline Mode

**Current Issue**: No service worker, no IndexedDB, no offline detection UI. Map is 100% dependent on live network.

**Root Cause**: Not in original scope.

**Recommended Solution**: Service worker for tile caching + IndexedDB for marker persistence + "offline" banner + queue for location updates.

**Priority**: P3  
**Impact**: Reliability, mobile UX (subway, airplane, poor coverage)  
**Effort**: L  
**Phase**: 3  
**Backlog ref**: None — create if approved

---

### MF-02: No Geofence Editing UI in V2

**Current Issue**: The backend Location model supports geofences (enter/exit notifications, promotions). The `maps/` (plural) directory has a `GeofenceEditor.jsx`. But the v2 map has no geofence UI. Users can only interact with geofences via legacy pages.

**Root Cause**: V2 focused on the main map experience. Geofencing was left to the legacy pages.

**Recommended Solution**: Add geofence drawing/editing capability to v2 map. Leaflet supports polygon drawing via `leaflet.draw` plugin. Integrate with existing backend geofence API.

**Priority**: P2  
**Impact**: Feature completeness, enables privacy zones (auto-ghost at home/work)  
**Effort**: L  
**Phase**: 3  
**Backlog ref**: LS2-032 (migration creates opportunity)

---

### MF-03: No Server-Side Spatial Search for Map

**Current Issue**: Map search is client-side only (searches fetched array). Backend has `/api/location/search` but map doesn't use it. Users cannot discover places beyond their 20km fetch radius.

**Root Cause**: Client-side search was faster to implement for MVP.

**Recommended Solution**: Wire map SearchAutocomplete to fall back to server search when local results are insufficient. Add "search beyond your area" UX.

**Priority**: P2  
**Impact**: Discovery (users find more), UX (search actually works for unfamiliar areas)  
**Effort**: M  
**Phase**: 2  
**Backlog ref**: LS2-080 (related to tooltip audit)

---

### MF-04: No Deep-Link Sharing for Map State

**Current Issue**: No way to share a URL that encodes map centre, zoom, active filters, or selected marker. Every user always starts from their current location.

**Root Cause**: Map state lives in hooks and localStorage, not in the URL. No URL synchronisation was built.

**Recommended Solution**: Encode map state in URL search params or hash: `#map=lat,lng,zoom&layers=friends,events&marker=id`. On load, parse URL and initialise state from it. If no URL params, fall back to current behaviour (user location).

**Priority**: P3  
**Impact**: UX (sharing), Growth (viral map links), Debugging (reproduce exact state)  
**Effort**: M  
**Phase**: 3  
**Backlog ref**: None — create if approved

---

### MF-05: No Privacy Zones (Auto-Ghost)

**Current Issue**: The Location model has a `geofences` field with enter/exit triggers. But there's no UI or logic to automatically activate ghost mode when entering a defined zone (home, work). Users must manually toggle every time.

**Root Cause**: Geofences exist for notifications (backend emits `geofence:enter`), but the client never wires this to the ghost mode toggle.

**Recommended Solution**:
1. Add "Privacy Zone" concept — a geofence that, on enter, automatically sets visibility to "ghost" or "friends-only."
2. On geofence exit, restore previous visibility setting.
3. UI: long-press map → "Create privacy zone here" → draw radius → configure auto-privacy level.

**Priority**: P3  
**Impact**: Privacy (automatic protection at sensitive locations), UX (no manual toggle)  
**Effort**: M  
**Phase**: 3  
**Backlog ref**: None — create if approved

---

## Summary Table

| ID | Category | Title | Priority | Phase | Effort |
|----|----------|-------|----------|-------|--------|
| AR-01 | Architecture | Fetch-All-Filter-Client model | P1 | 2/3/4 | M/L/XL |
| AR-02 | Architecture | No client-side spatial index | P2 | 2/3 | M/L |
| AR-03 | Architecture | DOM-per-marker rendering | P2 | 2/3/4 | S/L/XL |
| AR-04 | Architecture | WebSocket no spatial awareness | P2 | 2/3 | S/L |
| AR-05 | Architecture | State coupled to component lifecycle | P3 | 3 | M |
| AR-06 | Architecture | Dual backend, no clear contract | P1 | 0/4 | XS/L |
| AR-07 | Architecture | Privacy enforcement trust-based | P0 | 1/2 | S/M |
| UX-01 | UX | No temporal intelligence | P2 | 2 | M |
| UX-02 | UX | Flat information architecture | P3 | 2/3 | S/M |
| UX-03 | UX | Distance geometric not experiential | P2 | 2/3 | M |
| UX-04 | UX | No collaborative map features | P3 | 3/4 | S/M/L |
| UX-05 | UX | Search viewport-bound | P2 | 2 | M |
| UX-06 | UX | Ghost mode feedback abstract | P3 | 2 | S |
| PF-01 | Performance | useMemo dependency bug | P0 | 1 | XS |
| PF-02 | Performance | O(n) filtering every render | P1 | 1/2 | XS/M |
| PF-03 | Performance | No Web Worker for clustering | P2 | 2/3 | S/L |
| PF-04 | Performance | Eager marker image loading | P2 | 2 | S |
| PF-05 | Performance | Full refetch on 100m move | P3 | 3 | L |
| PF-06 | Performance | Fixed 20km radius all zooms | P1 | 2 | M |
| PF-07 | Performance | 37 console.log in hot paths | P1 | 1 | S |
| PF-08 | Performance | No offline support | P3 | 3 | L |
| SC-01 | Scalability | MAX_VISIBLE_MARKERS hard cap | P1 | 2 | M |
| SC-02 | Scalability | Single endpoint all types | P2 | 2/3 | M/L |
| SC-03 | Scalability | WS broadcasts all friends | P2 | 2/3 | S/L |
| SC-04 | Scalability | Redis invalidation all-or-nothing | P2 | 2 | M |
| MF-01 | Missing | No offline mode | P3 | 3 | L |
| MF-02 | Missing | No geofence editing in v2 | P2 | 3 | L |
| MF-03 | Missing | No server search for map | P2 | 2 | M |
| MF-04 | Missing | No deep-link sharing | P3 | 3 | M |
| MF-05 | Missing | No privacy zones (auto-ghost) | P3 | 3 | M |

---

## Priority Counts

| Priority | Count | Phase 1 | Phase 2 | Phase 3 | Phase 4+ |
|----------|-------|---------|---------|---------|----------|
| P0 | 2 | 2 | — | — | — |
| P1 | 7 | 4 | 5 | — | — |
| P2 | 13 | — | 11 | 5 | 2 |
| P3 | 8 | — | 2 | 7 | 2 |

**Critical path for Phase 1**: PF-01, AR-07, PF-02, PF-07 (4 items, all P0/P1, total effort: XS + S + XS + S = ~1 day)

---

## How This Document Is Used

1. **M1 Exit Gate**: This document must be reviewed and approved before M1 (Baseline & Audit) can close.
2. **Phase 1 Planning**: Items marked Phase 1 are inputs to the Phase 1 backlog refinement.
3. **Architecture Decisions**: Each medium/long-term recommendation requires a decision (approve/defer/reject) logged in `MASTER_TRACKER.md` decision log.
4. **Backlog Creation**: Items marked "create if approved" become new stories in `backlog.json` upon Human Operator approval.

---

*End of architecture recommendations.*
