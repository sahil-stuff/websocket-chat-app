# V3 Location Refresh Pipeline Trace

**Date**: 2026-06-07  
**Status**: Root cause identified  
**Symptom**: Google Maps shows correct location (Jewar Bangar), application centers elsewhere (Agra area)  
**Conclusion**: Stale localStorage coordinates survive across sessions and win the race against geolocation  

---

## Executive Summary

The application initializes from **localStorage `mapState`** before the browser geolocation API responds. The geolocation callback then applies a **10-meter movement threshold** and a **0.0001° deduplication guard** that can suppress legitimate coordinate updates when the stale-vs-fresh difference is small in floating-point terms. More critically, **`MapContainer` ignores center prop changes after initial render** — React-Leaflet's `MapContainer` uses `center` only as the initial value. Subsequent updates to `viewportCenter` have no effect on the map tile view unless `mapInstance.flyTo()` is explicitly called. The `flyTo` only fires once (guarded by `hasAutoCentered.current`), so if the map instance isn't ready when the first geo fix arrives, or the stale center is "close enough" to suppress the state update, the map stays centered on the stale location permanently.

---

## Pipeline Stages

### Stage 1: Browser Geolocation Callback

**File**: `client/src/hooks/useGeolocation.js`

```
navigator.geolocation.watchPosition(handlePosition, handleError, {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 5000     ← allows 5-second-old cached positions
})
```

**What happens**:
1. `watchPosition` starts on mount (line 119)
2. Browser MAY return a cached position first (up to `maximumAge: 5000`)
3. Then fires subsequent updates as GPS/WiFi fixes arrive

**Gate: `shouldUpdate(coords)`** (line 63-76):
```javascript
if (!prev) return true;                               // First fix always accepted
if (prev.accuracy && newAccuracy < prev.accuracy * 0.7) return true;  // Better accuracy
const dist = haversineMeters(prev, newPos);
if (dist >= MIN_DISTANCE_METERS) return true;          // MIN_DISTANCE_METERS = 10
return false;                                          // SUPPRESSED
```

**Problem**: If the first callback returns a coarse cached position (e.g., from WiFi), it's accepted as `prev`. If the second callback returns an accurate GPS position that's less than 10 meters from the cached one, it's **suppressed**. This is unlikely to cause the Jewar-vs-Agra discrepancy (those are ~100km apart), so this gate is NOT the primary root cause.

**Output**: `position` state = `{ lat, lng, accuracy }`

---

### Stage 2: `geoPosition` → `userLocation` State

**File**: `client/src/components/map/v2/AdvancedMapV2.jsx` (lines 118-139)

```javascript
const { position: geoPosition, ... } = useGeolocation();
const [userLocation, setUserLocation] = useState(null);    // ← starts null
const hasAutoCentered = useRef(false);

useEffect(() => {
  watchPosition();
  return () => clearWatch();
}, [watchPosition, clearWatch]);

useEffect(() => {
  if (geoPosition) {
    setUserLocation(geoPosition);                          // ← always updates
    if (!hasAutoCentered.current) {
      setDataCenter(geoPosition);                          // ← updates data fetch center
      setViewportCenter(geoPosition);                      // ← updates viewport center state
      if (mapInstance) {
        mapInstance.flyTo([geoPosition.lat, geoPosition.lng], 14, { duration: 1.2 });
        hasAutoCentered.current = true;                    // ← ONE-SHOT
      }
    }
  }
}, [geoPosition, setDataCenter, setViewportCenter, mapInstance]);
```

**Problem 1: Race condition with `mapInstance`**

The `mapInstance` is set by `MapRefGetter` via `onMapReady` callback AFTER `MapContainer` mounts. The effect dependencies are `[geoPosition, setDataCenter, setViewportCenter, mapInstance]`.

Timeline:
```
T=0ms     Component mounts
T=0ms     watchPosition() called
T=50ms    MapContainer renders with stale viewportCenter from localStorage
T=100ms   First geoPosition arrives
T=100ms   Effect fires: geoPosition ✅, mapInstance = null ❌
          → setUserLocation(geoPosition) ✅
          → setDataCenter(geoPosition) ✅
          → setViewportCenter(geoPosition) ✅
          → mapInstance is null → flyTo NOT called
          → hasAutoCentered stays false ← GOOD, will retry
T=200ms   MapContainer fires onMapReady → setMapInstance(map)
T=200ms   Effect re-fires: geoPosition ✅, mapInstance ✅
          → setUserLocation (no-op, same ref)
          → setDataCenter → GATED by 0.0001° threshold (see below)
          → setViewportCenter → GATED by 0.0001° threshold
          → mapInstance ✅ → flyTo called ✅
          → hasAutoCentered = true
```

This path works IF the effect re-fires when `mapInstance` changes. But `geoPosition` is the SAME object reference, so React may skip the effect (same deps). **The effect depends on `geoPosition` being a new reference for each update.**

Looking at `handlePosition` (useGeolocation.js line 88):
```javascript
if (shouldUpdate(coords)) {
  const newPosition = { lat: coords.latitude, lng: coords.longitude, accuracy: newAccuracy };
  setPosition(newPosition);    // ← new object on every accepted fix
}
```

If `shouldUpdate` returns false (position didn't change enough), `setPosition` is never called, so `geoPosition` ref stays the same. The effect won't re-fire.

**However**, the `mapInstance` dependency IS changing (null → instance), so the effect WILL re-fire for that transition. So this race typically resolves. **This is not the primary bug.**

**Problem 2: `setViewportCenter` deduplication**

```javascript
// useMapState.js line 153-161
const setViewportCenter = useCallback((center) => {
  if (!center || typeof center.lat !== 'number' || typeof center.lng !== 'number') return;
  if (center.lat < -90 || center.lat > 90 || center.lng < -180 || center.lng > 180) return;
  setViewportCenterState(prev => {
    if (Math.abs(prev.lat - center.lat) < 0.0001 && Math.abs(prev.lng - center.lng) < 0.0001) {
      return prev; // No meaningful change
    }
    return center;
  });
}, []);
```

0.0001° ≈ 11 meters. This guard is fine for Jewar-vs-Agra (100km apart). **Not the primary bug.**

---

### Stage 3: `viewportCenter` → MapContainer `center` Prop

**File**: `client/src/components/map/v2/MapCore.jsx` (line 122)

```javascript
<MapContainer
  center={[center.lat, center.lng]}    // ← INITIAL VALUE ONLY
  zoom={zoom}
  ...
>
```

**THIS IS THE PRIMARY ROOT CAUSE.**

React-Leaflet's `MapContainer` treats `center` as an **uncontrolled initial value**. It is used ONLY on first render. Subsequent changes to the `center` prop are **completely ignored by `MapContainer`**. The Leaflet docs and React-Leaflet docs both confirm this: `MapContainer` props are immutable after mount.

**Consequence**: Whatever `viewportCenter` is at the moment of first render becomes the permanent map center. The only way to change it afterward is via imperative `mapInstance.flyTo()` / `mapInstance.setView()`.

**Where `viewportCenter` comes from on first render**:

```javascript
// useMapState.js line 22-33
const [viewportCenter, setViewportCenterState] = useState(() => {
  const saved = localStorage.getItem('mapState');
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      return parsed.viewportCenter || parsed.center || DEFAULT_CENTER;
    } catch {
      // invalid JSON ignored
    }
  }
  return DEFAULT_CENTER;    // New York City: { lat: 40.7128, lng: -74.0060 }
});
```

**`viewportCenter` on first render = localStorage `mapState.viewportCenter`**

If `mapState` was last saved when the user was in Agra, the map renders centered on Agra. The `flyTo` in `AdvancedMapV2.useEffect` is the ONLY mechanism that can re-center it — and it has multiple failure modes:

1. **flyTo fires before map tiles load** → animation starts but the visual center may not update cleanly
2. **geoPosition arrives while mapInstance is still null** → `flyTo` deferred until mapInstance arrives, but effect may not re-fire (see Problem 1)
3. **flyTo fires but user pans during animation** → moveend handler fires, `handleMoveEnd` updates `viewportCenter` to the panned location, which gets persisted to localStorage

---

### Stage 4: `dataCenter` → API Fetch Location

**File**: `client/src/hooks/useMapState.js` (line 36-47) + `client/src/hooks/useMapData.js` (line 26-32)

```javascript
// useMapState.js — initialized from localStorage
const [dataCenter, setDataCenterState] = useState(() => {
  const saved = localStorage.getItem('mapState');
  ...
  return parsed.dataCenter || parsed.center || DEFAULT_CENTER;
});

// useMapData.js — uses dataCenter for API fetch
const response = await api.get('/map/data', {
  params: {
    lat: dataCenter.lat,
    lng: dataCenter.lng,
    radius,
    ...
  }
});
```

`dataCenter` is updated by `setDataCenter(geoPosition)` in the auto-center effect, with the same 0.0001° deduplication guard. Since the initial value comes from localStorage, the first API fetch uses the **stale Agra coordinates**.

**Cache key includes coordinates**: `${dataCenter.lat.toFixed(4)},${dataCenter.lng.toFixed(4)},${radius},${layers}`

So even if `dataCenter` is later updated to Jewar, the cache key changes and a fresh fetch happens. **The API fetch side recovers.** But the map view may not.

---

### Stage 5: `viewportCenter` → localStorage Persistence

**File**: `client/src/hooks/useMapState.js` (lines 92-108)

```javascript
useEffect(() => {
  if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
  saveTimerRef.current = setTimeout(() => {
    const state = {
      viewportCenter,
      dataCenter,
      zoom: mapZoom,
      distanceRadius,
      ghostMode,
      lastUpdated: new Date().toISOString()
    };
    localStorage.setItem('mapState', JSON.stringify(state));
  }, 2000);   // ← 2-second debounce
}, [viewportCenter, dataCenter, mapZoom, distanceRadius, ghostMode]);
```

**Problem: Stale coordinates are re-persisted**

If the geolocation fix doesn't update `viewportCenter` (because the stale value was used for MapContainer and `handleMoveEnd` keeps writing the viewport's actual center back), the stale coordinates survive in localStorage and become the initial value for the NEXT session.

**Feedback loop**:
```
Session N:   User in Agra → viewportCenter saved as Agra
Session N+1: User in Jewar → localStorage loads Agra → MapContainer renders Agra
             → geoPosition arrives with Jewar coords
             → flyTo tries to move to Jewar
             → IF flyTo succeeds: moveend fires → viewportCenter = Jewar → saved ✅
             → IF flyTo fails (see failure modes): viewportCenter stays Agra → saved as Agra ❌
Session N+2: Same stale Agra coordinates → cycle repeats
```

---

### Stage 6: Route Origin

**File**: `client/src/components/map/v2/AdvancedMapV2.jsx` (lines 316-333)

```javascript
const handleNavigate = useCallback((marker) => {
  ...
  if (userLocation) {
    dispatch({
      type: ACTIONS.SET_ROUTE,
      payload: [
        { lat: userLocation.lat, lng: userLocation.lng, name: 'My Location' },
        destination,
      ],
    });
  }
}, [dispatch, userLocation]);
```

Route origin uses `userLocation` (from `geoPosition`), NOT `viewportCenter` or `dataCenter`. **Route origin is correct IF geoPosition is correct.** Since `useGeolocation` queries the browser directly, route origin should be accurate (Jewar Bangar). The discrepancy is between the visual map center (stale) and the route origin (fresh).

---

### Stage 7: Detail-Card Distance Calculations

**ImmersiveBottomSheet** (line 39-41):
```javascript
function markerDistance(marker, userLocation) {
  return haversineDistance(userLocation, markerPosition(marker));
}
```

**DetailContent** (line 51-54):
```javascript
const distance = haversineDistance(userLocation, markerLatLng);
```

Both use `userLocation` prop passed from AdvancedMapV2 (line 726). `userLocation` = `geoPosition` from the hook. **Distance calculations use the browser's real-time position, not the stale localStorage center.**

However, the **markers themselves** were fetched around `dataCenter` (potentially stale). So the user sees markers near Agra (stale fetch center) with distances calculated from Jewar (real position), producing very large and confusing distance values.

---

## The Complete Failure Chain

```
┌─────────────────────────────────────────────────────────────────┐
│  1. localStorage has stale mapState from previous session        │
│     viewportCenter: { lat: 27.18, lng: 78.02 }  ← Agra         │
│     dataCenter:     { lat: 27.18, lng: 78.02 }  ← Agra         │
├─────────────────────────────────────────────────────────────────┤
│  2. useMapState initializes from localStorage                    │
│     viewportCenter = Agra                                        │
│     dataCenter = Agra                                            │
├─────────────────────────────────────────────────────────────────┤
│  3. MapContainer renders with center={Agra}                      │
│     *** THIS IS IMMUTABLE — MapContainer ignores future props ***│
├─────────────────────────────────────────────────────────────────┤
│  4. useMapData fetches markers around Agra                       │
│     API: GET /map/data?lat=27.18&lng=78.02&radius=20000          │
│     → Returns businesses/events/users near Agra                  │
├─────────────────────────────────────────────────────────────────┤
│  5. Browser geolocation fires (100-500ms after mount)            │
│     geoPosition = { lat: 28.13, lng: 77.55 }  ← Jewar Bangar   │
├─────────────────────────────────────────────────────────────────┤
│  6. Auto-center effect runs:                                     │
│     setUserLocation(Jewar) ✅                                    │
│     setDataCenter(Jewar) ✅ (new API fetch triggered)            │
│     setViewportCenter(Jewar) — updates state but MapContainer    │
│       IGNORES this because center is immutable after mount       │
│     mapInstance?.flyTo(Jewar) — THE ONLY FIX                     │
├─────────────────────────────────────────────────────────────────┤
│  7. flyTo failure modes:                                         │
│     a. mapInstance null → deferred, may miss                     │
│     b. User pans during flyTo animation → moveend fires with     │
│        intermediate coords, stale center re-persisted            │
│     c. flyTo succeeds but hasAutoCentered = true → no retries    │
│        if geoPosition refines later (first fix was coarse)       │
├─────────────────────────────────────────────────────────────────┤
│  8. handleMoveEnd fires after any pan/zoom:                      │
│     setViewportCenter(map.getCenter()) → persists current visual │
│     center to localStorage via 2s debounced save                 │
│     If flyTo didn't work, this writes STALE Agra coords back    │
├─────────────────────────────────────────────────────────────────┤
│  9. Next session: cycle repeats from step 1                      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Where Stale Coordinates Survive After Refresh

| Location | Value After `refresh()` | Stale? | Why |
|----------|------------------------|--------|-----|
| `useGeolocation.position` | Fresh (Jewar) | No | `refresh()` calls `getCurrentPosition` with `maximumAge: 0` |
| `userLocation` state | Fresh (Jewar) | No | Updated from `geoPosition` on every change |
| `viewportCenter` state | **Stale (Agra)** | **YES** | Only updated by `setViewportCenter` in auto-center (one-shot) or `handleMoveEnd` (reads map visual center) |
| `MapContainer` visual center | **Stale (Agra)** | **YES** | Ignores prop changes; only moves via `flyTo` |
| `dataCenter` state | Fresh (Jewar) | No | Updated by auto-center effect |
| `localStorage mapState` | **Stale (Agra)** | **YES** | Persists `viewportCenter` which is stale |
| `handleCenterOnMe` | Calls `flyTo(userLocation)` | No | Uses fresh `userLocation`; pressing "center on me" button fixes the view |
| Route origin | Fresh (Jewar) | No | Uses `userLocation` directly |
| Detail-card distances | Fresh (Jewar) | No | Computed from `userLocation` |
| API fetch center | Fresh (Jewar) | No | `dataCenter` updated by auto-center |

**The stale survivors are: `viewportCenter` state, `MapContainer` visual center, and `localStorage`.**

---

## `handleCenterOnMe` — The Manual Fix

```javascript
const handleCenterOnMe = useCallback(() => {
  refreshLocation();                                    // forces maximumAge: 0
  if (mapInstance && userLocation) {
    mapInstance.flyTo([userLocation.lat, userLocation.lng], 15);  // imperative move
  }
}, [mapInstance, userLocation, refreshLocation]);
```

This works because it calls `flyTo` directly. The `moveend` handler then fires, updating `viewportCenter` and persisting the fresh coordinates. **Pressing the "center on me" button fixes the staleness for the current and future sessions.**

But the user should not need to press a button. The auto-center should work.

---

## Root Causes (Ranked)

### 1. MapContainer's `center` prop is immutable (PRIMARY)

React-Leaflet `MapContainer` uses `center` only as the initial value. It is NOT a controlled prop. The application treats it as if updating `viewportCenter` state will move the map — it doesn't.

**The only way to move the map is `mapInstance.flyTo()` or `mapInstance.setView()`.**

### 2. `hasAutoCentered` one-shot guard prevents correction

`hasAutoCentered.current = true` fires on the first successful `flyTo`. If the first geoPosition was coarse (WiFi fix), the map flies to an approximate location and locks out future corrections. A subsequent high-accuracy GPS fix cannot re-center the map.

### 3. localStorage seeds stale initial values

`viewportCenter` and `dataCenter` initialize from `localStorage.mapState`. If the user was last in Agra and opens the app in Jewar, the map renders at Agra until `flyTo` fires. If `flyTo` fails for any reason (race with `mapInstance`, one-shot guard), the stale center persists.

### 4. `handleMoveEnd` re-persists stale coordinates

Every pan/zoom writes the visual center back to `viewportCenter` state and then to localStorage. If the visual center is stale (because `flyTo` didn't fire), the stale value gets re-persisted, perpetuating the cycle.

### 5. `setViewportCenter` / `setDataCenter` 0.0001° deduplication

Not the primary issue (0.0001° ≈ 11m, Jewar-vs-Agra is ~100km), but this guard could suppress corrections for smaller location errors.

---

## Why Google Maps Works But This App Doesn't

Google Maps:
1. Does NOT use localStorage for the initial map center
2. Centers on geolocation result immediately on page load
3. Uses a controlled map center (or imperatively sets it on every geolocation update)
4. No one-shot guard — continuously re-centers until the user manually pans

This app:
1. Reads stale center from localStorage BEFORE geolocation responds
2. Renders `MapContainer` with stale center (immutable after mount)
3. Relies on a one-shot `flyTo` that can fail silently
4. Re-persists whatever the map is visually showing, even if stale

---

## Recommended Fix Targets

| # | Fix | Impact |
|---|-----|--------|
| 1 | **Don't render MapContainer until geoPosition is available** (or show a loading state). This ensures the `center` prop is always fresh. | Eliminates primary root cause |
| 2 | **Remove `hasAutoCentered` one-shot guard**, or change to a time-based window (allow re-centering for first 5 seconds) | Allows GPS refinement to correct map center |
| 3 | **Don't seed `viewportCenter` from localStorage on mount**. Use DEFAULT_CENTER or null, and defer rendering until geolocation responds. | Eliminates stale seed |
| 4 | **Use `map.setView()` in the geoPosition effect instead of relying on prop changes**. Always imperatively set the view when the user hasn't panned manually. | Fixes the controlled-vs-uncontrolled mismatch |
| 5 | **Track `userHasPanned` flag** — only auto-center if the user hasn't manually panned. Set the flag in `handleMoveEnd` when the source is user interaction (not `flyTo`). | Preserves user intent while allowing auto-corrections |
| 6 | **Clear `localStorage.mapState` viewportCenter/dataCenter on app startup** or set a TTL (e.g., 1 hour). Coordinates older than the TTL should not seed the initial center. | Prevents cross-session staleness |
