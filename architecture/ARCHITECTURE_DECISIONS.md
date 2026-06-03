# Architecture Decisions — Location Services V2

**Authority**: This document records the formal decision on every recommendation from `ARCHITECTURE_RECOMMENDATIONS.md`. It is the binding record of what will be built, what will not, and when.

**Created**: 2026-06-02  
**Input**: `architecture/ARCHITECTURE_RECOMMENDATIONS.md` (30 recommendations)  
**Governing spec**: `architecture/LOCATION_SERVICES_V2_PROGRAM.md`  
**Status**: Pending Approval

---

## Decision Legend

| Decision | Meaning |
|----------|---------|
| **Accepted** | Will be implemented in the planned milestone |
| **Rejected** | Will not be implemented (with reason) |
| **Deferred** | Valid but not now — revisit at the stated milestone |

---

## Architectural Weakness Decisions

---

### AR-01: Fetch-All-Filter-Client Data Model

| Field | Value |
|-------|-------|
| **Recommendation ID** | AR-01 |
| **Summary** | Replace fetch-all-filter-client with viewport-bounded queries, geohash partitioning, and eventually spatial streaming |
| **Decision** | Accepted (phased) |
| **Reason** | Current model cannot scale beyond prototype density. Viewport-bounded queries (Phase 2 short-term) align with ARCH-6 performance budget and unblock SC-01 and PF-06. Geohash and streaming deferred to later phases as they require backend architecture changes that exceed current scope. |
| **Impact** | Scalability: supports 10x marker density. Performance: 80% payload reduction. Enables adaptive radius (PF-06) and priority rendering (SC-01). |
| **Planned Milestone** | M2 (short-term: viewport bounds), M3 (medium-term: geohash), M4+ (long-term: streaming) |

---

### AR-02: No Client-Side Spatial Index

| Field | Value |
|-------|-------|
| **Recommendation ID** | AR-02 |
| **Summary** | Introduce rbush spatial index for O(log n) marker queries; move filtering to Web Worker |
| **Decision** | Deferred |
| **Reason** | Requires adding `rbush` as a new dependency, which violates ARCH-7 (no new dependencies without review). The Web Worker architecture is Phase 3+ work. Current marker count (200-500) does not break 60fps with PF-01 fixed. Revisit when marker density justifies the dependency. |
| **Impact** | If accepted later: O(n) → O(log n) queries, 10,000+ marker support. Current impact: minimal once PF-01 is fixed. |
| **Planned Milestone** | Revisit at M3 gate (when viewport-bounded queries are live and actual scale data exists) |

---

### AR-03: DOM-per-Marker Rendering Model

| Field | Value |
|-------|-------|
| **Recommendation ID** | AR-03 |
| **Summary** | Enforce viewport-only rendering, add Canvas renderer at low zoom, evaluate WebGL long-term |
| **Decision** | Accepted (short-term only) |
| **Reason** | Viewport-only rendering (short-term) is low-effort and aligns with ARCH-6. Canvas and WebGL require significant architectural changes and potentially violate ARCH-7 (new dependencies like deck.gl). Accept the viewport enforcement; defer Canvas/WebGL to Phase 3+ pending scale data. |
| **Impact** | Immediate: prevents rendering 500+ off-screen DOM markers. Future: 10x capacity if Canvas adopted. |
| **Planned Milestone** | M2 (viewport filter), M3+ (Canvas — decision revisited at M3 gate) |

---

### AR-04: WebSocket Has No Spatial Awareness

| Field | Value |
|-------|-------|
| **Recommendation ID** | AR-04 |
| **Summary** | Add client-side viewport filter for WS updates; implement server-side viewport subscription; adopt geohash rooms |
| **Decision** | Accepted (short-term only) |
| **Reason** | Client-side viewport filter (short-term) is a trivial performance win — discard WS updates for markers outside viewport before processing React state. Requires no backend changes. Server-side viewport subscription and geohash rooms require backend architecture work beyond current scope and deferred to Phase 3+. |
| **Impact** | Immediate: 90% reduction in unnecessary state updates on the main thread. No backend coordination required. |
| **Planned Milestone** | M2 (client filter), M3+ (server — deferred, requires backend team) |

---

### AR-05: State Coupled to Component Lifecycle

| Field | Value |
|-------|-------|
| **Recommendation ID** | AR-05 |
| **Summary** | Accept limitation short-term; add IndexedDB stale-while-revalidate cache medium-term; singleton state long-term |
| **Decision** | Deferred |
| **Reason** | Current localStorage persistence for filters/viewport is sufficient per ARCH-1 (hooks are the state layer). IndexedDB introduces complexity and a potential new dependency (`idb`). The map page is the primary page — users rarely navigate away and return. This is a P3 issue with minimal user impact. Revisit at Phase 3 if user research shows frequent navigation away from map. |
| **Impact** | None now. Future: instant map rendering on return navigation. |
| **Planned Milestone** | Revisit at M3 gate |

---

### AR-06: Dual Backend with No Clear Contract

| Field | Value |
|-------|-------|
| **Recommendation ID** | AR-06 |
| **Summary** | Document main backend as authoritative; wire 3D to main backend if promoted; decommission or extract 3D backend |
| **Decision** | Accepted (documentation only, Phase 0) |
| **Reason** | Documentation that main backend is authoritative costs nothing and prevents confusion. This decision is already implied by the governing spec (Section 6: "No changes to the backend data model schema") and the M0 audit finding. Consolidation deferred to Phase 4 (Epic-15: 3D Graduation). |
| **Impact** | Clarity: all agents and future developers know which backend is authoritative. Prevents accidental work on the wrong backend. |
| **Planned Milestone** | M1 (documentation), M5 (consolidation — Epic-15) |

---

### AR-07: Privacy Enforcement Is Trust-Based

| Field | Value |
|-------|-------|
| **Recommendation ID** | AR-07 |
| **Summary** | Audit ghost mode end-to-end; verify dating location blur is server-enforced; add integration tests; implement privacy middleware |
| **Decision** | Accepted (Phase 1 audit + test) |
| **Reason** | This is a P0 item. Privacy violations are critical bugs per the governing spec (ARCH-4, UX-3). The audit and verification tests are mandatory before any feature work. The privacy middleware (long-term) is deferred to Phase 3+ as it requires backend refactoring. Risk R5 in the tracker confirms this is a known RED risk. |
| **Impact** | Security: confirms or fixes the privacy enforcement path. Trust: users can rely on ghost mode. Legal: prevents potential data protection violations. |
| **Planned Milestone** | M1 (audit), M2 (verification tests), M3+ (middleware — deferred) |

---

## UX Weakness Decisions

---

### UX-01: No Temporal Intelligence in Marker Display

| Field | Value |
|-------|-------|
| **Recommendation ID** | UX-01 |
| **Summary** | Add temporal state (live/imminent/upcoming/static) to markers with visual treatments and z-index priority |
| **Decision** | Deferred |
| **Reason** | Temporal intelligence is a feature enhancement, not a bug fix or requirement gap. None of the 20 spec requirements mandate temporal marker differentiation. This is valuable UX work but should be planned after all 20 requirements pass (M3 complete). Adding visual complexity before performance is baselined risks violating ARCH-6. |
| **Impact** | If accepted later: users discover live content faster, events get more attention. |
| **Planned Milestone** | Revisit at M3 gate (post-requirements-complete) |

---

### UX-02: Flat Information Architecture (All 16 Types Equal Weight)

| Field | Value |
|-------|-------|
| **Recommendation ID** | UX-02 |
| **Summary** | Reorder filter pills by time-of-day heuristics; track user frequency; ML personalisation |
| **Decision** | Deferred |
| **Reason** | This is a P3 enhancement requiring new logic in `useMapLayers` (a protected hook per Section 12.3). Current filter bar meets Req 6 acceptance criteria. Time-of-day heuristics are opinionated UX assumptions that need user research validation. Defer until requirements are complete and user data informs the design. |
| **Impact** | If accepted later: relevant content surfaces without user effort, higher engagement. |
| **Planned Milestone** | Revisit at M4 gate (post-performance gate) |

---

### UX-03: Distance Is Geometric, Not Experiential

| Field | Value |
|-------|-------|
| **Recommendation ID** | UX-03 |
| **Summary** | Tooltips stay Haversine (with "~" indicator); detail panel uses OSRM for real distances; precompute for nearby |
| **Decision** | Accepted (detail panel OSRM only) |
| **Reason** | Req 3 acceptance criteria specify distance-on-hover. The current Haversine implementation satisfies the spec. Adding OSRM to the detail panel enriches the experience without changing the tooltip (no latency impact) and the OSRM backend endpoint already exists. Precomputation deferred as it requires careful budget management. |
| **Impact** | Accurate travel time in the detail panel. Users make better decisions about destinations. No tooltip latency regression. |
| **Planned Milestone** | M3 (detail panel OSRM) |

---

### UX-04: No Collaborative Map Features

| Field | Value |
|-------|-------|
| **Recommendation ID** | UX-04 |
| **Summary** | Add share view (deep links), drop pin (shared markers), shared place lists |
| **Decision** | Deferred |
| **Reason** | None of the 20 spec requirements include collaborative features. This introduces new data models (shared pins, place lists) that require backend work and violate the non-goal: "No changes to the backend data model schema." Valuable for growth but out of scope for V2 completion. Consider for V3 roadmap. |
| **Impact** | If accepted later: social map experience, sharing-driven growth, collaborative utility. |
| **Planned Milestone** | Post-GA (V3 roadmap) |

---

### UX-05: Search Limited to Fetched Markers

| Field | Value |
|-------|-------|
| **Recommendation ID** | UX-05 |
| **Summary** | Wire SearchAutocomplete to backend search endpoint for results beyond viewport |
| **Decision** | Accepted |
| **Reason** | Req 7 (Intelligent Search) acceptance criteria include finding content. The backend endpoint `/api/location/search` already exists. Wiring the frontend to fall back to server search when local results are insufficient is a moderate-effort enhancement that uses existing infrastructure. No new dependencies or API contracts required. |
| **Impact** | Users can discover content beyond the 20km fetch radius. Search becomes genuinely useful for unfamiliar areas. |
| **Planned Milestone** | M3 |

---

### UX-06: Ghost Mode Feedback Is Abstract

| Field | Value |
|-------|-------|
| **Recommendation ID** | UX-06 |
| **Summary** | Show impact count on ghost activation ("invisible to N friends"); expand to full impact summary; privacy dashboard |
| **Decision** | Deferred |
| **Reason** | Current ghost mode UI meets Req 10 acceptance criteria (visible indicator, toggle, persistence). The "impact count" feature requires a new API call to count affected relationships — this introduces network latency on a privacy-critical interaction. Ghost mode must activate instantly (ARCH-4: backend acknowledge before UI). Adding a count query could delay the feedback. Revisit after ghost mode WS-first invariant is verified and working. |
| **Impact** | If accepted later: user confidence in privacy, better understanding of ghost mode scope. |
| **Planned Milestone** | Revisit at M3 gate (after AR-07 verification complete) |

---

## Performance Bottleneck Decisions

---

### PF-01: useMemo Dependency Array Bug

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-01 |
| **Summary** | Fix useMemo dependency arrays in useMapData.js lines 41-42 from computed values to source arrays |
| **Decision** | Accepted |
| **Reason** | This is a P0 confirmed bug (Risk R6, TD-01). It causes re-computation on every frame, defeating memoisation entirely. The fix is 2 characters changed per line. No risk of regression — current behaviour is already broken. This is the highest-priority code change in the programme. |
| **Impact** | Eliminates unnecessary re-renders on every animation frame. Fixes the root cause of PF-02 severity. Immediate performance improvement. |
| **Planned Milestone** | M2 (first task of Phase 1 implementation) |

---

### PF-02: O(n) Marker Filtering on Every Render

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-02 |
| **Summary** | Fix PF-01 so filtering runs only on actual changes; add viewport pre-filter; move to Web Worker |
| **Decision** | Accepted (Phase 1 fix + Phase 2 viewport pre-filter) |
| **Reason** | Phase 1 fix (PF-01) eliminates the "every render" problem — filtering will only run when layers or markers actually change, which is correct React behaviour. Phase 2 viewport pre-filter reduces the candidate set. Web Worker deferred to Phase 3+ (AR-02 dependency). |
| **Impact** | Phase 1: filtering runs O(1) times per actual change instead of O(60) times per second. Phase 2: filtering operates on viewport subset (tens) instead of full set (hundreds). |
| **Planned Milestone** | M2 (fix via PF-01), M2 (viewport pre-filter with AR-01 short-term) |

---

### PF-03: No Web Worker for Clustering Computation

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-03 |
| **Summary** | Verify chunkedLoading works; evaluate supercluster; server-side precomputed clusters |
| **Decision** | Accepted (verification only) |
| **Reason** | `chunkedLoading` is already enabled — we need to verify it actually spreads computation across frames at current marker counts. Supercluster would be a new dependency (violates ARCH-7 without review). Server-side clusters require backend changes. Accept the verification; defer the rest. |
| **Impact** | Verification confirms whether current clustering is a bottleneck or not. Prevents premature optimisation. |
| **Planned Milestone** | M2 (verify chunkedLoading performance), M3+ (supercluster — revisit if verification shows problem) |

---

### PF-04: Eager Marker Image Loading

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-04 |
| **Summary** | Add loading="lazy" to avatars; use inline SVG for type indicators; intersection observer for off-screen markers |
| **Decision** | Accepted |
| **Reason** | `loading="lazy"` is a native browser attribute — zero dependency, zero risk, immediate benefit. Inline SVG for service type indicators eliminates network requests using assets already in the bundle. Both changes are compatible with ARCH-6 performance budget. Intersection observer is a nice-to-have that can be evaluated after the first two are done. |
| **Impact** | Faster initial load (tiles not competing with avatar requests). Fewer network requests. Better perceived performance. |
| **Planned Milestone** | M2 |

---

### PF-05: Full Refetch on 100m Movement

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-05 |
| **Summary** | Accept current behaviour for MVP; add delta/since API parameter; eliminate polling with WS push |
| **Decision** | Accepted (current behaviour — no change) |
| **Reason** | The recommendation itself states Phase 1 action is "accept current behaviour." The 100m threshold with 60s TTL means max 1 refetch/minute while walking. This is acceptable for the foreseeable user base. Delta API and WS push require backend changes that are out of scope. |
| **Impact** | None (no change). Future phases can revisit if payload size becomes a measured problem. |
| **Planned Milestone** | No action until M4+ (revisit only if metrics show problem) |

---

### PF-06: Fixed 20km Radius Regardless of Zoom

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-06 |
| **Summary** | Compute adaptive radius from zoom level; pass viewport bounds to API instead of centre + radius |
| **Decision** | Accepted |
| **Reason** | This is P1 and directly enables AR-01 short-term. Leaflet's `map.getBounds()` is free. Passing bounds to the API instead of a fixed radius is a simple parameter change that dramatically reduces payload at high zoom (where users spend most time). Aligned with ARCH-6 performance budget. The `useMapData` hook already accepts a `radius` parameter — changing it to be dynamic is low-risk. |
| **Impact** | 90%+ payload reduction at street-level zoom. Proportional data for viewport. Eliminates fetching entire city when viewing a block. |
| **Planned Milestone** | M2 |

---

### PF-07: 37 Console.log Statements in Production Paths

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-07 |
| **Summary** | Remove all 37 console.log statements; replace critical ones with conditional dev-only logger; add ESLint no-console rule |
| **Decision** | Accepted |
| **Reason** | P1 priority. Programme-level requirement P8 explicitly mandates "No console.log statements in production code." Already tracked as TD-09. Already has a Phase 1 task in the tracker. Zero risk — removing debug logs cannot break functionality. |
| **Impact** | Performance: eliminates string serialisation in hot paths. Code quality: cleaner production output. CI: enables automated enforcement. |
| **Planned Milestone** | M2 (Phase 1 implementation) |

---

### PF-08: No Offline Support

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-08 |
| **Summary** | Service worker for tile caching; IndexedDB for marker persistence; full offline mode |
| **Decision** | Deferred |
| **Reason** | P3 priority. None of the 20 spec requirements mandate offline support. Service workers introduce complexity in development (caching bugs, update propagation). IndexedDB is a new storage layer. The governing spec's performance budget focuses on online load time, not offline capability. This is valuable future work but not V2 scope. |
| **Impact** | If accepted later: map usable in subway/airplane, graceful degradation. |
| **Planned Milestone** | Revisit post-GA (V3 roadmap) |

---

## Scalability Limitation Decisions

---

### SC-01: MAX_VISIBLE_MARKERS Hard Cap

| Field | Value |
|-------|-------|
| **Recommendation ID** | SC-01 |
| **Summary** | Replace hard cap with viewport-bounded rendering; add priority-based rendering; Canvas for high-density |
| **Decision** | Accepted (viewport-bounded + priority rendering) |
| **Reason** | P1 priority. The hard cap shows arbitrary markers (whatever API returned first) rather than relevant ones. Viewport-bounded rendering is a natural consequence of AR-01 and AR-03 short-term work. Priority-based rendering (userLocation > friends > events > rest) uses existing `serviceType` metadata and aligns with UX-2 (distance is knowable). Canvas deferred per AR-03. |
| **Impact** | Users see the most relevant markers, not a random subset. Dense urban areas display correctly. Enables future scale without arbitrary limits. |
| **Planned Milestone** | M2 (viewport-bounded), M2 (priority rendering) |

---

### SC-02: Single API Endpoint for All Service Types

| Field | Value |
|-------|-------|
| **Recommendation ID** | SC-02 |
| **Summary** | Add per-type endpoints alongside unified; progressive loading (friends first, then rest); microservice split |
| **Decision** | Deferred |
| **Reason** | Per-type endpoints and progressive loading require backend API changes. The governing spec non-goal states "No changes to the backend data model schema" and ARCH-3 states "No new API endpoints without backend architecture review." The current unified endpoint works. Progressive loading is a UX pattern that could be done client-side (parallel requests for different layer groups) but adds complexity. Revisit when the unified endpoint becomes a measured bottleneck. |
| **Impact** | If accepted later: independent scaling per type, progressive loading, one slow type doesn't block others. |
| **Planned Milestone** | Revisit at M3 gate (measure endpoint latency first) |

---

### SC-03: WebSocket Broadcasts to All Friends

| Field | Value |
|-------|-------|
| **Recommendation ID** | SC-03 |
| **Summary** | Client-side viewport filter for friend updates; server-side viewport subscription; proximity-based update frequency |
| **Decision** | Accepted (client-side filter only) |
| **Reason** | Client-side viewport filter is the same work as AR-04 short-term — discard WS updates for friends outside viewport. Zero backend change required. Server-side viewport subscription and proximity-based frequency are backend architecture decisions that require backend team involvement and are deferred. |
| **Impact** | Client renders fewer updates. Main thread does less work. Battery savings on mobile. No server change needed. |
| **Planned Milestone** | M2 (client filter — same work item as AR-04) |

---

### SC-04: Redis Cache Invalidation Is All-or-Nothing

| Field | Value |
|-------|-------|
| **Recommendation ID** | SC-04 |
| **Summary** | Geohash-based cache keys; write-through cache |
| **Decision** | Deferred |
| **Reason** | This is purely backend work. The frontend has no control over Redis cache invalidation strategy. The governing spec scope is the frontend map experience. Backend optimisation is tracked but cannot be implemented by the Implementation Agent. Create a note for the backend team. |
| **Impact** | If accepted later: cache hit rate ~30% → ~90%, fewer cold queries, lower MongoDB read load. |
| **Planned Milestone** | Backend team backlog (not gated to a frontend milestone) |

---

## Missing Feature Decisions

---

### MF-01: No Offline Mode

| Field | Value |
|-------|-------|
| **Recommendation ID** | MF-01 |
| **Summary** | Service worker + IndexedDB + offline banner + queued updates |
| **Decision** | Deferred |
| **Reason** | Same as PF-08. Not in spec requirements. Complexity exceeds benefit for V2 scope. |
| **Impact** | See PF-08. |
| **Planned Milestone** | Post-GA (V3 roadmap) |

---

### MF-02: No Geofence Editing UI in V2

| Field | Value |
|-------|-------|
| **Recommendation ID** | MF-02 |
| **Summary** | Add geofence drawing/editing to v2 map using leaflet.draw plugin |
| **Decision** | Deferred |
| **Reason** | `leaflet.draw` is a new dependency (violates ARCH-7). Geofence editing is not in the 20 spec requirements. The legacy `maps/GeofenceEditor.jsx` still serves users via the GeofenceManager page. The migration story (LS2-032) exists — when the migration happens, geofence UI will be built in v2. Not a separate initiative. |
| **Impact** | If accepted later: feature completeness, enables MF-05 (privacy zones). |
| **Planned Milestone** | M3 (as part of LS2-032 migration work) |

---

### MF-03: No Server-Side Spatial Search for Map

| Field | Value |
|-------|-------|
| **Recommendation ID** | MF-03 |
| **Summary** | Wire SearchAutocomplete to backend search endpoint for beyond-viewport results |
| **Decision** | Accepted |
| **Reason** | Same as UX-05. The backend endpoint exists. The frontend work is moderate. This enhances Req 7 (Intelligent Search) coverage. Combined into a single work item with UX-05. |
| **Impact** | See UX-05. |
| **Planned Milestone** | M3 (same work item as UX-05) |

---

### MF-04: No Deep-Link Sharing for Map State

| Field | Value |
|-------|-------|
| **Recommendation ID** | MF-04 |
| **Summary** | Encode map state in URL (lat, lng, zoom, layers, marker) for sharing and debugging |
| **Decision** | Deferred |
| **Reason** | P3 priority. Not in the 20 spec requirements. URL synchronisation touches `useMapState` (a protected hook, Section 12.3) and changes the initialisation flow. While valuable for debugging and sharing, the current user flow (start from user location) works. Defer until core requirements pass and performance gate is cleared. |
| **Impact** | If accepted later: shareable map links, viral growth potential, easier bug reproduction. |
| **Planned Milestone** | Revisit at M4 gate |

---

### MF-05: No Privacy Zones (Auto-Ghost)

| Field | Value |
|-------|-------|
| **Recommendation ID** | MF-05 |
| **Summary** | Geofence + auto-ghost toggle when entering defined zones (home/work) |
| **Decision** | Deferred |
| **Reason** | Depends on MF-02 (geofence editing UI). Also requires new client-side geofence detection logic that intercepts location updates and toggles ghost mode. Touches protected hook `useMapState` (Section 12.3). This is Phase 3+ work that builds on the geofence migration. Cannot be done until AR-07 (ghost mode verification) is complete. |
| **Impact** | If accepted later: automatic privacy at sensitive locations, reduced manual ghost toggling. |
| **Planned Milestone** | M4+ (depends on MF-02 and AR-07 completion) |

---

## Decision Summary Table

| ID | Category | Decision | Milestone | Dependencies |
|----|----------|----------|-----------|--------------|
| AR-01 | Architecture | Accepted (phased) | M2 / M3 / M4+ | None (short-term) |
| AR-02 | Architecture | Deferred | Revisit M3 | ARCH-7 review, scale data |
| AR-03 | Architecture | Accepted (short-term) | M2 | AR-01 |
| AR-04 | Architecture | Accepted (short-term) | M2 | None |
| AR-05 | Architecture | Deferred | Revisit M3 | User research |
| AR-06 | Architecture | Accepted (docs only) | M1 | None |
| AR-07 | Architecture | Accepted | M1 / M2 | None |
| UX-01 | UX | Deferred | Revisit M3 | M3 requirements complete |
| UX-02 | UX | Deferred | Revisit M4 | User research |
| UX-03 | UX | Accepted (partial) | M3 | OSRM backend exists |
| UX-04 | UX | Deferred | Post-GA | Backend model changes |
| UX-05 | UX | Accepted | M3 | Backend search exists |
| UX-06 | UX | Deferred | Revisit M3 | AR-07 complete |
| PF-01 | Performance | Accepted | M2 | None |
| PF-02 | Performance | Accepted (phased) | M2 | PF-01 |
| PF-03 | Performance | Accepted (verify only) | M2 | None |
| PF-04 | Performance | Accepted | M2 | None |
| PF-05 | Performance | Accepted (no change) | N/A | None |
| PF-06 | Performance | Accepted | M2 | AR-01 |
| PF-07 | Performance | Accepted | M2 | None |
| PF-08 | Performance | Deferred | Post-GA | None |
| SC-01 | Scalability | Accepted | M2 | AR-01, AR-03 |
| SC-02 | Scalability | Deferred | Revisit M3 | Backend team |
| SC-03 | Scalability | Accepted (client only) | M2 | AR-04 |
| SC-04 | Scalability | Deferred | Backend backlog | Backend team |
| MF-01 | Missing | Deferred | Post-GA | None |
| MF-02 | Missing | Deferred | M3 | ARCH-7 review, LS2-032 |
| MF-03 | Missing | Accepted | M3 | UX-05 |
| MF-04 | Missing | Deferred | Revisit M4 | None |
| MF-05 | Missing | Deferred | M4+ | MF-02, AR-07 |

---

## Decision Counts

| Decision | Count | Percentage |
|----------|-------|------------|
| Accepted | 15 | 50% |
| Deferred | 14 | 47% |
| Rejected | 0 | 0% |
| No Action (accepted current state) | 1 | 3% |

| Milestone | Accepted Items |
|-----------|---------------|
| M1 | AR-06 (docs), AR-07 (audit) |
| M2 | PF-01, PF-02, PF-03 (verify), PF-04, PF-06, PF-07, AR-01 (short), AR-03 (short), AR-04 (short), SC-01, SC-03 |
| M3 | UX-03, UX-05, MF-03, AR-01 (medium) |
| M4+ | AR-01 (long), MF-05 |
| Post-GA | UX-04, PF-08, MF-01, MF-04 |

---

## Traceability Matrix

This matrix links every accepted recommendation to: the governing spec principle it supports, the milestone exit criteria it satisfies, the backlog story (or stories) that implement it, and the requirement(s) it enables.

### M1 — Baseline & Audit

| Recommendation | Governing Principle | Exit Criteria | Backlog Story | Requirement(s) |
|---------------|-------------------|---------------|---------------|----------------|
| AR-06 (docs) | ARCH-3 (Service Layer on Backend) | "Legacy file import audit complete" | LS2-151 | P3 (3D must not affect 2D) |
| AR-07 (audit) | ARCH-4 (Privacy-First Data Flow) | "Requirements gap audit complete" | LS2-011, LS2-070 | Req 10 (Ghost Mode) |

### M2 — Foundation Solid

| Recommendation | Governing Principle | Exit Criteria | Backlog Story | Requirement(s) |
|---------------|-------------------|---------------|---------------|----------------|
| PF-01 | ARCH-6 (Performance Budget) | "useMapData retry logic verified" | LS2-010 | Req 17 (Performance) |
| PF-02 | ARCH-6 (Performance Budget) | "Unit tests for useMapData" | LS2-010, LS2-120 | Req 17 (Performance) |
| PF-03 | ARCH-6 (Performance Budget) | "Unit tests for useMapData" | LS2-120 | Req 4 (Clustering), Req 17 |
| PF-04 | ARCH-6 (Performance Budget) | "Lighthouse CI step active" | LS2-120 | Req 17 (Performance) |
| PF-06 | ARCH-6 (Performance Budget), ARCH-1 (Hook-First) | "useMapData retry logic verified" | LS2-120 | Req 17 (Performance) |
| PF-07 | ARCH-6 (Performance Budget) | "No console.log in production" | LS2-040, LS2-043 | P8 (No console.log) |
| AR-01 (short) | ARCH-3 (Service Layer), ARCH-6 (Performance) | "useMapData retry logic verified" | LS2-120 | Req 17 (Performance) |
| AR-03 (short) | ARCH-6 (Performance Budget) | "Lighthouse CI step active" | LS2-120 | Req 17 (Performance) |
| AR-04 (short) | ARCH-1 (Hook-First), ARCH-5 (Progressive Enhancement) | "useRealTimeUpdates reconnection verified" | LS2-063, LS2-131 | Req 11 (Real-Time) |
| SC-01 | ARCH-6 (Performance Budget) | "Lighthouse CI step active" | LS2-120 | Req 2 (Service Markers), Req 17 |
| SC-03 | ARCH-1 (Hook-First) | "useRealTimeUpdates reconnection verified" | LS2-063 | Req 11 (Real-Time) |

### M3 — Requirements Complete

| Recommendation | Governing Principle | Exit Criteria | Backlog Story | Requirement(s) |
|---------------|-------------------|---------------|---------------|----------------|
| UX-03 | UX-2 (Distance Is Knowable) | "Req 3: All 10 acceptance criteria" | LS2-080, LS2-081 | Req 3 (Distance Tooltips) |
| UX-05 | UX-2 (Distance Is Knowable) | "Req 7: search beyond viewport" | New story (create) | Req 7 (Search) |
| MF-03 | UX-2 (Distance Is Knowable) | "Req 7: search beyond viewport" | New story (create) | Req 7 (Search) |
| AR-01 (medium) | ARCH-6 (Performance Budget) | "Req 17: All 12 acceptance criteria" | LS2-120 | Req 17 (Performance) |

### M4+ — Performance & Quality Gate / GA

| Recommendation | Governing Principle | Exit Criteria | Backlog Story | Requirement(s) |
|---------------|-------------------|---------------|---------------|----------------|
| AR-01 (long) | ARCH-6 (Performance Budget) | "60 fps verified during pan/zoom" | New story (create) | Req 17 (Performance) |
| MF-05 | ARCH-4 (Privacy-First), UX-3 (Privacy Visible) | "Zero P0/P1 bugs for 14 days" | New story (create) | Req 10 (Ghost Mode) |

### Deferred Items — Revisit Gates

| Recommendation | Revisit At | Condition for Acceptance | Governing Principle |
|---------------|-----------|--------------------------|-------------------|
| AR-02 | M3 gate | Marker density exceeds 1000 in production viewport | ARCH-7 (No New Deps) |
| AR-05 | M3 gate | User research shows frequent map navigation-away pattern | ARCH-1 (Hook-First) |
| UX-01 | M3 gate | All 20 requirements pass | UX-1 (Map Is Alive) |
| UX-02 | M4 gate | User engagement data available | UX-4 (Interface Disappears) |
| UX-06 | M3 gate | AR-07 ghost verification complete | UX-3 (Privacy Visible) |
| SC-02 | M3 gate | Unified endpoint p95 latency > 500ms | ARCH-3 (Service Layer) |
| MF-02 | M3 | LS2-032 migration reaches implementation | ARCH-7 (No New Deps) |
| MF-04 | M4 gate | Core requirements pass, performance gate cleared | ARCH-1 (Hook-First) |
| PF-08 / MF-01 | Post-GA | V2 shipped, user research shows offline demand | ARCH-5 (Progressive Enhancement) |
| UX-04 | Post-GA | V2 shipped, growth metrics warrant investment | UX-5 (Touch First-Class) |
| SC-04 | Backend team | Cache hit rate measured < 50% | ARCH-3 (Service Layer) |

---

## Cross-Cutting Dependencies

The following diagram shows critical-path dependencies between accepted recommendations:

```
PF-01 (useMemo fix)
  └──► PF-02 (filtering fixed)
        └──► AR-01 short-term (viewport-bounded queries)
              ├──► PF-06 (adaptive radius)
              ├──► AR-03 short-term (viewport-only rendering)
              │     └──► SC-01 (replace hard cap)
              └──► AR-04 short-term (WS viewport filter)
                    └──► SC-03 (client WS filter)

AR-07 (privacy audit)
  └──► AR-07 (verification tests)
        └──► UX-06 (revisit: ghost feedback)
              └──► MF-05 (revisit: privacy zones)

UX-05 / MF-03 (server search)
  └──► standalone (backend endpoint already exists)
```

**Critical path for M2**: PF-01 → PF-02 → AR-01 → PF-06 + AR-03 + AR-04

---

## Backlog Impact

### New Stories Required (create upon approval)

| Source | Proposed Story | Epic | Priority |
|--------|---------------|------|----------|
| UX-05 / MF-03 | Wire SearchAutocomplete to backend search fallback | EPIC-02 (Requirements) | P2 |
| AR-01 (long-term) | Spatial streaming delta updates | EPIC-09 (Performance) | P3 |
| MF-05 | Auto-ghost privacy zones | EPIC-10 (Privacy) | P3 |
| SC-04 | Geohash-based Redis cache invalidation (backend) | Backend backlog | P2 |

### Existing Stories Confirmed (already in backlog.json)

| Story | Recommendation(s) Addressed |
|-------|------------------------------|
| LS2-010 | PF-01, PF-02 |
| LS2-011 | AR-07, UX-06 |
| LS2-040 | PF-07 |
| LS2-043 | PF-07 |
| LS2-063 | AR-04, SC-03 |
| LS2-070 | AR-07 |
| LS2-080 | UX-03, MF-03 |
| LS2-081 | UX-03 |
| LS2-120 | AR-01, AR-03, PF-02, PF-03, PF-04, PF-06, SC-01 |
| LS2-131 | AR-04 |
| LS2-151 | AR-06 |

---

## Amendment History

| Date | Change | Author |
|------|--------|--------|
| 2026-06-02 | Initial creation — decisions on all 30 recommendations | Architecture review |
| 2026-06-02 | ACR-001: Add PF-09 (route-based code splitting) as Accepted, P0, M2 | Planning validation |
| 2026-06-02 | ACR-002: Correct AR-07 ghost mode mechanism (HTTP-ack, not WS-ack) | Planning validation |
| 2026-06-02 | ACR-003: Confirm bounds param is non-breaking (no backend story needed) | Planning validation |

---

## ACR Additions (2026-06-02)

### PF-09: Route-Based Code Splitting (ACR-001)

| Field | Value |
|-------|-------|
| **Recommendation ID** | PF-09 (new — discovered via Lighthouse baseline) |
| **Summary** | Implement React.lazy() route-based code splitting in App.jsx to reduce initial JS payload from 557KB gzip to <400KB gzip |
| **Decision** | Accepted |
| **Reason** | Lighthouse baseline = 55 (target ≥90). Root cause: 2.2MB monolithic bundle loads all 80+ routes upfront. Map-specific optimizations alone cannot close the gap. Route splitting is the single highest-ROI change. No new dependencies (uses built-in React.lazy + Suspense). |
| **Impact** | FCP/LCP reduction from 12s → est. 3-4s. Lighthouse est. improvement: +15-25 points. Unblocks G3 compliance. |
| **Planned Milestone** | M2 (task M2-14, story LS2-012) |
| **Architecture Principles** | ARCH-6 (Performance Budget), ARCH-7 (no new deps — uses React built-in), ARCH-8 (2D/3D separation preserved) |

---

### AR-07 Amendment: Ghost Mode Mechanism Correction (ACR-002)

| Field | Original Understanding | Corrected Understanding |
|-------|----------------------|------------------------|
| **Mechanism** | WebSocket event + socket acknowledgement | HTTP PUT `/api/location/privacy` + HTTP 200 response |
| **Acknowledgement** | Socket.io ack callback | HTTP response body `{ success: true, settings: { ghostMode: true } }` |
| **Backend change needed** | Assumed (add WS ack) | **None** — HTTP response IS the acknowledgement |
| **WS-first invariant** | "WS emit before UI toast" | "HTTP response received before UI toast" (same principle, correct mechanism) |
| **Risk severity** | 🔴 Confirmed (R5) | 🟡 Watch — simpler than assumed (HTTP is req/response by nature) |

The privacy-first principle (ARCH-4) remains intact: server MUST confirm before UI shows ghost state. The mechanism is HTTP, not WebSocket. This is architecturally simpler and requires no backend changes.

---

*End of architecture decisions. Awaiting Human Operator approval.*
