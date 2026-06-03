# V2 / V3 Boundary Definition

**Status:** Active  
**Date:** 2026-06-03  
**Authority:** This document governs all future planning for Location Services.

---

## Principle

V2 is the **capability and platform layer**.  
V3 is the **experience and design layer**.

V3 consumes V2. V3 never reimplements what V2 provides.

---

## V2 Responsibilities (Platform)

V2 owns all core map functionality, data pipelines, and backend integrations.

| Domain | Scope |
|--------|-------|
| Map rendering | Leaflet setup, tile loading, canvas/WebGL rendering |
| Marker pipeline | Fetch, normalize, filter, batch, position-smooth, limit |
| Clustering | Cluster algorithm, radius config, zoom thresholds |
| Heatmap | Heat layer rendering, intensity calculation |
| Routing | OSRM + OpenRouteService integration, route calculation, ETA |
| Navigation | Waypoint management, turn-by-turn data, multi-stop |
| Geocoding | Address → coordinates resolution (when implemented) |
| Search | Marker search, filtering logic, query matching |
| Real-time updates | WebSocket location broadcasts, viewport subscriptions |
| Privacy | Ghost mode, location sharing toggle, privacy API |
| Geofences | Geofence CRUD, enter/exit detection, notifications |
| Layers | Layer definitions, toggle state, persistence |
| State management | useMapState, useMapV2Reducer, useMapData, useMapLayers |
| Data hooks | useRealTimeUpdates, useGeolocation, useMarkerSearch |
| API integration | /map/data, /map/route, /location/privacy, /routing/* |
| Performance | Viewport culling, marker limits, debounced fetches, caching |

### V2 Exports to V3

V3 consumes these via hooks and props — never by reimplementing:

```
useMapData(center, viewport, radius, layers) → { markers, loading, error, refetch }
useMapState() → { viewportCenter, dataCenter, mapZoom, ghostMode, distanceRadius }
useMapLayers() → { activeLayers, toggleLayer }
useRealTimeUpdates(...) → { connected, reconnecting, broadcastLocation }
useGeolocation() → { position, getCurrentPosition }
useMarkerSearch(markers, query) → { filteredMarkers }
useMapV2Reducer() → [state, dispatch]
```

---

## V3 Responsibilities (Experience)

V3 owns how users perceive, discover, and interact with location features.

| Domain | Scope |
|--------|-------|
| UX flows | Onboarding, first-run, progressive disclosure, empty states |
| UI components | Visual design, animations, transitions, micro-interactions |
| Discovery | How users find people, places, events nearby |
| Social interactions | Profile previews, friend pings, group meetups, dating proximity |
| Information architecture | Screen hierarchy, navigation model, content prioritization |
| Visual design | Color system, typography, spacing, glassmorphism/material tokens |
| Mobile experience | Bottom sheets, gesture handling, thumb-zone optimization |
| Desktop experience | Sidebar panels, keyboard shortcuts, multi-panel layouts |
| Map chrome | Controls placement, HUD design, search bar styling |
| Detail panels | Marker detail cards, action buttons, contextual menus |
| Category browsing | Category hub design, filter chips, browse experience |
| Notifications UX | How location alerts surface — toasts, badges, banners |
| Accessibility | ARIA, focus management, screen reader support, contrast |
| Personalization | Saved views, favorite places, custom map styles |

### V3 Does NOT Own

- Fetching or normalizing marker data
- Cluster algorithm or radius tuning
- Routing math or API calls
- WebSocket connection management
- Privacy/ghost mode backend logic
- Geofence detection logic
- Tile provider configuration

---

## Shared Services

These sit between V2 and V3 — owned by V2 but shaped by V3 requirements:

| Service | V2 Owns | V3 Influences |
|---------|---------|---------------|
| Marker types/config | `constants.js` SERVICE_TYPES definitions | Emoji, color, gradient, label choices |
| Distance formatting | `distanceUtils.js` | Display format ("2 min walk" vs "150m") |
| Map event system | moveend, click, hover dispatching | Which events trigger which UX responses |
| Toast/notification content | API response messages | Copy, tone, timing |
| Error states | Error detection and retry logic | Error UI, recovery flows |

---

## Migration Strategy

### Phase 1: Stabilize V2 (Current)

Complete remaining V2 platform gaps:

1. Wire `geocodeAddress()` to MapTiler/ORS geocoding API
2. Connect RouteOverlay to OSRM/ORS backend (real road routing)
3. Verify clustering performance at 500+ markers
4. Ensure all 16 layer types render correctly
5. Fix dead Google Maps references (remove or replace)

### Phase 2: Extract V2 Interface

Formalize V2's public API surface:

1. Document hook contracts (params, return types, side effects)
2. Add TypeScript types or JSDoc for all V2 exports
3. Ensure V2 components accept render props / slots for V3 customization
4. Create `MapProvider` context that V3 components can consume

### Phase 3: Build V3 Shell

V3 starts as a new component tree that imports V2 hooks:

```
V3 Experience Layer
├── uses useMapData (V2)
├── uses useMapState (V2)
├── uses useGeolocation (V2)
├── renders its own UI components
├── applies its own design system
└── provides its own navigation/discovery flows
```

V3 does NOT fork V2 hooks. If V3 needs a data shape V2 doesn't provide, V2 adds it.

### Phase 4: Swap Rendering Engine (Optional)

If V3 requires MapLibre GL JS (for 3D, vector tiles, WebGL):

1. V2 abstracts map instance behind a provider interface
2. MapLibre replaces Leaflet inside V2's MapCore
3. V3 is unaffected — it never touched the map instance directly
4. Clustering/heatmap migrate to MapLibre equivalents within V2

---

## Decision Rules

When deciding where new code belongs:

| Question | If Yes → | If No → |
|----------|----------|---------|
| Does it fetch, compute, or manage data? | V2 | — |
| Does it decide what the user sees or how they interact? | V3 | — |
| Does it call a backend API? | V2 | — |
| Does it animate, transition, or style? | V3 | — |
| Does it manage WebSocket state? | V2 | — |
| Does it handle a user gesture (swipe, tap, long-press)? | V3 | — |
| Is it a reusable map primitive (polyline, circle, marker icon)? | V2 | — |
| Is it a composed UI pattern (card, sheet, panel, modal)? | V3 | — |

---

## Enforcement

All future tasks referencing Location Services must cite this boundary. If a task crosses the boundary (e.g., "add a new marker type with a custom card"), split it:

- V2 ticket: Add marker type to SERVICE_TYPES, handle in pipeline
- V3 ticket: Design card UI, interaction pattern, animation
