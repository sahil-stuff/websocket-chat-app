# Architecture Change Requests — Pre-Implementation Batch

**Date**: 2026-06-02  
**Trigger**: Planning Validation Review (final architecture review before execution)  
**Status**: Pending Approval

---

## ACR-001: Add Route-Based Code Splitting (P0)

### Finding

Lighthouse baseline score is **55** (target ≥90). Root cause analysis shows the performance gap is **app-level**, not map-specific:

- Main bundle `index-*.js`: 2,278 KB uncompressed (557 KB gzip)
- Of which **483 KB is unused** on initial page load
- FCP/LCP both at 12.0s under simulated mobile throttling
- The application loads all 80+ page routes in a single bundle

Map-specific optimizations (adaptive radius, marker pipeline, WS viewport filter) will improve rendering efficiency but **cannot close a 35-point Lighthouse gap** caused by downloading 2.2MB of JavaScript for pages the user hasn't navigated to.

### Impact

Without this change, **Goal G3 (Lighthouse ≥90) is mathematically unlikely**. Route-based code splitting is the single highest-ROI performance intervention — estimated savings: 3,600ms (60-70% of main bundle deferred).

### Proposed Change

**New story**: LS2-012 — "Implement route-based code splitting in App.jsx"

| Field | Value |
|-------|-------|
| Priority | P0 |
| Phase | 1 |
| Milestone task | M2-14 |
| Effort | S (1-4 hours) |
| Epic | EPIC-01 (Critical Bug Fixes) |
| Dependencies | None (can run in parallel with other M2 work) |

**Implementation approach**:
1. Wrap page-level route components in `React.lazy()` + `<Suspense>`
2. Preserve existing `manualChunks` config (react-vendor, map-vendor, three-vendor)
3. Each route becomes its own chunk loaded on navigation
4. Loading fallback: minimal spinner matching glassmorphism design

**Acceptance criteria**:
1. Initial JS payload < 400KB gzip (currently 557KB)
2. Map page loads its chunk independently
3. Non-map routes do not load map-vendor chunk
4. Three-vendor only loads when 3D mode is activated
5. `npm run build` succeeds with no errors
6. Lighthouse Performance ≥ 70 (intermediate target — up from 55)
7. No visual regression on page transitions

**Architecture principle alignment**: ARCH-6 (Performance Budget), ARCH-8 (Separation of 2D/3D)

### Files Updated

- `ARCHITECTURE_DECISIONS.md` — New decision PF-09
- `LOCATION_SERVICES_V2_ARCHITECTURE.md` — Section 2 (Frontend) bundle architecture
- `MILESTONE_PLANS.md` — New task M2-14
- `backlog.json` — New story LS2-012
- `MASTER_TRACKER.md` — Decision log entry

---

## ACR-002: Correct Ghost Mode Architecture (HTTP-Ack-First)

### Finding

The planning validation identified that LS2-011 assumes a **WebSocket-first** ghost mode toggle with socket acknowledgement. Investigation of the actual backend reveals:

**Actual implementation** (`src/controllers/locationController.js:522-572`):
- Ghost mode toggle is handled via **HTTP PUT** (`/api/location/privacy`)
- Server responds with HTTP 200 + updated settings JSON
- **No WebSocket event is emitted** on ghost mode toggle
- No socket acknowledgement pattern exists

The "WS-first invariant" documented in MASTER_TRACKER was a **correct requirement** (privacy must be server-confirmed before UI confirms) but the mechanism is **HTTP, not WebSocket**. This is actually simpler and more reliable — HTTP responses are inherently acknowledgements.

### Impact

- LS2-011 acceptance criteria need correction (WS → HTTP terminology)
- The fix is **simpler than originally scoped** — no backend changes needed
- HTTP response IS the acknowledgement; we just need to ensure UI waits for it
- Risk R5 ("Ghost mode race condition") is **less severe** than assessed — HTTP is synchronous request-response

### Proposed Change

**Modify story LS2-011** — Rename from "Fix ghost mode WS-first invariant" to "Fix ghost mode HTTP-ack-first invariant"

| Field | Original | Corrected |
|-------|----------|-----------|
| Title | Fix ghost mode WS-first invariant | Fix ghost mode HTTP-ack-first invariant |
| Description | Ensure ghost mode UI appears AFTER server **WS** acknowledgement | Ensure ghost mode UI appears AFTER **HTTP 200** response from PUT /api/location/privacy |
| Backend dependency | Assumed (WS ack) | **None** — HTTP response already provides ack |

**Corrected acceptance criteria**:
1. HTTP PUT to `/api/location/privacy` sent BEFORE toast/banner appears
2. If HTTP response fails (non-200), UI does NOT confirm ghost mode
3. GhostModeBanner only renders after HTTP 200 with `ghostMode: true`
4. 5s timeout: if no HTTP response, revert ghost state and show error toast
5. Integration test with mocked API delay verifies ordering
6. Loading state shown during HTTP request (spinner on toggle)

**Architecture principle alignment**: ARCH-4 (Privacy-First — server confirms before UI)

### Files Updated

- `ARCHITECTURE_DECISIONS.md` — Amend AR-07 implementation note
- `LOCATION_SERVICES_V2_ARCHITECTURE.md` — Section 9 (Security) ghost mode flow
- `backlog.json` — Update LS2-011 title and acceptance criteria
- `MASTER_TRACKER.md` — Update R5 risk description, decision log entry

---

## ACR-003: Confirm Bounds Parameter is Non-Breaking (No Backend Story Needed)

### Finding

Investigation of `/src/controllers/mapController.js` (lines 16-77) confirms:

**Current parameter handling**:
```javascript
const { lat, lng, radius = 10, layers = '', minCompatibility, minAge, maxAge,
        businessCategories, minRating, eventCategories, onlineOnly, friendsOnly } = req.query;
```

**Key findings**:
1. `bounds` is NOT in the destructuring — it will be silently ignored
2. No validation middleware on `/api/map/data` route
3. Express.js passes unknown query params through without error
4. Only validation: `if (!lat || !lng)` → 400; everything else passes

**Test**: Sending `GET /api/map/data?lat=40.7&lng=-74&bounds=40,-74,41,-73` returns HTTP 200 with normal response.

### Impact

- LS2-070 acceptance criterion "Backend accepts bounds param (additive, non-breaking)" is **confirmed TRUE** — Express ignores it gracefully
- The frontend CAN start sending `bounds` immediately as a forward-compatible hint
- Future backend work to USE `bounds` (replacing `$near` with `$geoWithin`) is a separate, deferred backend story
- **No blocker. No backend dependency for M2.**

### Proposed Change

**Clarify LS2-070 acceptance criterion**: Change from "Backend accepts bounds param" to "Backend does not reject bounds param (verified: Express ignores unknown query params)"

Add a deferred backend story for actually implementing `$geoWithin` based on bounds.

**No architecture changes needed** — the existing architecture already documents bounds as "additive, non-breaking" which is confirmed correct.

### Files Updated

- `backlog.json` — Clarify LS2-070 acceptance criterion wording
- `MASTER_TRACKER.md` — Decision log entry confirming bounds is non-breaking

---

## Summary of All Changes

| Document | ACR-001 | ACR-002 | ACR-003 |
|----------|---------|---------|---------|
| `ARCHITECTURE_DECISIONS.md` | New decision PF-09 | Amend AR-07 note | — |
| `LOCATION_SERVICES_V2_ARCHITECTURE.md` | Bundle architecture update | Ghost mode flow correction | — |
| `MILESTONE_PLANS.md` | New task M2-14 | — | — |
| `backlog.json` | New story LS2-012 | Update LS2-011 | Clarify LS2-070 |
| `MASTER_TRACKER.md` | Decision log | Decision log + R5 update | Decision log |

---

*Awaiting Human Operator approval before applying changes to planning artifacts.*
