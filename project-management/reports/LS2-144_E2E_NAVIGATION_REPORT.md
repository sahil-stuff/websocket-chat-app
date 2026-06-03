# LS2-144: E2E Test — Navigation Flow Verification

**Story**: LS2-144  
**Epic**: EPIC-TEST (Testing & Quality)  
**Date**: 2026-06-03  
**Status**: COMPLETE — All 12 tests passing  
**Branch**: `feature/location_services`

---

## Objective

Create end-to-end navigation flow verification for Location Services V2, testing that users can successfully navigate from search results, geocoded addresses, and map markers to generate visible routes with distance/ETA information.

---

## Test File Created

| File | Purpose | Lines |
|------|---------|-------|
| `client/cypress/e2e/map-navigation.cy.js` | Navigation E2E spec: 12 tests across 2 viewports | ~280 |

---

## Navigation Flows Tested

| # | Flow | Trigger | Verification |
|---|------|---------|-------------|
| 1 | Search Address → Navigate | Type address → click 🧭 geocode nav button | Route API called, km + min visible, polyline rendered |
| 2 | Search Place → Fly-to | Type place → click geocode result | Map centers on place, dropdown closes |
| 3 | Friend → Navigate | Click friend marker → bottom sheet → "Route" button | Route API called, km + min visible |
| 4 | Event → Navigate | Search "Tech Meetup" → select → "Navigate" button | Route API called, km + min visible |
| 5 | Business → Navigate | Search "Coffee House" → select → "Navigate" button | Route API called, km + min visible |
| 6 | Travel Mode Switch | Navigate → click Walk/Cycle/Drive buttons | Route API re-called per mode, aria-pressed updated |

---

## Test Results

```
Navigation Flow Verification
  Desktop Viewport (1280x720)
    ✓ Search Address → Navigate: route generated with ETA and distance (7578ms)
    ✓ Search Place → Navigate: geocode result triggers fly-to (4604ms)
    ✓ Friend Marker → Navigate: route visible with distance and ETA (4654ms)
    ✓ Event Marker → Navigate: route generated (4180ms)
    ✓ Business Marker → Navigate: route generated (4792ms)
    ✓ Travel mode switch updates route (8173ms)
    ✓ has no console errors during navigation (5299ms)
    ✓ has no uncaught exceptions during navigation (8630ms)
  Mobile Viewport (375x667)
    ✓ Search Address → Navigate on mobile (6615ms)
    ✓ Friend Marker → Navigate on mobile (4095ms)
    ✓ Travel mode selector works on mobile (4397ms)
    ✓ has no console errors on mobile navigation (3882ms)

12 passing (1m 7s)
```

---

## API Intercepts

| Endpoint | Alias | Mock Response |
|----------|-------|---------------|
| `GET /api/map/route?from=X&to=Y&profile=Z` | `@routeApi` | GeoJSON LineString (4 coords), distance: 2450m, duration: 1800s |
| `GET /api/location/search?q=*` | `@geocodeApi` | 2 places: "Connaught Place" + "India Gate" with lat/lng |
| `GET /api/map/data*` | `@mapData` | 2 friends, 1 event, 1 business, 1 group (from LS2-140 infra) |

---

## Geolocation Strategy

The `handleNavigate` function in `AdvancedMapV2.jsx` requires `userLocation` to create a 2-waypoint route (user → destination). Without it, only a single waypoint is set and no route API call is made.

**Solution**: Stub `navigator.geolocation` via `cy.visit({ onBeforeLoad })` to ensure the geolocation callback fires synchronously before React renders:

```javascript
cy.visit('/map', {
  onBeforeLoad(win) {
    cy.stub(win.navigator.geolocation, 'getCurrentPosition').callsFake((success) => {
      success({ coords: { latitude: 28.6139, longitude: 77.209, accuracy: 10 }, timestamp: Date.now() });
    });
  },
});
```

This ensures `useGeolocation` → `geoPosition` → `setUserLocation` fires immediately, making `handleNavigate` produce a valid 2-waypoint route.

---

## Assertions Per Flow

| Assertion | Selector / Method | Purpose |
|-----------|-------------------|---------|
| Route API called | `cy.wait('@routeApi')` | Confirms navigation triggered backend route request |
| Distance visible | `cy.contains('km')` | Confirms RouteOverlay renders distance |
| ETA visible | `cy.contains('min')` | Confirms RouteOverlay renders estimated time |
| Polyline on map | `.leaflet-overlay-pane svg path` | Confirms Leaflet polyline layer rendered |
| Travel mode buttons | `[aria-label="Walk/Cycle/Drive"]` | Confirms travel mode selector is present |
| Mode active state | `[aria-pressed="true"]` | Confirms correct mode is selected |
| No console errors | Stubbed `console.error` filter | Excludes socket/favicon/ResizeObserver/network |
| No uncaught exceptions | `cy.on('uncaught:exception')` | Excludes socket/network errors |

---

## Console Error Filters

Non-critical errors excluded from assertion (same as LS2-140):
- Socket/WebSocket connection failures
- Favicon 404s
- ResizeObserver loop warnings
- `net::ERR_*` network errors
- AbortError (route cancellation on mode switch)
- ECONNREFUSED (backend not running)

---

## Environment Configuration

| Setting | Value |
|---------|-------|
| Cypress version | 12.17.4 |
| Browser | Chrome 148 (headless) |
| Base URL | `http://localhost:5173` |
| Default timeout | 10,000 ms |
| Video recording | Disabled |
| Screenshots | On failure only |
| Force clicks | Enabled (marker overlaps in headless render) |

---

## Key Technical Decisions

| Decision | Rationale |
|----------|-----------|
| `{force: true}` on all clicks | Leaflet markers overlap in headless Chrome at test viewport — elements are functionally accessible but Cypress visibility check fails due to z-index overlap |
| `onBeforeLoad` geolocation stub | Must fire before React's first render to populate `userLocation` state synchronously |
| `navigator.permissions.query` stub | Prevents async permission check from throwing in test env |
| Route API mock returns GeoJSON | Matches real ORS/OSRM response shape after `routeUtils.js` fix (LS2-196) |

---

## Beta Gate Impact

| Gate | Before | After |
|------|--------|-------|
| Golden-path E2E: map loads with markers (LS2-140) | ✅ PASS | ✅ PASS |
| **Golden-path E2E: search → navigate (LS2-144)** | ❌ PENDING | **✅ PASS** |
| Works in Chrome + Firefox + Safari (LS2-173) | ❌ PENDING | ❌ PENDING |

**Beta gate score: 7/9** (was 6/9). Only LS2-173 (cross-browser) remains.

---

## Run Command

```bash
cd client
unset ELECTRON_RUN_AS_NODE
npx cypress run --browser chrome --headless --spec cypress/e2e/map-navigation.cy.js
```

---

## Combined E2E Suite

```bash
cd client
unset ELECTRON_RUN_AS_NODE
npx cypress run --browser chrome --headless
```

Total: **23 tests** (11 map-load + 12 navigation), all passing.
