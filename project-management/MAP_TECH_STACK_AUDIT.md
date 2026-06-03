# Map Technology Stack Audit — Location Services V2

**Date:** 2026-06-03  
**Auditor:** Architecture Agent  
**Scope:** Client + Server mapping stack for `/location` (AdvancedMapV2)

---

## 1. Technology Inventory

### 1.1 Mapping Library

| Field | Value |
|-------|-------|
| Package | `leaflet` ^1.9.4 + `react-leaflet` ^4.2.1 |
| Purpose | 2D slippy-map rendering, pan/zoom, event handling |
| Evidence | `client/package.json`, `client/src/components/map/v2/MapCore.jsx` (MapContainer, TileLayer, useMap) |
| Notes | Canvas renderer enabled (`preferCanvas={true}`) for performance |

### 1.2 Tile Provider

| Field | Value |
|-------|-------|
| Provider | **CARTO** (dark_all basemap) |
| URL Template | `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png` |
| Evidence | `client/src/components/map/v2/MapCore.jsx` line ~148 |
| Attribution | `© OpenStreetMap contributors © CARTO` |
| Notes | CARTO renders **OSM data** into pre-styled vector tiles. The underlying geodata is OpenStreetMap; CARTO is the rendering/styling layer. No API key required for this endpoint. |

### 1.3 Geocoding Provider

| Field | Value |
|-------|-------|
| Provider | **NONE FUNCTIONAL** |
| Evidence | `client/src/utils/mapUtils.js` lines 235-239 — `geocodeAddress()` throws `"Geocoding service not configured"` |
| Status | Placeholder only. Never wired to any geocoding backend. |
| Env Available | `VITE_MAPTILER_API_KEY` in `.env` (unused), MapTiler offers geocoding |

### 1.4 Routing Provider(s)

| Provider | Layer | Endpoint / Usage | Status |
|----------|-------|------------------|--------|
| **OpenRouteService** | Server | `src/services/routingService.js` → `POST /api/routing/route` | Implemented, requires `ORS_API_KEY` env var |
| **OSRM** (public demo) | Server | `src/controllers/mapController.js` lines 84-166 → `GET /api/map/route` | Implemented, uses `https://router.project-osrm.org` |
| **Google Maps Directions** | Client | `client/src/pages/maps/RoutePlanner.jsx` line 56 → `window.google.maps.DirectionsService()` | **BROKEN** — Google Maps JS SDK not loaded in `index.html` |

**V2 Active Routing:** `RouteOverlay.jsx` draws straight-line polylines between waypoints using Leaflet's `L.polyline`. It does NOT call any routing API — it computes crow-flies distance and ETA estimates using `TRAVEL_MODES` speed constants.

### 1.5 Clustering Library

| Field | Value |
|-------|-------|
| Package | `react-leaflet-cluster` ^4.0.0 (wraps `leaflet.markercluster` ^1.5.3) |
| Purpose | Groups nearby markers into clusters at lower zoom levels |
| Evidence | `client/src/components/map/v2/MarkerLayer.jsx` — imports `MarkerClusterGroup` |
| Config | `CLUSTER_RADIUS=60`, `CLUSTER_DISABLE_ZOOM=13` (from `constants.js`) |
| Custom Icon | `createClusterIcon()` renders dominant-type emoji + gradient in divIcon |

### 1.6 Heatmap Library

| Field | Value |
|-------|-------|
| Package | `leaflet.heat` ^0.2.0 |
| Purpose | Density heatmap overlay for marker concentration visualization |
| Evidence | `client/src/components/map/v2/HeatmapOverlay.jsx` — uses `window.L.heatLayer()` |
| Config | radius: 25, blur: 15, maxZoom: 17, gradient: violet→red |

---

## 2. Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT (React/Vite)                    │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐   │
│  │ AdvancedMapV2.jsx (orchestrator)                      │   │
│  │  ├── MapCore.jsx ─── react-leaflet MapContainer       │   │
│  │  │    └── TileLayer ─── CARTO dark_all tiles          │   │
│  │  ├── MarkerLayer.jsx ─── react-leaflet-cluster        │   │
│  │  │    └── ServiceMarkerV2.jsx ─── L.divIcon           │   │
│  │  ├── HeatmapOverlay.jsx ─── leaflet.heat             │   │
│  │  └── RouteOverlay.jsx ─── L.polyline (no routing API) │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                              │
│  useMapData ──→ GET /api/map/data ──────────────────────┐   │
│  routingService.js ──→ POST /api/routing/route ─────────┼───│──→ OpenRouteService API
│  (unused) mapUtils.geocodeAddress() ──→ throws error     │   │
│                                                          │   │
└──────────────────────────────────────────────────────────┼───┘
                                                           │
┌──────────────────────────────────────────────────────────┼───┐
│                        SERVER (Express/Node)              │   │
│                                                          │   │
│  mapController.js ──→ GET /api/map/route ──→ OSRM       │   │
│  routingService.js ──→ POST /api/routing/* ──→ ORS API  │   │
│  (Google Maps reference in old RoutePlanner ─ broken)    │   │
└──────────────────────────────────────────────────────────────┘
```

---

## 3. Answers to Specific Questions

### Q1: Are Leaflet and OpenStreetMap used together?

**Yes, indirectly.** Leaflet is the rendering engine (handles pan, zoom, markers, popups, events). CARTO provides the tile images, which are **derived from OpenStreetMap data**. The relationship is:

```
OSM (raw geodata) → CARTO (tile renderer/styler) → Leaflet (display engine)
```

Leaflet does NOT fetch data from OSM directly. CARTO does the heavy lifting of turning OSM's raw vector data into styled raster tiles.

### Q2: Is OSM only tiles, or also geocoding/routing?

**Only tiles (via CARTO).** OSM's data powers the visual basemap but is not used for geocoding or routing in this stack. The routing uses OSRM (which itself uses OSM road data) and OpenRouteService (which also uses OSM road data internally), but these are separate services — not OSM's API directly.

### Q3: Can the tile provider be replaced without replacing Leaflet?

**Yes, trivially.** Leaflet's `TileLayer` accepts any XYZ tile URL. To swap providers, change one line in `MapCore.jsx`:

```jsx
// Current
url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"

// Alternative examples
url="https://api.maptiler.com/maps/streets-v2-dark/{z}/{x}/{y}.png?key={key}"  // MapTiler
url="https://api.mapbox.com/styles/v1/mapbox/dark-v11/tiles/{z}/{x}/{y}?access_token={token}"  // Mapbox
url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"  // OSM default (not dark)
```

No other code changes required. Leaflet is provider-agnostic.

### Q4: What are the current limitations of this stack?

| Limitation | Impact | Severity |
|------------|--------|----------|
| **No geocoding** | Users cannot search addresses, only marker names | High |
| **No real routing in V2** | RouteOverlay draws straight lines, not road-following routes | High |
| **CARTO has no interactivity** | Tiles are raster images — cannot click buildings, POIs, or roads | Medium |
| **No 3D/terrain** | Leaflet is 2D only — no pitch, bearing, or elevation | Medium |
| **No vector tiles** | Cannot style map dynamically (night mode transitions, layer toggling at tile level) | Medium |
| **Canvas renderer limits** | Custom marker animations are harder than with SVG/WebGL | Low |
| **Cluster performance** | leaflet.markercluster re-clusters on every zoom — can stutter above 500 markers | Medium |
| **No offline support** | No tile caching — map blank without network | Low |
| **No turn-by-turn in V2** | RouteOverlay has no directions, just distance/ETA estimate | High |
| **Google Maps reference is dead code** | RoutePlanner.jsx will crash if accessed | High |

### Q5: Would another provider improve V2 or enable V3?

**For V2 (incremental improvement):**
- Swap CARTO tiles for **MapTiler** (API key already in `.env`) — gets vector tiles, 3D buildings, better dark theme, and geocoding API in one package.
- Wire `geocodeAddress()` to MapTiler's geocoding endpoint — enables address search.
- Connect RouteOverlay to the existing OSRM/ORS backend — enables real routing.

**For V3 (significant upgrade):**

| Option | Pros | Cons |
|--------|------|------|
| **MapLibre GL JS** (recommended) | Vector tiles, 3D pitch/bearing, WebGL performance, smooth animations, custom styling, FREE | Different API from Leaflet, requires migration |
| **Mapbox GL JS** | Best DX, Mapbox Studio for styling, geocoding/routing/traffic built-in | Paid above 50K loads/month, proprietary |
| **Google Maps JS** | Most complete (Street View, Places, Indoor, AR), best data quality | Most expensive, heavy bundle, vendor lock-in |
| **Deck.gl + MapLibre** | Best for data visualization at scale (100K+ points), GPU-accelerated | Complex, overkill for social features |

**Recommendation for V3:** **MapLibre GL JS + MapTiler tiles + ORS routing.** This gives:
- Vector tiles with dynamic styling (dark↔light, layer toggling)
- 3D buildings and terrain
- Smooth 60fps animations (fly-to, pitch transitions)
- WebGL marker rendering (10x performance over DOM markers)
- Free and open-source (no vendor lock-in)
- MapTiler geocoding for address search
- Existing ORS backend for routing (no new API cost)

---

## 4. Dependency Health

| Package | Version | Latest | Status |
|---------|---------|--------|--------|
| leaflet | 1.9.4 | 1.9.4 | Current |
| react-leaflet | 4.2.1 | 4.2.1 | Current |
| react-leaflet-cluster | 4.0.0 | 4.0.0 | Current (community fork) |
| leaflet.markercluster | 1.5.3 | 1.5.3 | Current (last update 2022) |
| leaflet.heat | 0.2.0 | 0.2.0 | Stale (last update 2016, works fine) |

---

## 5. Dead Code & Unused References

| File | Issue |
|------|-------|
| `client/src/pages/maps/RoutePlanner.jsx` | References `window.google.maps.DirectionsService` — Google Maps SDK never loaded |
| `client/src/utils/mapUtils.js:235` | `geocodeAddress()` is a dead placeholder |
| `client/.env` → `VITE_MAPTILER_API_KEY` | Key exists but is never consumed by any component |
| `client/src/components/maps/` (deleted in current branch) | Entire legacy map component directory being removed |

---

## 6. Summary

**Current Stack:** Leaflet + CARTO tiles + leaflet.markercluster + leaflet.heat  
**Routing:** OSRM + OpenRouteService (server-side), straight-line only in V2 UI  
**Geocoding:** Non-functional  
**Biggest Gap:** V2's map features (heatmap, routing, clustering) are architecturally present but the routing doesn't use actual road data in the UI layer.  
**Migration Path:** MapLibre GL JS is the natural successor — same OSM data, same ORS routing, but WebGL-powered with vector tiles and 3D support.
