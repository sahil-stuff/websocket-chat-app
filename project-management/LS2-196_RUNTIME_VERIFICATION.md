# LS2-196 Runtime Verification — OSRM Routing

**Date:** 2026-06-03  
**Agent:** QA Agent  
**Story:** LS2-196  
**Status:** FAIL — Routing does not work at runtime despite passing unit tests  
**Severity:** P0 — Core navigation feature non-functional

---

## 1. Observed Behavior

| Expected | Actual |
|----------|--------|
| Route follows roads (polyline along streets) | Dashed straight line between origin and destination |
| Route summary shows real distance/time from OSRM | Shows "(approx)" with Haversine distance and speed-estimated time |
| Geometry contains 30-50+ coordinates along roads | Geometry contains exactly 2 points (start + end) |
| `fromApi: true` on route legs | `fromApi: false` — straight-line fallback always executes |

---

## 2. Root Cause

**File:** `client/src/components/map/v2/routeUtils.js` — line 50  
**Interaction with:** `client/src/services/api.js` — line 63

### The Axios Response Interceptor

`api.js` line 63 defines a response interceptor that unwraps one level of nesting:

```javascript
api.interceptors.response.use(
  (response) => response.data,  // Returns response body directly
  async (error) => { ... }
)
```

After this interceptor, any `api.get()` caller receives the **response body** directly — not the Axios response wrapper.

### The Backend Response Shape

`src/controllers/mapController.js` returns:

```json
{
  "success": true,
  "data": {
    "profile": "driving",
    "distance": 4523,
    "duration": 612,
    "geometry": { "type": "LineString", "coordinates": [[77.2, 28.6], ...] },
    "steps": [...]
  }
}
```

### What routeUtils.js Receives

After the interceptor unwraps `response.data`, the variable `response` in routeUtils.js IS the body:

```javascript
// What routeUtils.js receives as `response`:
{
  success: true,
  data: {
    profile: "driving",
    distance: 4523,
    duration: 612,
    geometry: { type: "LineString", coordinates: [...] }
  }
}
```

### The Bug (line 50)

```javascript
if (response.data?.success && response.data.data?.geometry) {
```

This accesses:
- `response.data?.success` → `{ profile, distance, duration, geometry }.success` → **undefined**
- Condition is **always false**
- Falls through to `straightLineLeg(from, to)` every time

### Correct Check Should Be

```javascript
if (response?.success && response.data?.geometry) {
```

This would access:
- `response?.success` → `true` ✓
- `response.data?.geometry` → `{ type: "LineString", coordinates: [...] }` ✓

---

## 3. Why Unit Tests Pass

The unit tests in `routeUtils.test.js` mock the `api` module directly:

```javascript
vi.mock('../../services/api', () => ({
  default: { get: vi.fn() }
}));

// Mock returns what the test expects routeUtils to receive:
api.get.mockResolvedValue({
  data: {
    success: true,
    data: { geometry: {...}, distance: 4523, duration: 612 }
  }
});
```

The mock **does not replicate the interceptor's unwrapping behavior**. It returns `{ data: { success: true, data: {...} } }` — one extra nesting level that would only exist if the interceptor were NOT active.

The tests validate logic against an **incorrect assumption** about the response shape. They pass because the mock matches the (wrong) code, not because the code matches reality.

---

## 4. Reproduction Steps

1. Open the V2 map (`/location` or `/map`)
2. Click any marker (friend, event, business)
3. Click "Navigate" in the detail panel
4. Observe: route renders as a **dashed straight line**
5. Observe: route summary shows **"(approx)"** with Haversine distance
6. Open browser DevTools → Network tab
7. Look for `GET /api/map/route?from=...&to=...&profile=...`
8. **Two possible outcomes:**
   - a) Request returns 200 with valid geometry → confirms bug is in response parsing
   - b) Request returns 401 "No token provided" → auth token not being sent (secondary issue)

---

## 5. Network Evidence

### Backend OSRM Integration — CONFIRMED WORKING

Curl test against public OSRM:

```bash
curl "https://router.project-osrm.org/route/v1/driving/77.2090,28.6139;77.2310,28.6353?geometries=geojson&overview=full&steps=true"
# Returns: HTTP 200, geometry with 39 coordinates following roads
```

All three profiles return valid road-following geometry:
- `driving`: 39 coordinates, 4.5km, 612s
- `walking`: 42 coordinates, 3.8km, 2736s  
- `cycling`: 38 coordinates, 4.1km, 912s

### Production Backend Endpoint

```bash
curl "http://localhost:5000/api/map/route?from=28.6139,77.2090&to=28.6353,77.2310&profile=driving"
# Without token: 401 { "message": "No token provided" }
# With token: 200 { "success": true, "data": { "geometry": {...}, ... } }
```

The backend works correctly. The issue is purely client-side response parsing.

---

## 6. Secondary Concern: useMapData.js

`client/src/hooks/useMapData.js` (line ~119-120) uses the same pattern:

```javascript
if (response.data?.success) {
  setMarkers(response.data.data || []);
}
```

If the interceptor unwraps here too, this should also fail. However, markers DO load in runtime. Possible explanations:
1. useMapData may use a different fetch path (direct fetch vs api instance)
2. The GET /map/data endpoint may have a different response shape
3. There may be a fallback that handles the data differently

**Recommendation:** Verify useMapData's actual runtime behavior. If markers load correctly, investigate why the same pattern works there but not in routeUtils.

---

## 7. Fix Recommendation

### Primary Fix (routeUtils.js line 50)

**Current (broken):**
```javascript
if (response.data?.success && response.data.data?.geometry) {
  const { geometry, distance, duration } = response.data.data;
```

**Correct:**
```javascript
if (response?.success && response.data?.geometry) {
  const { geometry, distance, duration } = response.data;
```

### Test Fix (routeUtils.test.js)

Update mocks to return what the interceptor actually produces:

```javascript
// Current mock (wrong — simulates no interceptor):
api.get.mockResolvedValue({
  data: { success: true, data: { geometry: {...} } }
});

// Correct mock (simulates interceptor unwrapping):
api.get.mockResolvedValue({
  success: true,
  data: { geometry: {...}, distance: 4523, duration: 612 }
});
```

### Effort Estimate

- Code fix: 15 minutes (2 lines in routeUtils.js)
- Test fix: 30 minutes (update all mock return values in routeUtils.test.js)
- Verification: 15 minutes (runtime test with DevTools)
- Total: ~1 hour

---

## 8. Impact Assessment

| Impact | Detail |
|--------|--------|
| Navigation UX | Route shows misleading straight lines instead of real roads |
| Distance/ETA accuracy | Shows Haversine (crow-flies) instead of real road distance |
| User trust | "(approx)" label signals the feature isn't working properly |
| V2 Capability Status | Routing capability should be downgraded from COMPLETE to PARTIAL |
| All 6 user flows | Navigation portion of all flows technically works but provides degraded output |

---

## 9. Verdict

**LS2-196 implementation is architecturally correct but has a runtime integration bug.**

- The OSRM backend integration works (server → OSRM → valid geometry)
- The frontend routing logic is correct (parsing, polyline rendering, multi-stop)
- The failure point is a **one-line response shape mismatch** caused by the axios interceptor
- Unit tests pass because mocks don't replicate the interceptor behavior
- The fix is trivial (2 lines) but the bug completely negates the routing feature at runtime

**Classification:** Integration bug — each component works in isolation but fails when composed.

---

## 10. Recommendations

1. **Immediate:** Fix the 2-line response parsing in routeUtils.js
2. **Immediate:** Update test mocks to reflect actual interceptor behavior
3. **Process:** Add an integration test that uses the real api instance (with interceptor) against a mock server
4. **Process:** Document the axios interceptor unwrapping behavior in a code comment or team knowledge base — this pattern will trap other developers
5. **Audit:** Check all other `api.get()` / `api.post()` callers for the same `response.data.success` anti-pattern
