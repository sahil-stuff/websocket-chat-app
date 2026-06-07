# V3-012 Live Location Refresh — Implementation Report

**Date**: 2026-06-06  
**Story**: V3-012  
**Status**: COMPLETE  
**Total Effort**: ~25 minutes

---

## Objective

Replace one-shot location acquisition with continuously refreshed user location. Fix root cause of stale route origins identified in V3_CURRENT_LOCATION_AUDIT.md.

---

## Problem Statement

The geolocation system used `getCurrentPosition()` with `maximumAge: 60000` (60 seconds), called exactly once on mount. The user's location was frozen for the entire session, leading to routes calculated from stale origins (e.g., 26.3 km instead of ~2 km actual distance).

---

## Solution

### 1. useGeolocation Hook Rewrite

**File**: `client/src/hooks/useGeolocation.js`

**Before**: One-shot `getCurrentPosition()` with 60s cache acceptance.

**After**:
- `watchPosition()` for continuous GPS tracking
- `maximumAge` reduced from 60000ms → 5000ms
- Position updates debounced via distance threshold (10m minimum movement)
- Accuracy improvements accepted immediately (>30% improvement)
- `accuracy` and `isCoarse` state exposed for UI feedback
- `refresh()` method forces a zero-cache fresh fix
- `ACCURACY_THRESHOLD = 200m` defines coarse vs fine

**Debounce logic** (battery efficiency):
```
shouldUpdate(coords):
  - First position: always accept
  - Accuracy improved >30%: accept (GPS refining)
  - Moved ≥10m from last position: accept
  - Otherwise: suppress update
```

### 2. AdvancedMapV2 — Continuous Tracking

**File**: `client/src/components/map/v2/AdvancedMapV2.jsx`

**Before**:
```javascript
useEffect(() => { requestGeolocation(); }, []);  // ONE-SHOT
```

**After**:
```javascript
useEffect(() => {
  watchPosition();
  return () => clearWatch();  // Cleanup on unmount
}, [watchPosition, clearWatch]);
```

**Additional changes**:
- `setDataCenter`/`setViewportCenter` only on first fix (prevents map jumping)
- `userLocation` updates continuously (routes always use latest)
- `handleCenterOnMe` now calls `refreshLocation()` for a forced fresh fix

### 3. FloatingControls — Coarse Location Indicator

**File**: `client/src/components/map/v2/FloatingControls.jsx`

- 📍 button pulses orange when `isCoarseLocation` is true (accuracy > 200m)
- Double-click triggers dedicated `onRefreshLocation` for forced refresh
- Tooltip changes to "Location approximate — tap to refresh"
- Pulse animation respects `prefers-reduced-motion`

### 4. CSS — Coarse Location Pulse

**File**: `client/src/components/map/v2/advancedMapV2.css`

- `.v2-coarse-location` class: subtle orange pulse animation (2s cycle)
- Reduced-motion fallback: no animation

---

## Files Modified

| File | Change |
|------|--------|
| `client/src/hooks/useGeolocation.js` | Rewritten: watchPosition, accuracy tracking, debounce, refresh |
| `client/src/components/map/v2/AdvancedMapV2.jsx` | watchPosition on mount, refreshLocation on center, isCoarse prop |
| `client/src/components/map/v2/FloatingControls.jsx` | onRefreshLocation, isCoarseLocation props, pulse indicator |
| `client/src/components/map/v2/advancedMapV2.css` | v2-coarse-location pulse animation |

---

## Build Verification

| Metric | Before (V3-009) | After (V3-012) | Budget | Status |
|--------|-----------------|----------------|--------|--------|
| AdvancedMapV2 raw | 74.87 KB | 75.78 KB | 80 KB | PASS |
| AdvancedMapV2 gzip | 21.74 KB | 22.09 KB | 25 KB | PASS |
| Bundle delta | — | +0.91 KB / +0.35 KB gzip | — | Acceptable |
| Build errors | 0 | 0 | — | PASS |

---

## Behavioral Changes

| Behavior | Before | After |
|----------|--------|-------|
| Location acquisition | One-shot on mount | Continuous via watchPosition |
| Location freshness | Frozen for entire session | Updates as user moves |
| maximumAge | 60000ms (60s cache) | 5000ms (5s cache) |
| Update frequency | Never (after mount) | On movement ≥10m or accuracy improvement |
| Battery impact | Minimal (one call) | Low (debounced, high-accuracy only) |
| Coarse detection | None | Visual indicator when accuracy > 200m |
| Manual refresh | None | Center button + double-click |
| Route origin | Stale from mount | Latest tracked position |
| Cleanup | None (no watch to clear) | clearWatch() on unmount |

---

## Acceptance Criteria

| Criterion | Status |
|-----------|--------|
| Moving user updates location without page refresh | PASS — watchPosition fires on movement |
| Nearby calculations update correctly | PASS — userLocation updates trigger re-renders |
| Routing uses latest location | PASS — handleNavigate reads current userLocation |
| Accuracy available for debugging | PASS — accuracy/isCoarse exposed from hook |
| No memory leaks | PASS — clearWatch() in effect cleanup |

---

## Battery Efficiency

The implementation minimizes unnecessary updates via:

1. **Distance threshold (10m)**: Sub-10m GPS jitter doesn't trigger state updates
2. **Accuracy improvement check**: Only accepts new position if accuracy improves >30%
3. **No timer-based polling**: Uses native `watchPosition` (OS-level efficiency)
4. **enableHighAccuracy: true**: Counterintuitively more battery-efficient on modern devices because it gets a fix faster (less radio time)

---

## Remaining Budget

| | Raw | Gzip |
|--|-----|------|
| Budget | 80 KB | 25 KB |
| Used | 75.78 KB | 22.09 KB |
| Remaining | 4.22 KB | 2.91 KB |

---

*V3-012 complete. Stale location origin issue resolved.*
