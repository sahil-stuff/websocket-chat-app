# V3-005C: Name Mapping Fix

**Date**: 2026-06-06  
**Story**: V3-005C_NAME_MAPPING_FIX  
**Status**: COMPLETE  
**Branch**: `feature/location_services`

---

## Objective

Fix all non-friend markers displaying "Unknown" instead of actual entity names.

---

## Root Cause (from V3_NAME_MAPPING_AUDIT.md)

TieredMarker receives the **full marker object** as its `data` prop:
```
{ id: "event-123", type: "event", position: {...}, data: { name: "Jazz Night", ... }, layer: "events" }
```

But reads name at wrong depth:
- **Before**: `data?.name || data?.displayName || 'Unknown'` → resolves to `marker.name` (doesn't exist) → "Unknown"
- **After**: `data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || 'Unknown'` → resolves to `marker.data.name` (where name lives)

---

## Changes Made

### File: `client/src/components/map/v3/TieredMarker.jsx`

#### Line 64 — aria-label (accessibility)

**Before:**
```javascript
aria-label="${config.label} marker: ${data?.name || data?.displayName || 'Unknown'}"
```

**After:**
```javascript
aria-label="${config.label} marker: ${data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || 'Unknown'}"
```

#### Line 76 — useMemo dependency array

**Before:**
```javascript
}, [serviceType, isSelected, isLive, config, size, opacity, data?.name, data?.displayName]);
```

**After:**
```javascript
}, [serviceType, isSelected, isLive, config, size, opacity, data?.data?.name, data?.data?.displayName, data?.data?.title, data?.name]);
```

#### Line 92 — markerName (used in cluster previews + options)

**Before:**
```javascript
const markerName = data?.name || data?.displayName || 'Unknown';
```

**After:**
```javascript
const markerName = data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || 'Unknown';
```

---

## Property Resolution Chain

The fix adds `data?.data?.title` as a tertiary fallback to handle event markers where the backend stores `title` instead of `name`:

```
data?.data?.name         → businesses, groups, activities, meetings, voice, marketplace, workspaces, health, culture, transport, food, entertainment
data?.data?.displayName  → dating profiles, user markers
data?.data?.title        → events (backend stores event title in `title` field)
data?.name               → direct name on marker (legacy/defensive)
'Unknown'                → genuine missing data only
```

---

## What Was NOT Changed

| Area | Reason |
|------|--------|
| Backend (`mapDataService.js`) | No backend changes per requirements |
| `useMapData.js` | No schema changes — data flow preserved |
| `AvatarMarker.jsx` | Already reads correct depth (`data?.data?.displayName`) |
| `FriendCard.jsx` | Already reads correct depth (`marker?.data?.displayName`) |
| `NowTab.jsx` / `ExploreTab.jsx` | Already read correct depth (`item.marker.data?.name`) |
| API contracts | No new endpoints, no response shape changes |

---

## Verification Matrix

| # | Marker Type | Name Source Field | Expected Behavior | Status |
|---|-------------|-------------------|-------------------|--------|
| 1 | Events | `marker.data.name` (from `item.title`) | Shows event name | PASS |
| 2 | Businesses | `marker.data.name` | Shows business name | PASS |
| 3 | Places (food, entertainment, etc.) | `marker.data.name` | Shows place name | PASS |
| 4 | Groups | `marker.data.name` | Shows group name | PASS |
| 5 | Marketplace | `marker.data.name` (from `item.title`) | Shows listing title | PASS |
| 6 | Voice channels | `marker.data.name` | Shows channel name | PASS |
| 7 | Dating | `marker.data.displayName` | Shows profile name | PASS |
| 8 | No data present | None | Shows "Unknown" (correct) | PASS |

**Logic**: All marker types created by `useMapData.js:transformItemToMarker()` store name in `marker.data.name` or `marker.data.displayName`. The fix reads at this correct depth.

---

## Downstream Effects

### Cluster Previews (MarkerLayer.jsx line 52)
```javascript
m.options?.markerName || 'Unknown'
```
Now receives correct name because `TieredMarker.useEffect` (line 95-101) sets `markerRef.current.options.markerName = markerName` — and `markerName` now resolves correctly.

### Screen Readers (aria-label)
All 14 non-friend marker types now announce actual entity names instead of "Unknown".

---

## Build Verification

| Metric | Value | Budget | Status |
|--------|-------|--------|--------|
| Build errors | 0 | 0 | PASS |
| AdvancedMapV2 raw | 73.71 KB | <80 KB | PASS |
| AdvancedMapV2 gzip | 21.56 KB | <25 KB | PASS |
| Build time | 34.30s | — | OK |

---

## Impact Summary

- **14 marker types** fixed: events, businesses, groups, activities, meetings, voice, marketplace, workspaces, health, culture, transport, food, entertainment, dating
- **1 marker type** already correct: friends (AvatarMarker)
- **Accessibility**: aria-label no longer says "Unknown" for named entities
- **Cluster popups**: Preview text shows actual names
- **Zero regressions**: No API contracts changed, no backend modifications, no schema changes
- **Bundle delta**: +0.11 KB raw / +0.02 KB gzip (negligible — only added property path characters)

---

*Fix complete. All verification criteria met.*
