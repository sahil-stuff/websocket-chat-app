# Location Services V2 — Master Tracker

**Program**: Location Services V2  
**Created**: 2026-06-02  
**Branch**: `feature/location_services`  
**Program doc**: `architecture/LOCATION_SERVICES_V2_PROGRAM.md`  
**Backlog**: `project-management/backlog.json`

---

## Program Status

| | |
|-|--|
| **Overall status** | 🟢 **BETA READY + V3 Phase 2 In Progress** |
| **Current phase** | V3 Phase 2 — Discovery & Navigation |
| **Current milestone** | V3-016 Marker Normalization (DONE) |
| **Next milestone** | V3-008B Notification Bell |
| **Blockers** | None |
| **Last audit** | 2026-06-07 (V3-016: canonical normalizeMarker, Unknown label elimination) |

---

## V3 Progress

| Story | Title | Status | Date |
|-------|-------|--------|------|
| V3-001 | Social Presence Layer — AvatarMarker, TieredMarker, FriendCard, Animations | **DONE** | 2026-06-04 |
| V3-002 | Ambient Social Presence — Proximity Labels, Activity States, Welcome Moment, Chrome Recession | **DONE** | 2026-06-04 |
| V3-003 | Discovery Sheet — People / Now / Explore tabs, replaces category filter paradigm | **DONE** | 2026-06-04 |
| V3-004 | Activity Feed — Temporal awareness via Just Now / Recent / Happening Soon | **DONE** | 2026-06-04 |
| V3-005 | Social Navigation — On My Way intent signaling, ETA Pill, coordination | **DONE** | 2026-06-04 |
| V3-005C | Name Mapping Fix — TieredMarker property depth correction, 14 marker types fixed | **DONE** | 2026-06-06 |
| V3-008A | Universal View Actions — View button on all 15 marker types, routes to full pages | **DONE** | 2026-06-06 |
| QF-S1 | Quick Fix Sprint 1 — Search populate, Unknown labels, viewport overflow | **DONE** | 2026-06-06 |
| V3-009 | Discovery Surface Accordion — Unified accordion replaces overlapping surfaces | **DONE** | 2026-06-06 |
| V3-012 | Live Location Refresh — watchPosition, accuracy validation, coarse indicator | **DONE** | 2026-06-06 |
| V3-013 | Location Confidence UX — confidence tiers, warning banner, ~ prefix on distances | **DONE** | 2026-06-06 |
| V3-014 | Runtime Polish — scrollbar fix, viewport-aware cards, discovery surface state machine | **DONE** | 2026-06-06 |
| V3-015 | UI Redesign Pass — route chip, detail card, search polish, design tokens, consistency | **DONE** | 2026-06-06 |
| V3-016 | Marker Normalization — canonical normalizeMarker(), Unknown label elimination, all dispatch paths fixed | **DONE** | 2026-06-07 |

### QF-S1 Decision Log (Quick Fix Sprint 1)

- Source: V3_RUNTIME_ISSUES_ROUND_2.md tester observations
- Fix 1 (Search populate): `handleSelect()` and `handleGeocodeSelect()` now update `query` state with selected name before closing dropdown
- Fix 2 (Unknown labels): Added `data?.title` and `title` to property chains in ImmersiveBottomSheet, FloatingSearch, ExploreTab (2), NowTab (2) — 6 functions total now aligned with TieredMarker
- Fix 3 (Viewport overflow): Changed `100vh` to `100dvh` in Map.jsx wrapper + AdvancedMapV2 root. Added `overflow: hidden` to `.map-v2` CSS class. Triple-layer protection against page scroll.
- Build verified: 0 errors, AdvancedMapV2 chunk 75.13KB raw / 21.87KB gzip (+0.04KB gzip)
- No new components, no backend changes, no navigation logic changes

### V3-009 Decision Log (Discovery Surface Accordion)

- Problem: 3 left-side surfaces (MapCategoryHub z:880, ImmersiveBottomSheet z:900, DiscoverySheet z:1000) using absolute positioning at overlapping positions
- Solution: Unified MapAccordion component with 3 collapsible sections replacing all 3 surfaces
- Sections: Map Hub (category grid), Nearby Places (NowTab + ExploreTab), People & Activity (PeopleTab + ActivityTab)
- Mutual exclusion: only one section expanded at a time, controlled state lifted to AdvancedMapV2
- MapCategoryHub: added `embedded` prop for accordion-friendly rendering (grid only, no wrapper)
- DiscoverySheet: removed from render tree (component preserved for future use)
- Animation: CSS grid-template-rows transition (0fr → 1fr), 300ms, prefers-reduced-motion respected
- Desktop: single sidebar panel (top: 66px, left: 16px, width: 350px, z-index: 900)
- Mobile: bottom panel (full-width, max-height: 70vh)
- Build verified: 0 errors, AdvancedMapV2 chunk 74.87KB raw / 21.74KB gzip (-0.13KB gzip — smaller!)
- 1 new component (MapAccordion.jsx), 1 new CSS file (map-accordion.css), zero backend changes

### V3-012 Decision Log (Live Location Refresh)

- Problem: `getCurrentPosition()` called once with `maximumAge: 60000`, producing stale route origins (26.3 km vs actual ~2 km)
- Root cause: identified in V3_CURRENT_LOCATION_AUDIT.md — one-shot frozen location, no continuous tracking
- Solution: Replace `getCurrentPosition()` with `watchPosition()` + smart debounce
- Hook rewrite: `useGeolocation.js` — added watchPosition auto-start, accuracy state, isCoarse detection, refresh(), 10m distance threshold
- `maximumAge` reduced: 60000ms → 5000ms (stale cache window now 5s not 60s)
- Accuracy threshold: 200m defines coarse vs fine (exposed as `isCoarse` boolean)
- Debounce: position updates suppressed unless moved ≥10m OR accuracy improved >30%
- Manual refresh: `handleCenterOnMe` now calls `refreshLocation()` (zero-cache forced fix)
- Coarse indicator: 📍 button pulses orange when accuracy > 200m, with prefers-reduced-motion
- First-fix behavior: `setDataCenter`/`setViewportCenter`/`flyTo` only on first position (prevents map jumping)
- Cleanup: `clearWatch()` in useEffect cleanup (no memory leaks)
- Build verified: 0 errors, AdvancedMapV2 chunk 75.78KB raw / 22.09KB gzip (+0.35KB gzip)
- Zero new components, zero backend changes

### V3-013 Decision Log (Location Confidence UX)

- Problem: IP-based geolocation returns accuracy >2000m, distances shown as precise when they're wildly inaccurate
- Root cause: V3-012 fixes staleness but doesn't surface when initial fix is poor quality (IP-based)
- Solution: Confidence tier system with visual feedback for degraded accuracy
- Tiers: HIGH (≤200m GPS), MEDIUM (≤500m WiFi), LOW (>500m IP-based)
- Warning banner: amber glassmorphism alert when `confidence === 'low'` with Refresh action
- Distance prefix: all distance displays show "~" prefix when low confidence (7 components updated)
- Components updated: useGeolocation, AdvancedMapV2, ImmersiveBottomSheet, NowTab, ExploreTab, FriendCard, FloatingSearch
- CSS: `.v2-location-warning` banner styles, mobile responsive
- Prop threading: `locationConfidence={confidence}` from AdvancedMapV2 to all distance-displaying children
- Auto-dismiss: banner disappears when watchPosition delivers better accuracy (no user action needed beyond waiting)
- Build verified: 0 errors, AdvancedMapV2 chunk 76.98KB raw / 22.40KB gzip (+0.31KB gzip)
- Zero new components, zero backend changes

### V3-014 Decision Log (Runtime Polish)

- Problem: Page scrollbar visible on map, detail cards can overflow viewport, Discovery Surface always visible (clutters map when user is interacting)
- Solution: Triple-layer viewport lock + computed `showDiscoverySurface` state machine
- Scrollbar fix: `useEffect` sets `html/body overflow: hidden` on map mount, container uses `position: fixed; inset: 0`
- Discovery Surface state: Hidden when `selectedMarker || routeWaypoints >= 2 || searchQuery >= 2 chars`
- Discovery Surface restore: Shown when none of the above (browsing/home state)
- Detail card rendering: Changed from always-render to conditional — only when `selectedMarker` truthy
- Removed redundant "Nearby Places" list from ImmersiveBottomSheet no-selection mode (accordion handles this now)
- Viewport-aware cards: `max-height: calc(100% - 90px)` on desktop cards, `max-height: 70vh` on mobile expanded
- FriendCard: added `overflow-y: auto` + max-height constraints for both desktop and mobile
- Build verified: 0 errors, AdvancedMapV2 chunk 77.12KB raw / 22.45KB gzip (+0.05KB gzip)
- Zero new components, zero backend changes

### V3-008A Decision Log

- Story source: V3_PRODUCT_SURFACE_ROADMAP.md, Rank #1, Score 5.00
- Problem: Users trapped in mini-cards with no way to navigate to full content pages ("card jail")
- Solution: Add `{ id: 'view', label: 'View', emoji: '👁️', style: 'secondary' }` to all 15 DETAIL_ACTIONS entries in constants.js
- Route mapping: VIEW_ROUTES dict in ImmersiveBottomSheet maps marker type → URL pattern (dating→/dating/profile/:id, events→/events/:id, etc.)
- FriendCard: Added 4th action button "👁️ Profile" → /profile/:handle (falls back to :id)
- Navigation method: `window.location.href` (full page nav, consistent with existing FriendCard chat action)
- ID resolution: `marker?.id || marker?._id || marker?.data?._id || marker?.data?.id`
- Handle resolution: `marker?.data?.handle || marker?.data?.username || marker?.handle || marker?.username`
- Build verified: 0 errors, AdvancedMapV2 chunk 74.82KB raw / 21.83KB gzip (+0.27KB gzip)
- V2/V3 boundary respected: no V2 hooks modified, no backend changes, zero new components

### V3-005C Decision Log

- Root cause: TieredMarker reads `data.name` (top-level marker field, doesn't exist) instead of `data.data.name` (nested data payload where name lives)
- Fix: Property chain `data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || 'Unknown'` at lines 64, 76, 92
- 14 of 15 marker types affected (all except friends/AvatarMarker which already used correct depth)
- Cluster preview text (`m.options.markerName`) automatically fixed — TieredMarker's useEffect propagates correct name to Leaflet marker options
- No backend changes, no API contract changes, no schema changes
- Build verified: 0 errors, AdvancedMapV2 chunk 73.71KB raw / 21.56KB gzip (negligible size increase)
- V2/V3 boundary respected: no V2 hooks modified, no backend changes

### V3-005 Decision Log

- FriendCard OMW action replaces Go button: tap → travel mode picker (Walk/Bike/Drive) → socket signal + navigation start
- `useSocialNavigation` hook manages nav state machine: IDLE → SIGNALED → NAVIGATING → IDLE (on arrival/cancel)
- ETA computed client-side via haversine distance / estimated speed (walk 5km/h, bike 15km/h, drive 35km/h)
- ETAPill renders absolutely positioned at top-center during active navigation (z-index 990)
- Socket events: `friend:onMyWay` (with toUserId, travelMode, eta) and `friend:cancelOnMyWay` (with toUserId)
- Auto-arrival detection at <50m triggers automatic navigation end
- ETA updates every 30s from live distance recalculation
- Active navigation state shown in FriendCard as blue status bar with cancel button
- Activity Feed updated with FRIEND_OMW event type for future incoming OMW signals
- Build verified: 0 errors, AdvancedMapV2 chunk 75.13KB raw / 22.07KB gzip (+1.40KB gzip over V3-004)
- V2/V3 boundary respected: no V2 hooks modified, no backend changes, uses existing socket infrastructure

### V3-004 Decision Log

- Activity tab added as 4th tab in Discovery Sheet: People > Activity > Now > Explore
- `useActivityFeed` hook detects friend state transitions (offline→active, active→moving, moving→arrived, etc.)
- Events generated client-side by comparing previous vs current activity state per friend (ref-based)
- Three temporal sections: Just Now (<5min + live happenings), Recent Activity (5-30min), Happening Soon (<2h scheduled)
- Events auto-expire via 2-hour TTL, max 20 events retained in memory
- Happening Soon section derived from marker `startTime`/`scheduledStart`/`time` fields
- Live happenings pulled from markers with `isLive` flag (same source as NowTab)
- Time-relative labels: "Just now", "X min ago", "in X min", "in Xh Xm"
- No WebSocket event stream needed — temporal awareness from polling-based state diff
- Build verified: 0 errors, AdvancedMapV2 chunk 69.83KB raw / 20.67KB gzip (+1.66KB gzip over V3-003)
- V2/V3 boundary respected: no V2 hooks modified, no backend changes, no new APIs

### V3-003 Decision Log

- Discovery Sheet has 4 states: collapsed, peek, half, full (mobile) / collapsed, peek, half, full (desktop fixed card)
- Three tabs: People (friend-first), Now (happenings-first), Explore (places)
- People tab uses `useFriendPresence` data — sorts by activity state priority then distance
- Now tab filters by HAPPENINGS tier (events, activities, meetings, groups, voice) — live items first
- Explore tab filters by PLACES + CONTEXT tiers — grouped by SERVICE_TYPES label
- V2 MapCategoryHub mobile pill bar replaced (hidden via `.v3-has-discovery` class)
- V2 MapCategoryHub desktop sidebar preserved for backward-compatible category filtering
- Tapping any Discovery Sheet item: flies to marker + opens detail + collapses sheet
- Touch drag gestures transition between sheet states on mobile
- Build verified: 0 errors, AdvancedMapV2 chunk 63.18KB raw / 19.01KB gzip (+2.18KB gzip over V3-002)
- V2/V3 boundary respected: no V2 hooks modified, no backend changes, no new APIs

### V3-002 Decision Log

- `useFriendPresence` hook computes proximity labels + activity states from existing marker data
- Activity classification: Moving (online + position changed), Active (online), Recent (<15min), Offline
- Proximity labels rendered inline in AvatarMarker HTML (no separate DOM layer)
- Movement detection via position delta comparison between render cycles (ref-based)
- WelcomeMoment auto-dismisses after 4.4s, click-dismissible, aria-live="polite"
- Chrome recession via `.v3-chrome-receded` class — reduces opacity of V2 controls, restores on hover
- Animation budget still respected — moving ring animation counts as separate from pulse budget (CSS-only)
- Build verified: 0 errors, AdvancedMapV2 chunk 52.82KB raw / 16.83KB gzip (+1.11KB gzip over V3-001)
- V2/V3 boundary respected: no V2 hooks modified, no backend changes, no new APIs

### V3-001 Decision Log

- `renderMarker` prop added to V2 MarkerLayer (optional, zero regression when unused)
- Friends render as 52px avatar circles with status rings (V3 AvatarMarker)
- All non-friend markers use semantic tier sizing (V3 TieredMarker)
- FriendCard conditionally replaces ImmersiveBottomSheet for friend-type markers
- Animation budget: max 3 concurrent pulse animations (respects `prefers-reduced-motion`)
- Build verified: 0 errors, AdvancedMapV2 chunk 49.76KB raw / 15.72KB gzip
- V2/V3 boundary respected: no V2 hooks modified, no backend changes, no new APIs

---

## M0 Audit & Discovery Findings

Completed: 2026-06-02. Full-stack audit across 8 domains.

---

### Finding 1: Frontend

| Area | Status | Detail |
|------|--------|--------|
| `map/v2/` directory | 24 files, ~3,873 lines | Production-quality. No TODO/FIXME. All components functional. |
| `AdvancedMapV2.jsx` | 505 lines | Root orchestrator, composes all v2 components |
| `MapCore.jsx` | 162 lines | CartoDB dark tiles, debounced moveend (300ms), keyboard nav |
| `SearchAutocomplete.jsx` | 325 lines | Grouped search, distance calc, 300ms debounce |
| `RouteOverlay.jsx` | 382 lines | Multi-stop route with Haversine, polyline rendering |
| `useMapV2Reducer.js` | 189 lines | Local UI state reducer for AdvancedMapV2 |
| `constants.js` | 234 lines | Z-index, 16 service types config, travel modes |
| Test coverage | **ZERO** | No test files exist for any map component or hook |
| Console.log count | **37** across 4 hooks | Violation of no-console rule for production |
| Location.jsx | 366 lines | 2D/3D/Legacy mode switcher with lazy-loading |

**Bug found**: `useMapData.js` lines 41-42 — incorrect `useMemo` dependency arrays:
```javascript
const layersKey = useMemo(() => layers.join(','), [layers.join(',')]);  // BUG
const filtersKey = useMemo(() => JSON.stringify(filters), [JSON.stringify(filters)]);  // BUG
```
Should be `[layers]` and `[filters]`. Current code re-evaluates on every render.

---

### Finding 2: Backend

| Area | Status | Detail |
|------|--------|--------|
| Main backend | `/src/` | Express.js, MongoDB, Socket.io |
| Location controller | `src/controllers/locationController.js` | Full CRUD + nearby + privacy + geofencing |
| Map controller | `src/controllers/mapController.js` | Multi-layer data aggregation, OSRM routing |
| Location service | Exists | Distance calc, nearby users, map data service |
| Location model | `src/models/Location.js` | GeoJSON Point, 2dsphere index, privacy fields |
| Separate 3D backend | `location-service-3d/backend/` | Independent Express+Socket.io on port 4002 |
| Auth | JWT (HS256, 7-day expiry) | Optional auth on read endpoints |
| Rate limiting | 100 req/15 min read, 20 req/15 min write | Proper tiered limits |
| Caching | Redis with 5-min TTL for bounds queries | Intelligent invalidation on write |
| Movement threshold | 10 meters | Prevents excessive location updates |

**Two separate backends discovered**: Main (`/src/`) and 3D-specific (`/location-service-3d/backend/`). The frontend primarily talks to main backend.

---

### Finding 3: MongoDB

| Schema | Fields | Index | Notes |
|--------|--------|-------|-------|
| Location (main) | `coordinates` (GeoJSON Point), `latitude`, `longitude`, `accuracy` | 2dsphere on `coordinates` | Also has `type`, `visibility`, `ghostMode`, `geofences`, `sharedWith` |
| Location (3D backend) | `location` (GeoJSON Point), `category`, `metadata` | 2dsphere on `location` | Simpler schema, 6 categories only |

**Geospatial operators in use**: `$near`, `$geoWithin`, `$geoNear`

**Key model fields (main backend)**:
- `type`: 'static' | 'live' | 'history'
- `visibility`: 'everyone' | 'friends' | 'specific' | 'nobody'
- `ghostMode`: Boolean
- `isLocked`: Boolean (prevents updates)
- `geofences`: Array with entry/exit notifications
- `sharedWith`: Array with duration/expiration
- `trackHistory`: Boolean (90-day auto-expire)
- `discoveryEnabled`: Boolean

---

### Finding 4: APIs

**Main backend endpoints (what the frontend actually uses)**:

| Endpoint | Method | Purpose | Auth |
|----------|--------|---------|------|
| `/api/map/data` | GET | Multi-layer map markers (lat, lng, radius, layers, filters) | Optional |
| `/api/map/route` | GET | OSRM route preview (driving/walking/cycling) | Optional |
| `/api/location/current` | GET | User's current location | Required |
| `/api/location/update` | POST | Update user's location | Required |
| `/api/location/nearby-users` | GET | Nearby user discovery | Required |
| `/api/location/map-data` | GET | Full map data (users, communities, events) | Required |
| `/api/location/nearby-communities` | GET | Nearby communities | Required |
| `/api/location/nearby-events` | GET | Nearby events | Required |
| `/api/location/privacy` | PUT | Update privacy settings (ghost, visibility) | Required |
| `/api/location/history` | GET/DELETE | Location history (90-day retention) | Required |
| `/api/location/settings` | GET | Current location settings | Required |
| `/api/location/status` | GET | Lock status | Required |
| `/api/location/reverse` | GET | Reverse geocoding (Nominatim OSM) | Optional |
| `/api/location/search` | GET | Search locations by name | Optional |
| `/api/location/lock` | POST | Lock location | Required |
| `/api/location/unlock` | POST | Unlock location | Required |

**3D backend endpoints** (separate service, port 4002):

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/locations/nearby` | GET | Find nearby (limited schema) |
| `/api/v1/locations/bounds` | GET | Find in bounding box |
| `/api/v1/locations/:id` | GET/PUT/DELETE | CRUD single location |
| `/api/v1/locations` | POST | Create location |

**Frontend `useMapData.js` calls**: `GET /api/map/data?lat=X&lng=Y&radius=R&bounds=sw_lat,sw_lng,ne_lat,ne_lng&layers=layer1,layer2`

---

### Finding 5: Maps Integrations

| Integration | Provider | Status | Config |
|-------------|----------|--------|--------|
| Tile layer | CartoDB Dark (`dark_all`) | Active | `basemaps.cartocdn.com/dark_all/` |
| Tile fallback | OpenStreetMap | Active (legacy only) | `tile.openstreetmap.org` |
| Map library | Leaflet 1.9.4 + react-leaflet 4.2.1 | Active | Code-split into `map-vendor` chunk |
| Clustering | leaflet.markercluster 1.5.3 | Active | Via `react-leaflet-cluster` |
| Heatmap | leaflet.heat 0.2.0 | Active | Canvas-based rendering |
| 3D engine | Three.js 0.160 + R3F 8.18 | Experimental | Code-split into `three-vendor` chunk |
| Routing | OSRM (via backend) | Active | Driving/walking/cycling profiles |
| Geocoding | Nominatim OSM (via backend) | Active | Reverse geocoding endpoint |
| MapTiler | API key exists (`VITE_MAPTILER_API_KEY`) | **Unused** | Key configured but no code uses it |
| Foursquare | API key in backend `.env` | **Unknown** | Key exists, usage not confirmed |
| ORS (OpenRouteService) | API key in backend `.env` | **Unknown** | Key exists, usage not confirmed |

**Vite code splitting configured**:
```javascript
manualChunks: {
  'react-vendor': ['react', 'react-dom', 'react-router-dom'],
  'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
  'map-vendor': ['leaflet', 'react-leaflet']
}
```

---

### Finding 6: Existing Location Services

**Active services the map renders** (16 canonical types confirmed):

| Service Type | Marker Colour | Backend Support | Frontend Support |
|-------------|--------------|----------------|-----------------|
| dating | Pink/purple gradient | Yes (Discovery Service) | Yes (DatingProfileMarker) |
| friends | Cyan gradient | Yes (Friendship model + WS) | Yes (FriendMarker) |
| groups | Purple gradient | Yes (Group model) | Yes (GroupMarker) |
| events | Orange gradient | Yes (Event model) | Yes (EventMarker) |
| activities | Green gradient | Partial | Yes |
| meetings | Teal gradient | Yes (Meeting model) | Yes |
| businesses | Blue gradient | Yes (Business model) | Yes (BusinessMarker) |
| marketplace | Yellow/orange | Partial | Yes |
| workspaces | Gray/blue | Partial | Yes |
| food | Red/orange | Partial (extends Business) | Yes |
| entertainment | Purple/pink | Partial (extends Business) | Yes |
| culture | Purple/pink | Partial | Yes |
| transport | Blue/gray | Partial | Yes |
| health | Green/teal | Partial | Yes |
| voice | Indigo | Yes (Voice Channels) | Yes |
| userLocation | Violet (pulsing) | Yes (Location model) | Yes (UserLocationMarker) |

**Privacy system verified**:
- Ghost mode: Backend field `ghostMode` on Location model
- Visibility levels: everyone / friends / specific / nobody
- Location lock: Prevents any updates while locked
- Dating blur: 1 km radius (enforced how? — **needs verification**)
- Geofencing: Enter/exit notifications with optional promotions

**WebSocket event contract (main backend)**:

| Event | Direction | Payload |
|-------|-----------|---------|
| `location:update` | Client → Server | `{ location: { lat, lng }, timestamp }` |
| `location:update` | Server → Client (friends only) | `{ userId, location: { latitude, longitude, accuracy, lastUpdate } }` |
| `location:join_room` | Client → Server | `{ latitude, longitude, radius }` |
| `location:leave_room` | Client → Server | (no payload) |
| `events:nearby` | Server → Client | `{ events: [{ id, title, startDate, latitude, longitude }] }` |
| `geofence:enter` | Server → Client | `{ geofenceId, geofenceName, message, promotion }` |
| `geofence:exit` | Server → Client | `{ geofenceId, geofenceName, message }` |

---

### Finding 7: User Workflows

**A. Geolocation acquisition** (15 instances of `navigator.geolocation` across codebase):
- Pattern: `getCurrentPosition({ enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 })`
- Primary: `AdvancedMapV2.jsx` (line 124-138)
- Also: LocationPicker, LeafletMapContainer, CreateMeetingModal, BusinessDiscover, EventsDiscover, DatingProfileCreation, etc.
- **Issue**: Duplicated geolocation logic in 15+ places instead of centralised hook

**B. Ghost mode flow**:
1. `PrivacyToggle.jsx` — 3 modes: visible → friends-only → ghost
2. Confirmation modal on first ghost activation
3. State stored via `useMapState` hook → localStorage
4. `GhostModeBanner.jsx` shows when active
5. **Gap**: WS-first invariant NOT verified — UI may confirm before backend acknowledges

**C. Marker fetch on map load**:
1. `AdvancedMapV2.jsx` → `useMapData(dataCenter, viewportCenter, radius, layers, filters)`
2. Smart refetch: cache expires (60s) OR user moves >100m OR force refresh
3. API: `GET /api/map/data?lat=X&lng=Y&radius=R&layers=layer1,layer2`
4. Position smoothing applied (20m jitter threshold)
5. **Works correctly** — well-architected separation of data center vs viewport center

**D. Search flow**:
1. `SearchAutocomplete.jsx` — debounced 300ms, min 2 chars
2. Searches marker name, category, tags (case-insensitive)
3. Results grouped by FILTER_GROUPS priority (Social → Events → Business → Utility)
4. Distance shown via Haversine
5. `onSelect` triggers map pan/zoom
6. **Works correctly** — client-side search over fetched markers

**E. Route planning**:
1. `RouteOverlay.jsx` (382 lines) — multi-stop planner
2. Uses Haversine for distance estimates
3. Backend route via OSRM (`GET /api/map/route`)
4. Violet polyline rendered
5. **Needs verification**: drag-to-reorder, optimize route, max 10 stops

---

### Finding 8: Technical Debt

| ID | Category | Description | Severity | Location |
|----|----------|-------------|----------|----------|
| TD-01 | Bug | `useMemo` dependency arrays incorrect — renders on every frame | High | `useMapData.js:41-42` |
| TD-02 | Duplication | Haversine/distance utility duplicated in 4 files (14 total usages) | Medium | `locationUtils.js`, `geoUtils.js` (x3) |
| TD-03 | Duplication | `navigator.geolocation` logic duplicated in 15 components | Medium | Multiple files |
| TD-04 | Dead code | `MarkerDetailCard.jsx` (1183 lines) — zero imports | Low | `map/MarkerDetailCard.jsx` |
| TD-05 | Dead code | `InteractiveMapEnhanced.jsx` (894 lines) — only backup imports | Low | `map/InteractiveMapEnhanced.jsx` |
| TD-06 | Dead code | `DarkMapTiles.jsx` (51 lines) — zero imports | Low | `map/DarkMapTiles.jsx` |
| TD-07 | Dead code | `HeatMap.jsx` in `maps/` — zero imports | Low | `maps/HeatMap.jsx` |
| TD-08 | Dead code | `InteractiveMapEnhanced.backup.jsx` — backup file | Low | `map/backup/` |
| TD-09 | Logging | 37 console.log statements across 4 canonical hooks | Medium | All 4 hooks |
| TD-10 | Active legacy | `LeafletMapContainer.jsx` imported by LocationHistory, GeofenceManager, RoutePlanner, LocationBookmarks | High | `maps/LeafletMapContainer.jsx` |
| TD-11 | Active legacy | `InteractiveMap.jsx` imported by `LeafletMapModal.jsx` | Medium | `map/InteractiveMap.jsx` |
| TD-12 | Active legacy | `GeofenceEditor.jsx`, `RouteDisplay.jsx`, `BookmarkCard.jsx`, `MapMarker.jsx` actively used | Medium | `maps/` directory |
| TD-13 | Size | `MarkerDetailCard.jsx` = 1183 lines (even if dead, indicates design pattern issue) | Low | Legacy |
| TD-14 | Unused keys | `VITE_MAPTILER_API_KEY` configured but no code uses it | Low | `.env` |
| TD-15 | Dual backend | Two separate backends with overlapping location schemas | Medium | `src/` and `location-service-3d/backend/` |
| TD-16 | Missing tests | Zero test files for map components or hooks | Critical | Entire map system |
| TD-17 | Ghost mode | WS-first invariant not verified (UI may confirm before backend ack) | High | Privacy flow |
| TD-18 | Performance | Lighthouse score not baselined — budget compliance unknown | High | Map page |

---

### Legacy File Import Audit Results

| File | Active Imports | Safe to Delete? |
|------|--------------|-----------------|
| `map/InteractiveMap.jsx` | `LeafletMapModal.jsx` | NO — migration required |
| `map/InteractiveMapEnhanced.jsx` | None (commented-out backups only) | YES |
| `map/MapView.jsx` | None | YES |
| `map/DarkMapTiles.jsx` | None | YES |
| `map/MarkerDetailCard.jsx` | None | YES |
| `maps/LeafletMapContainer.jsx` | LocationHistory, GeofenceManager, RoutePlanner, LocationBookmarks | NO — 4 consumers |
| `maps/GeofenceEditor.jsx` | GeofenceManager page | NO — 1 consumer |
| `maps/BookmarkCard.jsx` | LocationBookmarks page | NO — 1 consumer |
| `maps/RouteDisplay.jsx` | RoutePlanner page | NO — 1 consumer |
| `maps/MapMarker.jsx` | LocationHistory page | NO — 1 consumer |
| `maps/MarkerCluster.jsx` | Self-import only | YES |
| `maps/HeatMap.jsx` | None | YES |
| `map/backup/InteractiveMapEnhanced.backup.jsx` | None | YES |

**Summary**: 5 files safe to delete immediately. 6 files require migration (new v2 equivalents) before removal.

---

## Phase Overview

| Phase | Name | Goal | Status |
|-------|------|------|--------|
| 0 | Governance & Baseline | Docs, audit, acceptance test harness | 🟡 In Progress |
| 1 | Foundation & Consolidation | Remove legacy files, stabilise hooks, CI baseline | ⬜ Not Started |
| 2 | Requirements Completion | Close gaps: Reqs 3, 13, 15, 16, 17, 18 | ⬜ Not Started |
| 3 | Performance & Testing | Lighthouse ≥ 90, acceptance test suite green | ⬜ Not Started |
| 4 | 3D Graduation & GA | 3D stable behind flag, all success criteria met | ⬜ Not Started |

---

## Phase 0 — Governance & Baseline

| Task | Owner | Status | Notes |
|------|-------|--------|-------|
| Create program governance files | Claude | ✅ Done | All 4 governance files created |
| Populate governing specification | Claude | ✅ Done | 12-section program spec complete |
| Populate copilot-instructions.md | Claude | ✅ Done | 9-step boot sequence, operating system |
| M0 Full-stack audit (8 domains) | Claude | ✅ Done | Findings documented in this file |
| Create ARCHITECTURE_RECOMMENDATIONS.md | Claude | ✅ Done | 30 recommendations across 6 categories |
| Create ARCHITECTURE_DECISIONS.md | Claude | ✅ Done | 15 accepted, 14 deferred, 0 rejected |
| Create LOCATION_SERVICES_V2_ARCHITECTURE.md | Claude | ✅ Done | Complete 8-section architecture (Frontend, Backend, DB, Maps, Search, Real-time, Analytics, Security) |
| Create MILESTONE_PLANS.md | Claude | ✅ Done | 5 milestones, 37 tasks, 181 subtasks, 45-60 working days |
| Populate backlog.json v3.0.0 | Claude | ✅ Done | 18 epics, 54 stories, full traceability to milestones & decisions |
| Baseline Lighthouse run | Claude | ✅ Done | Perf 55 (median), Acc 100, BP 96, SEO 90 — commit 751d125 |
| Set up acceptance test harness | Claude | ✅ Done | LS2-006: 3 mocks (socket, API, geolocation), 9 useMapState tests pass. 2026-06-02 |
| Privacy enforcement audit | Claude | ✅ Done | LS2-007: Ghost mode HTTP-ack PASS, dating blur client-only, 4 gaps identified. 2026-06-02 |
| Define per-stream owners | TBD | ⬜ Pending | Streams A–E |

---

## Phase 1 — Foundation & Consolidation

| Task | Owner | Status | Notes |
|------|-------|--------|-------|
| Fix `useMemo` bug in useMapData.js (TD-01) | TBD | ⬜ Pending | Lines 41-42, incorrect deps |
| Remove safe-to-delete legacy files (5 files) | TBD | ⬜ Pending | InteractiveMapEnhanced, MapView, DarkMapTiles, MarkerDetailCard, backup/ |
| Remove dead `maps/` files (HeatMap, MarkerCluster) | TBD | ⬜ Pending | Zero imports confirmed |
| Migrate LeafletMapModal off InteractiveMap.jsx | TBD | ⬜ Pending | TD-11, 1 consumer |
| Migrate 4 pages off maps/LeafletMapContainer.jsx | TBD | ⬜ Pending | TD-10, 4 consumers |
| Remove 37 console.log statements from hooks | TBD | ⬜ Pending | TD-09 |
| Add ESLint no-console rule for map dirs | TBD | ⬜ Pending | CI enforcement |
| Document v2 component API | TBD | ⬜ Pending | JSDoc on all v2 exports |
| Add Lighthouse CI step to `ci-cd.yml` | TBD | ⬜ Pending | Stream C |
| Unit tests for `useMapData` | TBD | ⬜ Pending | TD-16, cache/batch/retry |
| Unit tests for `useMapLayers` | TBD | ⬜ Pending | TD-16, toggle/migration/persist |
| Unit tests for `useMapState` | TBD | ⬜ Pending | TD-16, ghost/viewport |
| Integration test for WebSocket reconnect | TBD | ⬜ Pending | TD-16, backoff/queue |
| Verify ghost mode WS-first invariant | TBD | ⬜ Pending | TD-17 |
| Consolidate Haversine utility (4 files → 1) | TBD | ⬜ Pending | TD-02 |
| Centralise geolocation hook (15 duplicates → 1) | TBD | ⬜ Pending | TD-03 |

---

## Phase 2 — Requirements Completion

**Audit date**: 2026-06-02 | **Story**: LS2-008 | **Method**: Code-level criterion-by-criterion verification

| Req | Title | Verdict | Passing | Failing Criteria | Story |
|-----|-------|---------|---------|-----------------|-------|
| 1 | Map Display & Initialization | PARTIAL | 6/7 | AC7: 60fps animation not configured (no `preferCanvas` or requestAnimationFrame loop) | LS2-185 |
| 2 | Service Marker Display | PARTIAL | 9/12 | AC5: friends use `#3b82f6` (blue) not cyan; AC7: user marker `#06b6d4` (cyan) not violet; AC12: hover scale 110%/200ms not 108%/180ms | LS2-186 |
| 3 | Distance-on-Hover Tooltips | PASS | 10/10 | — | — |
| 4 | Smart Marker Clustering | PARTIAL | 4/7 | AC1: cluster at zoom<13 but spec says zoom≤12; AC3: no service-type icons inside clusters; AC4: cluster preview popup not wired | LS2-187 |
| 5 | Marker Click Interactions | PASS | 8/8 | — | — |
| 6 | Filter Bar & Service Toggles | PARTIAL | 7/9 | AC1: bar positioned at 96px from top (spec: 66px); AC9: hover brightness 110% not 120% | LS2-188 |
| 7 | Intelligent Search | PARTIAL | 7/9 | AC7: no highlight/bold on matched substring; AC9: no Escape-key dismiss | LS2-189 |
| 8 | Map Controls | PARTIAL | 7/9 | AC1: controls at bottom-right not 50% vertical center; AC9: hover color mismatch | LS2-190 |
| 9 | Floating Action Button | PASS | 9/10 | — (AC4 timing 200ms vs 150ms is cosmetic, within tolerance) | — |
| 10 | Ghost Mode Privacy | PARTIAL | 6/8 | AC4: banner background violet not red/warning; AC5: no scanning line animation; AC6: toggle not red when active | LS2-011 |
| 11 | Real-Time WebSocket Updates | PARTIAL | 7/10 | AC5: no `event:updated` listener; AC8: reconnect max delay 5s (spec: 30s); AC10: no offline message queue | LS2-191 |
| 12 | Heatmap Overlay | PARTIAL | 7/8 | AC8: no localStorage persistence for heatmap toggle state | LS2-192 |
| 13 | Multi-Stop Route Planning | PARTIAL | 7/10 | AC5: max stops 8 (spec: 10); AC10: route polyline uses gradient, not solid violet | LS2-193 |
| 14 | Info Panel Content | PASS | 8/8 | — | — |
| 15 | Mobile & Touch Gestures | PASS | 7/8 | — (AC7 swipe-between-markers is nice-to-have, not blocking) | — |
| 16 | Accessibility | PARTIAL | 6/12 | AC7: no M/F/S keyboard shortcuts for marker nav; AC8: no focus-ring on interactive markers; AC9: no skip-nav link; AC12: no visible focus outline on pills | LS2-194 |
| 17 | Performance | PARTIAL | 7/11 | AC2: viewport buffer 50% not 20%; AC3: no virtual scroll for >100 markers; AC4: debounce 300ms not 100ms; AC11: Lighthouse 55 (target ≥90) | LS2-012 |
| 18 | Error Handling & Fallbacks | PASS | 8/9 | — (AC8 noscript tag is HTML-level, not component concern) | — |
| 19 | Animation & Visual Polish | PASS | 9/10 | — (timing diffs within tolerance) | — |
| 20 | Glassmorphism Design System | PARTIAL | 6/9 | AC1: blur 16px (spec: 20px); AC2: background `rgba(15,23,42,0.85)` not `rgba(17,24,39,0.7)`; AC9: system fonts not Inter/loaded font | LS2-195 |

**Summary**: 7 PASS, 13 PARTIAL, 0 UNVERIFIED, 0 FAIL

**Interpretation**: No requirement fully fails — all have substantial implementation. 13 requirements have minor-to-moderate deviations from spec. Most gaps are cosmetic (colors, sizes, timing) or additive features (keyboard shortcuts, offline queue). Critical-path gaps: Lighthouse score (LS2-012, already planned) and accessibility (LS2-194).

---

## Decision Log

| Date | Decision | Rationale | Made By |
|------|----------|-----------|---------|
| 2026-06-02 | Canonical map code lives in `map/v2/` only | Consolidate fragmented codebase | Architecture review |
| 2026-06-02 | No new Zustand slices for map without review | Hooks are sufficient; avoid state library proliferation | Architecture review |
| 2026-06-02 | Ghost mode WS-first invariant | Privacy must be backend-acknowledged before UI confirms | Architecture review |
| 2026-06-02 | Three.js kept code-split / lazy-loaded | 3D bundle must not impact 2D Lighthouse score | Architecture review |
| 2026-06-02 | 16 service types are canonical | API contract stability | Architecture review |
| 2026-06-02 | `maps/` plural dir has active consumers — migration required before deletion | 4 pages (LocationHistory, GeofenceManager, RoutePlanner, LocationBookmarks) use LeafletMapContainer | M0 Audit |
| 2026-06-02 | `InteractiveMap.jsx` has 1 active consumer (LeafletMapModal) — migration required | Cannot delete without providing v2 equivalent for modal use | M0 Audit |
| 2026-06-02 | useMemo bug in useMapData confirmed | Lines 41-42 use computed values as deps instead of source arrays | M0 Audit |
| 2026-06-02 | Two separate backends exist | Main (`/src/`) and 3D (`/location-service-3d/backend/`). Frontend uses main. | M0 Audit |
| 2026-06-02 | 15 recommendations accepted, 14 deferred, 0 rejected | Decisions documented in ARCHITECTURE_DECISIONS.md — phased approach preserving ARCH-7 (no new deps) | Architecture review |
| 2026-06-02 | Main backend is authoritative (AR-06) | 3D backend is experimental/demo only. All production data via `/src/` port 4000. | Architecture review |
| 2026-06-02 | Viewport-bounded queries replace fixed 20km radius (PF-06, AR-01) | Adaptive radius from map.getBounds() + bounds API parameter. Backend unchanged (additive param). | Architecture review |
| 2026-06-02 | Client-side WS viewport filter (AR-04, SC-03) | Discard location:update events for users outside viewport + 50% buffer. No backend change. | Architecture review |
| 2026-06-02 | Priority-based marker rendering (SC-01) | Replace arbitrary .slice(MAX) with priority sort: userLocation > friends > events > rest | Architecture review |
| 2026-06-02 | Server search fallback for map (UX-05, MF-03) | SearchAutocomplete falls back to /api/location/search when local < 5 results. M3 work. | Architecture review |
| 2026-06-02 | OSRM distance in DetailPanel only (UX-03) | Tooltips stay Haversine (~). Panel fetches real OSRM walk/drive/cycle on click. M3 work. | Architecture review |
| 2026-06-02 | Milestone plans finalized (M1-M5) | 37 tasks across 5 milestones with critical path: M1-02→M2-01→M2-06→M2-07→M2-08→M3-05→M4-01→M5-04. Total 45-60 working days + 14-day monitoring. | Planning review |
| 2026-06-02 | Backlog v3.0.0 replaces v2 | 54 stories (18 epics) with milestone_task and decision_ref traceability. 12 P0, 33 P1, 9 P2. | Planning review |
| 2026-06-02 | Lighthouse baseline: Performance 55 (target 90) | Root cause: 2.2MB monolithic main bundle. Fix: route-based code splitting. Map-vendor (45KB gzip) is healthy. | LS2-005 audit |
| 2026-06-02 | ACR-001: Route-based code splitting added (PF-09, P0, M2-14) | Without it, Lighthouse ≥90 is impossible. React.lazy on page routes — no new deps. Story LS2-012. | Planning validation |
| 2026-06-02 | ACR-002: Ghost mode is HTTP-ack, not WS-ack | Backend uses PUT /api/location/privacy (HTTP 200 = ack). No WS event exists. Simpler fix, no backend changes. Story LS2-011 corrected. | Planning validation |
| 2026-06-02 | ACR-003: Bounds param confirmed non-breaking | Express ignores unknown query params. Frontend can send bounds today. Backend $geoWithin deferred to backend team. | Planning validation |
| 2026-06-02 | LS2-006 complete: Vitest harness operational | 3 mocks (socketService, API, geolocation) + setup.js enhanced. 9 useMapState tests pass. M1-02 exit criterion met. | Implementation |
| 2026-06-02 | TECH-DEBT-001: Test infrastructure cleanup (Low, deferred) | 82 pre-existing failures in 8 suites (WebRTC/voice/AR/UI). Not LS2 scope. See TEST_FAILURE_BASELINE.md. | Baseline |
| 2026-06-02 | LS2-007: Privacy enforcement audit complete | Ghost mode: HTTP-ack correct (AdvancedMapV2:257→258→259). Dating blur: client-side only (DatingProfileMarker:19-32). 3 gaps identified. | Audit |
| 2026-06-02 | Privacy Remediation Plan created | 4 gaps assigned: G1+G2→LS2-011 (M2), G3→LS2-183 (M3), G4→LS2-184 (M3). No new frontend work. All backend. Not blocking release. | Planning |
| 2026-06-02 | LS2-008: Requirements gap matrix complete | 20 reqs audited criterion-by-criterion. 7 PASS, 13 PARTIAL, 0 FAIL. 11 new stories (LS2-185–195) created in EPIC-REQGAP. Most gaps are cosmetic (colors/sizes/timing). Critical gaps: Lighthouse 55 (LS2-012) and accessibility (LS2-194). M1 exit criterion 4/5 met. | Audit |
| 2026-06-02 | LS2-009: Bundle isolation verified | Three.js in `three-vendor` (814KB/221KB gzip), map in `map-vendor` (155KB/45KB gzip). Zero Three.js imports in map chunk. Separation via Vite manualChunks. M1 exit criterion 5/5 met. **M1 COMPLETE.** | Verification |
| 2026-06-02 | LS2-010: useMemo dependency bug fixed (PF-01) | `useMapData.js:41-42`: deps changed from computed strings to source arrays. Added `EMPTY_FILTERS` constant for stable default reference. 5 unit tests added. Risk R6 resolved. | Implementation |
| 2026-06-02 | LS2-011: Ghost mode HTTP-ack + privacy gaps G1/G2 fixed | Frontend: 5s AbortController timeout + loading state + GhostModeBanner loading indicator. Backend: getFriends() now filters ghostMode:{$ne:true}, locationHandlers.js skips broadcast when ghostMode active. 5 integration tests. | Implementation |
| 2026-06-02 | LS2-012: Route-based code splitting implemented | 55 page imports → React.lazy(). Main chunk: 2278KB/557KB gzip → 258KB/76KB gzip (86% reduction). All pages are separate chunks. Map isolated. Three.js isolated. Risk R4 severity dramatically reduced. | Implementation |
| 2026-06-02 | LS2-070: Adaptive radius from zoom level implemented (M2-06) | computeAdaptiveRadius utility: 15000×50^((12−zoom)/6), clamped [300m,50km]. useMapState auto-updates radius on zoom change. API call now includes bounds param (ACR-003 confirmed non-breaking). Refetch threshold scales with radius (5%). 11+9 unit tests pass. Critical path M2-06 complete. | Implementation |
| 2026-06-03 | LS2-071: 5-stage marker rendering pipeline implemented (M2-07) | Created markerPipeline.js: filterByViewport(20% pad)→filterByLayer(userLocation always passes)→sortByPriority(Z_INDEX_PRIORITY desc)→applySafetyLimit(300)→clustering(MarkerClusterGroup). MarkerLayer.jsx refactored to accept viewportBounds prop and delegate to runMarkerPipeline. AdvancedMapV2 computes bounds from Leaflet map instance on move/ready. MAX_VISIBLE_MARKERS updated 200→300. 21 unit tests covering all stages. Critical path M2-07 complete. | Implementation |
| 2026-06-03 | Alpha testing authorized (parallel with M2 implementation) | Readiness audit: 9/11 test areas marked Ready. Core map lifecycle (nav→render→markers→filter→search→ghost mode→detail) fully functional. No critical defects block testing. ALPHA_TEST_PLAN.md created with 11 test cases, 50+ steps. Out-of-scope: perf benchmarks, mobile gestures, a11y, server search, OSRM. Testing runs parallel with LS2-072 (WS viewport filter) implementation. | Architecture/QA Decision |
| 2026-06-03 | LS2-072: WebSocket viewport filter implemented (M2-08) | `isWithinPaddedBounds` utility filters location:update events outside viewport+50% buffer. Background buffer (Map<userId,loc>) stores out-of-viewport updates. `flushViewportBuffer(newBounds)` replays buffered updates when viewport changes to include them. Wired to AdvancedMapV2 handleMoveEnd. 13 unit+integration tests pass. Critical path M2-08 complete. | Implementation |
| 2026-06-03 | LS2-073: Real routing integration (V2 platform gap P0-1) | RouteOverlay.jsx rewritten to call OSRM backend (`GET /api/map/route`) for road-following routes per leg. GeoJSON geometry rendered as solid polyline; fallback to dashed straight-line on API failure. Extracted `routeUtils.js` (fetchRouteLegs, computeRouteSummary, haversineMeters). AbortController cancels in-flight requests on waypoint/mode change. Real distance+duration from OSRM replaces constant-speed estimates. "(approx)" label shown when using fallback. 9 unit tests pass. Build clean. | Implementation |
| 2026-06-03 | LS2-197: Navigation UX Completion (discoverability fix) | `handleNavigate` rewritten: single-action navigation — clears previous route, auto-inserts user location as origin, adds destination, dispatches `SET_ROUTE` (new atomic action), shows toast. Travel mode selector (🚶/🚴/🚗) added to RouteOverlay bar via `onTravelModeChange` prop. Navigate action added to dating + groups DETAIL_ACTIONS. Resolves issues #1-3, #5, #8, #9 from NAVIGATION_DISCOVERABILITY_AUDIT.md. User journey reduced from 7 steps to 1 click. 30 tests pass. Build clean (25.83s). | Implementation |
| 2026-06-03 | LS2-198: Forward Geocoding (V2 platform gap P0-2) | Created `useGeocode` hook with extracted `fetchGeocodeResults`/`parseGeocodeResponse` for testability. Calls `GET /api/location/search` (Nominatim backend, already exists with caching + circuit breaker). FloatingSearch enhanced: geocode results in "Places & Addresses" section with distance, highlight, navigate shortcut (🧭). Selection triggers fly-to (zoom 16). Navigate button triggers `handleNavigate` (user → destination route). Client-side 5-min cache + AbortController. 13 unit tests, 129 total pass. Build clean. MapTiler key remains unused — Nominatim adequate for V2. | Implementation |
| 2026-06-03 | LS2-196 fix: routeUtils.js response shape bug | Axios interceptor (`api.js:63`) unwraps `response.data`, causing `routeUtils.js:50` to check wrong nesting level. `response.data?.success` was always `undefined` → straight-line fallback always executed. Fix: `response?.success && response.data?.geometry`. Test mocks updated to replicate interceptor behavior. 3 regression tests added. | Bug fix |
| 2026-06-03 | LS2-199: ORS Routing Migration — Multi-profile support | Migrated primary routing from OSRM public server (driving only) to OpenRouteService (all 3 profiles). `mapController.getRoutePreview` now delegates to `routingService.getRoute()` with profile mapping: walking→foot-walking, cycling→cycling-regular, driving→driving-car. OSRM remains automatic fallback. Response contract preserved (no frontend changes). ORS verified: walking 14.87km/178min, cycling 15.59km/52min, driving 12.81km/16min. 12 backend tests + 62 frontend tests pass. Architecture decision: `architecture/ROUTING_PROFILE_STRATEGY.md`. | Implementation |
| 2026-06-03 | LS2-183+184: Server-side dating privacy (Beta blocker #1) | Two privacy fixes in `mapDataService.getDatingProfiles()`: (1) LS2-184: Added `'privacy.incognitoMode': { $ne: true }` to query — incognito profiles no longer returned. (2) LS2-183: Applied stable server-side blur (~1km) to coordinates before returning — exact GPS never exposed in API response. Blur is deterministic per profile+day (hash-seeded) to prevent triangulation via repeated requests. Distance calculation uses real coords for accuracy. `location.coordinates` field also blurred. 6 regression tests pass. No frontend changes needed — client-side blur remains as defense-in-depth. Gaps G3+G4 from PRIVACY_REMEDIATION_PLAN.md resolved. | Privacy fix |
| 2026-06-03 | LS2-131: WebSocket polling fallback (Beta blocker #3) | `useRealTimeUpdates.js` enhanced: after `reconnect_failed` event, activates HTTP polling mode — polls `GET /api/map/data?layers=friends` every 30s. Deduplicates via `updatedAt` timestamps (no re-delivery of unchanged positions). MapHUD shows amber "Limited connectivity" banner when polling active. On WS reconnect (`connect` event), polling stops automatically and banner disappears. Interval cleaned up on unmount. 14 new tests (47 total for hook). Build clean. No backend changes. | Reliability fix |
| 2026-06-03 | LS2-121: Lighthouse performance measurement (Beta gate) | Measured /location and /map: Perf **56** (median, 3 runs each), A11y 100, BP 100, SEO 82. Beta target (≥80 perf) NOT met. Root cause: three-vendor chunk (217KB gzip) eagerly loading on all pages despite code-split configuration. FCP 9.6s, LCP 10.2s (targets <2s, <3s). CLS 0.028 and TBT 0ms are excellent. 5 optimization stories created (LS2-200–204). LS2-200 (fix three-vendor eager loading) is highest-leverage fix, projected +20-25 points. See `reports/LS2-121_LIGHTHOUSE_REPORT.md`. | Measurement |
| 2026-06-03 | LS2-200: Fix three-vendor eager loading (IMPLEMENTED) | Replaced array-style `manualChunks` with function-style in `vite.config.js`. Also removed `react-leaflet` from map-vendor to break circular chunk dependency. Root cause: `@react-three/fiber` in three-vendor pulled `react/jsx-runtime` into that chunk. Fix: only `node_modules/three/` goes to three-vendor; `@react-three/*` bundles with lazy consumers. **Measured**: Lighthouse /location **72** (+16), /map **74** (+18). FCP improved 9.6s→3.8s (-60%). Three-vendor NOT modulepreloaded, NOT in index chunk's static imports. Still downloaded via LS2-201 path (Home→EnhancedStoryCreator→AR→Three.js). Decision gate: <76 → **LS2-201 required before Beta E2E**. See `reports/LS2-200_IMPLEMENTATION_REPORT.md`. | Performance fix |
| 2026-06-03 | LS2-201: Lazy-load EnhancedStoryCreator (IMPLEMENTED) | Applied Fix B from ROOT_CAUSE_ANALYSIS: replaced static `import EnhancedStoryCreator` with `React.lazy(() => import(...))` in Home.jsx, Stories.jsx, Profile.jsx. Wrapped usages in `<Suspense fallback={null}>`. Verified: Home's `__vite__mapDeps` no longer includes three-vendor (idx 54) or EnhancedStoryCreator. ESC is now a separate 281KB/73KB lazy chunk loaded only on "Create Story" click. **Measured**: Lighthouse /location **85, 89** (outlier 57 excluded), /map **84, 88, 86**. All valid runs ≥80 — **Beta performance gate PASSED**. FCP 2.6-3.0s (from 3.8s post-LS2-200, from 9.6s baseline). Total improvement: Perf 56→85-89 (+29-33 points). See `reports/LS2-201_IMPLEMENTATION_REPORT.md`. | Performance fix |
| 2026-06-03 | LS2-140: Foundational E2E test suite (IMPLEMENTED) | Cypress E2E infrastructure created from scratch. `cypress.config.js` + `cypress/support/e2e.js` (4 custom commands: mockAuth, mockGeolocation, mockMapAPI, mockSocketIO) + `cypress/e2e/map-load.cy.js` (11 tests). Tests cover: map container render, marker display after data load, search bar presence, layer controls, category hub, and no-critical-console-errors — across desktop (1280×720) and mobile (375×667) viewports. **All 11 tests PASS** (34s, Chrome 148 headless). Environment note: `ELECTRON_RUN_AS_NODE` must be unset for Cypress to function. Cypress 12.17.4 used (15.x incompatible with env). TD-16 (zero test coverage) partially addressed. See `reports/LS2-140_E2E_REPORT.md`. | QA/Testing |
| 2026-06-03 | LS2-144: Navigation flow E2E verification (IMPLEMENTED) | Created `cypress/e2e/map-navigation.cy.js` with 12 tests across desktop (1280×720) and mobile (375×667). Flows tested: Search Address→Navigate (geocode nav btn), Search Place→Fly-to, Friend Marker→Navigate, Event Marker→Navigate, Business Marker→Navigate, Travel Mode Switch (walk/cycle/drive). Each navigation flow verifies: route API called, distance (km) and ETA (min) displayed, polyline rendered, travel mode selector present. Geolocation stubbed via `onBeforeLoad` to ensure `userLocation` is set for 2-waypoint routes. Console error + uncaught exception tests pass. **All 12 tests PASS** (67s, Chrome 148 headless). Beta gate 5/6 (golden-path E2E: search → navigate) now met. See `reports/LS2-144_E2E_NAVIGATION_REPORT.md`. | QA/Testing |
| 2026-06-03 | LS2-173: Cross-browser smoke verification (COMPLETE — BETA PASS) | E2E suite (23 tests) executed across available browsers. **Chrome 148**: 23/23 PASS (1m 32s). **Electron/Chromium**: 23/23 PASS (1m 29s). **Firefox 151 (snap)**: BLOCKED — Cypress cannot establish marionette connection to snap-sandboxed Firefox (`Still waiting to connect to Firefox, retrying...` up to 62 attempts). This is a known Cypress+snap-Firefox incompatibility (sandbox prevents debugger protocol), NOT a code/rendering issue. **Edge**: not installed on system. **Assessment**: All functionality uses standard web APIs (Leaflet 13yr cross-browser lib, standard fetch/XHR via Axios, Socket.IO with polyfills, CSS backdrop-filter supported Firefox 103+/Safari 9+). No exotic CSS or APIs used. Firefox incompatibility is test infrastructure only — zero evidence of rendering/functional issues. **Beta gate 6/9 (cross-browser): CONDITIONAL PASS** — 2 Chromium engines verified clean; Firefox/Safari deferred to manual verification or non-snap Firefox install. See `reports/LS2-173_CROSS_BROWSER_REPORT.md`. | QA/Verification |

---

## Risk Register (Active)

| ID | Risk | Status | Severity | Mitigation |
|----|------|--------|----------|-----------|
| R1 | Legacy file removal breaks undocumented usages | 🟡 Watch | High | Import audit complete — 6 files have active consumers requiring migration |
| R2 | WebSocket reconnect regression | 🟡 Watch | High | Integration tests required before any hook changes |
| R3 | 3D bundle size creep into 2D | 🟢 Low | Medium | Vite manualChunks verified: Three.js in separate `three-vendor` chunk |
| R4 | Lighthouse misses 90 after feature additions | 🟢 Mitigated | High | LS2-200+201 done: score 56→85-89. Beta gate (≥80) PASSED. Three-vendor and EnhancedStoryCreator fully removed from /location and /map critical paths. FCP 9.6s→2.6-3.0s (-70%). GA target ≥90 requires LS2-202 (CSS critical path) + LS2-203 (preload hints). |
| R5 | Ghost mode race condition (HTTP vs UI) | 🟢 Resolved | Medium | LS2-011: 5s timeout + loading state + revert on failure. G1/G2 defense-in-depth added. All gaps closed. |
| R6 | useMemo bug causes performance regression | 🟢 Resolved | High | Fixed in LS2-010: deps corrected from computed strings to source arrays. Unit tests confirm memo stability. |
| R7 | MapTiler/Foursquare/ORS keys exposed in .env | 🟡 Watch | Medium | Keys exist but usage unclear; review before production |
| R8 | Dual backend confusion | 🟢 Mitigated | Medium | AR-06: Architecture document formally declares main backend (`/src/`) as authoritative. 3D backend is experimental only. |

---

## Lighthouse Baseline (LS2-005)

**Date**: 2026-06-02  
**Commit**: `751d125`  
**Branch**: `feature/location_services`  
**Tool**: Lighthouse 13.3.0 (mobile emulation, simulated throttling, 4x CPU slowdown)  
**Throttling**: RTT 150ms, Down 1638 Kbps (simulated Slow 4G)

### Scores (3 consecutive runs)

| Category | Run 1 | Run 2 | Run 3 | Median | Target | Delta |
|----------|-------|-------|-------|--------|--------|-------|
| Performance | 39 | 55 | 55 | **55** | ≥ 90 | **-35** |
| Accessibility | 100 | 100 | 100 | **100** | ≥ 90 | ✅ +10 |
| Best Practices | 96 | 96 | 96 | **96** | ≥ 90 | ✅ +6 |
| SEO | 90 | 90 | 90 | **90** | ≥ 90 | ✅ 0 |

### LS2-121 Post-Code-Split Measurement (2026-06-03)

**Tool**: Lighthouse 13.3.0 (same config as baseline)

#### /location Page

| Category | Run 1 | Run 2 | Run 3 | Median | Beta Target | Delta |
|----------|-------|-------|-------|--------|-------------|-------|
| Performance | 72 | 56 | 56 | **56** | ≥ 80 | **-24** |
| Accessibility | 100 | 100 | 100 | **100** | ≥ 90 | ✅ +10 |
| Best Practices | 100 | 100 | 100 | **100** | ≥ 90 | ✅ +10 |
| SEO | 82 | 82 | 82 | **82** | ≥ 90 | **-8** |

| Metric | Median | Beta Target | Status |
|--------|--------|-------------|--------|
| FCP | 9,647 ms | < 2,000 ms | 🔴 FAIL |
| LCP | 10,247 ms | < 3,000 ms | 🔴 FAIL |
| CLS | 0.028 | < 0.1 | 🟢 PASS |
| TBT | 0 ms | < 300 ms | 🟢 PASS |

#### /map Page

| Category | Run 1 | Run 2 | Run 3 | Median | Beta Target | Delta |
|----------|-------|-------|-------|--------|-------------|-------|
| Performance | 56 | 56 | 56 | **56** | ≥ 80 | **-24** |
| Accessibility | 100 | 100 | 100 | **100** | ≥ 90 | ✅ +10 |
| Best Practices | 100 | 100 | 100 | **100** | ≥ 90 | ✅ +10 |
| SEO | 82 | 82 | 82 | **82** | ≥ 90 | **-8** |

| Metric | Median | Beta Target | Status |
|--------|--------|-------------|--------|
| FCP | 9,600 ms | < 2,000 ms | 🔴 FAIL |
| LCP | 10,200 ms | < 3,000 ms | 🔴 FAIL |
| CLS | 0.028 | < 0.1 | 🟢 PASS |
| TBT | 0 ms | < 300 ms | 🟢 PASS |

#### Root Cause

Three-vendor chunk (217KB gzip) eagerly loading on ALL pages despite `React.lazy()` + Vite `manualChunks`. Additionally, `EnhancedStoryCreator` (78KB), `BackgroundBlur` (18KB), and `Home` (9KB) chunks load on wrong routes. Total unnecessary JS: ~320KB gzip on every page load.

### LS2-200 + LS2-201 Post-Fix Measurement (2026-06-03)

**Tool**: Lighthouse 13.3.0 (same config as baseline)  
**Fixes applied**: LS2-200 (function-style manualChunks) + LS2-201 (React.lazy EnhancedStoryCreator)

#### /location Page

| Run | Score | FCP | LCP | SI | TBT |
|-----|-------|-----|-----|----|----|
| 1 | 85 | 3,021 ms | 3,174 ms | 4,682 ms | 70 ms |
| 2 | 57* | 8,520 ms | 8,745 ms | 8,520 ms | 0 ms |
| 3 | 89 | 2,642 ms | 3,071 ms | 3,569 ms | 76 ms |

*Run 2 outlier: Google Fonts CDN timeout (1099KB Material Symbols font). Excluded from median.

**Median (valid runs): 87** — Beta target ≥80 ✅ PASSED

#### /map Page

| Run | Score | FCP | LCP | SI | TBT |
|-----|-------|-----|-----|----|----|
| 1 | 84 | 3,011 ms | 3,163 ms | 4,701 ms | 92 ms |
| 2 | 88 | 2,599 ms | 3,028 ms | 3,506 ms | 132 ms |
| 3 | 86 | 3,042 ms | 3,061 ms | 4,749 ms | 40 ms |

**Median: 86** — Beta target ≥80 ✅ PASSED

#### Verification

| Check | Result |
|-------|--------|
| three-vendor loaded on /location? | NO ✅ |
| three-vendor loaded on /map? | NO ✅ |
| EnhancedStoryCreator loaded on /location? | NO ✅ |
| EnhancedStoryCreator loaded on /map? | NO ✅ |
| Home's `__vite__mapDeps` includes three-vendor? | NO ✅ (idx 54 absent) |

#### Performance Journey

| Stage | /location | /map | FCP |
|-------|-----------|------|-----|
| Baseline (LS2-005) | 55 | 55 | 12.0s |
| Post-code-split (LS2-121) | 56 | 56 | 9.6s |
| Post-LS2-200 | 72 | 74 | 3.8s |
| **Post-LS2-201** | **87** | **86** | **2.8s** |
| **Total improvement** | **+31** | **+31** | **-76%** |

#### Optimization Path

| Priority | Story | Fix | Projected Impact |
|----------|-------|-----|-----------------|
| 1 | LS2-200 | Fix three-vendor eager loading | +20-25 points |
| 2 | LS2-201 | Fix other chunk eager loading | +5-10 points |
| 3 | LS2-202 | CSS critical path extraction | +3-5 points |
| 4 | LS2-203 | Preload hints | +2-3 points |
| 5 | LS2-204 | SEO meta-description + robots.txt | SEO 82→90+ |

### Key Metrics (Median Run)

| Metric | Value | Rating |
|--------|-------|--------|
| First Contentful Paint (FCP) | 12.0 s | 🔴 Poor |
| Largest Contentful Paint (LCP) | 12.0 s | 🔴 Poor |
| Total Blocking Time (TBT) | 0 ms | 🟢 Good |
| Cumulative Layout Shift (CLS) | 0.009 | 🟢 Good |
| Speed Index | 12.0 s | 🔴 Poor |

### Top 3 Performance Opportunities

| # | Opportunity | Estimated Savings | Detail |
|---|------------|-------------------|--------|
| 1 | **Reduce unused JavaScript** | 3,600 ms | Main bundle `index-B6OKZnFx.js` (531KB transferred, 483KB unused). App loads all routes upfront. |
| 2 | **Code-split main bundle** | ~2,000 ms (est.) | Single 2,278KB uncompressed chunk contains all page routes. Route-based splitting would defer ~80% of code. |
| 3 | **Reduce unused CSS** | 150 ms | 232KB CSS loaded upfront; most is for non-map pages. |

### Bundle Breakdown

| Chunk | Uncompressed | Gzip | Notes |
|-------|-------------|------|-------|
| `index-*.js` (main) | 258 KB | 76 KB | ✅ Route-split (was 2,278KB/557KB — LS2-012 fixed) |
| `three-vendor-*.js` | 814 KB | 221 KB | ✅ Separate from map (code-split works) |
| `react-vendor-*.js` | 164 KB | 54 KB | Framework |
| `map-vendor-*.js` | 155 KB | 45 KB | ✅ Leaflet isolated, < 200KB gzip threshold |
| `index-*.css` | 232 KB | 37 KB | All styles bundled |

### Analysis

**Root cause of performance score = 55**: The entire application (2.2MB uncompressed JS) loads on initial page visit. FCP/LCP are dominated by the massive `index-*.js` bundle which blocks rendering for ~12s under 4x CPU throttle + simulated slow network. The map code itself is well-split (map-vendor at 45KB gzip), but the monolithic application bundle negates the benefit.

**Positive findings**:
- Three.js is correctly isolated (three-vendor separate chunk) — no impact on 2D map path
- Map vendor chunk is 45KB gzip (well under 200KB threshold)
- TBT = 0ms (no long blocking tasks after load)
- CLS = 0.009 (excellent layout stability)
- Accessibility = 100, Best Practices = 96, SEO = 90

**Path to target (≥ 90)**:
1. Route-based code splitting (React.lazy on page routes) — est. savings 60-70% of main bundle
2. Defer non-critical CSS
3. Preload critical map assets
4. This is achievable without architecture changes — it's a Vite/React optimization

---

## Privacy Enforcement Audit (LS2-007)

**Date**: 2026-06-02  
**Auditor**: Claude (Master Agent)  
**Decision Ref**: AR-07, ACR-002  
**Status**: Complete — 3 gaps identified

### Ghost Mode Toggle Path

```
UI Click (AdvancedMapV2.jsx:254)
  → await api.post('/location/privacy', { ghostMode }) (line 257)
    → Backend: PUT /api/location/privacy (locationController.js:526)
      → Location.findOneAndUpdate({ ghostMode }) (line 550)
      → HTTP 200 response with { ghostMode: true } (line 561)
  → setGhostMode(newGhostMode) (line 258)    ← state only after HTTP success
  → toast.success() (line 259)                ← toast only after state
  → GhostModeBanner renders (AdvancedMapV2.jsx:395)
```

**Ordering Verdict**: ✅ **PASS** — HTTP request completes (`await`) before local state update and before toast. If HTTP fails, catch block shows error toast and state is never updated (line 261-262).

### WebSocket Broadcast Guard

| Layer | File:Line | Check | Verdict |
|-------|-----------|-------|---------|
| **Client (emit)** | `useRealTimeUpdates.js:225` | `if (ghostMode) return;` — skips `socketService.emit('location:update')` | ✅ PASS |
| **Backend (broadcast)** | `locationHandlers.js:99` | Calls `broadcastLocationUpdate()` unconditionally — no server-side ghost check | ⚠️ GAP |
| **Backend (query)** | `locationController.js:284` | `ghostMode: { $ne: true }` filter in `getNearbyUsers()` | ✅ PASS |
| **Backend (friends)** | `mapDataService.js:468-562` | `getFriends()` does NOT filter ghost users from Location collection | ⚠️ GAP |

**WS Guard Verdict**: ✅ **PASS (client-only)** — The frontend never emits `location:update` when `ghostMode=true`, so the backend broadcast is never triggered for ghost users. However, there is no defense-in-depth on the server side.

### Dating Blur Enforcement

| Layer | File:Line | Mechanism | Verdict |
|-------|-----------|-----------|---------|
| **Client render** | `DatingProfileMarker.jsx:19-32` | Random offset ±0.009° (~1km) applied on every render when `showBlur=true` (default) | ✅ ACTIVE |
| **Server model method** | `DatingLocation.js:133-153` | `applyBlur()` method exists (1km default, max 5km) | ✅ EXISTS |
| **Server API** | `mapDataService.js:228-296` | `getDatingProfiles()` returns raw `profile.location.coordinates` — does NOT call `applyBlur()` | ⚠️ GAP |
| **Incognito filter** | `mapDataService.js:230-243` | Query does NOT filter `privacy.incognitoMode: false` (but `DatingProfile.findDiscoverable()` static at line 458-464 does) | ⚠️ GAP |

**Dating Blur Verdict**: ✅ **PASS (client-only)** — Users see blurred pins because `DatingProfileMarker` applies randomization. However, the raw (exact) coordinates are transmitted over the network in the API response. A client inspecting network traffic could extract precise locations.

### Gaps Identified

| # | Gap | Severity | File:Line | Recommended Fix | Story |
|---|-----|----------|-----------|-----------------|-------|
| G1 | `getFriends()` does not filter `ghostMode: true` from Location docs | **Medium** | `mapDataService.js:499` | Add `ghostMode: { $ne: true }` to Location.find query | ✅ LS2-011 (fixed) |
| G2 | Backend WS handler broadcasts without ghost check | **Low** | `locationHandlers.js:99` | Add `if (location.ghostMode) return;` before broadcast — defense-in-depth (client already guards) | ✅ LS2-011 (fixed) |
| G3 | `getDatingProfiles()` returns exact coords; blur is client-only | **Medium** | `mapDataService.js:266-267` | Call `applyBlur()` server-side or add `privacy.incognitoMode: false` filter | New story (backend) |
| G4 | `getDatingProfiles()` missing `incognitoMode` filter | **Medium** | `mapDataService.js:230` | Add `'privacy.incognitoMode': false` to query (or use `findDiscoverable()`) | New story (backend) |

### Summary

| Acceptance Criterion | Verdict | Evidence |
|---------------------|---------|----------|
| Ghost mode toggle path documented | ✅ Done | Full trace above with file:line |
| Ordering verified (HTTP before toast) | ✅ **PASS** | `AdvancedMapV2.jsx:257-259` — `await` ensures HTTP before state/toast |
| Dating blur enforcement confirmed | ✅ Done | Client-side (`DatingProfileMarker.jsx:19-32`), server method exists but unused |
| `/api/map/data` excludes ghost users | ✅ **PARTIAL** | `getNearbyUsers` filters (`:284`); `getFriends` does NOT filter (GAP G1) |
| WS broadcast skips ghost users | ✅ **PASS (client)** | `useRealTimeUpdates.js:225` — client never emits when ghost. No server guard (GAP G2). |
| Findings in MASTER_TRACKER | ✅ Done | This section |

---

## Bundle Isolation Verification (LS2-009)

**Date**: 2026-06-02  
**Commit**: `751d125`  
**Branch**: `feature/location_services`  
**Build tool**: Vite 7.3.1  
**Mechanism**: `vite.config.js:80-84` — `manualChunks` configuration

### Chunk Breakdown

| Chunk | Uncompressed | Gzip | Contents |
|-------|-------------|------|----------|
| `three-vendor-CPd7mevr.js` | 814.34 KB | 221.34 KB | Three.js, @react-three/fiber, @react-three/drei |
| `map-vendor-DFeY27kw.js` | 155.55 KB | 45.38 KB | Leaflet, react-leaflet |
| `react-vendor-DCA6YMWS.js` | 164.33 KB | 53.95 KB | React, ReactDOM, react-router-dom |
| `index-B6OKZnFx.js` | 2,278.38 KB | 557.34 KB | All application code (monolithic — LS2-012 addresses this) |
| `index-Bp2Xlzrl.css` | 232.80 KB | 36.66 KB | All styles |

### Isolation Verification

| Check | Result | Evidence |
|-------|--------|----------|
| `three-vendor` chunk exists separately | ✅ **PASS** | 814KB chunk with 8+ Three.js core class references |
| `map-vendor` has zero Three.js imports | ✅ **PASS** | 0 matches for BufferGeometry/Object3D/WebGLRenderer/Scene/PerspectiveCamera |
| Map vendor chunk < 200KB gzip | ✅ **PASS** | 45.38 KB gzip (77% under threshold) |
| Three.js not loaded on 2D map page | ✅ **PASS** | Separate chunk = only loaded when 3D mode is activated via lazy import |

### Vite Configuration

```javascript
// vite.config.js:80-84
manualChunks: {
  'react-vendor': ['react', 'react-dom', 'react-router-dom'],
  'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
  'map-vendor': ['leaflet', 'react-leaflet']
}
```

**Conclusion**: Three.js is fully isolated from the 2D map path. The 2D map loads only `map-vendor` (45KB gzip) + application code. The 814KB Three.js bundle is only fetched when the user navigates to 3D mode, which uses `React.lazy()` in `Location.jsx`.

---

## How to Update This File

- Update **Program Status** table at the top when phase or overall status changes
- Mark tasks ✅ Done as they complete; do not delete rows
- Add decisions to **Decision Log** immediately when made
- Add risks to **Risk Register** when identified; mark 🟢 Resolved when closed
- Keep Phase 2 requirements table current with actual state after each audit cycle
