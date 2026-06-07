# V3 "Unknown" Label Root Cause Audit

**Date**: 2026-06-06  
**Status**: Audit complete — fix pending  
**Severity**: High — affects all non-mock marker types in detail cards  

---

## Executive Summary

The "Unknown" label bug has a **dual root cause**:

1. **Data nesting mismatch in `handleMarkerClick`** — when ServiceMarkerV2 fires its click handler, it passes `{ serviceType, data, config }` where `data` is the **entire marker wrapper object** (not just the payload). The handler then builds `selectedMarker.name = marker.data?.name` which reads the wrapper's top-level `name` (undefined for real markers).

2. **Resolver chains stop one level too shallow** — `ImmersiveBottomSheet.markerLabel()` checks `marker?.data?.name` but `selectedMarker.data` is the full wrapper (which has no top-level `name`). The actual name lives at `selectedMarker.data.data.name`.

**Mock markers work** because `generateMockMarkers()` sets a top-level `name` field on the wrapper. Real API markers from `transformItemToMarker()` do NOT — they only set `name` inside the nested `.data` property.

---

## Data Flow Diagram

```
API Response (e.g., business: { name: "Café Roma", ... })
    ↓
transformItemToMarker() creates:
    {
      id: "business-abc123",
      type: "business",
      layer: "businesses",
      position: { lat, lng },
      data: {                      ← NESTED payload
        _id: "abc123",
        name: "Café Roma",         ← NAME IS HERE
        category: "food",
        ...item (spread)
      }
    }
    ↓
MarkerLayer passes full object as `data` prop to ServiceMarkerV2
    ↓
ServiceMarkerV2 onClick → { serviceType: "businesses", data: <full marker>, config }
    ↓
handleMarkerClick receives marker where:
    marker.serviceType = "businesses"
    marker.data = <full marker object>     ← NOT the inner .data
    marker.data.name = undefined           ← top-level name doesn't exist
    marker.data.data.name = "Café Roma"    ← actual name
    ↓
Constructs selectedMarker:
    {
      name: marker.data?.name,             ← undefined!
      data: marker.data,                   ← full marker wrapper
    }
    ↓
ImmersiveBottomSheet.markerLabel(selectedMarker):
    selectedMarker?.name → undefined
    selectedMarker?.displayName → undefined
    selectedMarker?.data?.name → undefined   (data = full wrapper, no top-level name)
    selectedMarker?.data?.displayName → undefined
    selectedMarker?.data?.title → undefined
    selectedMarker?.title → undefined
    → Returns 'Unknown'
```

---

## All Marker Types Tested

| Marker Type | API Layer | `data.name` set in transform? | `data.displayName` set? | Top-level `name`? | Detail Card Shows |
|---|---|---|---|---|---|
| business | businesses | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| event | events | ✅ `item.name \|\| item.title` | ❌ | ❌ | "Unknown" |
| dating | dating | ❌ | ✅ `item.displayName \|\| mainProfile.username` | ❌ | "Unknown" |
| user (friend) | friends | ❌ | ✅ `item.username \|\| item.displayName` | ❌ | Uses FriendCard (separate) |
| group | groups | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| activities | activities | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| meetings | meetings | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| voice | voice | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| marketplace | marketplace | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| workspaces | workspaces | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| health | health | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| culture | culture | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| transport | transport | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| food | food | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| entertainment | entertainment | ✅ `item.name` | ❌ | ❌ | "Unknown" |
| **mock (any)** | any | ✅ `placeName` | ✅ `placeName` | ✅ `placeName` | **Works** |

Mock markers work because `generateMockMarkers()` sets BOTH top-level `name` AND `data.name`:
```javascript
markers.push({
  name: placeName,           // ← TOP-LEVEL (mocks only!)
  data: { name: placeName }  // ← also in data
});
```

Real markers from `transformItemToMarker()` NEVER set top-level `name`:
```javascript
return {
  id, type, position,
  data: { name: item.name }  // ← only in .data, never on wrapper
};
```

---

## Resolver Paths — Current vs. Correct

### ImmersiveBottomSheet.jsx (line 20-22)

**Current `markerLabel(marker)`:**
```javascript
marker?.name || marker?.displayName || marker?.data?.name || marker?.data?.displayName || marker?.data?.title || marker?.title || 'Unknown'
```

**Why it fails**: When called with `selectedMarker`, `marker.data` is the full wrapper (has `id`, `type`, `layer`, `position`, `data`). The actual name is at `marker.data.data.name`.

**Correct chain should be:**
```javascript
marker?.name || marker?.displayName || marker?.data?.data?.name || marker?.data?.data?.displayName || marker?.data?.data?.title || marker?.data?.name || marker?.data?.displayName || marker?.data?.title || marker?.title || 'Unknown'
```

### ServiceMarkerV2.jsx (line 77, 117)

**Current:**
```javascript
data?.name || data?.displayName || 'Unknown'
```

**Why it fails**: `data` = full marker wrapper (passed from MarkerLayer). Top-level `name` doesn't exist. Actual name is at `data?.data?.name`.

**Correct chain:**
```javascript
data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || data?.displayName || 'Unknown'
```

### handleMarkerClick in AdvancedMapV2.jsx (line 261)

**Current:**
```javascript
name: marker.data?.name || marker.data?.displayName,
```

**Why it fails**: `marker.data` = full wrapper. Name is at `marker.data?.data?.name`.

**Correct:**
```javascript
name: marker.data?.data?.name || marker.data?.data?.displayName || marker.data?.data?.title || marker.data?.name || marker.data?.displayName || 'Unknown',
```

### MarkerTooltip.jsx (line 48)

**Current:**
```javascript
data?.name || data?.displayName || data?.title || 'Unknown'
```

**Issue**: Depends on what is passed as `data`. If it's the wrapper, needs deeper chain.

### DetailContent.jsx (line 55)

**Current:**
```javascript
marker.name || marker.displayName || 'Unknown'
```

**Why it fails**: Never checks `marker.data.*` at all. Completely broken for all real markers.

### SearchAutocomplete.jsx (line 296)

**Current:**
```javascript
marker.name || marker.displayName || 'Unknown'
```

**Why it fails**: Same as DetailContent — doesn't look inside `marker.data`.

---

## Exact Files Requiring Modification

| # | File | Line(s) | Fix Required |
|---|------|---------|---|
| 1 | `client/src/components/map/v2/AdvancedMapV2.jsx` | 261 | Fix `name` construction in `handleMarkerClick` to read `marker.data?.data?.name` |
| 2 | `client/src/components/map/v2/ImmersiveBottomSheet.jsx` | 20-22 | Add `marker?.data?.data?.name`, `marker?.data?.data?.displayName`, `marker?.data?.data?.title` to chain |
| 3 | `client/src/components/map/v2/ServiceMarkerV2.jsx` | 77, 117 | Fix to `data?.data?.name \|\| data?.data?.displayName \|\| data?.data?.title \|\| data?.name \|\| ...` |
| 4 | `client/src/components/map/v2/DetailContent.jsx` | 55 | Add full resolver chain including `marker.data?.name`, `marker.data?.data?.name` |
| 5 | `client/src/components/map/v2/MarkerTooltip.jsx` | 48 | Add `data?.data?.name` prefix to chain |
| 6 | `client/src/components/map/v2/SearchAutocomplete.jsx` | 296 | Add `marker.data?.name`, `marker.data?.data?.name` to chain |

---

## Recommended Fix Strategy

**Option A (Minimal — fix each site):** Update all 6 files with deeper property chains. Fragile — any new component will need to know the nested pattern.

**Option B (Structural — fix at source):** Fix `handleMarkerClick` (line 253-265) to properly extract and flatten the name when constructing `selectedMarker`. This ensures `selectedMarker.name` is always set correctly, and downstream components work with simple `marker?.name`.

Additionally, in `ServiceMarkerV2.jsx`, since `data` prop IS the full wrapper, either:
- Rename the prop to `marker` to avoid confusion, OR
- Fix the property chain to `data?.data?.name`

**Option C (Best — shared utility):** Create a single `resolveMarkerLabel(marker)` utility used everywhere:
```javascript
export function resolveMarkerLabel(marker) {
  return (
    marker?.name ||
    marker?.displayName ||
    marker?.data?.data?.name ||
    marker?.data?.data?.displayName ||
    marker?.data?.data?.title ||
    marker?.data?.name ||
    marker?.data?.displayName ||
    marker?.data?.title ||
    marker?.title ||
    'Unknown'
  );
}
```

---

## Why Mock Markers Hide This Bug

Mock markers from `generateMockMarkers()` set a top-level `name` property on the wrapper:
```javascript
markers.push({
  name: placeName,       // ← EXISTS on wrapper!
  data: { name: placeName }
});
```

This means `marker.name` resolves immediately in ALL label functions. The bug only manifests with real API data where `transformItemToMarker()` doesn't set top-level `name`.

---

## Success Criteria

After fix, clicking any of these marker types should display a real name:
- ✅ Friends (already works via FriendCard)
- ❌ → ✅ Businesses ("Café Roma", "Delhi Metro Station")
- ❌ → ✅ Events ("Friday Night Trivia")
- ❌ → ✅ Dating profiles ("Alice")
- ❌ → ✅ Groups ("Delhi Runners Club")
- ❌ → ✅ Voice channels ("Gaming Voice")
- ❌ → ✅ Activities, meetings, marketplace, workspaces, health, culture, transport, food, entertainment
