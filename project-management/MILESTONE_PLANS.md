# Location Services V2 — Milestone Plans

**Authority**: This document defines the detailed execution plan for each milestone. It is derived from the architecture documents and governs implementation sequencing.

**Created**: 2026-06-02  
**Status**: Pending Approval  
**Inputs**:
- `architecture/LOCATION_SERVICES_V2_ARCHITECTURE.md`
- `architecture/ARCHITECTURE_DECISIONS.md`
- `architecture/LOCATION_SERVICES_V2_PROGRAM.md`

---

## Milestone 1: Baseline & Audit

### Objectives

1. Verify the system baseline (Lighthouse, bundle, coverage)
2. Establish test infrastructure (Vitest + mocks)
3. Audit privacy enforcement path end-to-end (AR-07)
4. Document backend authority (AR-06)
5. Confirm all Phase 0 governance is complete and approved

### Deliverables

| # | Deliverable | Artifact |
|---|-------------|----------|
| D1 | Lighthouse baseline scores | Recorded in MASTER_TRACKER.md |
| D2 | Bundle analysis report | Three.js isolation confirmed |
| D3 | Vitest + Cypress infrastructure | Config files, mock templates, 1 passing test |
| D4 | Privacy audit report | Ghost mode + dating blur enforcement documented |
| D5 | Requirements gap matrix | Each of 20 reqs marked pass/partial/fail with evidence |
| D6 | Backend authority declaration | Documented in architecture (complete) |

### Tasks & Subtasks

#### Task M1-01: Baseline Lighthouse Run
**Story**: LS2-005  
**Complexity**: S (1-4 hours)

| Subtask | Description | Output |
|---------|-------------|--------|
| M1-01a | Build production client (`npm run build`) | dist/ folder |
| M1-01b | Serve production build locally | Static server on port 3000 |
| M1-01c | Run Lighthouse CLI (performance, a11y, best-practices, SEO) | JSON report |
| M1-01d | Run 3 consecutive times, record median | Stable baseline |
| M1-01e | Document scores and top 5 opportunities in MASTER_TRACKER | Tracker updated |
| M1-01f | Calculate delta to target (≥90) | Gap identified |

**Dependencies**: Production build must succeed  
**Acceptance Criteria**:
- Lighthouse scores recorded with date and commit hash
- Delta to ≥90 performance documented
- Top 3 opportunities identified with estimated savings

**Test Criteria**: N/A (measurement task, not code)

---

#### Task M1-02: Set Up Vitest Test Harness
**Story**: LS2-006  
**Complexity**: M (0.5-2 days)

| Subtask | Description | Output |
|---------|-------------|--------|
| M1-02a | Add vitest config for `client/src/hooks/` | `vitest.config.js` |
| M1-02b | Create `socketService` mock (emit, on, off, connect, disconnect) | `__mocks__/socketService.js` |
| M1-02c | Create API service mock (fetch wrapper with configurable responses) | `__mocks__/apiService.js` |
| M1-02d | Create `localStorage` mock for hook persistence tests | `__mocks__/localStorage.js` |
| M1-02e | Create `navigator.geolocation` mock | `__mocks__/geolocation.js` |
| M1-02f | Write and pass 1 placeholder test (`useMapLayers` default state) | Test passes |
| M1-02g | Verify `npx vitest run` completes without errors | CI-ready |

**Dependencies**: None  
**Acceptance Criteria**:
- `npx vitest run` passes with at least 1 test
- All mock templates available for Phase 1 test writing
- Config handles JSX transform and path aliases

**Test Criteria**: `npx vitest run --reporter=verbose` shows green

---

#### Task M1-03: Privacy Enforcement Audit (AR-07)
**Story**: LS2-070, LS2-011  
**Complexity**: M (0.5-2 days)

| Subtask | Description | Output |
|---------|-------------|--------|
| M1-03a | Trace ghost mode toggle: PrivacyToggle → useMapState → socket.emit | Document file:line path |
| M1-03b | Trace backend handler: socket 'privacy:update' → Location model update | Document handler flow |
| M1-03c | Trace broadcast suppression: verify ghost users excluded from broadcasts | Document condition |
| M1-03d | Verify ordering: does UI toast appear BEFORE or AFTER server ack? | Pass/fail with evidence |
| M1-03e | Trace dating blur: where are coordinates randomized? Client or server? | Document enforcement point |
| M1-03f | Verify /api/map/data excludes ghostMode=true users in query | Document query filter |
| M1-03g | Document findings in Privacy Audit section of MASTER_TRACKER | Audit report |

**Dependencies**: None (read-only audit)  
**Acceptance Criteria**:
- Ghost mode WS-first ordering confirmed or gap documented
- Dating blur enforcement point confirmed (client vs server)
- All 6 privacy test scenarios from architecture §9.3 mapped to current code

**Test Criteria**: N/A (audit task — findings feed into Phase 1 fix work)

---

#### Task M1-04: Requirements Gap Matrix
**Story**: Part of LS2-004 (refine)  
**Complexity**: M (0.5-2 days)

| Subtask | Description | Output |
|---------|-------------|--------|
| M1-04a | For each of 20 requirements, test each acceptance criterion manually | Pass/partial/fail matrix |
| M1-04b | For PARTIAL reqs (3, 10, 13, 18): document exactly which criteria fail | Gap list |
| M1-04c | For UNVERIFIED reqs (15, 16, 17): test on actual build | Verified status |
| M1-04d | Produce final matrix: 20 rows × pass/partial/fail/gap-detail | Requirements matrix |

**Dependencies**: M1-01 (needs production build running)  
**Acceptance Criteria**:
- Every requirement has a definitive status (not "unverified")
- Every gap has a specific backlog story assigned
- Matrix stored in MASTER_TRACKER Phase 2 table

**Test Criteria**: N/A (manual verification)

---

#### Task M1-05: Bundle Isolation Verification
**Story**: LS2-051  
**Complexity**: S (1-4 hours)

| Subtask | Description | Output |
|---------|-------------|--------|
| M1-05a | Run production build with `--analyze` or visualizer plugin | Chunk map |
| M1-05b | Verify `three-vendor` chunk exists separately | Screenshot/output |
| M1-05c | Verify `map-vendor` chunk has zero Three.js imports | Import graph |
| M1-05d | Record chunk sizes in MASTER_TRACKER | Baseline sizes |

**Dependencies**: None  
**Acceptance Criteria**:
- Three.js in separate chunk (not loaded on 2D map page)
- Map vendor chunk < 200KB gzip
- Sizes documented with commit hash

**Test Criteria**: `npm run build` + bundle analysis shows separation

---

### M1 Exit Criteria Checklist

- [ ] Requirements gap audit complete (20/20 requirements have definitive status)
- [ ] Lighthouse baseline recorded (scores documented)
- [ ] Legacy file import audit complete (already done in M0)
- [ ] Bundle analyzer output reviewed (Three.js isolation confirmed)
- [ ] Test harness operational (Vitest runs, at least 1 test passes)
- [ ] Privacy audit complete (ghost mode + dating blur paths documented)
- [ ] Backend authority documented (AR-06 — complete in architecture doc)

---

## Milestone 2: Foundation Solid

### Objectives

1. Fix all P0 bugs (PF-01: useMemo, TD-17: ghost mode)
2. Remove all dead legacy files (5 safe deletions + backup dir)
3. Migrate all active legacy consumers to v2 equivalents
4. Achieve zero console.log in production map code
5. Add Lighthouse CI gate to pipeline
6. Write unit tests for all 4 canonical hooks
7. Implement architecture decisions: AR-01, AR-03, AR-04, PF-06, SC-01, SC-03, PF-04

### Deliverables

| #  |  Deliverable | Artifact |
|----|--------------|----------|
| D1 | Zero P0 bugs | useMemo fixed, ghost mode WS-first enforced |
| D2 | Legacy files removed | 7 files + 1 directory deleted |
| D3 | Legacy migrations complete | 5 pages migrated to v2 components |
| D4 | Hook test suite | 4 test files, all passing |
| D5 | Lighthouse CI active | Blocks PRs below 85 |
| D6 | Viewport-bounded data fetching | Adaptive radius + bounds param |
| D7 | Marker rendering pipeline | 5-stage pipeline operational |
| D8 | WS viewport filter | Client-side spatial filtering |
| D9 | No-console enforcement | ESLint rule + zero violations |

### Tasks & Subtasks

#### Task M2-01: Fix useMemo Dependency Bug (PF-01)
**Story**: LS2-010  
**Complexity**: XS (<1 hour)  
**CRITICAL PATH — must be first task**

| Subtask | Description |
|---------|-------------|
| M2-01a | Change `[layers.join(',')]` → `[layers]` at line 41 |
| M2-01b | Change `[JSON.stringify(filters)]` → `[filters]` at line 42 |
| M2-01c | Verify parent passes stable `layers` reference (check useMapLayers return) |
| M2-01d | Run existing build to confirm no regression |
| M2-01e | Write unit test confirming memo stability |

**Dependencies**: M1 complete (test harness ready)  
**Acceptance Criteria**:
- useMemo deps are source arrays
- No unnecessary re-renders when layers/filters unchanged
- Unit test verifies memo doesn't recompute on stable input

**Test Criteria**:
```
it('layersKey does not recompute when layers reference is stable')
it('filtersKey does not recompute when filters reference is stable')
it('layersKey recomputes when a layer is toggled')
```

---

#### Task M2-02: Fix Ghost Mode WS-First Invariant (AR-07)
**Story**: LS2-011  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M2-02a | Based on M1-03 audit findings, identify the exact fix needed |
| M2-02b | If ordering wrong: move toast/banner render AFTER socket ack callback |
| M2-02c | Add error handling: if socket ack fails/timeouts, revert ghost state |
| M2-02d | Add timeout (5s): if no ack within 5s, show error and revert |
| M2-02e | Write integration test with mocked socket delay |

**Dependencies**: M1-03 (privacy audit findings)  
**Acceptance Criteria**:
- WebSocket emits BEFORE UI shows confirmation
- If WS fails, UI does NOT confirm ghost mode
- GhostModeBanner only renders after backend acknowledgement
- 5s timeout prevents indefinite wait

**Test Criteria**:
```
it('ghost mode UI waits for server acknowledgement before showing banner')
it('ghost mode reverts if server acknowledgement fails')
it('ghost mode reverts if server acknowledgement times out after 5s')
```

---

#### Task M2-03: Remove Dead Legacy Files
**Stories**: LS2-020 through LS2-025  
**Complexity**: XS (<1 hour total)

| Subtask | Description |
|---------|-------------|
| M2-03a | Delete `map/InteractiveMapEnhanced.jsx` |
| M2-03b | Delete `map/MapView.jsx` |
| M2-03c | Delete `map/DarkMapTiles.jsx` |
| M2-03d | Delete `map/MarkerDetailCard.jsx` |
| M2-03e | Delete `maps/HeatMap.jsx` |
| M2-03f | Delete `maps/MarkerCluster.jsx` |
| M2-03g | Delete `map/backup/` directory |
| M2-03h | Run `npm run build` — must succeed |
| M2-03i | Verify map page loads correctly |

**Dependencies**: None (zero imports confirmed in M0 audit)  
**Acceptance Criteria**:
- All 7 files + 1 directory deleted
- Build passes
- No runtime errors on map page

**Test Criteria**: `npm run build` succeeds; manual map page load

---

#### Task M2-04: Migrate Legacy Consumers
**Stories**: LS2-030 through LS2-035  
**Complexity**: L (3-5 days)

| Subtask | Description |
|---------|-------------|
| M2-04a | Create `map/v2/MapModal.jsx` — lightweight map for modal context |
| M2-04b | Migrate LeafletMapModal → use MapModal (LS2-030) |
| M2-04c | Delete `map/InteractiveMap.jsx` |
| M2-04d | Create `map/v2/MiniMap.jsx` — for page embed use cases |
| M2-04e | Migrate LocationHistory → use MiniMap (LS2-031) |
| M2-04f | Migrate GeofenceManager → use MiniMap + draw tools (LS2-032) |
| M2-04g | Migrate RoutePlanner → use MiniMap + RouteOverlay (LS2-033) |
| M2-04h | Migrate LocationBookmarks → use MiniMap (LS2-034) |
| M2-04i | Verify zero imports from `maps/` directory remain |
| M2-04j | Delete entire `maps/` directory (LS2-035) |
| M2-04k | Run `npm run build` — must succeed |

**Dependencies**: M2-03 complete (dead files removed first for clarity)  
**Acceptance Criteria**:
- All 5 pages use v2 components
- Zero imports from `map/InteractiveMap.jsx`
- Zero imports from `maps/` directory
- Both directories deleted
- All page functionality preserved

**Test Criteria**: Build passes; each migrated page manually verified functional

---

#### Task M2-05: Remove Console.logs + ESLint Rule (PF-07)
**Stories**: LS2-040, LS2-043  
**Complexity**: S (1-4 hours)

| Subtask | Description |
|---------|-------------|
| M2-05a | Remove all 17 console.log from `useMapData.js` |
| M2-05b | Remove all 7 console.log from `useMapState.js` |
| M2-05c | Remove all 12 console.log from `useRealTimeUpdates.js` |
| M2-05d | Remove 1 console.log from `useMapLayers.js` |
| M2-05e | Replace error-level logs with conditional logger |
| M2-05f | Add ESLint override: `no-console: error` for `components/map/**` and `hooks/useMap*` |
| M2-05g | Run lint — must pass with zero violations |

**Dependencies**: None  
**Acceptance Criteria**:
- Zero console.log in 4 canonical hooks
- ESLint rule active and passing
- Build passes
- Error visibility maintained via conditional logger

**Test Criteria**: `npx eslint src/components/map/ src/hooks/useMap*.js --quiet` passes

---

#### Task M2-06: Implement Adaptive Radius (PF-06, AR-01)
**Stories**: LS2-120 (part)  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M2-06a | Add `computeAdaptiveRadius(map)` utility in `map/v2/` |
| M2-06b | Modify `useMapData` to accept bounds object instead of fixed radius |
| M2-06c | Compute radius from `map.getBounds()` diagonal × 0.6 |
| M2-06d | Clamp to [0.5km, 50km] |
| M2-06e | Pass `bounds` parameter to API: `bounds=sw_lat,sw_lng,ne_lat,ne_lng` |
| M2-06f | Update fetch decision: refetch when viewport moves beyond cached bounds |
| M2-06g | Backend: accept `bounds` param in `/api/map/data` (use `$geoWithin` if provided) |
| M2-06h | Unit test: radius computation at zoom 10, 15, 18 |

**Dependencies**: M2-01 (PF-01 fix must be in place first)  
**Acceptance Criteria**:
- At zoom 18 (street): radius ~300m (not 20km)
- At zoom 12 (city): radius ~15km
- API receives bounds parameter
- Backend uses bounds for spatial query when provided
- Backward compatible: works without bounds param

**Test Criteria**:
```
it('computes ~300m radius at zoom 18')
it('computes ~15km radius at zoom 12')
it('clamps minimum radius to 500m')
it('clamps maximum radius to 50km')
it('passes bounds to API call')
```

---

#### Task M2-07: Implement Marker Rendering Pipeline (AR-03, SC-01, PF-02)
**Stories**: LS2-120 (part)  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M2-07a | Add viewport bounds filter (Stage 1) in MarkerLayer.jsx |
| M2-07b | Refactor layer type filter to use memoized activeLayers (Stage 2) |
| M2-07c | Add priority sort with service type weights (Stage 3) |
| M2-07d | Replace `.slice(0, MAX_VISIBLE_MARKERS)` with 300 safety limit (Stage 4) |
| M2-07e | Verify clustering still works with pipeline output (Stage 5) |
| M2-07f | Unit test: pipeline produces correct output for sample data |

**Dependencies**: M2-01 (PF-01), M2-06 (adaptive radius)  
**Acceptance Criteria**:
- Only viewport-visible markers enter the DOM
- Priority order: userLocation > friends > events > others
- Safety limit only triggers in extreme density (never normal use)
- Clustering operates on pipeline output

**Test Criteria**:
```
it('excludes markers outside viewport bounds')
it('filters by active layers only')
it('sorts userLocation markers first')
it('sorts friend markers before business markers')
it('limits to 300 markers maximum')
it('passes filtered markers to clustering')
```

---

#### Task M2-08: Implement WS Viewport Filter (AR-04, SC-03)
**Stories**: LS2-063 (part), LS2-131 (part)  
**Complexity**: S (1-4 hours)

| Subtask | Description |
|---------|-------------|
| M2-08a | Add viewport bounds check before processing `location:update` |
| M2-08b | Expand bounds by 50% buffer (`bounds.pad(0.5)`) |
| M2-08c | Create background buffer Map for out-of-viewport updates |
| M2-08d | On viewport change: check buffer, apply relevant updates |
| M2-08e | Integration test with mocked socket |

**Dependencies**: M2-06 (viewport bounds available)  
**Acceptance Criteria**:
- location:update events for users outside viewport are discarded (no state update)
- Buffer stores discarded positions for later use
- When viewport changes, buffered positions within new viewport are applied
- No data loss — just deferred processing

**Test Criteria**:
```
it('discards location updates for users outside viewport')
it('processes location updates for users inside viewport')
it('buffers out-of-viewport updates')
it('applies buffered updates when viewport changes to include them')
```

---

#### Task M2-09: Lazy Image Loading (PF-04)
**Stories**: LS2-120 (part)  
**Complexity**: S (1-4 hours)

| Subtask | Description |
|---------|-------------|
| M2-09a | Add `loading="lazy"` to all `<img>` in ServiceMarkerV2.jsx |
| M2-09b | Convert service-type indicator images to inline SVG |
| M2-09c | Add `onError` handler with fallback to default type icon |
| M2-09d | Visual verification: markers load correctly |

**Dependencies**: None  
**Acceptance Criteria**:
- Marker avatars use native lazy loading
- Service type indicators are inline SVG (no network request)
- Broken images show fallback icon (never broken image symbol)

**Test Criteria**: Manual — verify no broken images on map with slow network throttle

---

#### Task M2-10: Verify Clustering Performance (PF-03)
**Stories**: LS2-120 (part)  
**Complexity**: S (1-4 hours)

| Subtask | Description |
|---------|-------------|
| M2-10a | Load map with 500 markers (use dev data or seed) |
| M2-10b | Record Performance tab during zoom level change |
| M2-10c | Measure clustering computation time in flame chart |
| M2-10d | Verify `chunkedLoading` distributes work across frames |
| M2-10e | Document findings: is clustering a bottleneck? |

**Dependencies**: M2-07 (pipeline must be in place for accurate measurement)  
**Acceptance Criteria**:
- Clustering computation documented with timing
- If < 16ms per zoom change: PASS (no further work needed)
- If > 16ms: create follow-up story for Phase 3

**Test Criteria**: Performance recording shows no single frame > 16ms during zoom

---

#### Task M2-11: Lighthouse CI Integration
**Story**: LS2-050  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M2-11a | Add `@lhci/cli` to devDependencies |
| M2-11b | Create `.lighthouserc.js` with performance budget (≥85 block, ≥90 target) |
| M2-11c | Add Lighthouse step to `.github/workflows/ci-cd.yml` |
| M2-11d | Configure to run on PRs modifying `client/src/components/map/` or `hooks/useMap*` |
| M2-11e | Test: create dummy PR, verify Lighthouse runs and reports |

**Dependencies**: None  
**Acceptance Criteria**:
- CI runs Lighthouse on relevant PRs
- PR blocked if performance < 85
- Score reported as PR comment or check status

**Test Criteria**: PR with intentional performance regression gets blocked

---

#### Task M2-12: Hook Unit Tests
**Stories**: LS2-060 through LS2-063  
**Complexity**: L (3-5 days)

| Subtask | Description |
|---------|-------------|
| M2-12a | `useMapData.test.js`: cache TTL, retry logic, batch size, movement threshold |
| M2-12b | `useMapLayers.test.js`: 16 toggles, localStorage, migration |
| M2-12c | `useMapState.test.js`: ghost mode, viewport persistence, coordinate validation |
| M2-12d | `useRealTimeUpdates.test.js`: connect/disconnect, reconnect, event routing, throttle |
| M2-12e | Verify all tests pass: `npx vitest run` |

**Dependencies**: M1-02 (test harness), M2-01 (PF-01 fix)  
**Acceptance Criteria**:
- All 4 hooks have test files
- Coverage of critical paths: cache, retry, ghost mode, reconnect
- All tests pass in CI

**Test Criteria**: `npx vitest run --reporter=verbose` — all green

---

#### Task M2-13: Consolidate Haversine Utility
**Story**: LS2-041  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M2-13a | Create `client/src/utils/geo.js` with canonical Haversine |
| M2-13b | Add unit test verifying accuracy (< 1% vs known distances) |
| M2-13c | Update all 14 client-side import sites |
| M2-13d | Delete duplicate implementations |
| M2-13e | Verify build + all distance calculations still work |

**Dependencies**: None  
**Acceptance Criteria**:
- Single canonical source for Haversine in client code
- All imports updated
- Unit test confirms accuracy

**Test Criteria**:
```
it('calculates NYC to LA within 1% of 3944km')
it('calculates 0 distance for same point')
it('handles antimeridian correctly')
```

---

#### Task M2-14: Route-Based Code Splitting (PF-09, ACR-001)
**Story**: LS2-012  
**Complexity**: S (1-4 hours)

| Subtask | Description |
|---------|-------------|
| M2-14a | Identify all page-level route components in App.jsx |
| M2-14b | Wrap each route component in `React.lazy(() => import(...))` |
| M2-14c | Add `<Suspense fallback={<RouteLoadingSpinner />}>` wrapper |
| M2-14d | Create minimal RouteLoadingSpinner component (glassmorphism design) |
| M2-14e | Verify `manualChunks` config (react-vendor, map-vendor, three-vendor) still works |
| M2-14f | Run production build — verify separate page chunks created |
| M2-14g | Measure: initial JS payload < 400KB gzip |
| M2-14h | Run Lighthouse — verify improvement from baseline 55 |

**Dependencies**: None (can run in parallel with all other M2 work)  
**Acceptance Criteria**:
- Initial JS payload < 400KB gzip (down from 557KB)
- Each page route loads as separate chunk on navigation
- Map page chunk loads independently
- Non-map routes do not pull in map-vendor
- Three-vendor only loaded when 3D activated
- Build succeeds with no errors
- Lighthouse Performance ≥ 70 (intermediate — up from 55)
- No visual regression on page transitions

**Test Criteria**: 
- `npm run build` succeeds and shows multiple page chunks
- Lighthouse run shows Performance improvement
- Manual navigation between routes loads chunks on demand

---

### M2 Exit Criteria Checklist

- [ ] All legacy files with zero imports deleted
- [ ] All legacy files with active imports have been migrated and originals deleted
- [ ] Lighthouse CI step active (blocks PRs below 85)
- [ ] Unit tests exist for all four canonical hooks
- [ ] `useMapData` retry logic verified under failure conditions
- [ ] `useRealTimeUpdates` reconnection verified under disconnect conditions
- [ ] No console.log in production map code (ESLint enforced)
- [ ] Adaptive radius operational (PF-06)
- [ ] Viewport-bounded queries operational (AR-01)
- [ ] Marker rendering pipeline operational (AR-03, SC-01)
- [ ] WS viewport filter operational (AR-04, SC-03)
- [ ] Route-based code splitting active — initial payload < 400KB gzip (PF-09)

---

## Milestone 3: Requirements Complete

### Objectives

1. Close all requirement gaps (Reqs 3, 10, 13, 15, 16, 17, 18)
2. Implement server search fallback (UX-05, MF-03)
3. Add OSRM distance to detail panel (UX-03)
4. Write E2E test suite for critical journeys
5. Achieve all 20 requirements PASSING

### Deliverables

| # | Deliverable | Artifact |
|---|-------------|----------|
| D1 | Req 3 complete | Distance tooltips with all 3 travel modes |
| D2 | Req 10 complete | Ghost mode WS-first verified with tests |
| D3 | Req 13 complete | Route planning all 12 criteria passing |
| D4 | Req 15 complete | Mobile gestures all 12 criteria passing |
| D5 | Req 16 complete | Accessibility all 15 criteria passing |
| D6 | Req 17 complete | Performance all 12 criteria passing |
| D7 | Req 18 complete | Error handling all 10 criteria passing |
| D8 | Server search | SearchAutocomplete with backend fallback |
| D9 | OSRM in panel | Real walking/driving/cycling times |
| D10 | E2E suite | 6 Cypress tests covering critical paths |

### Tasks & Subtasks

#### Task M3-01: Complete Distance Tooltips (Req 3)
**Stories**: LS2-080, LS2-081  
**Complexity**: S (1-4 hours)

| Subtask | Description |
|---------|-------------|
| M3-01a | Audit MarkerTooltip.jsx against 10 acceptance criteria |
| M3-01b | Implement any missing travel mode calculations |
| M3-01c | Verify 200ms hover delay |
| M3-01d | Verify glassmorphism styling |
| M3-01e | Add "~" prefix to indicate Haversine approximation |

**Dependencies**: M2-13 (consolidated Haversine)  
**Acceptance Criteria**: All 10 Req 3 acceptance criteria passing  
**Test Criteria**: Unit test for each travel mode calculation

---

#### Task M3-02: Complete Route Planning (Req 13)
**Stories**: LS2-090, LS2-091  
**Complexity**: L (3-5 days)

| Subtask | Description |
|---------|-------------|
| M3-02a | Audit RouteOverlay.jsx against 12 acceptance criteria |
| M3-02b | Implement drag-to-reorder if missing |
| M3-02c | Implement route optimization (shortest path via OSRM) if missing |
| M3-02d | Implement "Start Navigation" (open native maps app) if missing |
| M3-02e | Verify 10-stop max, per-leg stats, total stats |
| M3-02f | Verify violet polyline (#7c3aed, 3px) |

**Dependencies**: None  
**Acceptance Criteria**: All 12 Req 13 acceptance criteria passing  
**Test Criteria**: E2E test covers route creation flow

---

#### Task M3-03: Complete Mobile Gestures (Req 15)
**Stories**: LS2-100, LS2-101  
**Complexity**: L (3-5 days)

| Subtask | Description |
|---------|-------------|
| M3-03a | Test on 375px viewport — document pass/fail per criterion |
| M3-03b | Implement long-press (500ms) → tooltip if missing |
| M3-03c | Implement swipe-up expand / swipe-down collapse on bottom sheet |
| M3-03d | Implement swipe-left/right marker navigation |
| M3-03e | Verify touch targets ≥ 44px throughout |
| M3-03f | Verify filter bar horizontal scroll |
| M3-03g | Disable browser double-tap zoom on map area |

**Dependencies**: None  
**Acceptance Criteria**: All 12 Req 15 acceptance criteria passing  
**Test Criteria**: Manual mobile testing on 375px viewport

---

#### Task M3-04: Complete Accessibility (Req 16)
**Stories**: LS2-110, LS2-111  
**Complexity**: L (3-5 days)

| Subtask | Description |
|---------|-------------|
| M3-04a | Audit all 15 accessibility criteria |
| M3-04b | Add ARIA labels to all interactive elements |
| M3-04c | Add live region announcements for marker updates |
| M3-04d | Implement M/F/S keyboard shortcuts (if missing) |
| M3-04e | Add focus indicators (visible focus ring) |
| M3-04f | Implement prefers-reduced-motion media query |
| M3-04g | Verify screen reader flow (markers, panels, search) |

**Dependencies**: None  
**Acceptance Criteria**: All 15 Req 16 acceptance criteria passing  
**Test Criteria**: axe-core scan passes; manual screen reader test

---

#### Task M3-05: Complete Performance (Req 17)
**Stories**: LS2-120, LS2-121  
**Complexity**: L (3-5 days)

| Subtask | Description |
|---------|-------------|
| M3-05a | Verify all 12 Req 17 criteria with M2 changes in place |
| M3-05b | Fix remaining bottlenecks until Lighthouse ≥ 90 stable |
| M3-05c | Verify 60fps during 30s sustained pan/zoom |
| M3-05d | Verify ≤ 3 concurrent API requests |
| M3-05e | Verify gzip compression active |

**Dependencies**: M2-06, M2-07, M2-08, M2-09 (all M2 performance work)  
**Acceptance Criteria**: Lighthouse ≥ 90 across 3 consecutive runs  
**Test Criteria**: Lighthouse CI in pipeline + manual 60fps verification

---

#### Task M3-06: Complete Error Handling (Req 18)
**Stories**: LS2-130, LS2-131, LS2-132  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M3-06a | Audit all 10 error handling criteria |
| M3-06b | Implement WS polling fallback (30s) if max reconnect exceeded |
| M3-06c | Implement marker image fallback icons |
| M3-06d | Verify geolocation fail toast |
| M3-06e | Verify cached data fallback with stale indicator |

**Dependencies**: M2-12 (hook tests verify retry logic)  
**Acceptance Criteria**: All 10 Req 18 acceptance criteria passing  
**Test Criteria**: Integration test for WS polling fallback

---

#### Task M3-07: Server Search Fallback (UX-05, MF-03)
**Story**: NEW (LS2-160)  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M3-07a | Add server search call to SearchAutocomplete when local < 5 results |
| M3-07b | Call `GET /api/location/search?q={query}&lat=X&lng=Y` |
| M3-07c | Display server results in "Beyond your area" section |
| M3-07d | On select: flyTo result location + trigger useMapData refetch |
| M3-07e | Deduplication: exclude IDs already in local results |

**Dependencies**: Backend `/api/location/search` endpoint exists (confirmed in M0 audit)  
**Acceptance Criteria**:
- Server search triggers when local < 5 results
- Results shown in separate section
- Selecting result pans map to location
- No duplicate results

**Test Criteria**:
```
it('calls server search when local results < 5')
it('does not call server search when local results >= 5')
it('deduplicates server results against local results')
it('flies to selected server result')
```

---

#### Task M3-08: OSRM Distance in Detail Panel (UX-03)
**Story**: NEW (LS2-161)  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M3-08a | On DetailPanel open: fetch OSRM route (walking, driving, cycling) |
| M3-08b | Show Haversine distance immediately (cached/instant) |
| M3-08c | Replace with OSRM data when response arrives |
| M3-08d | Display all 3 modes: "9 min walk • 2 min drive • 4 min cycle" |
| M3-08e | Handle OSRM failure gracefully (keep Haversine, no error shown) |

**Dependencies**: Backend `/api/map/route` endpoint exists (confirmed)  
**Acceptance Criteria**:
- Detail panel shows accurate travel times (not straight-line)
- All 3 travel modes displayed
- Graceful fallback if OSRM unavailable
- No delay on panel open (Haversine shown immediately)

**Test Criteria**:
```
it('shows Haversine distance immediately on panel open')
it('fetches OSRM route for walking, driving, cycling')
it('updates display with OSRM data when received')
it('falls back to Haversine if OSRM fails')
```

---

#### Task M3-09: E2E Test Suite
**Stories**: LS2-140 through LS2-145  
**Complexity**: L (3-5 days)

| Subtask | Description |
|---------|-------------|
| M3-09a | Configure Cypress for map page testing |
| M3-09b | E2E: Map load + marker display (Reqs 1, 2) |
| M3-09c | E2E: Filter toggle + persistence (Req 6) |
| M3-09d | E2E: Ghost mode activation + persistence (Req 10) |
| M3-09e | E2E: Marker click → info panel (Reqs 5, 14) |
| M3-09f | E2E: Search → fly to marker (Req 7) |
| M3-09g | E2E: Network disconnect → reconnect (Reqs 11, 18) |

**Dependencies**: All M3 feature work complete  
**Acceptance Criteria**: 6 E2E tests passing in CI  
**Test Criteria**: `npx cypress run` — all 6 tests green

---

### M3 Exit Criteria Checklist

- [ ] Req 3 (Distance Tooltips): All 10 acceptance criteria passing
- [ ] Req 10 (Ghost Mode): WS-first verified with integration test
- [ ] Req 13 (Route Planning): All 12 acceptance criteria passing
- [ ] Req 15 (Mobile Gestures): All 12 acceptance criteria passing
- [ ] Req 16 (Accessibility): All 15 acceptance criteria passing
- [ ] Req 17 (Performance): All 12 acceptance criteria passing
- [ ] Req 18 (Error Handling): All 10 acceptance criteria passing
- [ ] Server search fallback operational
- [ ] OSRM distance in detail panel operational
- [ ] E2E test suite passing (6 tests)
- [ ] All previously-passing requirements still passing (no regression)

---

## Milestone 4: Performance & Quality Gate

### Objectives

1. Achieve Lighthouse ≥ 90 stable across 3 consecutive runs
2. Verify ≤ 2s initial load on simulated 3G
3. Verify 60fps during sustained pan/zoom
4. Cross-browser verification (Chrome, Firefox, Safari)
5. Zero P0 bugs open; fewer than 3 P1 bugs

### Deliverables

| # | Deliverable | Artifact |
|---|-------------|----------|
| D1 | Lighthouse ≥ 90 (3 runs) | CI reports |
| D2 | 3G load time ≤ 2s | DevTools recording |
| D3 | 60fps verified | Performance tab recording |
| D4 | Cross-browser pass | Test run on Chrome/Firefox/Safari |
| D5 | Bug-free release | Zero P0, < 3 P1 |

### Tasks & Subtasks

#### Task M4-01: Lighthouse Stabilisation
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M4-01a | Run Lighthouse 5 times, record all scores |
| M4-01b | If any run < 90: identify the opportunity causing the dip |
| M4-01c | Fix remaining issues (likely: image sizes, font loading, unused CSS) |
| M4-01d | Re-run until 3 consecutive ≥ 90 |

**Dependencies**: M3-05 (performance work done)  
**Acceptance Criteria**: 3 consecutive Lighthouse runs ≥ 90  
**Test Criteria**: CI Lighthouse check passes consistently

---

#### Task M4-02: 3G Load Time Verification
**Complexity**: S (1-4 hours)

| Subtask | Description |
|---------|-------------|
| M4-02a | Open Chrome DevTools → Network → Slow 3G throttle |
| M4-02b | Hard reload map page, measure Time to Interactive |
| M4-02c | If > 2s: identify blocking resources |
| M4-02d | Fix: preload critical resources, defer non-critical |
| M4-02e | Re-test until ≤ 2s consistently |

**Dependencies**: M4-01  
**Acceptance Criteria**: Time to Interactive ≤ 2s on Slow 3G  
**Test Criteria**: 3 consecutive measurements ≤ 2s

---

#### Task M4-03: 60fps Verification
**Complexity**: S (1-4 hours)

| Subtask | Description |
|---------|-------------|
| M4-03a | Open Chrome DevTools → Performance tab |
| M4-03b | Record 30 seconds of continuous pan/zoom |
| M4-03c | Verify no frame exceeds 16ms in the recording |
| M4-03d | If frames drop: identify long tasks in flame chart |
| M4-03e | Fix until 60fps sustained |

**Dependencies**: M3-05  
**Acceptance Criteria**: No frame > 16ms during 30s sustained interaction  
**Test Criteria**: Performance recording shows consistent 60fps

---

#### Task M4-04: Cross-Browser Testing
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M4-04a | Run E2E suite in Chrome (latest) |
| M4-04b | Run E2E suite in Firefox (latest) |
| M4-04c | Run E2E suite in Safari (latest) |
| M4-04d | Manual verification of map interactions in each browser |
| M4-04e | Fix any browser-specific issues |

**Dependencies**: M3-09 (E2E suite complete)  
**Acceptance Criteria**: All E2E tests pass in all 3 browsers  
**Test Criteria**: CI matrix or manual runs documented

---

#### Task M4-05: Bug Sweep
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M4-05a | Review all open bugs against map/location services |
| M4-05b | Triage: P0 must be fixed, P1 assessed |
| M4-05c | Fix all P0 bugs |
| M4-05d | Fix P1 bugs until < 3 remain |
| M4-05e | Document remaining P1 bugs with workarounds |

**Dependencies**: All M3 work complete  
**Acceptance Criteria**: Zero P0 bugs; fewer than 3 P1 bugs  
**Test Criteria**: Bug tracker shows clean state

---

### M4 Exit Criteria Checklist

- [ ] Lighthouse performance score ≥ 90 (stable across 3 consecutive runs)
- [ ] Initial load ≤ 2s on simulated 3G
- [ ] 60fps verified during pan/zoom (Performance tab recording)
- [ ] Cross-browser passing (Chrome, Firefox, Safari — latest)
- [ ] Zero P0 bugs open
- [ ] Fewer than 3 P1 bugs open

---

## Milestone 5: GA (General Availability)

### Objectives

1. Verify all programme success criteria (Section 2 goals)
2. 3D map accessible via feature flag (if in scope)
3. Structured error logging active in staging
4. Zero P0/P1 bugs for 14 consecutive days
5. Human operator sign-off

### Deliverables

| # | Deliverable | Artifact |
|---|-------------|----------|
| D1 | All goals verified | G1-G5 checkboxes |
| D2 | 3D map behind flag | Feature flag tested |
| D3 | Error logging active | Staging log stream |
| D4 | 14-day stability | Monitoring dashboard |
| D5 | Sign-off | Human approval |

### Tasks & Subtasks

#### Task M5-01: Goals Verification
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M5-01a | G1: All 20 spec requirements pass acceptance-criteria tests |
| M5-01b | G2: Zero active imports of legacy map files |
| M5-01c | G3: Lighthouse ≥ 90, load ≤ 2s, 60fps (re-verify) |
| M5-01d | G4: All critical paths have automated tests |
| M5-01e | G5: Zero P0/P1 bugs for 14 days (monitoring period) |

**Dependencies**: M4 complete  
**Acceptance Criteria**: All 5 primary goals verified with evidence  
**Test Criteria**: Full test suite green + monitoring shows stability

---

#### Task M5-02: 3D Map Feature Flag (EPIC-15)
**Stories**: LS2-150, LS2-151  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M5-02a | Add `VITE_ENABLE_3D_MAP` environment variable |
| M5-02b | Conditionally render 3D toggle in Location.jsx |
| M5-02c | Verify Three.js not loaded when flag=false |
| M5-02d | Verify 2D→3D state handoff (viewport, layers, ghost) |
| M5-02e | Document feature flag in .env.example |

**Dependencies**: None (3D code already exists)  
**Acceptance Criteria**:
- Flag=false: no 3D toggle, no Three.js loaded
- Flag=true: toggle visible, state persists across switch

**Test Criteria**: Bundle analysis confirms Three.js not loaded when flag=false

---

#### Task M5-03: Structured Error Logging
**Story**: LS2-052  
**Complexity**: M (0.5-2 days)

| Subtask | Description |
|---------|-------------|
| M5-03a | Implement error capture for: tile fail, API 5xx, WS disconnect |
| M5-03b | POST errors to `/api/errors` (or equivalent) |
| M5-03c | Include context: userId, timestamp, viewport, error message |
| M5-03d | Verify errors appear in staging logs |

**Dependencies**: None  
**Acceptance Criteria**: Map errors logged to server in staging  
**Test Criteria**: Trigger each error type, verify log entry

---

#### Task M5-04: 14-Day Stability Monitoring
**Complexity**: XS (monitoring period — no active work)

| Subtask | Description |
|---------|-------------|
| M5-04a | Deploy to production (or staging-as-production) |
| M5-04b | Monitor for 14 days — track P0/P1 bugs |
| M5-04c | If any P0/P1 found: fix, reset 14-day counter |
| M5-04d | After 14 clean days: proceed to sign-off |

**Dependencies**: All M5 work complete  
**Acceptance Criteria**: Zero P0/P1 bugs for 14 consecutive days  
**Test Criteria**: Bug tracker empty + monitoring shows no regressions

---

#### Task M5-05: Human Operator Sign-Off
**Complexity**: XS

| Subtask | Description |
|---------|-------------|
| M5-05a | Present final status: all goals, all requirements, all metrics |
| M5-05b | Obtain explicit approval from Human Operator |
| M5-05c | Mark programme as COMPLETE in MASTER_TRACKER |

**Dependencies**: M5-04  
**Acceptance Criteria**: Human says "approved" or equivalent  
**Test Criteria**: N/A (human decision)

---

### M5 Exit Criteria Checklist

- [ ] All success criteria in Section 2 (Goals) verified
- [ ] 3D map accessible via feature flag
- [ ] Structured error logging active in staging
- [ ] Zero P0/P1 bugs for 14 consecutive days
- [ ] Human operator sign-off

---

## Complexity Summary

| Milestone | Tasks | Total Effort Estimate |
|-----------|-------|----------------------|
| M1 | 5 tasks, 28 subtasks | ~5-7 days |
| M2 | 14 tasks, 73 subtasks | ~15-20 days |
| M3 | 9 tasks, 48 subtasks | ~15-20 days |
| M4 | 5 tasks, 23 subtasks | ~5-7 days |
| M5 | 5 tasks, 17 subtasks | ~5-7 days (+ 14-day monitoring) |
| **Total** | **38 tasks, 189 subtasks** | **~45-60 days + monitoring** |

---

## Critical Path

```
M1-02 (test harness)
  └──► M2-01 (PF-01 fix)
        ├──► M2-06 (adaptive radius)
        │     └──► M2-07 (marker pipeline)
        │           └──► M2-08 (WS viewport filter)
        └──► M2-14 (route code splitting) [PARALLEL — highest Lighthouse ROI]
              └──► M3-05 (performance complete)
                    └──► M4-01 (Lighthouse stable)
                          └──► M5-04 (14-day stability)
```

**Note (ACR-001)**: M2-14 (route splitting) is the actual critical path item for Lighthouse ≥90. Map-specific optimizations (M2-06→M2-07→M2-08) improve rendering efficiency but cannot close the app-level bundle gap alone.

**Minimum time to GA**: ~50 days + 14-day monitoring = ~64 days (ideal, no blockers)

---

*End of milestone plans. Awaiting Human Operator approval.*
