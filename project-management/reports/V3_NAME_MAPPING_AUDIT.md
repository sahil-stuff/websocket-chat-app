# V3 Name Mapping Audit

**Date**: 2026-06-06  
**Issue**: V3 cards and markers render "Unknown" instead of actual entity names  
**Scope**: All V3 components that display names (TieredMarker, AvatarMarker, FriendCard, Discovery Sheet tabs)

---

## Executive Summary

**Root Cause**: Property path mismatch. V3 components receive the **full marker object** `{ id, type, position, data: {...}, layer }` but read name fields at the wrong depth.

- `TieredMarker` checks `data.name` (undefined) instead of `data.data.name` (where the name actually lives)
- `AvatarMarker` correctly uses `data?.data?.displayName` — friends show "Friend" fallback (not "Unknown")
- The "Unknown" string comes exclusively from `TieredMarker.jsx` line 92

---

## Data Flow Diagram

```
Backend API (/api/map/data)
    │
    │  Returns: { events: [{title, ...}], businesses: [{name, ...}], users: [{displayName, ...}], ... }
    │
    ▼
useMapData.js → transformItemToMarker()
    │
    │  Output: { id: "event-123", type: "event", position: {lat,lng}, data: { name: "Jazz Night", ... }, layer: "events" }
    │                                                                    ▲
    │                                                                    │ name lives HERE
    ▼
MarkerLayer.jsx → passes full marker to renderMarker(marker, markerType, ...)
    │
    ▼
useV3MarkerRenderer → passes data={marker} to TieredMarker
    │                                        ▲
    │                                        │ TieredMarker receives FULL marker as "data" prop
    ▼
TieredMarker reads: data.name → UNDEFINED (no top-level "name" field on marker object)
                    data.displayName → UNDEFINED
                    fallback → "Unknown" ← THIS IS WHAT RENDERS
```

---

## Affected Components & Property Chains

### TieredMarker.jsx — PRIMARY SOURCE OF "Unknown"

**Receives**: Full marker object as `data` prop  
**Marker shape**: `{ id: "event-123", type: "event", position: {...}, data: { name: "Jazz Night", ... }, layer: "events" }`

| Line | Code | What It Reads | What Exists | Result |
|------|------|---------------|-------------|--------|
| 92 | `data?.name \|\| data?.displayName \|\| 'Unknown'` | `marker.name`, `marker.displayName` | Neither exists at top level | **"Unknown"** |
| 64 | Same in aria-label template | Same | Same | **"Unknown"** in aria-label |

**Should read**: `data?.data?.name || data?.data?.displayName || data?.name || 'Unknown'`

**All non-friend marker types are affected**: events, businesses, groups, activities, meetings, voice, marketplace, workspaces, health, culture, transport, food, entertainment.

---

### AvatarMarker.jsx — Shows "Friend" (not "Unknown")

**Receives**: Full marker object as `data` prop  
**Marker shape**: `{ id: "user-456", type: "user", position: {...}, data: { displayName: "Alex", ... }, layer: "friends" }`

| Line | Code | What It Reads | Result |
|------|------|---------------|--------|
| 29 | `data?.data?.displayName \|\| data?.data?.username \|\| data?.name \|\| data?.displayName \|\| 'Friend'` | `marker.data.displayName` | Works IF displayName exists |

**Problem**: Backend `username` field returns `undefined` (User model has `handle`, not `username`). If `displayName` is also missing, falls back to `'Friend'` — correct fallback, wrong data source.

**Backend bug**: `mapDataService.js` line 481 transforms user markers as:
```javascript
displayName: item.username || item.displayName
```
Since `item.username` is always `undefined` (backend selects 'username' but User schema has 'handle'), this resolves to `item.displayName`. If the User model's `displayName` field is empty, the marker gets `displayName: undefined`.

---

### FriendCard.jsx — Shows "Friend" (not "Unknown")

**Receives**: `marker` prop (the selected marker from state)

| Line | Code | What It Reads | Result |
|------|------|---------------|--------|
| 13 | `const friendData = marker?.data \|\| marker` | Extracts nested data correctly | OK |
| 14 | `friendData?.displayName \|\| friendData?.username \|\| marker?.name \|\| 'Friend'` | `marker.data.displayName` | Works IF displayName exists |

**Same backend `username` issue** — but `displayName` usually exists for User documents.

---

### PeopleTab.jsx — Shows "Friend"

| Line | Code | What It Reads |
|------|------|---------------|
| 63 | `friendData?.displayName \|\| friendData?.username \|\| friend?.name \|\| 'Friend'` | Reads from `friendPresence` array (already processed) |

**Works correctly** — `useFriendPresence` hook extracts `displayName` from `marker.data`.

---

### NowTab.jsx — Shows config.label fallback (e.g., "Events")

| Line | Code | What It Reads |
|------|------|---------------|
| 72 | `item.marker.data?.name \|\| item.marker.name \|\| item.config.label` | `marker.data.name` → works (correct depth) |

**Works correctly** — NowTab accesses `marker.data.name` (two levels). Falls back to SERVICE_TYPES label if name missing.

---

### ExploreTab.jsx — Shows config.label fallback

| Line | Code | What It Reads |
|------|------|---------------|
| 79 | `item.marker.data?.name \|\| item.marker.name \|\| item.config.label` | Same as NowTab |

**Works correctly** — same pattern as NowTab.

---

## Which Marker Types Are Affected

| Marker Type | Rendered By | Name Field Location | Currently Shows | Bug? |
|---|---|---|---|---|
| **friends** | AvatarMarker | `marker.data.displayName` | "Friend" or actual name | Minor (username undefined) |
| **events** | TieredMarker | `marker.data.name` (from title) | **"Unknown"** | **YES** |
| **businesses** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **groups** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **activities** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **meetings** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **voice** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **marketplace** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **workspaces** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **health** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **culture** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **transport** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **food** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **entertainment** | TieredMarker | `marker.data.name` | **"Unknown"** | **YES** |
| **dating** | TieredMarker | `marker.data.displayName` | **"Unknown"** | **YES** |

**14 of 15 marker types show "Unknown" in TieredMarker's aria-label and markerName.**

---

## Does Data Exist but Is Not Mapped?

**YES.** The data is present at `marker.data.name` (or `marker.data.displayName` for dating/users), but TieredMarker reads from `marker.name` (one level too shallow).

Proof:
- `useMapData.js` line 449: `name: item.name || item.title` → stored in `marker.data.name`
- `useMapData.js` line 465: `name: item.name` → stored in `marker.data.name`
- `useMapData.js` line 526: `name: item.name` → stored in `marker.data.name`
- TieredMarker receives the full marker but accesses `data.name` which resolves to `marker.name` (doesn't exist)

---

## Is the Backend Returning Null Names?

**Partially.** Two separate issues:

### Issue A: `username` field is always undefined

**Location**: `src/services/mapDataService.js` lines 545-560  
**Cause**: Backend `.select('username displayName avatar...')` but User model schema uses `handle`, not `username`.  
**Impact**: `item.username` is always undefined in the API response for friends, dating, and event organizers.  
**Downstream**: `useMapData.js` line 481 does `displayName: item.username || item.displayName` — resolves to `item.displayName` (works if displayName exists).

### Issue B: Some MapService items may lack `name` field

**Location**: `src/services/mapDataService.js` getMapServices function  
**Cause**: MapService documents may have been created without a `name` field, or the field is empty string.  
**Impact**: `marker.data.name` would be `undefined` or `""`, both truthy/falsy issues.  
**Downstream**: Even if fixed in TieredMarker, empty names would still show empty text.

---

## Are V3 Components Reading the Wrong Property?

**YES — TieredMarker is the definitive bug.**

| Component | Reads From | Correct Path | Bug? |
|---|---|---|---|
| TieredMarker | `data.name` (marker.name) | `data.data.name` (marker.data.name) | **YES — wrong depth** |
| AvatarMarker | `data?.data?.displayName` | `marker.data.displayName` | No — correct |
| FriendCard | `marker?.data?.displayName` | `marker.data.displayName` | No — correct |
| NowTab | `item.marker.data?.name` | `marker.data.name` | No — correct |
| ExploreTab | `item.marker.data?.name` | `marker.data.name` | No — correct |
| PeopleTab | `friendData?.displayName` | Already extracted by useFriendPresence | No — correct |

---

## Fix Requirements (Not Implemented)

### Fix 1: TieredMarker name extraction (PRIMARY)

**File**: `client/src/components/map/v3/TieredMarker.jsx`  
**Lines**: 92, 64  
**Current**:
```javascript
const markerName = data?.name || data?.displayName || 'Unknown';
```
**Required**:
```javascript
const markerName = data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || 'Unknown';
```
And same pattern in the aria-label template string at line 64.

### Fix 2: Backend username → handle (SECONDARY)

**File**: `src/services/mapDataService.js`  
**Multiple lines** where `.select('username ...')` or `username: friend.username`  
**Required**: Change `username` to `handle` to match User model schema.

### Fix 3: useMapData user transformation (SECONDARY)

**File**: `client/src/hooks/useMapData.js`  
**Line**: 481  
**Current**: `displayName: item.username || item.displayName`  
**Required**: `displayName: item.displayName || item.handle || item.username`  
(Defensive — covers both current broken state and future fixed backend)

---

## Impact Assessment

| Surface | Visibility of Bug | User Impact |
|---------|-------------------|-------------|
| Map markers (TieredMarker aria-label) | Screen readers, tooltips | Accessibility broken for all non-friend markers |
| TieredMarker markerName (used in click handler) | Cluster preview shows "Unknown" | Users see "Unknown" in cluster popups |
| ServiceMarkerV2 fallback | MarkerLayer line 52: `m.options?.markerName \|\| 'Unknown'` | V2 also shows "Unknown" in cluster preview (same root cause) |
| Discovery Sheet (NowTab, ExploreTab) | User-visible card text | **Not affected** (correct property path) |
| FriendCard | User-visible name | Not affected (correct path, "Friend" fallback) |

**Severity**: Medium — the bug affects accessibility attributes and cluster previews, but the primary visible card UIs (FriendCard, NowTab, ExploreTab) use the correct property paths and show proper names.

---

*Audit complete. Do not implement fixes.*
