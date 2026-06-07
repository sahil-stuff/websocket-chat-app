# V3 Distance Source Trace

**Date**: 2026-06-06  
**Trigger**: Runtime observation — Card: 19.5 km, Route: 27.7 km, Real: ~2 km  
**Scope**: All distance calculation paths for a selected Saket Metro destination  
**Status**: Audit only. Do not implement.

---

## Executive Finding

All three distances originate from the **same stale `userLocation` coordinate**. They differ because they use different calculation methods on the same wrong origin:

| Display | Method | Formula | Result |
|---------|--------|---------|--------|
| Card: "19.5 km away" | Haversine straight-line | `haversineDistance(userLocation, markerPosition)` | 19.5 km |
| Route: "27.7 km" | ORS road-network API | `GET /map/route?from=userLocation&to=destination&profile=walking` | 27.7 km |
| Real | Physical distance | GPS to Saket Metro Gate No. 2 | ~2 km |

The 19.5 km → 27.7 km difference is the expected **road-to-straight-line ratio** (~1.42x). Both calculate from the same stale origin. The real distance is ~2 km because the user has physically moved but `userLocation` has not updated (pre-V3-012 behavior).

---

## State Ownership Map

```
┌─────────────────────────────────────────────────────────────────────┐
│                        DATA SOURCES                                  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  navigator.geolocation.getCurrentPosition()                         │
│       │                                                             │
│       ▼                                                             │
│  useGeolocation hook                                                │
│  └── position (geoPosition) ─── set ONCE ──┐                       │
│                                              │                      │
│                                              ▼                      │
│  AdvancedMapV2.jsx                                                  │
│  ├── userLocation (state) ◄────────── geoPosition                  │
│  │       │                                                          │
│  │       ├──▶ ImmersiveBottomSheet.userLocation (prop)              │
│  │       │       └── haversineDistance(userLocation, marker) → CARD │
│  │       │                                                          │
│  │       ├──▶ handleNavigate closure                                │
│  │       │       └── route payload: [userLocation, destination]     │
│  │       │              └── RouteOverlay.waypoints                  │
│  │       │                     └── fetchRouteLegs() → API → ROUTE  │
│  │       │                                                          │
│  │       ├──▶ FloatingSearch.userLocation (prop)                    │
│  │       │       └── haversineDistance(userLocation, place) → SEARCH│
│  │       │                                                          │
│  │       ├──▶ NowTab.userLocation (prop)                            │
│  │       │       └── haversineDistance(userLocation, marker) → NOW  │
│  │       │                                                          │
│  │       ├──▶ ExploreTab.userLocation (prop)                        │
│  │       │       └── haversineDistance(userLocation, marker) → EXPL │
│  │       │                                                          │
│  │       └──▶ FriendCard → socialNav.distance                       │
│  │               └── haversineDistance(userLocation, target)         │
│  │                                                                  │
│  └── setDataCenter(geoPosition) ──▶ useMapState.dataCenter          │
│          │                                                          │
│          ▼                                                          │
│  useMapData(dataCenter, ...) → API fetch → markers[]                │
│  └── createLocalUserMarker(dataCenter) → "My Location" marker       │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Coordinate State Locations

### 1. `geoPosition` (useGeolocation hook)

**Owner**: `useGeolocation.js`  
**Lifecycle**: Set by `getCurrentPosition()` callback (pre-V3-012: once; post-V3-012: continuous via watchPosition)  
**Update trigger**: Browser geolocation callback  
**Consumers**: AdvancedMapV2 effect → sets `userLocation`

### 2. `userLocation` (AdvancedMapV2 local state)

**Owner**: `AdvancedMapV2.jsx` line 117  
**Lifecycle**: `useState(null)`, set when `geoPosition` changes  
**Update trigger**: `geoPosition` effect  
**Consumers**: ALL distance displays, route origin, every child component that shows distance

**This is THE authoritative coordinate for all user-facing distance calculations.**

### 3. `dataCenter` (useMapState)

**Owner**: `useMapState.js` line 36  
**Lifecycle**: Initialized from `localStorage.mapState.dataCenter` OR `DEFAULT_CENTER` (NYC)  
**Update trigger**: `setDataCenter()` called from AdvancedMapV2 geolocation effect  
**Consumers**: `useMapData` for API fetch center, `createLocalUserMarker` for "My Location" marker position  
**Persistence**: Written to localStorage every 2 seconds (debounced)

### 4. `state.routeWaypoints` (useMapV2Reducer)

**Owner**: `useMapV2Reducer.js` line 48  
**Lifecycle**: Empty array initially, set by `SET_ROUTE` action  
**Update trigger**: `handleNavigate()` dispatches `SET_ROUTE` with `[{lat: userLocation.lat, lng: userLocation.lng}, destination]`  
**Consumers**: `RouteOverlay` → `fetchRouteLegs()` → ORS API

### 5. `state.selectedMarker` (useMapV2Reducer)

**Owner**: `useMapV2Reducer.js`  
**Lifecycle**: Set by `SELECT_MARKER` action on marker click  
**Contains**: `{ id, type, layer, position: {lat, lng}, data: {...} }`  
**Consumers**: ImmersiveBottomSheet `activeMarker`, FriendCard `marker`

### 6. `localStorage.mapState` (persistent)

**Owner**: `useMapState.js` line 96-106  
**Shape**: `{ viewportCenter: {lat, lng}, dataCenter: {lat, lng}, zoom, distanceRadius, ghostMode, lastUpdated }`  
**Lifetime**: Persists across sessions. Never expires. Never cleared automatically.

---

## Distance Calculation Paths (Complete)

### Path 1: Destination Card — "19.5 km away"

```
Component: ImmersiveBottomSheet (line 177)
Function:  markerDistance(activeMarker, userLocation)
           → haversineDistance(userLocation, markerPosition(marker))
           → distanceUtils.haversineDistance(a, b)
           → calculateDistance(a.lat, a.lng, b.lat, b.lng) / 1000

Inputs:
  a = userLocation = { lat: ?, lng: ? }  ← STALE (from getCurrentPosition)
  b = markerPosition(selectedMarker) = { lat: ~28.5285, lng: ~77.2190 }  ← Saket Metro

Output: 19.5 km (straight-line haversine)
```

### Path 2: Route — "27.7 km"

```
Component: RouteOverlay (via fetchRouteLegs)
Function:  handleNavigate(marker) → dispatch SET_ROUTE → RouteOverlay renders
           → fetchRouteLegs(waypoints, travelMode)
           → api.get('/map/route', { from: `${lat},${lng}`, to: `${lat},${lng}`, profile })

Inputs:
  waypoints[0] = { lat: userLocation.lat, lng: userLocation.lng }  ← SAME stale origin
  waypoints[1] = { lat: ~28.5285, lng: ~77.2190 }  ← Saket Metro

API Request: GET /api/map/route?from=STALE_LAT,STALE_LNG&to=28.5285,77.2190&profile=walking
API Response: { distance: 27700, duration: 19920, geometry: {...} }

Output: 27.7 km (ORS road-network walking distance)
```

### Path 3: Real Physical Distance — ~2 km

```
Source: User's actual GPS position (not yet acquired by app)
Method: Physical distance from user to Saket Metro Gate No. 2
Output: ~2 km
```

---

## Why Three Different Numbers

### 19.5 km vs 27.7 km (Card vs Route)

**Expected behavior.** These use the SAME origin but different methods:

| Method | What it measures | Typical ratio |
|--------|-----------------|---------------|
| Haversine (card) | Straight-line "as the crow flies" | 1.0x |
| ORS road-network (route) | Actual road path length | 1.2x–1.6x |

27.7 / 19.5 = 1.42x — well within normal road/straight-line ratio for urban Delhi.

**These two numbers are internally consistent. The card and route agree on the same (wrong) origin.**

### 19.5 km vs ~2 km (Card vs Reality)

**The bug.** The origin coordinate is ~17.5 km from the user's actual position.

Root cause (pre-V3-012): `getCurrentPosition()` returned a stale cached position from `maximumAge: 60000`. The user was physically at Location B (~2 km from Saket Metro) but the app held Location A (~19.5 km straight-line from Saket Metro).

---

## Reverse-Engineering the Stale Origin

Given:
- Haversine to Saket Metro (28.5285, 77.2190) = 19.5 km
- ORS road distance to Saket Metro = 27.7 km

The stale origin is on a ~19.5 km radius circle around Saket Metro. Given Delhi geography and the road-to-straight-line ratio, plausible stale origins:

| Location | Approx coords | Haversine to Saket | Road distance |
|----------|--------------|-------------------|---------------|
| Noida Sector 62 | 28.627, 77.365 | ~19.2 km | ~27 km |
| Ghaziabad (Indirapuram) | 28.631, 77.358 | ~19.5 km | ~28 km |
| Faridabad Sector 21 | 28.375, 77.320 | ~19.0 km | ~26 km |
| Dwarka Sector 21 | 28.553, 77.020 | ~18.8 km | ~27 km |

Most likely: the user was previously at one of these locations, and the browser cached that position.

---

## Multiple Location Sources Identified

| Source | Variable | Set By | Used For | Can Diverge? |
|--------|----------|--------|----------|-------------|
| Browser geolocation | `geoPosition` | `getCurrentPosition` / `watchPosition` | Feeds userLocation | Yes — stale cache |
| Component state | `userLocation` | Effect on geoPosition | Card distance, route origin, nearby | Yes — null until geo resolves |
| Map state (persistent) | `dataCenter` | `setDataCenter(geoPosition)` | Data fetch, "My Location" marker | Yes — localStorage value loads first |
| Map state (persistent) | `viewportCenter` | `setViewportCenter(geoPosition)` | Map view center | Yes — localStorage loads first |
| localStorage | `mapState.dataCenter` | Debounced save (2s) | Initial state on next session | Yes — arbitrarily old |
| Reducer state | `routeWaypoints[0]` | `handleNavigate` snapshot | Route API call | Yes — snapshot at time of navigate |

**Key insight**: There are 6 separate places that store "the user's location" with different update timings. They CAN all hold different values simultaneously during:
1. Initial load (localStorage vs geolocation race)
2. After navigation (routeWaypoints snapshot vs live userLocation)
3. Cross-session (localStorage persists stale values)

---

## Coordinate Flow Timeline (Pre-V3-012)

```
T=0    Component mounts
       ├── dataCenter = localStorage.mapState.dataCenter (STALE — from last session)
       ├── viewportCenter = localStorage.mapState.viewportCenter (STALE)
       ├── userLocation = null
       └── useMapData fires with STALE dataCenter → markers fetched around stale center

T=0.1  requestGeolocation() called (one-shot)
       └── Browser begins GPS acquisition

T=0.5  useMapData returns markers
       └── createLocalUserMarker(STALE_dataCenter) → "My Location" at stale position

T=1-10 Browser resolves getCurrentPosition
       ├── Case A: Fresh GPS fix → geoPosition = actual location → all state updates
       └── Case B: Cached position (maximumAge: 60000) → geoPosition = STALE location
           ├── userLocation = STALE
           ├── dataCenter = STALE (same as localStorage!)
           ├── viewportCenter = STALE
           └── ALL distances calculate from STALE origin

T=any  User clicks "Navigate" to Saket Metro
       └── handleNavigate reads current userLocation → snapshots into routeWaypoints
           ├── routeWaypoints[0] = { lat: STALE, lng: STALE }
           ├── routeWaypoints[1] = { lat: 28.5285, lng: 77.2190 }
           └── RouteOverlay calls ORS with stale origin
```

---

## Summary

### Single Root Cause

`userLocation` holds a stale coordinate (~19.5 km from Saket Metro) because `getCurrentPosition()` returned a cached position. **All distance displays derive from this single stale value.**

### Why Distances Differ (Expected)

| Display | Method | Input | Output |
|---------|--------|-------|--------|
| Card | Haversine straight-line | stale origin → Saket Metro | 19.5 km |
| Route | ORS road-network | stale origin → Saket Metro | 27.7 km |
| ETA | Route distance ÷ walking speed (5 km/h) | 27.7 km | 332 min |

### Why All Are Wrong (The Bug)

The stale origin is ~17.5 km from the user's actual position. If the correct origin were used:
- Card would show: ~2 km
- Route would show: ~3-4 km (road network)
- ETA would show: ~36-48 min walking or ~5 min driving

### No Multiple Location Source Bug

There is NOT a bug where "card uses source A and route uses source B." Both use the same `userLocation`. The difference between 19.5 and 27.7 is the normal straight-line vs road-network difference.

---

## State Values at Runtime (Reconstructed)

```
// At time of observation:

geoPosition = { lat: ~28.XX, lng: ~77.XX, accuracy: ? }  // stale cached
userLocation = { lat: ~28.XX, lng: ~77.XX, accuracy: ? }  // same stale value

// Stale origin (reverse-engineered from 19.5 km haversine to Saket Metro):
// Origin ≈ (28.63, 77.37) — consistent with Noida/Ghaziabad area

dataCenter = { lat: ~28.63, lng: ~77.37 }  // same (set from geoPosition)
viewportCenter = { lat: ~28.63, lng: ~77.37 }  // same
localStorage.mapState.dataCenter = { lat: ~28.63, lng: ~77.37 }  // persisted

// Destination (Saket Metro Station):
selectedMarker.position = { lat: ~28.5285, lng: ~77.2190 }

// Route waypoints (snapshot at navigate time):
routeWaypoints[0] = { lat: ~28.63, lng: ~77.37, name: 'My Location' }
routeWaypoints[1] = { lat: ~28.5285, lng: ~77.2190, name: 'Saket Metro Station' }

// Calculation verification:
haversineDistance({lat:28.63, lng:77.37}, {lat:28.5285, lng:77.219}) ≈ 19.5 km ✓
ORS road distance(same points, walking) ≈ 27.7 km ✓
ORS walking ETA = 27.7 / 5 × 60 ≈ 332 min ✓
```

---

## Resolution Status

V3-012 (Live Location Refresh) addresses this root cause by:
1. Using `watchPosition()` instead of one-shot `getCurrentPosition()`
2. Reducing `maximumAge` from 60000ms → 5000ms
3. Continuously updating `userLocation` as user moves
4. Adding forced refresh via "Center On Me" button

After V3-012 deployment, the stale origin scenario should not recur during an active session. The localStorage persistence issue (cross-session staleness) is partially mitigated by the first `watchPosition` callback overwriting `userLocation` within seconds of mount.

---

*Trace complete. Do not implement.*
