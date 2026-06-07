# V3 "Unknown" Label Fix — Completion Report

**Date**: 2026-06-06  
**Branch**: `feature/location_services`  
**Status**: Complete  
**Build**: 0 errors, 76.16 KB raw / 22.14 KB gzip  

---

## Fix Strategy

**Option C from audit** — single canonical resolver applied at the source.

Created `resolveMarkerName(marker)` utility with the correct fallback chain that traverses the full nesting depth. Fixed `handleMarkerClick` so that `selectedMarker.name` is always correctly populated. Fixed all 5 remaining sites that bypassed the resolver.

---

## Files Changed

| # | File | Change |
|---|------|--------|
| 1 | `client/src/utils/markerLabelUtils.js` | **NEW** — canonical `resolveMarkerName()` utility |
| 2 | `client/src/components/map/v2/AdvancedMapV2.jsx` | Import resolver, fix `handleMarkerClick` line 262 |
| 3 | `client/src/components/map/v2/ServiceMarkerV2.jsx` | Import resolver, fix aria-label (line 78) and `markerName` (line 118) |
| 4 | `client/src/components/map/v2/DetailContent.jsx` | Import resolver, fix `name` construction (line 55) |
| 5 | `client/src/components/map/v2/MarkerTooltip.jsx` | Import resolver, fix `name` construction (line 48) |
| 6 | `client/src/components/map/v2/SearchAutocomplete.jsx` | Import resolver, fix display (line 296) and filter (line 108) |

---

## Canonical Resolver

```javascript
// client/src/utils/markerLabelUtils.js
export function resolveMarkerName(marker) {
  return (
    marker?.data?.data?.name ||
    marker?.data?.data?.displayName ||
    marker?.data?.data?.title ||
    marker?.data?.name ||
    marker?.data?.displayName ||
    marker?.data?.title ||
    marker?.name ||
    marker?.displayName ||
    marker?.title ||
    'Unknown'
  );
}
```

---

## Before/After Payload Example

### Business marker ("Café Roma")

**Marker object from useMapData:**
```javascript
{
  id: "business-abc123",
  type: "business",
  layer: "businesses",
  position: { lat: 28.52, lng: 77.21 },
  data: {
    _id: "abc123",
    name: "Café Roma",    // ← name lives HERE
    category: "food",
    rating: 4.2
  }
}
```

**Before (handleMarkerClick):**
```javascript
name: marker.data?.name || marker.data?.displayName
// marker.data = full wrapper object (no top-level .name)
// Result: undefined → selectedMarker.name = undefined
// ImmersiveBottomSheet: marker?.name → undefined → "Unknown"
```

**After (handleMarkerClick):**
```javascript
name: resolveMarkerName(marker.data)
// marker.data = full wrapper → resolver checks marker.data?.data?.name → "Café Roma"
// Result: selectedMarker.name = "Café Roma"
// ImmersiveBottomSheet: marker?.name → "Café Roma" ✓
```

### Dating profile ("Alice")

**Marker object:**
```javascript
{
  id: "dating-xyz",
  type: "dating",
  layer: "dating",
  position: { lat: 28.53, lng: 77.22 },
  data: {
    _id: "xyz",
    displayName: "Alice",  // ← displayName lives HERE
    age: 25
  }
}
```

**Before:** `marker.data?.name` → undefined → `marker.data?.displayName` → undefined → "Unknown"  
**After:** `resolveMarkerName(marker.data)` → checks `data?.data?.displayName` → then `data?.displayName` → "Alice" ✓

---

## Marker Types Verified (via resolver path analysis)

| Marker Type | Name Field in `data` | Resolver Hits | Status |
|---|---|---|---|
| business | `data.name` | `marker?.data?.data?.name` | ✅ |
| event | `data.name` (from `item.name \|\| item.title`) | `marker?.data?.data?.name` | ✅ |
| dating | `data.displayName` | `marker?.data?.data?.displayName` | ✅ |
| friend (user) | `data.displayName` | Uses FriendCard (separate path, already correct) | ✅ |
| group | `data.name` | `marker?.data?.data?.name` | ✅ |
| voice | `data.name` | `marker?.data?.data?.name` | ✅ |
| activities | `data.name` | `marker?.data?.data?.name` | ✅ |
| meetings | `data.name` | `marker?.data?.data?.name` | ✅ |
| marketplace | `data.name` | `marker?.data?.data?.name` | ✅ |
| workspaces | `data.name` | `marker?.data?.data?.name` | ✅ |
| health | `data.name` | `marker?.data?.data?.name` | ✅ |
| culture | `data.name` | `marker?.data?.data?.name` | ✅ |
| transport | `data.name` | `marker?.data?.data?.name` | ✅ |
| food | `data.name` | `marker?.data?.data?.name` | ✅ |
| entertainment | `data.name` | `marker?.data?.data?.name` | ✅ |
| mock (any) | top-level `name` + `data.name` | `marker?.data?.name` or `marker?.name` | ✅ |

---

## Why Mocks Were Hiding The Bug

`generateMockMarkers()` sets BOTH top-level `name` AND `data.name`:
```javascript
markers.push({
  name: placeName,            // ← top-level (mocks only)
  data: { name: placeName }   // ← also inside data
});
```

Real markers from `transformItemToMarker()` never set top-level `name` — only inside the nested `data` property. The resolver now traverses both depths.

---

## Build Result

```
AdvancedMapV2-BlZHct61.js   76.16 KB │ gzip: 22.14 KB
Budget:                     80.00 KB │       25.00 KB
Remaining:                   3.84 KB │        2.86 KB
Errors: 0
```

---

## Components NOT Modified (per requirements)

- ❌ FriendCard — not touched (already correct)
- ❌ ExploreTab — not touched
- ❌ NowTab — not touched
- ❌ ImmersiveBottomSheet — not touched (works because `selectedMarker.name` is now correct)
- ❌ FloatingSearch — not touched (already had correct chain via `normalizeMarkerLabel`)
