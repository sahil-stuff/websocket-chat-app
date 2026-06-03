# LS2-140: E2E Test — Map Load and Marker Display

**Story**: LS2-140  
**Epic**: EPIC-TEST (Testing & Quality)  
**Date**: 2026-06-03  
**Status**: COMPLETE — All 11 tests passing  
**Branch**: `feature/location_services`

---

## Objective

Create the foundational Cypress E2E test suite for Location Services V2, verifying the core map loading experience works end-to-end across desktop and mobile viewports.

---

## Infrastructure Created

| File | Purpose | Lines |
|------|---------|-------|
| `client/cypress.config.js` | Cypress configuration (baseUrl, timeouts, viewport) | 16 |
| `client/cypress/support/e2e.js` | Custom commands: mockAuth, mockGeolocation, mockMapAPI, mockSocketIO | 100 |
| `client/cypress/e2e/map-load.cy.js` | Test spec: 11 tests across 2 viewports | 145 |

### Custom Commands

| Command | Purpose |
|---------|---------|
| `cy.mockAuth()` | Sets localStorage `user` + `token` to bypass ProtectedRoute |
| `cy.mockGeolocation(lat, lng)` | Stubs `navigator.geolocation` with fixed position |
| `cy.mockMapAPI()` | Intercepts `GET /api/map/data` with mock markers (friends, events, businesses, groups) |
| `cy.mockSocketIO()` | Intercepts socket.io polling requests |

### API Intercepts (per-test)

| Endpoint | Response |
|----------|----------|
| `GET /api/map/data*` | 2 friends, 1 event, 1 business, 1 group (aliased `@mapData`) |
| `GET /api/location/privacy*` | `{ ghostMode: false }` |
| `GET /api/users/online*` | Empty array |
| `GET,POST /socket.io/*` | Empty 200 |

---

## Test Results

```
Map Load and Marker Display
  Desktop Viewport (1280x720)
    ✓ renders the map container (4355ms)
    ✓ displays markers after data loads (3574ms)
    ✓ renders the search bar (2397ms)
    ✓ renders layer/floating controls (3134ms)
    ✓ renders the category hub (2716ms)
    ✓ has no critical console errors (4343ms)
  Mobile Viewport (375x667)
    ✓ renders the map container at mobile size (2751ms)
    ✓ displays markers on mobile (2571ms)
    ✓ renders the search bar on mobile (3210ms)
    ✓ renders controls on mobile (1871ms)
    ✓ has no critical console errors on mobile (2820ms)

11 passing (34s)
```

### Test Coverage Matrix

| Requirement | Desktop | Mobile | Selector |
|-------------|---------|--------|----------|
| Map container renders | ✅ | ✅ | `.leaflet-container` |
| Markers display | ✅ | ✅ | `.leaflet-marker-icon, .leaflet-marker-pane *` |
| Search bar accessible | ✅ | ✅ | `.v2-floating-search` |
| Layer controls visible | ✅ | ✅ | `.v2-floating-controls-wrap`, `.v2-floating-control-btn` |
| Category hub present | ✅ | — | `.v2-category-hub, .v2-category-pill-bar` |
| No critical console errors | ✅ | ✅ | Stubbed `console.error` with filters |

### Console Error Filters

Non-critical errors excluded from assertion:
- Socket/WebSocket connection failures (expected in test env)
- Favicon 404s
- ResizeObserver loop warnings
- `net::ERR_*` network errors (intercepted APIs only)

---

## Environment Configuration

| Setting | Value |
|---------|-------|
| Cypress version | 12.17.4 |
| Browser | Chrome 148 (headless) |
| Base URL | `http://localhost:5173` |
| Default timeout | 10,000 ms |
| Video recording | Disabled (speed) |
| Screenshots | On failure only |

### Critical Environment Note

**`ELECTRON_RUN_AS_NODE` must be unset** before running Cypress. If this variable is set (common in VS Code terminal sessions), Cypress will fail with cryptic errors because the Electron binary runs as plain Node.js instead of as an Electron app.

```bash
unset ELECTRON_RUN_AS_NODE
npx cypress run --browser chrome --headless
```

### Version Compatibility

| Version | Status | Issue |
|---------|--------|-------|
| Cypress 15.x | Incompatible | `--no-sandbox` flag injection fails with `ELECTRON_RUN_AS_NODE` |
| Cypress 13.x | Incompatible | V8 bytecode cache mismatch with system Node |
| **Cypress 12.17.4** | **Works** | Stable with Chrome headless after env fix |

---

## Acceptance Criteria

| # | Criterion | Status |
|---|-----------|--------|
| 1 | Map container renders (Leaflet) | ✅ PASS |
| 2 | Markers display for multiple service types | ✅ PASS |
| 3 | Search bar is accessible | ✅ PASS |
| 4 | Layer controls are accessible | ✅ PASS |
| 5 | No critical console errors | ✅ PASS |
| 6 | Desktop viewport tested (1280×720) | ✅ PASS |
| 7 | Mobile viewport tested (375×667) | ✅ PASS |
| 8 | Tests run headless in CI-compatible mode | ✅ PASS |
| 9 | All 11 tests pass | ✅ PASS |
| 10 | backlog.json updated | ✅ DONE |
| 11 | MASTER_TRACKER.md updated | ✅ DONE |

---

## Technical Debt Addressed

| ID | Description | Before | After |
|----|-------------|--------|-------|
| TD-16 | Zero test files for map components or hooks | 0 E2E tests | 11 E2E tests (foundational) |

---

## Recommendations for Next Steps

1. **LS2-144 (Cross-browser testing)**: Extend this suite to Firefox and Safari/WebKit
2. **CI Integration**: Add `cypress run` step to GitHub Actions workflow (requires `unset ELECTRON_RUN_AS_NODE`)
3. **Postinstall Script**: Consider adding a postinstall check/warning if `ELECTRON_RUN_AS_NODE` is detected
4. **Interaction Tests**: Build on this foundation with click/interaction tests (marker click → detail panel, search → fly-to, layer toggle)

---

## Run Command

```bash
cd client
unset ELECTRON_RUN_AS_NODE
npx cypress run --browser chrome --headless --spec cypress/e2e/map-load.cy.js
```
