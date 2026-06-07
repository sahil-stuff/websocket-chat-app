# V3 Current Location Audit

**Date**: 2026-06-06  
**Trigger**: Runtime observation — User is physically ~2 km from Saket Metro Gate No. 2, but app displays 26.3 km / 31 min  
**Scope**: Full trace from geolocation acquisition → route origin coordinates  
**Status**: Audit only. Do not implement.

---

## Executive Finding

The route origin (`userLocation`) is a **one-shot stale coordinate** captured once at component mount via `getCurrentPosition()`. It is **never refreshed** during the session. If the initial fix acquired coarse (IP-based or cached) coordinates, or if the user's device returned a cached position from up to 60 seconds prior (allowed by `maximumAge: 60000`), the route origin will be permanently incorrect for the entire session.

The 26.3 km distance at 31 min confirms **driving mode** (26.3 ÷ 50 km/h × 60 = 31.6 min). The distance is correct **for the wrong origin**. The origin is stale, not the destination.

---

## Complete Data Flow Trace

### 1. Geolocation Acquisition

**File**: `client/src/hooks/useGeolocation.js`

**Method**: `getCurrentPosition()` (one-shot, NOT continuous)

**Configuration**:
```javascript
const DEFAULT_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000,        // Give up after 10s
  maximumAge: 60000,     // Accept cached position up to 60s old
};
```

**Critical finding**: `maximumAge: 60000` means the browser may return a **60-second-old cached position** without making a fresh GPS fix. On mobile, this can be:
- The position from the last app that used GPS (e.g., Google Maps opened 30s ago in a different area)
- An IP-based coarse location (city-level, can be 10-30+ km off)
- A WiFi-based location from a different floor/building

**What `watchPosition()` would do**: Continuously update coordinates as GPS refines. The hook exposes `watchPosition()` but it is **never called**.

---

### 2. Geolocation → userLocation Flow

**File**: `client/src/components/map/v2/AdvancedMapV2.jsx` (lines 116-134)

```javascript
// Line 116: Destructure hook
const { position: geoPosition, getCurrentPosition: requestGeolocation } = useGeolocation();
const [userLocation, setUserLocation] = useState(null);

// Line 120-122: Request position ONCE on mount
useEffect(() => {
  requestGeolocation();   // ← ONE-SHOT, never called again
}, [requestGeolocation]);

// Line 124-134: When position arrives, set everything
useEffect(() => {
  if (geoPosition) {
    setUserLocation(geoPosition);        // ← Sets route origin
    setDataCenter(geoPosition);          // ← Sets data fetch center
    setViewportCenter(geoPosition);      // ← Sets map view
    if (!hasAutoCentered.current && mapInstance) {
      mapInstance.flyTo([geoPosition.lat, geoPosition.lng], 14, { duration: 1.2 });
      hasAutoCentered.current = true;
    }
  }
}, [geoPosition, setDataCenter, setViewportCenter, mapInstance]);
```

**Critical finding**: 
- `requestGeolocation()` is called exactly **once** (mount effect with stable reference)
- `geoPosition` is set once and never updated
- `userLocation` is set once and becomes the permanent route origin
- **No continuous location tracking exists**
- **No mechanism to refresh location** (no button, no timer, no watchPosition)

---

### 3. localStorage Fallback Chain

**File**: `client/src/hooks/useMapState.js` (lines 36-47)

**Initial state before geolocation resolves**:
```javascript
const DEFAULT_CENTER = { lat: 40.7128, lng: -74.0060 }; // New York City

const [dataCenter, setDataCenterState] = useState(() => {
  const saved = localStorage.getItem('mapState');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return parsed.dataCenter || parsed.center || DEFAULT_CENTER;
    } catch {}
  }
  return DEFAULT_CENTER;
});
```

**Fallback hierarchy**:
1. `localStorage.mapState.dataCenter` (from last session — could be hours/days old)
2. `localStorage.mapState.center` (backward compat — even older)
3. `DEFAULT_CENTER` = New York City (40.7128, -74.0060)

**Critical finding**: Between component mount and geolocation resolution (0-10 seconds), the `dataCenter` is either:
- A stale coordinate from the last session (persisted to localStorage)
- NYC coordinates (40.7128, -74.0060) if localStorage is empty

This means the data fetch (`useMapData`) fires immediately with stale coordinates, then updates when geolocation resolves.

---

### 4. Route Origin Coordinates

**File**: `client/src/components/map/v2/AdvancedMapV2.jsx` (lines 300-328)

```javascript
const handleNavigate = useCallback((marker) => {
  const position = marker?.position || marker?.data?.position;
  if (!position) return;

  const destination = { lat: position.lat, lng: position.lng, name: ... };

  if (userLocation) {
    dispatch({
      type: ACTIONS.SET_ROUTE,
      payload: [
        { lat: userLocation.lat, lng: userLocation.lng, name: 'My Location' },  // ← ORIGIN
        destination,
      ],
    });
  }
}, [dispatch, userLocation]);
```

**The route origin is exactly `userLocation.lat` and `userLocation.lng`** — the one-shot value from `getCurrentPosition()`.

---

### 5. What Coordinates Are Being Used

Based on the evidence:

| Coordinate | Source | Value (runtime) |
|------------|--------|-----------------|
| **Origin lat** | `userLocation.lat` from `getCurrentPosition()` | Unknown — stale |
| **Origin lng** | `userLocation.lng` from `getCurrentPosition()` | Unknown — stale |
| **Destination lat** | Marker position (Saket Metro) | ~28.5285 |
| **Destination lng** | Marker position (Saket Metro) | ~77.2190 |

The origin is whatever `getCurrentPosition()` returned on mount. Given the user is ~2 km from Saket Metro but the route shows 26.3 km, the origin is approximately **24.3 km from the user's actual current position**.

**Possible stale origins that produce ~26 km distance from Saket Metro**:
- Noida Sector 62/63 area (~28.63, 77.37) → ~26 km to Saket Metro via road
- Gurgaon Sector 18/21 (~28.49, 77.07) → ~25 km to Saket Metro via road
- Ghaziabad (~28.66, 77.42) → ~28 km to Saket Metro via road
- A previously visited location cached by the browser

---

### 6. Does Current Location Update Continuously?

**No.** 

| Mechanism | Available | Used | Effect |
|-----------|-----------|------|--------|
| `getCurrentPosition()` | Yes | Once on mount | One-shot fix |
| `watchPosition()` | Exposed by hook | **Never called** | No continuous tracking |
| Timer-based re-fetch | Not implemented | — | — |
| User-triggered refresh | Not implemented | — | — |
| Socket location broadcast | Exists (`broadcastLocation`) | Only sends, doesn't receive own | — |

**The user's location is frozen at whatever was returned by the first and only `getCurrentPosition()` call.**

---

### 7. Why 26.3 km Instead of ~2 km

**Root cause**: The `getCurrentPosition()` call returned a stale/cached position that is ~24+ km from the user's actual current position.

**Contributing factors**:

| Factor | Evidence | Impact |
|--------|----------|--------|
| `maximumAge: 60000` | useGeolocation.js line 6 | Browser can return 60s-old cached position |
| One-shot only | `requestGeolocation()` called once | No chance to refine with fresh GPS fix |
| No watchPosition | Hook exposes it, never called | Position never improves during session |
| localStorage persistence | useMapState.js line 96-106 | Stale coords survive across sessions |
| No accuracy check | `geoPosition.accuracy` captured but unused | Coarse positions (1000m+) accepted silently |
| No "recenter" refresh | No UI to re-request location | User cannot manually fix stale origin |

**Scenario reconstruction**:
1. User opened the app (or last opened it) when physically at Location A (~24 km from Saket Metro)
2. Browser's `getCurrentPosition()` returned cached coordinates from Location A (within maximumAge: 60s)
3. User physically moved to within ~2 km of Saket Metro
4. App still holds Location A as `userLocation` because no refresh mechanism exists
5. User requests route → origin = Location A → distance = 26.3 km (correct for that origin)

---

### 8. ETA Verification

26.3 km at 31 min → speed = (26.3 / 31) × 60 = **50.9 km/h**

This matches `TRAVEL_MODES.driving.speed = 50` in constants.js (line 155).

**Confirms**: User is in **driving mode** (not walking). The previous audit found walking mode as default. Either:
- The user manually switched to driving, or
- The travel mode persisted from a prior route

---

## Summary of Findings

### Primary Root Cause

**`userLocation` is acquired once via `getCurrentPosition()` with `maximumAge: 60000` and never refreshed.** The browser returned a cached/stale position from a previous physical location. The route correctly calculates 26.3 km from that stale origin to Saket Metro.

### What Is NOT Wrong

| Component | Status | Evidence |
|-----------|--------|----------|
| Destination coordinates | Correct | Saket Metro geocoding is accurate |
| Route calculation | Correct | 26.3 km driving = 31 min at 50 km/h ✓ |
| ORS API | Working | Got driving route (not straight-line fallback) |
| Travel mode | Driving | 31 min confirms driving speed |
| Distance formula | Correct | Road-network distance from ORS |

### What IS Wrong

| Issue | Severity | Root Cause |
|-------|----------|------------|
| **Origin is stale** | **Critical** | `getCurrentPosition()` called once, never updated |
| **No continuous tracking** | **Critical** | `watchPosition()` available but unused |
| **maximumAge too high** | High | 60s allows very stale cached positions |
| **No accuracy validation** | High | Accepts coarse IP-based locations silently |
| **No refresh mechanism** | High | No button/timer to re-acquire location |
| **localStorage ghost** | Medium | Old coordinates persist across sessions |

---

## Severity Assessment

| Finding | Severity | Category |
|---------|----------|----------|
| One-shot location (no watchPosition) | **Critical** | Architecture |
| maximumAge: 60000 accepts stale cache | **High** | Configuration |
| No accuracy threshold validation | **High** | Data quality |
| No user-facing refresh button | **High** | UX |
| localStorage persists stale coords | **Medium** | State management |
| "Center On Me" button doesn't re-request geo | **Medium** | UX |

---

## Recommended Fixes (Do Not Implement)

### Fix 1: Use watchPosition Instead of getCurrentPosition (Critical)

Replace the one-shot `getCurrentPosition()` call with `watchPosition()` for continuous updates:
```javascript
useEffect(() => {
  watchPosition();
  return () => clearWatch();
}, [watchPosition, clearWatch]);
```

This gives the browser continuous permission to send improved positions as GPS locks refine.

### Fix 2: Reduce maximumAge (High)

Change from 60000ms to 5000ms (or 0 for always-fresh):
```javascript
const DEFAULT_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 5000,  // Only accept positions < 5 seconds old
};
```

### Fix 3: Validate Accuracy Before Setting Origin (High)

Only accept positions with reasonable accuracy:
```javascript
if (geoPosition && geoPosition.accuracy < 200) {
  setUserLocation(geoPosition);
} else {
  // Show "Waiting for accurate GPS..." indicator
}
```

### Fix 4: Re-request on Navigate (Medium)

Before building the route, re-acquire current position:
```javascript
const handleNavigate = useCallback(async (marker) => {
  requestGeolocation(); // Fresh fix before routing
  // Wait for geoPosition update before dispatching route
});
```

### Fix 5: "Center On Me" Should Re-request Geolocation (Medium)

The existing center button should call `requestGeolocation()` to refresh the stale position.

### Fix 6: Clear localStorage on Session Start (Low)

Or at minimum, validate that localStorage coordinates aren't more than N minutes old before using as initial state.

---

## Conclusion

**The 26.3 km / 31 min display is mathematically correct — for a stale origin point ~24 km from the user's actual position.** The fundamental architecture flaw is that `userLocation` is a frozen snapshot captured once via `getCurrentPosition()` with a permissive 60-second cache window, and no mechanism exists to refresh it as the user moves.

The `useGeolocation` hook already exposes `watchPosition()` — it simply isn't called. This is not a missing capability but an unused one.

---

*Audit complete. Do not implement.*
