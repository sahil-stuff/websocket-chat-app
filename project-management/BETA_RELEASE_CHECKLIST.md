# Beta Release Checklist

**Date:** 2026-06-03  
**Assessors:** Release Manager, QA Lead, Master Agent  
**Branch:** `feature/location_services`  
**Status:** 4/7 Beta blockers resolved → 4 remaining  
**Target:** Beta-ready in 4 working days

---

## Executive Summary

| Metric | Value |
|--------|-------|
| Total Beta blockers identified | 7 |
| **Resolved** | **3** (LS2-183, LS2-184, LS2-131) |
| **Remaining** | **4** |
| Remaining effort | ~19 hours (3-4 working days) |
| Blockers requiring implementation | 3 (LS2-121, LS2-140, LS2-144) |
| Blockers requiring verification only | 1 (LS2-173) |
| Tests passing | 287 (26 suites) |
| Build status | Clean (23.43s) |
| Lint status | 0 errors |

---

## Resolved Blockers

| # | Story | Title | Category | Resolved |
|---|-------|-------|----------|----------|
| 1 | LS2-183 | Server-side dating location blur | Privacy | 2026-06-03 |
| 2 | LS2-184 | Incognito profile filtering | Privacy | 2026-06-03 |
| 3 | LS2-131 | WebSocket polling fallback | Reliability | 2026-06-03 |

---

## Remaining Blockers

### Blocker 1: Lighthouse Performance ≥ 80

| Field | Value |
|-------|-------|
| **Story** | LS2-121 |
| **Category** | Performance |
| **Blocking severity** | HIGH — users on mobile/3G abandon before map loads |
| **Type** | Implementation |
| **Estimated effort** | 8 hours |
| **Owner** | Performance Agent |
| **Dependencies** | LS2-120 (performance audit) — can be combined |
| **Current state** | LS2-200 done: Lighthouse **72** (/location), **74** (/map). +16/+18 from baseline 56. FCP 3.8s (was 9.6s). Three-vendor removed from modulepreload. Remaining: LS2-201 (break AR→Three.js static import chain) needed to reach ≥76. |

**Acceptance Criteria:**

1. Lighthouse Performance score ≥ 80 on 3 consecutive runs (production build, mobile emulation)
2. First Contentful Paint (FCP) < 2.0s on simulated 3G
3. Largest Contentful Paint (LCP) < 3.0s on simulated 3G
4. Cumulative Layout Shift (CLS) < 0.1
5. No render-blocking CSS in critical path
6. Map page loads independently (no unused JS from other routes)

**Likely implementation work:**

- Run Lighthouse to get actual post-code-split score (may already be ≥80)
- CSS critical path extraction (defer non-critical styles)
- Preload key assets (map-vendor chunk, CARTO tile endpoint)
- Image optimization (if any hero images exist)
- Font loading optimization (Inter → font-display: swap)
- Tree-shake unused Leaflet plugins if present

**Risk assessment:** If actual score is already 75-79 post LS2-012, effort may be as low as 2-3 hours. If still at 55, full 8 hours needed. **First step is measurement.**

---

### Blocker 2: E2E Test — Map Load + Markers

| Field | Value |
|-------|-------|
| **Story** | LS2-140 |
| **Category** | Quality |
| **Blocking severity** | HIGH — no automated golden-path regression detection |
| **Type** | Implementation |
| **Estimated effort** | 4 hours |
| **Owner** | QA Agent |
| **Dependencies** | None — Cypress already installed, e2e directory exists |
| **Current state** | Zero map E2E tests. Cypress infrastructure exists (voice-channels.cy.js present). |

**Acceptance Criteria:**

1. `cypress.config.js` configured for map page (baseUrl, viewport, geolocation mock)
2. E2E test navigates to `/map` route
3. Asserts map container renders within 2 seconds
4. Asserts at least 1 marker visible (any service type)
5. Asserts user location marker visible (or graceful "location denied" handling)
6. Test passes in CI (headless Chrome)
7. Test is deterministic (mocked API responses if needed)

**Implementation approach:**

- Create `cypress/e2e/map-load.cy.js`
- Mock geolocation via `cy.window()` override
- Mock `/api/map/data` response via `cy.intercept()` for determinism
- Assert `.leaflet-container` exists
- Assert `.leaflet-marker-icon` count > 0
- Assert timing via `cy.clock()` or performance marks

---

### Blocker 3: E2E Test — Navigation Flow

| Field | Value |
|-------|-------|
| **Story** | LS2-144 |
| **Category** | Quality |
| **Blocking severity** | HIGH — primary user flow has no automated coverage |
| **Type** | Implementation |
| **Estimated effort** | 3 hours |
| **Owner** | QA Agent |
| **Dependencies** | LS2-140 (shares Cypress config and mocking patterns) |
| **Current state** | Zero navigation E2E tests. |

**Acceptance Criteria:**

1. E2E test types in search bar and sees dropdown results
2. Asserts geocode results appear (mocked Nominatim response)
3. Clicks navigate button on a result
4. Asserts route polyline renders on map (`.leaflet-overlay-pane path` exists)
5. Asserts route info bar visible (distance + time)
6. Asserts travel mode selector visible
7. Test passes in CI (headless Chrome)

**Implementation approach:**

- Create `cypress/e2e/map-navigation.cy.js`
- Intercept `/api/location/search` and `/api/map/route` with fixture data
- Type search query, wait for debounce, assert dropdown
- Click navigate shortcut button
- Assert polyline SVG element exists
- Assert route overlay bar visible with distance text

---

### Blocker 4: Cross-Browser Smoke Test

| Field | Value |
|-------|-------|
| **Story** | LS2-173 |
| **Category** | Quality |
| **Blocking severity** | MEDIUM — unknown failures on Safari/Firefox could affect % of users |
| **Type** | Verification (primarily manual) |
| **Estimated effort** | 4 hours |
| **Owner** | QA Agent |
| **Dependencies** | LS2-140 (E2E tests must exist to run cross-browser) |
| **Current state** | Never tested outside Chrome. |

**Acceptance Criteria:**

1. Map page loads in Chrome latest — markers visible, no console errors
2. Map page loads in Firefox latest — markers visible, no console errors
3. Map page loads in Safari latest — markers visible, no console errors
4. Route renders correctly in all 3 browsers
5. Search + geocoding works in all 3 browsers
6. No layout/rendering differences affecting usability
7. Document any browser-specific issues found (with workarounds)

**Implementation approach:**

- Run E2E suite (LS2-140 + LS2-144) in Cypress with `--browser firefox`
- Safari: manual verification or use Playwright (Webkit) for automated check
- Document pass/fail per browser in a verification report
- Any failures found → create P1 bug tickets (don't block Beta unless P0)

---

## Priority Order (Recommended Sequence)

| Order | Story | Task | Effort | Rationale |
|-------|-------|------|--------|-----------|
| **1** | LS2-121 | Lighthouse measurement + optimization | 2-8h | Must measure first — may already pass. Unblocks confidence in ship decision. |
| **2** | LS2-140 | E2E: Map load + markers | 4h | Creates Cypress infrastructure that LS2-144 and LS2-173 depend on. |
| **3** | LS2-144 | E2E: Navigation flow | 3h | Uses patterns established in LS2-140. |
| **4** | LS2-173 | Cross-browser smoke | 4h | Runs E2E suite from LS2-140+144 in Firefox/Safari. |

---

## Recommended Next Task

### LS2-121: Lighthouse Performance ≥ 80

**Why this is #1:**

| Factor | Assessment |
|--------|-----------|
| **Uncertainty** | We have not measured Lighthouse since LS2-012 (code-split). Estimated 70-75 but unconfirmed. Measuring first may reveal we're already at or near 80 — potentially a 30-minute verification task rather than 8 hours of optimization. |
| **Risk reduction** | If measurement shows 65, we know 8 hours of work is needed and can plan accordingly. If it shows 78, a small CSS tweak closes the gap. **Measuring eliminates the largest uncertainty in our timeline.** |
| **Independence** | No dependency on other blockers. Pure frontend build/config work. |
| **V2 boundary** | Performance optimization is V2 platform responsibility. |
| **Beta criteria** | External users on mobile networks will abandon a slow-loading map. This is the single metric most correlated with user retention. |

**Recommended approach:**

1. Run Lighthouse on production build (`npx vite build && npx lighthouse http://localhost:4173/map --preset=desktop --output=json`)
2. If score ≥ 80: document, mark done, move to LS2-140
3. If score < 80: identify top 3 opportunities from Lighthouse report, implement fixes, re-run until ≥ 80

---

## Timeline to Beta

| Day | Work | Stories | Hours |
|-----|------|---------|-------|
| **Day 1** | Lighthouse measurement + fixes | LS2-121 | 2-8h |
| **Day 2** | E2E infrastructure + map load test | LS2-140 | 4h |
| **Day 3** | E2E navigation + cross-browser | LS2-144, LS2-173 | 7h |
| **Day 4** | Buffer / bug sweep / re-verification | — | 4h |

**Earliest Beta-ready: 3 working days** (if Lighthouse already passes)  
**Worst-case Beta-ready: 4 working days** (if Lighthouse needs optimization)

---

## Beta Entry Criteria (Gate Definition)

All must be TRUE before Beta label is applied:

| # | Criterion | Verification Method |
|---|-----------|-------------------|
| 1 | No privacy violations in API responses | LS2-183/184 tests pass (6 tests) |
| 2 | No silent data loss on WS disconnect | LS2-131 tests pass (14 tests) + polling banner visible |
| 3 | Lighthouse Performance ≥ 80 | 3 consecutive runs, production build, mobile emulation |
| 4 | Golden-path E2E: map loads with markers | Cypress `map-load.cy.js` passes |
| 5 | Golden-path E2E: search → navigate | Cypress `map-navigation.cy.js` passes |
| 6 | Works in Chrome + Firefox + Safari | E2E passes in Chrome/Firefox; manual pass in Safari |
| 7 | Zero P0 bugs | Bug sweep confirms no critical issues |
| 8 | Build passes with 0 errors | `npx vite build` clean |
| 9 | All map unit tests pass | 47 hook + 21 backend + pipeline tests = ~200+ pass |

---

## Items Explicitly NOT Blocking Beta

| Item | Reason | Gate |
|------|--------|------|
| Lighthouse ≥ 90 | Target relaxed to 80 for Beta; 90 is GA gate | GA |
| Full E2E suite (6 tests) | Only golden-path (2 tests) required for Beta | GA |
| Accessibility audit | Important but not Beta-blocking | GA |
| Mobile touch targets (44px) | Functional at 30px | GA |
| ORS distance in detail panel | Enhancement, Haversine functional | GA |
| Server search fallback | Graceful degradation exists | GA |
| Geofence layer | Niche feature | V3 |
| Pre-existing test failures (82) | Baselined, not LS2 scope | Deferred |

---

## Risk Register (Beta-Specific)

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| Lighthouse already at 55 despite code-split | LOW (split was 86% JS reduction) | HIGH — 8h work needed | Measure first. Most likely 70-75 range. |
| Cypress setup takes longer than expected | LOW (infrastructure exists) | MEDIUM — delays E2E by 1 day | Use existing voice-channels.cy.js as template |
| Safari has Leaflet rendering bug | MEDIUM (Safari CSS differences) | LOW — document as known issue | Don't block Beta for Safari-specific cosmetic issues |
| Cross-browser fails on WebSocket/polling | LOW (standard APIs) | MEDIUM — would block release | Socket.IO polyfills handle browser differences |

---

## Sign-off Requirements

| Role | Approves | Condition |
|------|----------|-----------|
| QA Lead | Test coverage | E2E passes in 3 browsers |
| Release Manager | Ship readiness | All 9 gate criteria TRUE |
| Product Owner | User experience | Manual walkthrough of 6 navigation flows |
| Master Agent | Technical quality | Build + lint + unit tests clean |

---

## Summary

| | |
|-|--|
| **Blockers resolved** | 3/7 (privacy + reliability) |
| **Blockers remaining** | 4 (performance + quality) |
| **Next task** | LS2-121 — Lighthouse measurement (may be 30 min or 8 hours) |
| **Effort remaining** | 13-19 hours |
| **Earliest Beta** | 3 working days |
| **Latest Beta** | 4 working days |
| **Key insight** | Measuring Lighthouse first eliminates the biggest uncertainty in the timeline |
