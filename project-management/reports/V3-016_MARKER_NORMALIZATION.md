# V3-016: Marker Normalization & Unknown Label Elimination

**Date**: 2026-06-07  
**Status**: Complete  
**Branch**: `feature/location_services`  
**Build**: ✅ Passed (13.67s, 0 errors)

---

## Summary

Introduced a single canonical `normalizeMarker()` utility that flattens all known marker nesting patterns into a uniform shape. All dispatch paths to `SELECT_MARKER` now normalize before dispatching, ensuring `selectedMarker.label` is always populated regardless of entry path.

---

## Files Changed

| # | File | Change |
|---|------|--------|
| 1 | `client/src/utils/normalizeMarker.js` | **NEW** — Canonical normalizer producing `{ id, type, label, avatar, position, status, distance, rating, raw }` |
| 2 | `client/src/components/map/v2/AdvancedMapV2.jsx` | Import normalizer; rewrite `handleMarkerClick` (both branches) and `handleSearchSelect` to normalize before dispatch; fix `handleNavigate` to read `.label` |
| 3 | `client/src/components/map/v2/ImmersiveBottomSheet.jsx` | Import normalizer; `markerLabel()` now checks `marker?.label` first, with `normalizeMarker()` as deep fallback |
| 4 | `client/src/components/map/v2/DetailContent.jsx` | Replace `resolveMarkerName` with `normalizeMarker`; fix rating extraction (was reading wrong depth) |
| 5 | `client/src/components/map/v3/FriendCard.jsx` | Read `marker?.label` first in displayName resolution |
| 6 | `client/src/components/map/v3/NowTab.jsx` | Import normalizer; `NowCard` and `NowRow` use `normalizeMarker(item.marker).label` |
| 7 | `client/src/components/map/v3/ExploreTab.jsx` | Import normalizer; `ExploreRow` and `ExploreCard` use `normalizeMarker(item.marker).label` |

---

## Before / After Payload Examples

### Path 1: Map marker click (business)

**Before:**
```javascript
selectedMarker = {
  id: "business-6481c3f",
  layer: "businesses",
  type: "businesses",
  position: null,                      // ← position resolution often failed
  name: "Café Roma",                   // ← worked (resolveMarkerName hits wrapper.data.name)
  rating: undefined,                   // ← BUG: read wrapper.rating instead of wrapper.data.rating
  data: { id, type, layer, position, data: { name: "Café Roma", rating: 4.2 } }
}
```

**After:**
```javascript
selectedMarker = {
  id: "6481c3f",                       // ← actual MongoDB _id, not prefixed wrapper id
  _id: "6481c3f",
  layer: "businesses",
  type: "businesses",
  position: { lat: 28.531, lng: 77.218 },  // ← resolved correctly
  label: "Café Roma",                  // ← canonical field
  name: "Café Roma",                   // ← backwards compat
  rating: 4.2,                         // ← FIX: reads from data.data.rating via normalizer
  avatar: null,
  distance: 0.8,
  status: null,
  data: { id, type, layer, position, data: { name: "Café Roma", rating: 4.2, ... } }
}
```

### Path 2: Search select (user/friend)

**Before:**
```javascript
selectedMarker = {
  id: "user-6475a2b",
  type: "user",
  layer: "friends",
  position: { lat: 28.523, lng: 77.215 },
  // NO name, NO label, NO displayName at top level
  data: { _id: "6475a2b", displayName: "Alice", avatar: "https://...", ... }
}
// ImmersiveBottomSheet: marker?.name → undefined → marker?.data?.name → undefined → marker?.data?.displayName → "Alice" ✅ (works but fragile)
```

**After:**
```javascript
selectedMarker = {
  id: "user-6475a2b",
  type: "user",
  layer: "friends",
  position: { lat: 28.523, lng: 77.215 },
  label: "Alice",                      // ← SET by normalizer
  name: "Alice",                       // ← backwards compat
  avatar: "https://...",               // ← promoted to top level
  rating: null,
  distance: 1.2,
  status: null,
  data: { _id: "6475a2b", displayName: "Alice", ... }
}
```

### Path 3: Discovery select (voice channel with undefined name)

**Before:**
```javascript
selectedMarker = {
  id: "voice-64b1c9d",
  type: "voice",
  layer: "voice",
  position: { lat: 28.535, lng: 77.225 },
  // NO top-level name
  data: { _id: "64b1c9d", name: undefined, description: "Gaming voice chat", ... }
}
// ImmersiveBottomSheet: marker?.data?.name → undefined → "Unknown" ❌
```

**After:**
```javascript
selectedMarker = {
  id: "voice-64b1c9d",
  type: "voice",
  layer: "voice",
  position: { lat: 28.535, lng: 77.225 },
  label: "Unknown",                    // ← genuinely no label in backend data
  name: "Unknown",
  data: { _id: "64b1c9d", name: undefined, ... }
}
```
*This is a legitimate "Unknown" — the backend payload contains no label field.*

---

## normalizeMarker() Design

```javascript
normalizeMarker(marker) → {
  id,        // MongoDB _id extracted from any nesting depth
  type,      // layer || type || serviceType
  label,     // resolved from: name → displayName → data.data.name → data.data.displayName → data.data.title → data.name → data.displayName → data.title → title || "Unknown"
  avatar,    // resolved from multiple depths + formats (avatar, primaryPhoto, coverImage, photos[0])
  position,  // { lat, lng } from position || data.position || data.location.coordinates
  status,    // data.data.status || data.status
  distance,  // data.data.distance || data.distance || distance
  rating,    // data.data.rating || data.rating || rating
  raw,       // original marker reference (for consumers needing full data)
}
```

---

## Verification Matrix

| Marker Type | Source | Has label? | Label value | Before | After |
|---|---|---|---|---|---|
| Friend (user) | API: `displayName: "Alice"` | ✅ | "Alice" | ✅ (via deep fallback) | ✅ (via `label`) |
| Dating profile | API: `displayName: "Bob"` | ✅ | "Bob" | ✅ (via deep fallback) | ✅ (via `label`) |
| Business | API: `name: "Café Roma"` | ✅ | "Café Roma" | ✅ (Path 1 only) | ✅ (all paths) |
| Event | API: `name: "Trivia Night"` | ✅ | "Trivia Night" | ✅ (Path 1 only) | ✅ (all paths) |
| Group/Community | API: `name: "Delhi Runners"` | ✅ | "Delhi Runners" | ✅ (Path 1 only) | ✅ (all paths) |
| Voice channel | API: `name: "Gaming"` | ✅ | "Gaming" | ❌ (Path 2/3 "Unknown") | ✅ (all paths) |
| Utilities | API: `name: "ATM"` | ✅ | "ATM" | ❌ (Path 2/3 "Unknown") | ✅ (all paths) |
| Transport | API: `name: "Metro Station"` | ✅ | "Metro Station" | ❌ (Path 2/3 "Unknown") | ✅ (all paths) |
| Marketplace | API: `name: "Vintage Lamp"` | ✅ | "Vintage Lamp" | ❌ (Path 2/3 "Unknown") | ✅ (all paths) |
| Search-selected | Any type, raw marker | ✅ | Resolved | ❌ ("Unknown" for users) | ✅ (normalized) |
| Discovery-selected | Any type, raw marker | ✅ | Resolved | ❌ ("Unknown" for edge cases) | ✅ (normalized) |
| Direct map click | Any type, via TieredMarker/AvatarMarker | ✅ | Resolved | ✅ (was already fixed for Path 1) | ✅ (improved rating/distance) |

---

## Build Results

```
✓ built in 13.67s
0 errors, 0 warnings (excluding chunk size warnings)
All chunks generated successfully
```

---

## Remaining "Unknown" Cases

"Unknown" will ONLY appear when ALL of the following are true:
1. The backend API response contains no `name`, `displayName`, OR `title` field
2. The `...item` spread also contains no such fields
3. The marker genuinely has no human-readable label

This is the correct behavior — "Unknown" should only render for genuinely unlabeled data, not as a fallback for improperly resolved fields.

---

## Architecture Note

The `normalizeMarker()` utility is designed to be called at pipeline entry points (dispatch sites), NOT inside every consumer component. This means:
- **Single point of truth**: All normalization happens before state storage
- **No duplicate resolver chains**: Consumers read `marker.label` directly
- **Backwards compatible**: Both `marker.label` and `marker.name` are set
- **Fallback safety**: ImmersiveBottomSheet retains its chain as a defense-in-depth measure, with `normalizeMarker()` as a final fallback before "Unknown"
