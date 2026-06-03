# Location Services V2 — Complete Architecture

**Authority**: This document defines the technical architecture for Location Services V2. It incorporates all accepted recommendations from `ARCHITECTURE_DECISIONS.md` and is bound by the principles in `LOCATION_SERVICES_V2_PROGRAM.md`.

**Created**: 2026-06-02  
**Status**: Pending Approval  
**Inputs**:
- `architecture/LOCATION_SERVICES_V2_PROGRAM.md` (governing spec)
- `architecture/ARCHITECTURE_RECOMMENDATIONS.md` (30 recommendations)
- `architecture/ARCHITECTURE_DECISIONS.md` (15 accepted, 14 deferred, 1 no-action)
- `project-management/MASTER_TRACKER.md` (M0 audit findings)

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Frontend Architecture](#2-frontend-architecture)
3. [Backend Architecture](#3-backend-architecture)
4. [Database Architecture](#4-database-architecture)
5. [Maps Architecture](#5-maps-architecture)
6. [Search Architecture](#6-search-architecture)
7. [Real-Time Architecture](#7-real-time-architecture)
8. [Analytics Architecture](#8-analytics-architecture)
9. [Security Architecture](#9-security-architecture)
10. [Implementation Roadmap](#10-implementation-roadmap)

---

## 1. Architecture Overview

### 1.1 System Topology

```
┌─────────────────────────────────────────────────────────────────────────┐
│                            CLIENT (Browser)                              │
│                                                                          │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │                    Location.jsx (Entry Point)                      │   │
│  │    ┌─────────────────────┐    ┌─────────────────────────────┐    │   │
│  │    │  2D Map (Leaflet)   │    │  3D Map (Three.js)          │    │   │
│  │    │  map/v2/*           │    │  location-service-3d/       │    │   │
│  │    │  [Always loaded]    │    │  [Feature flag + lazy]      │    │   │
│  │    └────────┬────────────┘    └──────────────┬──────────────┘    │   │
│  │             │                                 │                    │   │
│  │    ┌────────┴─────────────────────────────────┴──────────────┐   │   │
│  │    │              Four Canonical Hooks (Shared State)          │   │   │
│  │    │  useMapData │ useMapLayers │ useMapState │ useRealTime    │   │   │
│  │    └────────┬────────────┬────────────┬───────────┬───────────┘   │   │
│  │             │            │            │           │                │   │
│  └─────────────┼────────────┼────────────┼───────────┼────────────────┘   │
│                │            │            │           │                    │
│  ┌─────────────┼────────────┼────────────┼───────────┼────────────────┐   │
│  │  Persistence│            │            │           │  Transport      │   │
│  │  localStorage            │         Socket.io      │                 │   │
│  │  (layers,viewport,ghost) │         (real-time)    │                 │   │
│  └─────────────┼────────────┼────────────┼───────────┼────────────────┘   │
│                │            │            │           │                    │
└────────────────┼────────────┼────────────┼───────────┼────────────────────┘
                 │            │            │           │
         ┌───────┴────────────┴────────────┴───────────┴─────────┐
         │                  NETWORK BOUNDARY                       │
         └───────┬────────────┬────────────┬───────────┬─────────┘
                 │            │            │           │
┌────────────────┼────────────┼────────────┼───────────┼────────────────────┐
│                │  SERVER    │            │           │                    │
│  ┌─────────────┴─────┐  ┌──┴────────┐  │  ┌────────┴──────────────┐    │
│  │  REST API          │  │  Socket.io │  │  │  OSRM Routing Engine  │    │
│  │  /api/map/data     │  │  Server    │  │  │  (route calculation)  │    │
│  │  /api/location/*   │  │  (events)  │  │  └─────────────────────┘    │
│  │  /api/map/route    │  └───────┬────┘  │                              │
│  └──────────┬─────────┘          │       │                              │
│             │                    │       │                              │
│  ┌──────────┴────────────────────┴───────┴──────────────────────┐      │
│  │                    Service Layer                               │      │
│  │  locationService │ mapService │ privacyMiddleware              │      │
│  └──────────────────────────┬────────────────────────────────────┘      │
│                             │                                            │
│  ┌──────────────────────────┴────────────────────────────────────┐      │
│  │                    Data Layer                                   │      │
│  │  ┌──────────┐    ┌─────────────────────┐    ┌──────────────┐ │      │
│  │  │  MongoDB  │    │  Redis (5-min TTL)   │    │  Nominatim   │ │      │
│  │  │  2dsphere │    │  bounds query cache   │    │  (geocoding) │ │      │
│  │  └──────────┘    └─────────────────────┘    └──────────────┘ │      │
│  └───────────────────────────────────────────────────────────────┘      │
│                                                                          │
│  AUTHORITATIVE BACKEND: /src/ (port 4000)         [Decision: AR-06]     │
│  EXPERIMENTAL ONLY: /location-service-3d/backend/ (port 4002)           │
│                                                                          │
└──────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Governing Principles Applied

| Principle | Architecture Response |
|-----------|---------------------|
| ARCH-1 (Hook-First State) | All map state in 4 hooks. Components are pure renderers. |
| ARCH-2 (V2 Directory Canonical) | All new map code in `client/src/components/map/v2/` |
| ARCH-3 (Service Layer on Backend) | Client calls APIs only. No direct DB access. |
| ARCH-4 (Privacy-First Data Flow) | Ghost mode WS-first. Location blur server-enforced. |
| ARCH-5 (Progressive Enhancement) | Map renders without WebSocket. Real-time is additive. |
| ARCH-6 (Performance Budget) | Lighthouse ≥ 90, load ≤ 2s, 60 fps. Non-negotiable. |
| ARCH-7 (No New Dependencies) | Zero new npm packages in this architecture. |
| ARCH-8 (2D/3D Separation) | Separate bundles. Shared state via hooks only. |

### 1.3 Accepted Recommendations Mapped to Architecture Sections

| Decision ID | Section | Implementation |
|-------------|---------|----------------|
| PF-01 | §2.2 | Hook memoisation fix |
| PF-02 | §2.3 | Viewport pre-filter pipeline |
| PF-03 | §5.4 | Clustering verification |
| PF-04 | §5.5 | Lazy image loading |
| PF-06 | §2.2, §5.3 | Adaptive radius from zoom |
| PF-07 | §2.6 | Console.log removal + ESLint |
| AR-01 | §2.2, §3.2 | Viewport-bounded API queries |
| AR-03 | §5.2 | Viewport-only marker rendering |
| AR-04 | §7.3 | Client-side WS viewport filter |
| AR-06 | §3.1 | Backend authority documentation |
| AR-07 | §9.2 | Privacy audit + verification tests |
| UX-03 | §6.3 | OSRM in detail panel |
| UX-05 | §6.2 | Server search fallback |
| MF-03 | §6.2 | Same as UX-05 |
| SC-01 | §5.2 | Priority-based marker rendering |
| SC-03 | §7.3 | Client WS friend filter |

---

## 2. Frontend Architecture

### 2.1 Component Hierarchy

```
Location.jsx (entry point)
│
├── AdvancedMapV2.jsx (root orchestrator)
│   │
│   ├── MapCore.jsx (Leaflet instance)
│   │   ├── TileLayer (CartoDB dark_all)
│   │   ├── MarkerLayer.jsx ──► ViewportFilter ──► PrioritySort ──► Render
│   │   ├── HeatmapOverlay.jsx
│   │   └── RouteOverlay.jsx
│   │
│   ├── FilterBar.jsx (16 service-type pills)
│   ├── FloatingSearch.jsx ──► SearchAutocomplete.jsx
│   ├── ActionBar.jsx (FAB + quick actions)
│   ├── DetailPanel.jsx (marker info + OSRM distance)
│   ├── ZoomControls.jsx
│   ├── MapHeader.jsx (ghost mode toggle)
│   └── ImmersiveBottomSheet.jsx (mobile detail)
│
└── [3D Map - lazy loaded behind VITE_ENABLE_3D_MAP flag]
```

### 2.2 State Architecture (Four Canonical Hooks)

#### useMapData.js — Data Fetching Hook

**Current contract (unchanged externally):**
```
useMapData(dataCenter, viewportCenter, radius, layers, filters) → {
  markers, loading, error, forceRefresh, lastFetch
}
```

**Internal changes implementing accepted decisions:**

| Change | Decision | Description |
|--------|----------|-------------|
| Fix memoisation | PF-01 | Dependency arrays use source arrays (`[layers]`, `[filters]`) not computed strings |
| Adaptive radius | PF-06 | `radius` parameter computed from `map.getBounds()` diagonal + 20% buffer instead of fixed 20km |
| Viewport bounds param | AR-01 | API call passes `bounds={sw_lat,sw_lng,ne_lat,ne_lng}` in addition to centre+radius for backend viewport filter |
| Refetch on bounds change | AR-01 | Replaces the 100m movement threshold with a bounds-change detection (significant viewport shift) |

**Data flow (after accepted changes):**

```
                    ┌─────────────────────────────────────┐
                    │         useMapData Internal          │
                    │                                       │
 map.getBounds() ──►│  1. Compute adaptive radius          │
                    │     radius = boundsDiagonal * 0.6     │  [PF-06]
                    │                                       │
 layers (stable  ──►│  2. Memoize layer key                │
   reference)       │     useMemo(() => ..., [layers])     │  [PF-01]
                    │                                       │
 filters (stable ──►│  3. Memoize filter key               │
   reference)       │     useMemo(() => ..., [filters])    │  [PF-01]
                    │                                       │
                    │  4. Fetch decision                    │
                    │     IF cache valid (TTL 60s)          │
                    │       AND bounds within cached area   │
                    │     THEN skip fetch                   │
                    │     ELSE fetch with viewport bounds   │  [AR-01]
                    │                                       │
                    │  5. API call                          │
                    │     GET /api/map/data                 │
                    │       ?lat=X&lng=Y                    │
                    │       &radius={adaptive}              │  [PF-06]
                    │       &bounds={sw,ne}                 │  [AR-01]
                    │       &layers=friends,events,...      │
                    │                                       │
                    │  6. Store in state                    │
                    │     setMarkers(response.data)         │
                    │                                       │
                    └─────────────────────────────────────┘
```

#### useMapLayers.js — Layer Toggle Hook

**No structural changes.** Existing implementation satisfies requirements. Protected hook (Section 12.3).

```
useMapLayers() → {
  activeLayers,        // Set<string> — 16 service types
  toggleLayer,         // (type) → void
  isLayerActive,       // (type) → boolean
  setAllLayers,        // (boolean) → void
}
```

#### useMapState.js — Viewport & Ghost Mode Hook

**No structural changes.** Ghost mode WS-first invariant to be verified (AR-07), not changed architecturally.

```
useMapState() → {
  viewport,            // { center, zoom }
  setViewport,         // ({ center, zoom }) → void
  ghostMode,           // boolean
  toggleGhostMode,     // () → void (WS-first: emits before UI confirms)
  isLocating,          // boolean (geolocation in progress)
}
```

#### useRealTimeUpdates.js — WebSocket Hook

**Internal change implementing accepted decisions:**

| Change | Decision | Description |
|--------|----------|-------------|
| Viewport filter | AR-04, SC-03 | Before processing `location:update` events, check if the updated user's position is within viewport + 50% buffer. Discard if outside. |

**Updated internal flow:**

```
WebSocket event received: location:update { userId, location }
  │
  ▼
┌──────────────────────────────────────────┐
│  VIEWPORT FILTER (new)                    │  [AR-04, SC-03]
│                                            │
│  currentBounds = map.getBounds()           │
│  expandedBounds = bounds.pad(0.5)          │  50% buffer
│                                            │
│  IF location NOT within expandedBounds:    │
│    DISCARD (do not process)                │
│    RETURN                                  │
│  END IF                                    │
│                                            │
└──────────────────────────────────────────┘
  │
  ▼ (only if within viewport)
Process update → update marker position in state
```

### 2.3 Marker Rendering Pipeline

**Implements: PF-02, AR-03, SC-01**

The marker rendering pipeline replaces the current `markers.filter().slice(0, MAX)` pattern with a multi-stage pipeline that produces the minimal, most-relevant set of markers for the current viewport.

```
Stage 1: VIEWPORT FILTER                    [AR-03]
─────────────────────────────────
Input:  All fetched markers (from useMapData cache)
Filter: marker.position within map.getBounds() + 20% buffer
Output: Viewport-visible markers only (typically 10-30% of total)

         │
         ▼

Stage 2: LAYER TYPE FILTER                  [PF-02]
─────────────────────────────────
Input:  Viewport-visible markers
Filter: marker.serviceType in activeLayers
Output: Type-filtered visible markers
Memo:   Only recomputes when activeLayers changes (PF-01 fix ensures this)

         │
         ▼

Stage 3: PRIORITY SORT                      [SC-01]
─────────────────────────────────
Input:  Filtered visible markers
Sort:   Priority order (descending):
        1. userLocation (always on top)
        2. friends (personal network)
        3. events with temporal urgency (start time within 1 hour)
        4. voice (active channels)
        5. businesses, food, entertainment, culture
        6. all others
Output: Priority-sorted marker list

         │
         ▼

Stage 4: RENDER LIMIT (safety valve)        [SC-01]
─────────────────────────────────
Input:  Priority-sorted markers
Limit:  First 300 markers (viewport + priority means these ARE the relevant ones)
Output: Final render set
Note:   This limit should never be hit after viewport filtering.
        It exists as a safety valve only — not as a data reduction strategy.

         │
         ▼

Stage 5: CLUSTERING (existing)
─────────────────────────────────
Input:  Final render set
Engine: react-leaflet-cluster (leaflet.markercluster)
Config: chunkedLoading: true, maxClusterRadius: 60
Output: Clustered markers on map
```

### 2.4 File Structure

```
client/src/
├── components/
│   └── map/
│       └── v2/                              # SOLE canonical directory
│           ├── AdvancedMapV2.jsx            # Root orchestrator
│           ├── MapCore.jsx                  # Leaflet instance + tiles
│           ├── MarkerLayer.jsx             # Rendering pipeline (§2.3)
│           ├── FilterBar.jsx               # 16 service-type pills
│           ├── FloatingSearch.jsx          # Search UI container
│           ├── SearchAutocomplete.jsx      # Search logic + server fallback [UX-05]
│           ├── ActionBar.jsx               # FAB + actions
│           ├── DetailPanel.jsx             # Info panel + OSRM distance [UX-03]
│           ├── DetailContent.jsx           # Panel body
│           ├── DetailActions.jsx           # Panel action buttons
│           ├── HeatmapOverlay.jsx          # Density heatmap (Canvas)
│           ├── RouteOverlay.jsx            # Multi-stop route polyline
│           ├── ZoomControls.jsx            # Zoom + centre buttons
│           ├── MapHeader.jsx               # Ghost mode + status
│           ├── GhostModeBanner.jsx         # Privacy active indicator
│           ├── PrivacyToggle.jsx           # 3-mode privacy control
│           ├── ImmersiveBottomSheet.jsx    # Mobile detail sheet
│           ├── ServiceMarkerV2.jsx         # Individual marker renderer
│           ├── MarkerTooltip.jsx           # Hover tooltip (Haversine ~)
│           ├── useMapV2Reducer.js          # Local UI state
│           ├── constants.js                # Service types, tokens, z-index
│           ├── markers/                    # Per-type marker sub-components
│           ├── controls/                   # Control widgets
│           └── overlays/                   # Visual overlays
├── hooks/
│   ├── useMapData.js                       # [PF-01, PF-06, AR-01]
│   ├── useMapLayers.js                     # (no changes)
│   ├── useMapState.js                      # (no changes)
│   └── useRealTimeUpdates.js               # [AR-04, SC-03]
└── pages/
    └── Location.jsx                        # Entry point: 2D/3D switcher
```

### 2.5 Bundle Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Vite Build Output                                               │
│                                                                   │
│  react-vendor.js     React, ReactDOM, React Router               │
│  map-vendor.js       Leaflet, react-leaflet, markercluster       │
│  three-vendor.js     Three.js, R3F, Drei (NEVER in main bundle)  │
│  main.js             App shell, routing, shared components        │
│  map-v2.js           map/v2/* components (lazy-loaded)            │
│                                                                   │
│  CONSTRAINT: three-vendor.js must NEVER be loaded unless          │
│  VITE_ENABLE_3D_MAP=true AND user selects 3D mode                │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 2.6 Code Quality Enforcement

**Implements: PF-07**

```
ESLint Configuration (scoped to map code):

rules:
  no-console: "error"         # Applies to components/map/** and hooks/useMap*
  
exceptions:
  - console.error in catch blocks → replace with:
    if (import.meta.env.DEV) console.error(...)
  - All 37 existing console.log statements: REMOVED (not replaced)
```

---

## 3. Backend Architecture

### 3.1 Backend Authority Model

**Implements: AR-06**

```
┌────────────────────────────────────────────────────────────┐
│  AUTHORITATIVE BACKEND                                      │
│                                                              │
│  Path: /src/                                                 │
│  Port: 4000                                                  │
│  Purpose: ALL production data, ALL location services         │
│  Technologies: Express.js, MongoDB, Socket.io, Redis         │
│                                                              │
│  This is the SINGLE SOURCE OF TRUTH for:                     │
│    - Location data (create, read, update, delete)            │
│    - Privacy enforcement (ghost mode, visibility, blur)      │
│    - Real-time events (location updates, presence)           │
│    - Geospatial queries (nearby, bounds, geofencing)         │
│    - Map data aggregation (16 service types)                 │
│    - Routing (OSRM proxy)                                    │
│    - Geocoding (Nominatim proxy)                             │
│                                                              │
│  ALL client applications talk to THIS backend.               │
│  The 3D frontend, if promoted, must use THIS backend.        │
│                                                              │
└────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────┐
│  EXPERIMENTAL BACKEND (non-authoritative)                    │
│                                                              │
│  Path: /location-service-3d/backend/                         │
│  Port: 4002                                                  │
│  Purpose: Demo/prototype for 3D map rendering only           │
│  Status: NOT production. NOT authoritative.                  │
│                                                              │
│  RULES:                                                      │
│    - Do NOT build features here for production use           │
│    - Do NOT sync data between this and main backend          │
│    - Do NOT reference this backend in main frontend code     │
│    - Decommission or consolidate at M5 (3D Graduation)      │
│                                                              │
└────────────────────────────────────────────────────────────┘
```

### 3.2 API Contract (Enhanced for Viewport Bounds)

**Implements: AR-01 (short-term), PF-06**

#### Primary Map Data Endpoint

```
GET /api/map/data

Current parameters (preserved for backward compatibility):
  lat       : number (required) — centre latitude
  lng       : number (required) — centre longitude
  radius    : number (required) — search radius in km
  layers    : string (optional) — comma-separated service types
  filters   : string (optional) — additional filters

New parameters (additive, non-breaking):
  bounds    : string (optional) — "sw_lat,sw_lng,ne_lat,ne_lng"
              When provided, server uses bounds for spatial query
              instead of centre+radius. More efficient for viewport queries.
              Falls back to centre+radius if bounds not provided.

Response: unchanged
  { markers: [{ id, serviceType, location: {lat, lng}, name, ... }] }
```

**Backend implementation note**: When `bounds` is provided, the MongoDB query uses `$geoWithin: { $box: [[sw_lng, sw_lat], [ne_lng, ne_lat]] }` instead of `$near` with `$maxDistance`. This is more efficient for rectangular viewport queries and avoids the spherical radius mismatch.

#### Route Endpoint (unchanged)

```
GET /api/map/route
  start     : string — "lat,lng"
  end       : string — "lat,lng"
  profile   : string — "driving" | "walking" | "cycling"

Response: OSRM route geometry + distance + duration
```

#### Search Endpoint (existing, now used by map)

**Implements: UX-05, MF-03**

```
GET /api/location/search
  q         : string (required) — search query
  lat       : number (optional) — user latitude (for relevance ranking)
  lng       : number (optional) — user longitude (for relevance ranking)
  types     : string (optional) — service type filter
  limit     : number (optional, default 20) — max results

Response: { results: [{ id, name, serviceType, location, distance, ... }] }
```

### 3.3 Service Layer Architecture

```
┌───────────────────────────────────────────────────────────────────┐
│                        Request Flow                                 │
│                                                                     │
│  Client Request                                                     │
│       │                                                             │
│       ▼                                                             │
│  ┌──────────────┐                                                   │
│  │  Auth Middleware  │  JWT validation (optional for reads)          │
│  └──────┬───────────┘                                               │
│         │                                                           │
│         ▼                                                           │
│  ┌──────────────┐                                                   │
│  │  Rate Limiter     │  100 req/15min (read), 20 req/15min (write)  │
│  └──────┬───────────┘                                               │
│         │                                                           │
│         ▼                                                           │
│  ┌──────────────┐                                                   │
│  │  Controller       │  mapController / locationController           │
│  └──────┬───────────┘                                               │
│         │                                                           │
│         ▼                                                           │
│  ┌──────────────┐                                                   │
│  │  Service Layer    │  locationService / mapDataService              │
│  └──────┬───────────┘                                               │
│         │                                                           │
│         ▼                                                           │
│  ┌──────────────────────────────────────────────────┐               │
│  │  Privacy Filter (CRITICAL)                        │  [AR-07]      │
│  │                                                    │               │
│  │  For EVERY outbound marker:                        │               │
│  │    1. If target user has ghostMode=true:           │               │
│  │       EXCLUDE from response entirely               │               │
│  │    2. If serviceType=dating:                       │               │
│  │       BLUR coordinates ±1km (random within radius) │               │
│  │    3. If visibility=nobody:                        │               │
│  │       EXCLUDE from response entirely               │               │
│  │    4. If visibility=friends:                       │               │
│  │       INCLUDE only if requesting user is friend    │               │
│  │    5. If visibility=specific:                      │               │
│  │       INCLUDE only if requesting user in sharedWith│               │
│  │                                                    │               │
│  │  This filter is MANDATORY and CANNOT be bypassed.  │               │
│  └──────────────────────┬───────────────────────────┘               │
│                         │                                            │
│                         ▼                                            │
│  ┌──────────────┐                                                   │
│  │  Redis Cache      │  Check/store (5-min TTL, bounds-keyed)        │
│  └──────┬───────────┘                                               │
│         │                                                           │
│         ▼                                                           │
│  ┌──────────────┐                                                   │
│  │  MongoDB          │  2dsphere geospatial queries                  │
│  └──────────────────┘                                               │
│                                                                     │
└───────────────────────────────────────────────────────────────────┘
```

### 3.4 Endpoint Inventory

| Endpoint | Method | Purpose | Auth | Cache |
|----------|--------|---------|------|-------|
| `/api/map/data` | GET | Map markers (viewport-bounded) | Optional | Redis 5min |
| `/api/map/route` | GET | OSRM route calculation | Optional | No |
| `/api/location/current` | GET | User's own location | Required | No |
| `/api/location/update` | POST | Update user location | Required | Invalidates cache |
| `/api/location/nearby-users` | GET | Nearby user discovery | Required | Redis 5min |
| `/api/location/privacy` | PUT | Update ghost/visibility | Required | No |
| `/api/location/search` | GET | Spatial search by query | Optional | Redis 5min |
| `/api/location/history` | GET | Location history (90-day) | Required | No |
| `/api/location/reverse` | GET | Reverse geocoding (Nominatim) | Optional | Redis 1hr |

---

## 4. Database Architecture

### 4.1 Primary Data Model (MongoDB)

```javascript
// Location Model — /src/models/Location.js
{
  _id: ObjectId,
  userId: ObjectId (ref: User),
  
  // Geospatial (primary — used for all queries)
  coordinates: {
    type: "Point",                    // GeoJSON
    coordinates: [longitude, latitude] // [lng, lat] — GeoJSON order
  },
  
  // Legacy fields (kept for backward compat)
  latitude: Number,
  longitude: Number,
  accuracy: Number,                   // meters
  
  // Classification
  type: "static" | "live" | "history",
  serviceType: String,                // one of 16 canonical types
  
  // Privacy [AR-07 — enforcement happens HERE, not client]
  visibility: "everyone" | "friends" | "specific" | "nobody",
  ghostMode: Boolean,                 // true = invisible to ALL
  isLocked: Boolean,                  // true = no updates allowed
  
  // Sharing
  sharedWith: [{
    userId: ObjectId,
    duration: Number,                 // minutes
    expiresAt: Date
  }],
  
  // Geofencing
  geofences: [{
    name: String,
    center: { type: "Point", coordinates: [lng, lat] },
    radius: Number,                   // meters
    notifications: { enter: Boolean, exit: Boolean },
    promotion: { type: String, message: String }
  }],
  
  // Discovery
  discoveryEnabled: Boolean,
  
  // History
  trackHistory: Boolean,              // auto-expire after 90 days
  
  // Metadata
  lastUpdate: Date,
  createdAt: Date,
  updatedAt: Date
}
```

### 4.2 Indexes

```javascript
// Primary geospatial index — all location queries
db.locations.createIndex({ "coordinates": "2dsphere" })

// Compound index for filtered viewport queries [AR-01]
db.locations.createIndex({ 
  "coordinates": "2dsphere",
  "serviceType": 1,
  "ghostMode": 1,
  "visibility": 1
})

// User lookup
db.locations.createIndex({ "userId": 1 })

// Expiration (TTL for history)
db.locations.createIndex({ "createdAt": 1 }, { expireAfterSeconds: 7776000 }) // 90 days
```

### 4.3 Query Patterns

**Viewport-bounded query (implements AR-01):**

```javascript
// When bounds parameter is provided
db.locations.find({
  coordinates: {
    $geoWithin: {
      $box: [
        [sw_lng, sw_lat],  // southwest corner
        [ne_lng, ne_lat]   // northeast corner
      ]
    }
  },
  serviceType: { $in: requestedTypes },
  ghostMode: { $ne: true },           // [AR-07] privacy filter
  $or: [
    { visibility: "everyone" },
    { visibility: "friends", userId: { $in: requesterFriendIds } },
    { visibility: "specific", "sharedWith.userId": requesterId }
  ]
})
```

**Near query (fallback when bounds not provided):**

```javascript
db.locations.find({
  coordinates: {
    $near: {
      $geometry: { type: "Point", coordinates: [lng, lat] },
      $maxDistance: radius * 1000  // meters
    }
  },
  // same privacy filters as above
})
```

### 4.4 Data Privacy Enforcement Points

**Implements: AR-07**

| Enforcement Point | What Is Enforced | How |
|-------------------|------------------|-----|
| MongoDB query | Ghost mode exclusion | `ghostMode: { $ne: true }` in every query |
| MongoDB query | Visibility filtering | `$or` clause checks visibility + friendship |
| Service layer | Dating coordinate blur | Random offset ±1km applied BEFORE response |
| Service layer | Shared-with expiry | Check `expiresAt` before including |
| WebSocket handler | Ghost broadcast suppression | Skip `location:update` emit if user is ghost |

---

## 5. Maps Architecture

### 5.1 Tile Layer

```
Provider:   CartoDB Dark (dark_all)
URL:        https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png
Fallback:   OpenStreetMap (legacy only — not used in v2)
Retina:     @2x tiles for high-DPI displays
Cache:      Browser HTTP cache (CartoDB sets Cache-Control headers)
```

### 5.2 Marker Rendering Architecture

**Implements: AR-03, SC-01**

```
┌─────────────────────────────────────────────────────────────────┐
│  MarkerLayer.jsx — Rendering Pipeline                            │
│                                                                   │
│  INPUT: markers[] from useMapData                                 │
│                                                                   │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  Stage 1: Viewport Bounds Filter                [AR-03]    │   │
│  │                                                             │   │
│  │  const bounds = map.getBounds().pad(0.2);  // 20% buffer   │   │
│  │  const visible = markers.filter(m =>                        │   │
│  │    bounds.contains([m.location.lat, m.location.lng])        │   │
│  │  );                                                         │   │
│  │                                                             │   │
│  │  WHY: Even though useMapData now fetches viewport-bounded   │   │
│  │  data, the fetched set includes a buffer zone. This filter  │   │
│  │  ensures only truly visible markers enter the DOM.          │   │
│  └───────────────────────────────────────────────────────────┘   │
│                         │                                         │
│                         ▼                                         │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  Stage 2: Layer Type Filter                     [PF-02]    │   │
│  │                                                             │   │
│  │  const filtered = useMemo(                                  │   │
│  │    () => visible.filter(m => activeLayers.has(m.type)),      │   │
│  │    [visible, activeLayers]  // stable deps after PF-01 fix  │   │
│  │  );                                                         │   │
│  └───────────────────────────────────────────────────────────┘   │
│                         │                                         │
│                         ▼                                         │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  Stage 3: Priority Sort                         [SC-01]    │   │
│  │                                                             │   │
│  │  const PRIORITY = {                                         │   │
│  │    userLocation: 100,                                       │   │
│  │    friends: 90,                                             │   │
│  │    events: 80,  // +10 if startTime < 1hr from now          │   │
│  │    voice: 75,                                               │   │
│  │    meetings: 70,                                            │   │
│  │    dating: 60,                                              │   │
│  │    groups: 55,                                              │   │
│  │    activities: 50,                                          │   │
│  │    businesses: 40,                                          │   │
│  │    food: 40,                                                │   │
│  │    entertainment: 40,                                       │   │
│  │    culture: 35,                                             │   │
│  │    marketplace: 30,                                         │   │
│  │    workspaces: 25,                                          │   │
│  │    transport: 20,                                           │   │
│  │    health: 20,                                              │   │
│  │  };                                                         │   │
│  │                                                             │   │
│  │  sorted = filtered.sort((a,b) =>                            │   │
│  │    getPriority(b) - getPriority(a)                          │   │
│  │  );                                                         │   │
│  └───────────────────────────────────────────────────────────┘   │
│                         │                                         │
│                         ▼                                         │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  Stage 4: Safety Limit (300 markers max)        [SC-01]    │   │
│  │  ONLY triggers if viewport is extremely dense.              │   │
│  │  After priority sort, the 300 most-relevant render.         │   │
│  └───────────────────────────────────────────────────────────┘   │
│                         │                                         │
│                         ▼                                         │
│  ┌───────────────────────────────────────────────────────────┐   │
│  │  Stage 5: Cluster + Render                                  │   │
│  │  react-leaflet-cluster with chunkedLoading: true            │   │
│  │  Each marker → ServiceMarkerV2 (with lazy image)  [PF-04]  │   │
│  └───────────────────────────────────────────────────────────┘   │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 5.3 Adaptive Radius Computation

**Implements: PF-06**

```javascript
// Inside useMapData — replaces fixed 20km radius

function computeAdaptiveRadius(map) {
  const bounds = map.getBounds();
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  
  // Diagonal distance of visible viewport
  const diagonal = sw.distanceTo(ne); // meters (Leaflet built-in)
  
  // Fetch radius = 60% of diagonal (covers viewport + buffer)
  // At zoom 18 (street): ~300m
  // At zoom 15 (neighborhood): ~2km  
  // At zoom 12 (city): ~15km
  // At zoom 10 (metro): ~50km
  const radius = diagonal * 0.6 / 1000; // convert to km
  
  // Clamp to reasonable bounds
  return Math.max(0.5, Math.min(radius, 50)); // 500m min, 50km max
}
```

### 5.4 Clustering Architecture

**Implements: PF-03 (verification)**

```
Library:    react-leaflet-cluster (wraps leaflet.markercluster)
Config:
  chunkedLoading:     true      ← VERIFY this actually works at current scale
  maxClusterRadius:   60px      ← Standard, no change
  spiderfyOnMaxZoom:  true
  showCoverageOnHover: false    ← Performance: skip polygon render
  animate:            true
  
Verification plan (M2):
  1. Load map with 500 markers
  2. Record Performance tab during zoom change
  3. Measure clustering computation time
  4. If > 16ms: investigate chunkedLoading effectiveness
  5. If chunkedLoading broken: file bug, consider alternative approach
```

### 5.5 Image Loading Strategy

**Implements: PF-04**

```
SERVICE TYPE INDICATORS:
  Current:  Network-loaded image files (PNG/SVG)
  Target:   Inline SVG defined in constants.js
  Benefit:  Zero network requests for type indicators
  
AVATAR IMAGES (user photos, business logos):
  Current:  <img src={url} /> — loads immediately
  Target:   <img src={url} loading="lazy" /> — native browser lazy
  Benefit:  Avatars load only when marker scrolls into view
  
MARKER ICON CONSTRUCTION:
  Current:  L.divIcon with <img> inside
  Target:   L.divIcon with inline SVG for type + <img loading="lazy"> for avatar
  Benefit:  Type indicator renders instantly. Avatar loads lazily.
```

### 5.6 Route Rendering

```
Engine:     OSRM (via backend /api/map/route)
Profiles:   driving, walking, cycling
Rendering:  Leaflet Polyline (violet, weight 4, opacity 0.8)
Multi-stop: Array of waypoints, sequential route segments
Max stops:  10
```

### 5.7 Heatmap Rendering

```
Library:    leaflet.heat (Canvas-based — not DOM)
Data:       Marker positions with intensity weighting
Toggle:     Via useMapLayers (standard layer toggle)
Performance: Canvas rendering — no DOM overhead regardless of point count
```

---

## 6. Search Architecture

### 6.1 Search Flow (Current + Enhanced)

**Implements: UX-05, MF-03**

```
┌─────────────────────────────────────────────────────────────────┐
│  SearchAutocomplete.jsx — Enhanced Search Flow                    │
│                                                                   │
│  User types query (debounced 300ms, min 2 chars)                  │
│       │                                                           │
│       ▼                                                           │
│  ┌───────────────────────────────────────────────────────┐       │
│  │  STAGE 1: Local Search (instant)                       │       │
│  │                                                         │       │
│  │  Search fetched markers array:                          │       │
│  │    - Match on name (case-insensitive)                   │       │
│  │    - Match on category/tags                             │       │
│  │    - Sort by distance from user                         │       │
│  │    - Group by FILTER_GROUPS priority                    │       │
│  │                                                         │       │
│  │  Output: localResults[]                                 │       │
│  └───────────────────────────┬───────────────────────────┘       │
│                               │                                   │
│                               ▼                                   │
│  ┌───────────────────────────────────────────────────────┐       │
│  │  STAGE 2: Server Search (if local < 5 results)  [UX-05]│       │
│  │                                                         │       │
│  │  IF localResults.length < 5:                            │       │
│  │    Call GET /api/location/search?q={query}              │       │
│  │      &lat={userLat}&lng={userLng}                       │       │
│  │      &types={activeLayerTypes}                          │       │
│  │      &limit=10                                          │       │
│  │                                                         │       │
│  │  Output: serverResults[]                                │       │
│  └───────────────────────────┬───────────────────────────┘       │
│                               │                                   │
│                               ▼                                   │
│  ┌───────────────────────────────────────────────────────┐       │
│  │  STAGE 3: Merge & Display                              │       │
│  │                                                         │       │
│  │  Display:                                               │       │
│  │    Section 1: "Nearby" — localResults (grouped)         │       │
│  │    Section 2: "Beyond your area" — serverResults        │       │
│  │                                                         │       │
│  │  On select:                                             │       │
│  │    IF local result: map.flyTo(marker.position, zoom)    │       │
│  │    IF server result: map.flyTo(result.location, 15)     │       │
│  │      + trigger useMapData refetch for new viewport      │       │
│  └───────────────────────────────────────────────────────┘       │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 6.2 Search Data Flow

```
LOCAL SEARCH:
  Source: useMapData marker cache (already fetched)
  Latency: 0ms (synchronous filter)
  Scope: Within adaptive radius (viewport-bounded)
  
SERVER SEARCH:
  Source: /api/location/search → MongoDB text + geo query
  Latency: 100-300ms (network + query)
  Scope: Entire database (no radius limit)
  Trigger: Only when local results < 5
  Deduplication: Server results exclude IDs already in local results
```

### 6.3 Distance in Detail Panel (OSRM)

**Implements: UX-03**

```
TOOLTIP (on hover):
  Method:   Haversine (client-side, instant)
  Display:  "~0.5 km" (tilde indicates approximation)
  Latency:  0ms
  No change from current implementation.

DETAIL PANEL (on marker click):
  Method:   OSRM (server-side, accurate)
  Display:  "0.7 km walk (9 min) • 0.5 km drive (2 min)"
  Latency:  100-300ms (fetched on panel open)
  Flow:
    1. User clicks marker → DetailPanel opens
    2. Panel shows Haversine distance immediately (cached)
    3. Background fetch: GET /api/map/route?start={user}&end={marker}&profile=walking
    4. On response: replace Haversine with OSRM distance + duration
    5. Show all three profiles: walking, cycling, driving
```

---

## 7. Real-Time Architecture

### 7.1 WebSocket Event Contract (Preserved)

| Event | Direction | Payload | Privacy Rule |
|-------|-----------|---------|--------------|
| `location:update` | Client → Server | `{ location: { lat, lng }, timestamp }` | Server checks ghostMode before broadcasting |
| `location:update` | Server → Client | `{ userId, location: { lat, lng, accuracy, lastUpdate } }` | Only sent to friends, only if user !ghostMode |
| `user:online` | Server → Client | `{ userId }` | Always sent to friends |
| `user:offline` | Server → Client | `{ userId }` | Always sent to friends |
| `content:new` | Server → Client | `{ marker object }` | Filtered by visibility |
| `event:updated` | Server → Client | `{ eventId, changes }` | Sent to participants/viewers |
| `geofence:enter` | Server → Client | `{ geofenceId, name, message }` | Only to geofence owner |
| `geofence:exit` | Server → Client | `{ geofenceId, name, message }` | Only to geofence owner |

### 7.2 Connection Lifecycle

```
┌─────────────────────────────────────────────────────────────────┐
│  useRealTimeUpdates.js — Connection State Machine                │
│                                                                   │
│  DISCONNECTED ──[mount]──► CONNECTING ──[handshake]──► CONNECTED │
│       ▲                         │                          │      │
│       │                         │ [timeout/error]          │      │
│       │                         ▼                          │      │
│       │                    RECONNECTING ◄─[disconnect]─────┘      │
│       │                         │                                  │
│       │                         │ [max retries exceeded]           │
│       │                         ▼                                  │
│       └─────────────────── FAILED                                  │
│                                                                   │
│  Reconnect strategy:                                              │
│    Attempt 1: immediate                                           │
│    Attempt 2: 1s delay                                            │
│    Attempt 3: 2s delay                                            │
│    Attempt 4: 4s delay                                            │
│    Attempt 5: 8s delay                                            │
│    Attempt 6+: 15s delay (cap)                                    │
│    Max attempts: unlimited (keeps trying)                         │
│                                                                   │
│  On reconnect success:                                            │
│    - Re-emit join_room with current viewport                      │
│    - Trigger useMapData refetch (data may be stale)               │
│    - Clear "disconnected" banner                                  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 7.3 Client-Side Viewport Filter for WebSocket Events

**Implements: AR-04, SC-03**

```
┌─────────────────────────────────────────────────────────────────┐
│  WebSocket Event Processing Pipeline                              │
│                                                                   │
│  socket.on('location:update', (data) => {                         │
│                                                                   │
│    // STEP 1: Viewport relevance check [AR-04, SC-03]             │
│    const viewportBounds = mapRef.current?.getBounds();             │
│    if (viewportBounds) {                                          │
│      const expandedBounds = viewportBounds.pad(0.5); // 50% buf   │
│      const userPos = L.latLng(data.location.lat, data.location.lng);│
│                                                                   │
│      if (!expandedBounds.contains(userPos)) {                     │
│        // Friend is outside viewport — skip React state update    │
│        // Store in background buffer for when viewport changes    │
│        backgroundBuffer.set(data.userId, data);                   │
│        return; // ← 90% of updates stop here                     │
│      }                                                            │
│    }                                                              │
│                                                                   │
│    // STEP 2: Apply update to marker state                        │
│    updateMarkerPosition(data.userId, data.location);              │
│                                                                   │
│  });                                                              │
│                                                                   │
│  // On viewport change: check background buffer                   │
│  // Apply any buffered positions now within viewport              │
│  onViewportChange(() => {                                         │
│    const newBounds = mapRef.current.getBounds().pad(0.5);         │
│    backgroundBuffer.forEach((data, userId) => {                   │
│      if (newBounds.contains([data.location.lat, data.location.lng])) {│
│        updateMarkerPosition(userId, data.location);               │
│        backgroundBuffer.delete(userId);                           │
│      }                                                            │
│    });                                                            │
│  });                                                              │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

**Performance impact:**
- 500 friends online, 10s update throttle = 50 updates/sec
- With viewport filter: ~5 updates/sec reach React state (10% in viewport)
- 90% reduction in state updates and re-renders

### 7.4 Ghost Mode WebSocket Flow

**Implements: AR-07 (verification target)**

```
CURRENT FLOW (to be VERIFIED, not changed):

  User toggles ghost mode ON
       │
       ▼
  1. useMapState: set ghostMode = true (local state)
       │
       ▼
  2. socket.emit('privacy:update', { ghostMode: true })
       │
       ▼
  3. [WAIT for server acknowledgement]          ← MUST happen
       │
       ▼
  4. Server responds: { success: true }
       │
       ▼
  5. UI shows: GhostModeBanner + toast          ← ONLY after ack
       │
       ▼
  6. localStorage: ghostMode = true

VERIFICATION TEST (AR-07):
  - Mock socket to delay ack by 2 seconds
  - Assert: banner does NOT appear before ack
  - Assert: if ack fails, ghostMode reverts to false
  - Assert: during delay, user location NOT broadcast to friends
```

---

## 8. Analytics Architecture

### 8.1 Performance Monitoring

| Metric | Collection Method | Target | Decision Ref |
|--------|-------------------|--------|--------------|
| Lighthouse Performance | Lighthouse CI in GitHub Actions | ≥ 90 | ARCH-6 |
| Initial Load Time | `Performance.timing` API | ≤ 2s (3G) | ARCH-6 |
| Frame Rate | `requestAnimationFrame` counter | 60 fps | ARCH-6 |
| API Response Time | `fetch` timing wrapper in useMapData | < 500ms p95 | AR-01 |
| WebSocket Latency | Ping/pong timestamps in useRealTimeUpdates | < 100ms p95 | — |
| Bundle Size | `vite-plugin-visualizer` output | Map chunk < 200KB gzip | ARCH-8 |
| Marker Render Count | Pipeline stage 4 output length | Track over time | SC-01 |

### 8.2 Error Tracking

```
Error Categories:
  
  1. NETWORK ERRORS
     - API fetch failure (useMapData retry handles)
     - WebSocket disconnect (useRealTimeUpdates reconnect handles)
     - OSRM route failure (graceful fallback to Haversine)
     
  2. GEOLOCATION ERRORS
     - Permission denied → show manual location picker
     - Position unavailable → show last known position
     - Timeout → retry with lower accuracy
     
  3. RENDER ERRORS
     - React error boundary at AdvancedMapV2 level
     - Fallback: static map with "reload" button
     - Log error to structured logger (not console.log)
     
  4. DATA ERRORS
     - Malformed API response → validate before setState
     - Missing required fields → skip marker, log warning
     - Invalid coordinates → skip marker
```

### 8.3 Structured Logging (Production)

**Implements: PF-07 (replaces console.log)**

```javascript
// Conditional dev-only logging utility
// Used in hooks for debugging — NEVER runs in production

const logger = {
  debug: (...args) => {
    if (import.meta.env.DEV) console.debug('[MapV2]', ...args);
  },
  warn: (...args) => {
    if (import.meta.env.DEV) console.warn('[MapV2]', ...args);
  },
  error: (...args) => {
    // Errors ALWAYS log (production + dev)
    // In production: send to error tracking service
    console.error('[MapV2]', ...args);
  }
};
```

### 8.4 Performance Budget Enforcement

```
┌─────────────────────────────────────────────────────────────────┐
│  CI Pipeline — Performance Gate                                   │
│                                                                   │
│  On every PR to feature/location_services:                        │
│                                                                   │
│  1. Build: npm run build                                          │
│  2. Bundle check: verify Three.js NOT in map chunk                │
│  3. Lighthouse CI:                                                │
│     - Performance ≥ 90 (GATE — blocks merge if fails)             │
│     - Performance ≥ 85 (WARN — blocks if drops this low)          │
│  4. ESLint: no-console rule on map/** and hooks/useMap*           │
│                                                                   │
│  These gates are additive to existing CI — they do not replace    │
│  existing lint/build/test steps.                                  │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

## 9. Security Architecture

### 9.1 Authentication & Authorization

```
┌─────────────────────────────────────────────────────────────────┐
│  Auth Model                                                       │
│                                                                   │
│  Method:     JWT (HS256, 7-day expiry)                            │
│  Read APIs:  Optional auth (anonymous can view public markers)    │
│  Write APIs: Required auth (update location, change privacy)      │
│  WebSocket:  Auth on handshake (token in query param)             │
│                                                                   │
│  Rate Limits:                                                     │
│    Read:  100 requests / 15 minutes per IP                        │
│    Write: 20 requests / 15 minutes per user                       │
│                                                                   │
│  Movement Threshold:                                              │
│    Minimum 10 meters between location updates (prevents spam)     │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 9.2 Privacy Architecture

**Implements: AR-07**

```
┌─────────────────────────────────────────────────────────────────┐
│  Privacy Enforcement Model                                        │
│                                                                   │
│  PRINCIPLE: Privacy is enforced at the DATA layer, not the        │
│  DISPLAY layer. The client should NEVER receive data it           │
│  shouldn't see. If it does, that's a backend bug.                 │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Layer 1: Database Query (first filter)                      │ │
│  │                                                               │ │
│  │  ghostMode: { $ne: true }                                     │ │
│  │  → Ghost users excluded at query level                        │ │
│  │  → They never enter the response pipeline                     │ │
│  │                                                               │ │
│  │  visibility logic in $or clause                               │ │
│  │  → Only appropriate markers reach the service layer           │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                         │                                         │
│                         ▼                                         │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Layer 2: Service Layer (coordinate processing)              │ │
│  │                                                               │ │
│  │  FOR each marker in results:                                  │ │
│  │    IF marker.serviceType === 'dating':                        │ │
│  │      marker.coordinates = blurCoordinates(                    │ │
│  │        marker.coordinates,                                    │ │
│  │        1000  // 1km radius randomization                      │ │
│  │      )                                                        │ │
│  │                                                               │ │
│  │  blurCoordinates(coords, radiusMeters):                       │ │
│  │    angle = Math.random() * 2π                                 │ │
│  │    distance = Math.random() * radiusMeters                    │ │
│  │    return offsetCoordinates(coords, angle, distance)          │ │
│  │                                                               │ │
│  │  NOTE: Blur is applied BEFORE Redis caching.                  │ │
│  │  The cache only ever stores blurred coordinates.              │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                         │                                         │
│                         ▼                                         │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Layer 3: WebSocket (real-time privacy)                      │ │
│  │                                                               │ │
│  │  ON location:update from User A:                              │ │
│  │    IF User A ghostMode === true:                              │ │
│  │      DO NOT broadcast to ANY room                             │ │
│  │      RETURN immediately                                       │ │
│  │                                                               │ │
│  │    FOR each friend of User A:                                 │ │
│  │      IF friend has User A blocked:                            │ │
│  │        SKIP                                                   │ │
│  │      EMIT location:update to friend's socket                  │ │
│  │                                                               │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                         │                                         │
│                         ▼                                         │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │  Layer 4: Client (defensive — should never be needed)        │ │
│  │                                                               │ │
│  │  IF marker.serviceType === 'dating'                           │ │
│  │    AND marker has exact (non-blurred) coordinates:            │ │
│  │    LOG ERROR (this is a backend bug)                          │ │
│  │    DO NOT RENDER (fail safe)                                  │ │
│  │                                                               │ │
│  │  Client privacy is DEFENSE IN DEPTH only.                     │ │
│  │  The primary enforcement is Layer 1-3.                        │ │
│  └─────────────────────────────────────────────────────────────┘ │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### 9.3 Privacy Verification Tests (AR-07 Deliverable)

```
TEST SUITE: Privacy Enforcement Verification

  describe('Ghost Mode Enforcement', () => {
    it('ghost user excluded from /api/map/data response')
    it('ghost user excluded from WebSocket location:update broadcasts')
    it('ghost user excluded from /api/location/nearby-users')
    it('ghost mode activation acknowledged by server before UI confirms')
    it('ghost mode survives WebSocket reconnection')
    it('API direct call cannot retrieve ghost user coordinates')
  })

  describe('Dating Location Blur', () => {
    it('dating markers have coordinates randomized within 1km')
    it('repeated requests return different coordinates (not cached exact)')
    it('direct API call for dating profile returns blurred coordinates')
    it('WebSocket dating updates use blurred coordinates')
  })

  describe('Visibility Enforcement', () => {
    it('visibility=nobody markers excluded from all responses')
    it('visibility=friends markers only returned to friends')
    it('visibility=specific markers only returned to sharedWith users')
    it('expired sharedWith entries are not returned')
  })
```

### 9.4 Data Protection Summary

| Data | Protection | Enforcement Point |
|------|-----------|-------------------|
| User exact location (ghost) | Complete redaction | DB query filter |
| User exact location (dating) | 1km random blur | Service layer |
| User location (friends-only) | ACL filter | DB query + friendship check |
| User location (specific share) | ACL filter + expiry | DB query + sharedWith check |
| User movement history | 90-day auto-delete | MongoDB TTL index |
| API keys (MapTiler, etc.) | Server-side only | Never exposed to client |
| JWT tokens | HttpOnly cookies or secure storage | Auth middleware |
| WebSocket auth | Token on handshake | Socket middleware |

### 9.5 Threat Model (Map-Specific)

| Threat | Mitigation |
|--------|-----------|
| Client spoofs location (sends fake coords) | Movement threshold (10m min) + rate limit (20 writes/15min) |
| Client requests other user's exact location | Privacy filter at DB query level — data never reaches response |
| WebSocket replay attack | Token validation on every connection + message timestamps |
| Cache poisoning (Redis) | Cache stores only privacy-filtered data — never raw |
| Coordinate precision leak via timing | Blur applied before any response — no timing difference |
| Mass scraping via /api/map/data | Rate limiting (100 req/15min) + optional auth |

---

## 10. Implementation Roadmap

### 10.1 Phase-to-Architecture Mapping

```
MILESTONE M1 (Baseline & Audit)
├── AR-06: Document backend authority (this document)  ✓
├── AR-07: Audit ghost mode enforcement path
└── AR-07: Audit dating blur enforcement path

MILESTONE M2 (Foundation Solid)
├── PF-01: Fix useMemo dependency arrays
├── PF-02: Verified correct filtering after PF-01
├── PF-06: Implement adaptive radius computation
├── PF-07: Remove 37 console.log + add ESLint rule
├── AR-01: Add bounds parameter to API call
├── AR-03: Viewport-only marker rendering (Stage 1 pipeline)
├── AR-04: Client-side WS viewport filter
├── SC-01: Priority-based rendering (Stage 3 pipeline)
├── SC-03: Background buffer for out-of-viewport WS updates
├── PF-03: Verify chunkedLoading performance
└── PF-04: Lazy image loading for marker avatars

MILESTONE M3 (Requirements Complete)
├── UX-03: OSRM distance in DetailPanel
├── UX-05: Server search fallback in SearchAutocomplete
├── MF-03: "Beyond your area" search results section
├── AR-01 medium: Geohash partitioning (if scale demands)
└── AR-07: Privacy verification test suite

MILESTONE M4+ (Performance & Quality Gate)
├── AR-01 long: Spatial streaming (if scale demands)
├── Lighthouse ≥ 90 stable across 3 runs
└── 60 fps verified during sustained interaction
```

### 10.2 Dependencies and Critical Path

```
CRITICAL PATH (M2):

  Week 1: PF-01 → PF-02 → PF-07 (bug fix + code quality)
     │
     ▼
  Week 2: PF-06 + AR-01 (adaptive radius + viewport bounds)
     │
     ▼  
  Week 3: AR-03 + SC-01 (marker pipeline: viewport filter + priority)
     │
     ▼
  Week 4: AR-04 + SC-03 (WebSocket viewport filter)
     │
     ▼
  Week 5: PF-04 + PF-03 (image lazy load + cluster verification)


PARALLEL TRACK (M1 → M2):
  
  AR-07: Privacy audit (can proceed independently)
  AR-06: Documentation (complete — this document)
```

### 10.3 Architecture Verification Checklist

Before each milestone gate, verify:

| Check | Method | Pass Criteria |
|-------|--------|---------------|
| No new dependencies added | `diff package.json` | Zero new entries |
| All code in map/v2/ | `find` for new map files outside v2 | Zero results |
| No frozen files modified | `git diff` on frozen file list | Zero changes |
| Performance budget | Lighthouse CI | ≥ 90 |
| Privacy enforcement | AR-07 test suite | All tests pass |
| WebSocket contract preserved | Integration tests | All event shapes unchanged |
| localStorage keys preserved | Unit tests | Keys/schemas unchanged |
| Bundle split intact | `vite-plugin-visualizer` | Three.js in separate chunk |

---

## Appendix A: Design Token Reference

| Token | Value | Usage |
|-------|-------|-------|
| Glass background | `rgba(16,12,30,0.88)` | All overlay panels |
| Glass border | `rgba(124,58,237,0.24)` | Panel borders |
| Glass blur | `backdrop-filter: blur(20px) saturate(2.1)` | Panel backgrounds |
| Elevation shadow | `0 8px 32px rgba(0,0,0,0.55)` | Floating elements |
| Primary text | `#f0eeff` | Headers, labels |
| Secondary text | `#9d97b8` | Descriptions, hints |
| Accent violet | `#7c3aed` | CTAs, active states |
| Page background | `#09080f` | App background |
| UI font | `'Outfit', sans-serif` | All UI text |
| Data font | `'JetBrains Mono', monospace` | Coordinates, distances |

---

## Appendix B: Service Type Configuration

| Type | Colour Gradient | Priority | Category |
|------|----------------|----------|----------|
| userLocation | Violet (pulsing) | 100 | Personal |
| friends | Cyan | 90 | Social |
| dating | Pink/purple | 60 | Social |
| groups | Purple | 55 | Social |
| events | Orange | 80 | Events |
| activities | Green | 50 | Events |
| meetings | Teal | 70 | Events |
| voice | Indigo | 75 | Events |
| businesses | Blue | 40 | Business |
| marketplace | Yellow/orange | 30 | Business |
| workspaces | Gray/blue | 25 | Business |
| food | Red/orange | 40 | Business |
| entertainment | Purple/pink | 40 | Utility |
| culture | Purple/pink | 35 | Utility |
| transport | Blue/gray | 20 | Utility |
| health | Green/teal | 20 | Utility |

---

## Amendment History

| Date | Section | Change | Author |
|------|---------|--------|--------|
| 2026-06-02 | All | Initial creation | Architecture review |
| 2026-06-02 | 2 (Frontend), 9 (Security) | ACR-001: Route-based code splitting added to bundle architecture. ACR-002: Ghost mode flow corrected from WS-ack to HTTP-ack. | Planning validation |

---

## ACR Amendments

### Bundle Architecture Amendment (ACR-001: PF-09)

The frontend bundle architecture is amended to include route-based code splitting:

```
Build Output (Post PF-09):
├── react-vendor.js      — React, ReactDOM, React Router (~54KB gzip)
├── map-vendor.js        — Leaflet, react-leaflet, markercluster (~45KB gzip)
├── three-vendor.js      — Three.js, R3F, Drei (~221KB gzip, lazy only)
├── index.js             — App shell + router skeleton (<100KB gzip target)
├── page-location.js     — Map page (lazy-loaded on /location route)
├── page-meetings.js     — Meetings page (lazy-loaded)
├── page-events.js       — Events page (lazy-loaded)
├── page-*.js            — All other routes (lazy-loaded individually)
└── index.css            — Styles (consider per-route CSS later)
```

**Implementation pattern**:
```jsx
// App.jsx (conceptual — not production code)
const Location = lazy(() => import('./pages/Location'));
const Meetings = lazy(() => import('./pages/meetings/Meeting'));
// ... all page routes

<Suspense fallback={<RouteLoadingSpinner />}>
  <Routes>
    <Route path="/location" element={<Location />} />
    ...
  </Routes>
</Suspense>
```

**Constraint**: `manualChunks` config for react-vendor, map-vendor, and three-vendor MUST be preserved. Route splitting adds dynamic chunks alongside the manually-defined vendor chunks.

### Ghost Mode Flow Amendment (ACR-002: AR-07)

The ghost mode toggle flow in Section 9 (Security Architecture) is corrected:

**Corrected Flow**:
```
User taps ghost toggle
  → UI shows loading state (spinner on toggle)
  → Client sends: PUT /api/location/privacy { ghostMode: true }
  → Server updates MongoDB: Location.findOneAndUpdate({ user: userId }, { ghostMode: true })
  → Server responds: HTTP 200 { success: true, settings: { ghostMode: true } }
  → Client receives HTTP 200
  → UI confirms: GhostModeBanner renders, toast shows "Ghost mode activated"
  → useMapState persists to localStorage

IF HTTP fails (timeout 5s, non-200, network error):
  → UI reverts: toggle returns to off position
  → Error toast: "Could not activate ghost mode. Try again."
  → No localStorage change
  → No banner rendered
```

**Key correction**: The original architecture stated "WS-first invariant" implying WebSocket acknowledgement. Investigation confirms ghost mode uses HTTP (`PUT /api/location/privacy`), not WebSocket. The privacy principle (ARCH-4: server confirms before UI) is unchanged — only the transport mechanism is corrected.

**Backend endpoint** (already exists, no changes needed):
- Path: `PUT /api/location/privacy`
- Auth: Required (JWT)
- Body: `{ ghostMode: boolean }`
- Response: `{ success: true, settings: { ghostMode, visibility, ... } }`
- File: `src/controllers/locationController.js:522-572`

---

*End of Location Services V2 Architecture. Awaiting Human Operator approval.*
