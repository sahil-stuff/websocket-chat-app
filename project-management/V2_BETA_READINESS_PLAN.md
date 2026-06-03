# V2 Beta Readiness Plan

**Date:** 2026-06-03 (Updated post LS2-183/184)  
**Assessor:** Master Agent  
**Status:** Alpha PASSED → Planning Beta gate  
**Branch:** `feature/location_services`

---

## Current State (Post-Alpha, Post-Privacy Fix)

| Metric | Value |
|--------|-------|
| Platform capabilities complete | 15/16 (94%) — Geofence integration missing |
| Test suites passing | 25/33 (273 tests pass, 82 fail in unrelated voice/WebRTC/AR suites) |
| Backend service tests passing | 21/23 (2 pre-existing failures in getEvents/getFriends) |
| Map-specific tests passing | 11 suites, ~191 tests — all pass |
| Legacy dead code deleted | 12 files removed (TD-04 through TD-08 + active legacy resolved) |
| Console.log in map hooks | 0 (TD-09 resolved for canonical 4 hooks) |
| useMemo bug | Fixed (TD-01 resolved) |
| Ghost mode HTTP-ack | Fixed (TD-17 resolved) |
| Haversine consolidation | Done (TD-02 resolved — LS2-041) |
| Geolocation hook | Done (TD-03 resolved — LS2-042) |
| ESLint no-console | Done (LS2-043) |
| LeafletMapModal migrated | Yes — imports v2/MapModal (TD-11 resolved) |
| LeafletMapContainer consumers | Deleted (TD-10 resolved — pages removed/migrated) |
| Lighthouse (last measured) | 55 (pre-code-split) → estimated 70-75 (post LS2-012) |
| ORS routing (all 3 profiles) | Working (LS2-199 done) |
| Forward geocoding | Working (LS2-198 done) |
| Navigation discoverability | 1-click (LS2-197 done) |
| **Server-side dating blur** | **DONE (LS2-183 — stable hash blur, ~1km)** |
| **Incognito profile filter** | **DONE (LS2-184 — query-level exclusion)** |

---

## 1. Remaining Platform Capabilities (V2 only)

These are infrastructure/data capabilities that V3 cannot exist without.

| # | Capability | User Impact | Risk | Effort | Story | Rationale |
|---|-----------|-------------|------|--------|-------|-----------|
| 1 | **WS polling fallback** | HIGH — map goes stale on permanent WS disconnect | HIGH — silent data loss | M (6h) | LS2-131 | Users in flaky networks (mobile, trains) lose all real-time updates with no recovery mechanism. Backend API exists. |
| 2 | **ORS distance in DetailPanel** | HIGH — every marker click shows inaccurate crow-flies distance | LOW — Haversine works, just inaccurate | M (4h) | LS2-161 | "1.2km away" is actually 2.1km by road. Competitors show real travel time. Backend ready. |
| 3 | **Geofence layer integration** | MEDIUM — niche feature, not primary flow | LOW — backend exists, editor exists | M (1-2d) | New | GeofenceEditor.jsx existed but was deleted with legacy cleanup. Needs V2 equivalent. |
| 4 | **Server search fallback** | MEDIUM — limited discovery in sparse areas | LOW — graceful degradation | M (6h) | LS2-160 | When viewport has <5 markers, user types query and gets nothing. Falling back to server would return results. |
| 5 | **Route max stops 8→10 + polyline color** | LOW — spec compliance | NONE | S (1h) | LS2-193 | Constant change + style fix. Spec says 10 stops and violet polyline. |

---

## 2. Remaining Technical Debt

Items that increase maintenance burden, risk regressions, or violate engineering standards.

| # | Debt | Severity | Risk | Effort | Status |
|---|------|----------|------|--------|--------|
| 1 | ~~TD-02: Haversine duplicated~~ | ~~Medium~~ | — | — | **RESOLVED (LS2-041)** |
| 2 | ~~TD-03: navigator.geolocation duplicated~~ | ~~Medium~~ | — | — | **RESOLVED (LS2-042)** |
| 3 | **TD-09: console.log in non-map hooks (210 instances)** | Medium | LOW — noise in production console | S (1h) | Partial (map hooks clean) |
| 4 | **TD-14: Unused MapTiler API key in env** | Low | LOW — dead config | XS (5min) | Open |
| 5 | **TD-15: Dual backend (src/ and location-service-3d/)** | Medium | MEDIUM — confusion about source of truth | L (deferred) | Mitigated by AR-06 doc |
| 6 | **Pre-existing test failures (82 in 8 suites)** | High | MEDIUM — masks new regressions | L (not LS2 scope) | Baselined |

---

## 3. Remaining Production-Readiness Gaps

These are quality gates required before real users interact with the system under load.

| # | Gap | Impact | Risk | Effort | Story |
|---|-----|--------|------|--------|-------|
| 1 | **Lighthouse ≥ 90 not achieved** | HIGH — poor FCP/LCP on mobile networks | HIGH — users abandon before map loads | M (8h) | LS2-121 |
| 2 | **E2E test coverage: NONE** | HIGH — no automated regression detection for user flows | HIGH — shipping broken releases | L (3-5d) | LS2-140–145 |
| 3 | **Cross-browser testing not done** | MEDIUM — unknown failures on Safari/Firefox | MEDIUM — could lose % of users | M (4h) | LS2-173 |
| 4 | **Accessibility: keyboard + focus management** | MEDIUM — excludes users with motor impairments | MEDIUM — compliance/legal | M (6h) | LS2-194 |
| 5 | **Mobile gestures: touch targets + long-press** | MEDIUM — usability on mobile | LOW — functional but suboptimal | M (6h) | LS2-100/101 |
| 6 | ~~Privacy: server-side dating blur~~ | — | — | — | **RESOLVED (LS2-183)** |
| 7 | ~~Privacy: incognito filter missing~~ | — | — | — | **RESOLVED (LS2-184)** |
| 8 | **Structured error logging for map** | LOW — hard to debug production issues | LOW — toast errors work | M (4h) | LS2-052 |
| 9 | **Lighthouse CI step** | MEDIUM — no automated regression guard | MEDIUM — perf can silently degrade | M (4h) | LS2-050 |

---

## 4. Beta Blockers (Must-Have Before Beta)

Based on standard Beta criteria: core flows work, no data loss, no privacy violations, automated regression coverage.

| # | Blocker | Category | Effort | Story | Status |
|---|---------|----------|--------|-------|--------|
| ~~1~~ | ~~Server-side dating blur~~ | ~~Privacy~~ | — | ~~LS2-183~~ | **DONE** |
| ~~2~~ | ~~Incognito filter~~ | ~~Privacy~~ | — | ~~LS2-184~~ | **DONE** |
| 3 | **WS polling fallback** | Reliability | M (6h) | LS2-131 | OPEN |
| 4 | **Lighthouse ≥ 80** (relaxed from 90) | Performance | M (8h) | LS2-121 | OPEN |
| 5 | **E2E: Map load + markers** | Quality | M (4h) | LS2-140 | OPEN |
| 6 | **E2E: Navigation flow** | Quality | S (3h) | LS2-144 | OPEN |
| 7 | **Cross-browser smoke test** | Quality | M (4h) | LS2-173 | OPEN |

**Resolved: 2/7 blockers (privacy)**  
**Remaining: 5 blockers, ~25 hours (3 working days)**

---

## 5. Priority Matrix (Ranked)

Combining all remaining items, ranked by `(User Impact × Risk) / Effort`:

| Rank | Item | Score | Category | Effort | Story |
|------|------|-------|----------|--------|-------|
| **1** | **WS polling fallback** | **HIGH** | Reliability | M (6h) | LS2-131 |
| **2** | E2E: Map load + navigation | HIGH | Quality | M (7h) | LS2-140+144 |
| **3** | Lighthouse optimization | HIGH | Performance | M (8h) | LS2-121 |
| **4** | Cross-browser smoke | MEDIUM | Quality | M (4h) | LS2-173 |
| **5** | ORS distance in DetailPanel | MEDIUM | Capability | M (4h) | LS2-161 |
| **6** | Accessibility (keyboard/focus) | MEDIUM | Compliance | M (6h) | LS2-194 |
| **7** | Mobile touch targets | MEDIUM | Usability | M (6h) | LS2-100/101 |
| **8** | Route max stops + polyline | LOW | Spec compliance | S (1h) | LS2-193 |
| **9** | Server search fallback | LOW | Capability | M (6h) | LS2-160 |
| **10** | Geofence layer | LOW | Capability | M (1-2d) | New |
| **11** | Lighthouse CI step | LOW | Observability | M (4h) | LS2-050 |
| **12** | Structured error logging | LOW | Observability | M (4h) | LS2-052 |

---

## 6. Recommended Next Task

### LS2-131: WebSocket Polling Fallback

**Why this is #1:**

| Factor | Assessment |
|--------|-----------|
| **User impact** | When a WebSocket connection permanently fails (network transition, server restart, mobile sleep), the map silently goes stale. Friends show at old positions. No indicator tells the user data is outdated. No recovery mechanism exists. |
| **Risk** | HIGH — silent data loss. Users make decisions (meeting a friend, navigating to a business) based on stale positions they believe are real-time. On mobile networks, WS disconnects are common. |
| **Effort** | Medium (6 hours). `useRealTimeUpdates` already has reconnect logic with exponential backoff. After max reconnect attempts (currently 5), the hook should switch to polling `GET /api/map/data` every 30s. Backend API already supports this endpoint. |
| **Dependencies** | None. Pure frontend change in `useRealTimeUpdates.js`. No backend modification. |
| **V2 boundary** | Pure platform/data concern — WebSocket connection management is V2 responsibility per `V2_V3_BOUNDARY.md`. |
| **Blocking** | Blocks Beta. Cannot release to external users where the map silently loses real-time capability with no fallback or indicator. |

**Implementation approach (do not implement):**

1. In `client/src/hooks/useRealTimeUpdates.js`:
   - After max reconnect attempts exceeded, set `pollingMode: true`
   - Start interval: `GET /api/map/data` with current viewport params every 30s
   - Show polling mode indicator in UI (pass state to parent)
   - If WS reconnects successfully, stop polling, clear indicator
2. In `AdvancedMapV2.jsx`:
   - Consume `pollingMode` / `isStale` state from hook
   - Render a subtle "Limited connectivity" banner when in polling mode
3. Tests:
   - After 5 reconnect failures → polling activates (interval set)
   - Polling calls API with correct params
   - WS reconnect → polling stops
   - Indicator state matches connection mode

**Estimated effort: 6 hours.**

---

## 7. Beta Timeline Estimate (Updated)

| Day | Work | Stories | Status |
|-----|------|---------|--------|
| ~~Day 1~~ | ~~Privacy fixes~~ | ~~LS2-183, LS2-184~~ | **DONE** |
| Day 1 | WS polling fallback | LS2-131 | Next |
| Day 2 | E2E test setup + map load test | LS2-140 | Pending |
| Day 3 | E2E navigation flow + cross-browser | LS2-144, LS2-173 | Pending |
| Days 4-5 | Lighthouse optimization | LS2-121 | Pending |
| Day 6 | Buffer / bug sweep | LS2-174 | Pending |

**Estimated Beta gate: 6 working days from now**  
**(Reduced from 10 days — privacy blockers already resolved)**

---

## 8. Items Explicitly EXCLUDED (V3 / Not Beta)

| Item | Reason excluded |
|------|-----------------|
| UI redesign / visual polish | V3 experience layer |
| Turn-by-turn navigation guidance | V3 experience layer |
| Map style customization | V3 personalization |
| Category hub redesign | V3 UX |
| Bottom sheet animations | V3 micro-interactions |
| Onboarding / first-run | V3 discovery |
| Recent searches (localStorage) | Nice-to-have, not blocking |
| Offline tile caching | L effort, not MVP |
| Reverse geocode on tap | P2, not blocking |
| 3D graduation | Separate phase (M5) |
| Geofence layer | Not primary flow, not blocking Beta |
| ORS distance in detail panel | Enhancement, not blocker |
| Accessibility audit | Important but not Beta-blocking (GA gate) |
| Mobile touch targets | Functional at 30px, ergonomics fix for GA |

---

## 9. Summary

| | |
|-|--|
| **Alpha** | PASSED (2026-06-03) |
| **Privacy blockers** | RESOLVED (LS2-183 + LS2-184, 2026-06-03) |
| **Remaining Beta blockers** | 5 items, ~25 hours |
| **Highest-value next task** | LS2-131 (WS polling fallback) — 6h, fixes silent data loss on disconnect |
| **Estimated Beta date** | 6 working days from now |
| **GA blockers** | Lighthouse ≥90, full E2E suite, accessibility audit, mobile touch targets, 14-day stability |

---

## 10. Changelog

| Date | Change |
|------|--------|
| 2026-06-03 (initial) | Plan created. 7 Beta blockers identified (~32h). Recommended LS2-183. |
| 2026-06-03 (update) | LS2-183 + LS2-184 RESOLVED. Privacy blockers eliminated. Remaining: 5 blockers (~25h). Timeline reduced to 6 days. Next: LS2-131. TD-02 and TD-03 also resolved. |
