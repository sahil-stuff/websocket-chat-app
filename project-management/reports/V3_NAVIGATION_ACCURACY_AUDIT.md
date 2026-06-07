# V3 Navigation Accuracy Audit

**Date**: 2026-06-06  
**Trigger**: Runtime observation — Saket Metro route showing ~27.7 km / ~332 min  
**Scope**: Full trace from user location → route display  
**Status**: Audit only. Do not implement.

---

## Executive Finding

The navigation system has **no single critical bug** causing the Saket Metro anomaly. Instead, a combination of factors produces misleading results:

1. **Default travel mode is `walking`** — 27.7 km at 5 km/h = 332 min. This is **mathematically correct for walking mode**.
2. **No travel mode indicator** in the route summary makes the user assume driving/transit time.
3. **Three inconsistent driving speed constants** exist across the codebase.
4. **Fallback to straight-line with duration=0** when ORS fails goes undetected.

The 27.7 km distance is likely correct (Saket Metro is in south Delhi; if the user's location is in north Delhi or Noida, this distance is plausible). The 332 min ETA is correct *for walking* — the user's mental model expects *driving* or *transit* time (~30-40 min).

---

## Complete Data Flow Trace

### 1. User Current Location Source

**File**: `client/src/components/map/v2/AdvancedMapV2.jsx` (state) + `useGeolocation` hook

**Flow**:
```
navigator.geolocation.getCurrentPosition()
  → { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }
  → stored as `userLocation` in component state
  → used as route origin: { lat, lng, name: 'My Location' }
```

**Configuration**: `enableHighAccuracy: true`, `timeout: 10000ms`, `maximumAge: 60000ms`

**Finding**: Location source is correct (browser geolocation). However:
- `accuracy` field is captured but never validated or displayed
- `maximumAge: 60000ms` means a 1-minute-old cached position is acceptable
- No check for coarse-accuracy (IP-based) fallback

**Verdict**: Origin location is likely correct if GPS is available. No evidence of hardcoded or stale origin.

---

### 2. Destination Selection Source

**File**: `client/src/components/map/v2/AdvancedMapV2.jsx` line 300-329

**Flow** (handleNavigate):
```javascript
const position = marker?.position || marker?.data?.position;
const destination = { lat: position.lat, lng: position.lng, name: ... };
dispatch(SET_ROUTE, [origin, destination]);
```

**For search results** (FloatingSearch → handleGeocodeSelect):
```javascript
position: { lat: place.lat, lng: place.lng }  // from geocoding API
```

**Finding**: Destination coordinates come directly from:
- Marker data (backend-provided lat/lng for map markers)
- Geocoding API response (for address search)

**Verdict**: Destination is correct. Saket Metro coordinates are resolved by geocoding service (Nominatim/Photon). These are reliable.

---

### 3. Search Result Selection Flow

**File**: `client/src/components/map/v2/FloatingSearch.jsx` line 179-196

**Flow**:
```
User types "Saket Metro"
  → useGeocode hook fetches from geocoding API
  → Results shown in dropdown
  → User clicks result
  → handleGeocodeSelect() creates marker: { id, name, type: 'geocode', position: {lat, lng} }
  → Calls onSearchSelect(marker)
  → AdvancedMapV2.handleSearchSelect() dispatches SELECT_MARKER + flyTo
  → User clicks "Navigate" button in detail card
  → handleNavigate(marker) constructs route waypoints
  → Dispatches SET_ROUTE
```

**Finding**: Flow is correct. Geocoded position propagates cleanly to route request.

---

### 4. Route API Request Payload

**File**: `client/src/components/map/v2/routeUtils.js` line 30-63

**Request**:
```
GET /api/map/route
  ?from=28.XXXX,77.XXXX    (user lat,lng)
  ?to=28.5285,77.2190      (Saket Metro approx)
  ?profile=walking          ← DEFAULT!
```

**Profile mapping** (line 31):
```javascript
const profile = PROFILE_MAP[travelMode] || 'walking';
// PROFILE_MAP = { walking: 'walking', cycling: 'cycling', driving: 'driving' }
```

**Finding**: Default `travelMode` in reducer initial state is `'walking'` (useMapV2Reducer.js line 49). User must explicitly switch to driving — there is no automatic mode selection based on distance.

---

### 5. ORS Response Handling

**Backend**: `src/controllers/mapController.js` line 85-198

**Backend flow**:
```
Frontend sends: profile=walking
Backend maps: walking → 'foot-walking' (ORS profile)
ORS returns: { distance: meters, duration: seconds, geometry: {coordinates} }
Backend returns: { success: true, data: { distance, duration, geometry } }
```

**Frontend parsing** (routeUtils.js line 49-55):
```javascript
if (response?.success && response.data?.geometry) {
  const coords = geometry.coordinates.map(([lng, lat]) => [lat, lng]);
  legs.push({ coords, distance, duration, fromApi: true });
}
```

**Finding**: Backend correctly translates profile names (`walking` → `foot-walking`). ORS response is parsed correctly. Distance is in meters, duration in seconds from ORS walking profile.

**Key insight**: ORS returns **walking duration for walking profile**. 27.7 km walking at ~5 km/h = ~332 min. This matches exactly. **The API response is correct for the requested profile.**

---

### 6. Distance Calculation

**Two paths**:

#### Path A: API route available (primary)
```javascript
// routeUtils.js computeRouteSummary (line 66-76)
totalDistanceKm = totalMeters / 1000;  // sum of all leg.distance (from ORS)
```

#### Path B: API fails, fallback (RouteOverlay.jsx line 103-110)
```javascript
// Uses Leaflet's map.distance() instead of haversineMeters()
totalDistanceKm = straightLinePoints.reduce(...map.distance()...) / 1000;
```

**Finding**: When ORS succeeds, distance comes directly from ORS (road-network distance, accurate). When ORS fails, Leaflet's `map.distance()` gives straight-line (haversine) which is shorter than road distance. The 27.7 km is almost certainly ORS road-network walking distance.

**Verdict**: Distance is from API. It's correct for walking route (includes walking path distance, not straight-line).

---

### 7. ETA Calculation

**Two paths**:

#### Path A: API route available (primary)
```javascript
// routeUtils.js computeRouteSummary (line 73-74)
estimatedMinutes = Math.round(totalSeconds / 60);
// totalSeconds = sum of all leg.duration from ORS
```

#### Path B: API fails, fallback (RouteOverlay.jsx line 110)
```javascript
estimatedMinutes = Math.round((totalDistanceKm / modeConfig.speed) * 60);
// modeConfig.speed from constants.js TRAVEL_MODES
```

**Finding**: When ORS succeeds, ETA comes directly from ORS. ORS walking ETA for 27.7 km ≈ 332 min. This is correct.

**The fallback path (Path B) is where speed inconsistency matters**:
- If ORS fails and user is in driving mode:
  - `constants.js` TRAVEL_MODES.driving.speed = 50 km/h → ETA = 33 min
  - But `distanceUtils.js` DRIVING_SPEED = 40 km/h → ETA = 42 min
  - And `useSocialNavigation.js` DRIVING_SPEED_KMH = 35 km/h → ETA = 47 min

---

### 8. Travel Mode Handling

**Default**: `travelMode: 'walking'` (useMapV2Reducer.js line 49)

**Change mechanism**: RouteOverlay renders mode selector buttons (line 139-157). User must click to change.

**Flow**:
```
RouteOverlay → onTravelModeChange(mode)
  → AdvancedMapV2.handleTravelModeChange (line 450)
  → dispatch(SET_TRAVEL_MODE, mode)
  → state.travelMode updates
  → RouteOverlay re-renders with new travelMode
  → fetchRouteLegs re-fires with new profile
  → New ORS request with 'driving'/'cycling' profile
```

**Finding**: Travel mode change works correctly — it triggers a new API request with the appropriate profile. But the **default is walking**, and users may not notice or change it.

---

## Root Cause Analysis: Saket Metro 27.7 km / 332 min

### Primary Root Cause

**The route defaulted to walking mode. The displayed ETA (332 min) is correct for walking 27.7 km.**

Evidence:
- Default `travelMode` = `'walking'` (useMapV2Reducer.js:49)
- API request sent `profile=walking`
- Backend maps to `foot-walking` ORS profile
- ORS returns walking-optimized route with walking ETA
- 27.7 km ÷ 5 km/h = 5.54 hours = 332 min ✓

### Contributing Factors

| Factor | Impact | Evidence |
|--------|--------|----------|
| **Default walking mode** | User sees walking time without realizing | Reducer initial state line 49 |
| **No mode indicator in card** | ImmersiveBottomSheet shows distance but not travel mode | No mode display before route overlay opens |
| **Route panel appears after navigate** | User must tap Navigate first to see/change mode | handleNavigate dispatches route immediately |
| **No distance-based mode suggestion** | 27.7 km trip doesn't auto-suggest driving | No heuristic exists |

### What Is NOT Wrong

| Component | Status | Evidence |
|-----------|--------|----------|
| User location | Correct | Browser geolocation, not hardcoded |
| Destination coordinates | Correct | Geocoding API result for "Saket Metro" |
| API distance | Correct | ORS road-network distance for walking |
| API duration | Correct | ORS walking ETA |
| Profile mapping | Correct | Frontend `walking` → Backend `foot-walking` |
| Response parsing | Correct | distance=meters, duration=seconds, coords swapped |

---

## Secondary Issues Found

### Issue A: Three Inconsistent Driving Speeds

| File | Constant | Value |
|------|----------|-------|
| `constants.js` line 155 | `TRAVEL_MODES.driving.speed` | 50 km/h |
| `distanceUtils.js` line 50 | `DRIVING_SPEED` | 40 km/h |
| `useSocialNavigation.js` line 6 | `DRIVING_SPEED_KMH` | 35 km/h |

**Impact**: When ORS API fails (fallback mode), driving ETA differs by 25-43% depending on which code path calculates it.

**Severity**: Medium — only affects fallback path (ORS down or timeout).

---

### Issue B: Fallback Duration is Zero

**File**: `routeUtils.js` line 24
```javascript
export function straightLineLeg(from, to) {
  return { coords, distance: haversineMeters(from, to), duration: 0, fromApi: false };
}
```

**Impact**: If ORS fails, `computeRouteSummary` sums durations including 0-second legs. `estimatedMinutes = 0`. RouteOverlay then falls into Path B (line 103-110) which recalculates from distance/speed. So the display is correct, but the intermediate `summary.estimatedMinutes = 0` is misleading in code.

**Severity**: Low — display self-corrects via fallback path.

---

### Issue C: Dual Distance Calculation Methods

**Path A** (ORS available): `totalMeters / 1000` from API response  
**Path B** (fallback): `map.distance(L.latLng(...))` (Leaflet method)

Both use haversine formula with Earth radius ≈ 6371 km. No meaningful discrepancy. Leaflet uses `L.LatLng.distanceTo` which is identical to haversine.

**Severity**: None (non-issue upon investigation).

---

### Issue D: OSRM Fallback Uses Frontend Profile Name

**File**: `src/controllers/mapController.js` line 147
```javascript
const url = `${osrmUrl}/route/v1/${routeProfile}/${fromLng},${fromLat};${toLng},${toLat}`;
```

OSRM public server only supports `driving` profile. If `routeProfile` is `walking` or `cycling`, OSRM will return 404 or incorrect results. ORS handles all profiles.

**Impact**: If ORS is down AND user requests walking/cycling, OSRM fallback will fail silently → frontend falls to haversine straight-line.

**Severity**: Low — only affects ORS-down scenario for non-driving modes.

---

## Severity Assessment

| Finding | Severity | Category |
|---------|----------|----------|
| Walking mode default without clear indicator | **High** | UX/Design |
| No auto-suggest mode for long distances | Medium | UX |
| Three inconsistent driving speeds | Medium | Code quality |
| No distance-based mode heuristic | Medium | UX |
| OSRM fallback only supports driving | Low | Backend resilience |
| Fallback duration = 0 (self-corrects) | Low | Code quality |
| GPS accuracy not validated | Low | Edge case |

---

## Recommended Fixes (Do Not Implement)

### Fix 1: Travel Mode Prominence (High Priority)

Show the active travel mode prominently in the route summary BEFORE user opens route panel. Add mode badge to ImmersiveBottomSheet when route is active.

### Fix 2: Distance-Based Mode Suggestion (Medium Priority)

```
if (routeDistanceKm > 5) suggest 'driving'
if (routeDistanceKm > 2 && routeDistanceKm <= 5) suggest 'cycling'  
if (routeDistanceKm <= 2) default 'walking'
```

### Fix 3: Normalize Driving Speed (Medium Priority)

Pick one value (recommend 40 km/h city average). Update all three files:
- `constants.js` TRAVEL_MODES.driving.speed: 50 → 40
- `useSocialNavigation.js` DRIVING_SPEED_KMH: 35 → 40
- `distanceUtils.js` DRIVING_SPEED: already 40 ✓

### Fix 4: Show Active Mode in Route Card (Low Effort)

Add `🚶 Walking · 27.7 km · 332 min` format to make mode obvious. Users currently see `27.7 km · 332 min` with no mode context.

### Fix 5: Validate GPS Accuracy (Low Priority)

If `accuracy > 500m`, show "Location approximate" indicator and suggest user wait for better GPS fix before routing.

---

## Conclusion

**The Saket Metro route display is correct.** The distance (27.7 km) and ETA (332 min) accurately reflect a walking route from the user's location to Saket Metro. The issue is a **UX failure, not a calculation bug**: the system defaults to walking without making this obvious, causing users to interpret the ETA as driving/transit time.

---

*Audit complete. Do not implement.*
