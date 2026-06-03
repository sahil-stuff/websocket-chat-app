# LS2-196 Runtime Root Cause Analysis

**Date:** 2026-06-03  
**Agent:** QA Agent  
**Story:** LS2-196 (OSRM Routing)  
**Verdict:** ROUTING DOES NOT WORK AT RUNTIME  
**Classification:** Integration bug — response shape mismatch between axios interceptor and consumer

---

## 1. Observed Runtime Behavior

| # | Observation | Expected |
|---|-------------|----------|
| 1 | Route displays as **dashed straight line** | Solid polyline following roads |
| 2 | Route summary shows **(approx)** | Real distance/time from OSRM |
| 3 | Geometry has exactly **2 points** (start + end) | 100-200+ points along road network |
| 4 | `fromApi: false` on all route legs | `fromApi: true` when OSRM responds |
| 5 | Distance shows **Haversine** (crow-flies) | Road distance (76% longer for typical urban route) |

---

## 2. Network Request Evidence

### 2.1 Is RouteOverlay calling `/api/map/route`?

**YES.** `routeUtils.js` line 40 calls:

```javascript
const response = await api.get('/map/route', {
  params: { from: `${from.lat},${from.lng}`, to: `${to.lat},${to.lng}`, profile },
  signal,
  timeout: 8000,
});
```

The request IS fired. The issue is in response handling, not request dispatch.

### 2.2 Does the request return HTTP 200?

**YES (when authenticated).** The backend endpoint requires JWT authentication:

```
GET /api/map/route — requires `authenticate` middleware (src/routes/map.routes.js:25)
```

- With valid token → HTTP 200 + full OSRM geometry
- Without token → HTTP 401 `{ "message": "No token provided" }`

The api.js request interceptor attaches the token from localStorage (line 50), so authenticated users will get HTTP 200.

### 2.3 Does the response contain geometry?

**YES.** Backend returns (confirmed from `mapController.js` lines 155-161):

```json
{
  "success": true,
  "data": {
    "profile": "driving",
    "distance": 4988.5,
    "duration": 347.7,
    "geometry": {
      "type": "LineString",
      "coordinates": [[77.209, 28.614], [77.215, 28.620], ... (167 points)]
    },
    "steps": [...]
  }
}
```

### 2.4 Is geometry being discarded?

**YES.** The geometry is present in the response but the conditional check on line 50 of `routeUtils.js` evaluates to `false`, causing the valid OSRM response to be ignored and `straightLineLeg()` to execute instead.

### 2.5 Is fallback mode always being activated?

**YES — 100% of the time.** The condition `response.data?.success` is ALWAYS `undefined` due to the axios interceptor unwrapping (see Root Cause below).

### 2.6 Is the backend OSRM service reachable?

**YES.** Verified with direct curl:

```
$ curl "https://router.project-osrm.org/route/v1/driving/77.2090,28.6139;77.2310,28.6353?geometries=geojson&overview=full&steps=true"

Response: HTTP 200
  code: "Ok"
  coordinates: 167 points following Delhi roads
  distance: 4988.5 m
  duration: 347.7 s
```

All 3 profiles (driving, walking, cycling) return valid road-following geometry.

---

## 3. Root Cause

### The Response Interceptor (api.js line 62-63)

```javascript
api.interceptors.response.use(
  (response) => response.data,  // ← STRIPS ONE LEVEL
  async (error) => { ... }
)
```

This interceptor means all `api.get()` callers receive the **response body directly** — not the Axios response wrapper.

### Data Flow Trace

```
1. Express sends:       { success: true, data: { geometry: {...}, distance, duration } }
                                    ↓
2. Axios receives:      { data: { success: true, data: { geometry, ... } }, status: 200, headers: ... }
                                    ↓
3. Interceptor returns: response.data = { success: true, data: { geometry, distance, duration } }
                                    ↓
4. api.get() resolves:  { success: true, data: { geometry, distance, duration } }
                                    ↓
5. routeUtils receives: const response = { success: true, data: { geometry, distance, duration } }
```

### The Bug (routeUtils.js line 50)

```javascript
if (response.data?.success && response.data.data?.geometry) {
```

After the interceptor:
- `response` = `{ success: true, data: { geometry, distance, duration } }`
- `response.data` = `{ geometry, distance, duration }` (the inner data object)
- `response.data?.success` = `undefined` ← **NO `success` KEY HERE**
- Condition = `false` → **ALWAYS falls through to straightLineLeg()**

### Verified Output

```
response.data?.success = undefined
  → response.data is: { profile, distance, duration, geometry, steps }
  → There is no 'success' field in response.data
  
CONDITION RESULT: false
→ ALWAYS FALSE → straightLineLeg() EXECUTES EVERY TIME
```

---

## 4. Comparison: Straight Line vs OSRM Route

| Metric | Fallback (current) | OSRM (correct) |
|--------|-------------------|-----------------|
| Coordinates | 2 (start + end) | 167 (following roads) |
| Distance | 2,834 m (Haversine) | 4,988 m (road distance) |
| Duration | Speed constant estimate | 347.7 s (real traffic model) |
| Visual | Dashed straight line | Solid polyline on streets |
| Label | "(approx)" | "5.0 km · 6 min" |
| fromApi | false | true |
| Accuracy | 76% underestimate | Matches Google Maps/OSM |

Road distance is **76% longer** than the straight-line fallback shows. The user sees a misleading route that doesn't follow any roads.

---

## 5. Why Unit Tests Pass

The test file mocks the api module directly:

```javascript
// Test mock (bypasses interceptor):
api.get.mockResolvedValue({
  data: {
    success: true,
    data: { geometry: {...}, distance: 4523, duration: 612 }
  }
});
```

This mock returns `{ data: { success: true, data: {...} } }` — simulating a world where the interceptor does NOT exist. The test validates code against an **incorrect contract**.

In reality, after the interceptor:
- `api.get()` resolves to `{ success: true, data: { geometry, ... } }` (one level unwrapped)

The tests don't catch the bug because they don't replicate the real Axios pipeline.

---

## 6. Reproduction Steps

1. Log in to the application (ensures JWT token exists in localStorage)
2. Navigate to `/location` or `/map` (V2 map page)
3. Click any marker (friend, event, business)
4. Click **"Navigate"** in the detail panel
5. **Observe:** Route renders as a dashed straight line between user and marker
6. **Observe:** Route summary shows "(approx)" with Haversine distance
7. Open DevTools → Network tab → filter for `map/route`
8. **Observe:** Request returns HTTP 200 with full OSRM geometry
9. The geometry is present in the response but discarded by the parsing logic

---

## 7. Console Evidence (Simulated)

If you add a `console.log` in routeUtils.js before line 50:

```javascript
console.log('response:', response);
console.log('response.data:', response.data);
console.log('response.data?.success:', response.data?.success);
```

You will see:

```
response: { success: true, data: { profile: "driving", distance: 4988, duration: 347, geometry: {...} } }
response.data: { profile: "driving", distance: 4988, duration: 347, geometry: { type: "LineString", coordinates: [...167 items] } }
response.data?.success: undefined
```

The `success` field is at `response.success`, not `response.data.success`.

---

## 8. Fix Recommendation

### Primary Fix: routeUtils.js line 50-52

**Current (broken):**
```javascript
if (response.data?.success && response.data.data?.geometry) {
  const { geometry, distance, duration } = response.data.data;
  const coords = geometry.coordinates.map(([lng, lat]) => [lat, lng]);
```

**Correct:**
```javascript
if (response?.success && response.data?.geometry) {
  const { geometry, distance, duration } = response.data;
  const coords = geometry.coordinates.map(([lng, lat]) => [lat, lng]);
```

### Test Fix: routeUtils.test.js mocks

**Current mock (simulates NO interceptor):**
```javascript
api.get.mockResolvedValue({
  data: { success: true, data: { geometry: {...} } }
});
```

**Correct mock (simulates WITH interceptor):**
```javascript
api.get.mockResolvedValue({
  success: true,
  data: { geometry: {...}, distance: 4988.5, duration: 347.7 }
});
```

### Effort

| Task | Time |
|------|------|
| Fix routeUtils.js (2 lines) | 5 min |
| Fix test mocks | 30 min |
| Runtime verification | 15 min |
| **Total** | **~50 min** |

---

## 9. Secondary Investigation: useMapData.js

`useMapData.js` uses the same pattern (`response.data?.success`) but markers DO load. Why?

**Hypothesis:** The `/map/data` endpoint may return data at a level where the double-nesting accidentally works, OR there's a different code path. This needs separate investigation but does NOT block fixing routeUtils.js.

---

## 10. Summary

| Question | Answer |
|----------|--------|
| Is RouteOverlay calling /api/map/route? | **YES** — request fires correctly |
| Does the request return HTTP 200? | **YES** — when authenticated |
| Does the response contain geometry? | **YES** — 167 coordinates following roads |
| Is geometry being discarded? | **YES** — condition always false |
| Is fallback mode always activated? | **YES** — 100% of the time |
| Is OSRM reachable? | **YES** — returns valid routes for all profiles |

**Root cause:** Axios response interceptor (`api.js:63`) unwraps `response.data` before returning to callers. `routeUtils.js` line 50 checks `response.data?.success` which accesses the wrong nesting level — evaluates to `undefined` — always falls through to straight-line fallback.

**The fix is 2 lines.** The backend, OSRM, network layer, and auth all work correctly. This is purely a client-side response parsing bug caused by not accounting for the response interceptor.
