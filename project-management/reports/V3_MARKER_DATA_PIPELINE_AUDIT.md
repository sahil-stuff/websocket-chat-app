# V3 Marker Data Pipeline Audit

**Date**: 2026-06-07  
**Status**: Complete  
**Goal**: Trace marker data from API response to detail card rendering; identify where fields are lost, renamed, or nested  

---

## Executive Summary

The "Unknown" label persists because **three dispatch paths produce different `selectedMarker` shapes**. Path 1 (map click) constructs a normalized payload with `name` at the top level. Paths 2 and 3 (search select, discovery select) dispatch the raw marker object where `name` lives inside `marker.data` — and `ImmersiveBottomSheet.markerLabel()` checks `marker?.name` FIRST, finds `undefined`, then falls through. For most marker types this fallthrough works (`marker?.data?.name` catches it), but for **users/friends** the field is `displayName` not `name`, and the chain `marker?.data?.displayName` is at position 4 — it works. The remaining "Unknown" cases are:

1. **Markers where `item.name` is undefined in API** — `transformItemToMarker` explicitly sets `data.name = item.name` which becomes `undefined`, and the `...item` spread doesn't override it because explicit assignment comes after
2. **Path 2/3 dispatching raw markers without any normalization** — works for most types but breaks for edge cases

---

## Pipeline Overview

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ STAGE 1: API Response                                                         │
│ GET /map/data → { dating:[], events:[], businesses:[], users:[], groups:[],   │
│                   activities:[], meetings:[], voice:[], ... }                  │
├──────────────────────────────────────────────────────────────────────────────┤
│ STAGE 2: transformItemToMarker(type, item)                                    │
│ → { id, type, layer, position, data: { ...item, _id, name, ... } }           │
├──────────────────────────────────────────────────────────────────────────────┤
│ STAGE 3: markers[] array in useMapData state                                  │
│ → Cached 60s, batch-processed (100/batch), position-smoothed                  │
├──────────────────────────────────────────────────────────────────────────────┤
│ STAGE 4: MarkerLayer receives markers[], passes data={marker} to renderer     │
├──────────────────────────────────────────────────────────────────────────────┤
│ STAGE 5: V3 Renderer (TieredMarker/AvatarMarker) or ServiceMarkerV2          │
│ → onClick({ serviceType, data: marker, config })                              │
├──────────────────────────────────────────────────────────────────────────────┤
│ STAGE 6: handleMarkerClick → dispatch(SELECT_MARKER, payload)                 │
├──────────────────────────────────────────────────────────────────────────────┤
│ STAGE 7: state.selectedMarker → ImmersiveBottomSheet / DetailContent          │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Stage 1: API Payload Shape

The `/map/data` endpoint returns:

```javascript
{
  success: true,
  data: {
    users: [
      { _id, username, displayName, avatar, isOnline, location: { coordinates: [lng, lat] }, distance, mutualFriends }
    ],
    businesses: [
      { _id, name, category, rating, photos, contact, location: { coordinates: [lng, lat] }, distance }
    ],
    events: [
      { _id, name, title, date, startDate, attendees, category, coverImage, location: { coordinates: [lng, lat] }, distance }
    ],
    groups: [
      { _id, name, description, coverImage, memberCount, members, isPublic, category, location: { coordinates: [lng, lat] }, distance }
    ],
    dating: [
      { _id, displayName, mainProfile: { username, avatar, isOnline }, age, photos, primaryPhoto, distance, compatibilityScore }
    ],
    voice: [
      { _id, name, description, category, status: { isLive }, capacity, location: { coordinates: [lng, lat] }, distance }
    ],
    // ... activities, meetings, marketplace, workspaces, health, culture, transport, food, entertainment
    // All generic types: { _id, name, description, category, rating, icon, status, capacity, pricing, media, schedule, contact, tags }
  }
}
```

### Key Observations per Type

| Type | Name field in API | DisplayName field | Title field |
|------|-------------------|-------------------|-------------|
| users | ❌ absent | ✅ `displayName` or `username` | ❌ |
| businesses | ✅ `name` | ❌ | ❌ |
| events | ✅ `name` (or `title`) | ❌ | ✅ `title` |
| groups | ✅ `name` | ❌ | ❌ |
| dating | ❌ absent | ✅ `displayName` | ❌ |
| voice | ✅ `name` | ❌ | ❌ |
| generic 11 types | ✅ `name` | ❌ | ❌ |

---

## Stage 2: Marker Normalization Layer (`transformItemToMarker`)

**File**: `client/src/hooks/useMapData.js` (lines 383-546)

### Output Structure (all types):

```javascript
{
  id: `${type}-${item._id || item.id}`,   // e.g. "business-abc123"
  type: string,                             // "business", "event", "user", etc.
  layer: string,                            // "businesses", "events", "friends", etc.
  position: { lat, lng },                   // Smoothed coordinates
  data: { ... }                             // Type-specific (see below)
}
```

**NOTE**: No top-level `name` field on real markers. Only mock markers set it.

### Per-Type `data` Object:

#### Users (friends)
```javascript
data: {
  ...item,                          // Spread all API fields
  _id: item._id || item.id,
  displayName: item.username || item.displayName,  // ← RENAMED: username takes priority
  avatar: item.avatar,
  isOnline: item.isOnline || false,
  distance: item.distance,
  mutualFriends: item.mutualFriends
}
```
**Field status**: `data.name` = `undefined` (not set), `data.displayName` = "Alice"

#### Businesses
```javascript
data: {
  ...item,
  _id: item._id || item.id,
  name: item.name,                  // ← EXPLICIT: if item.name undefined → data.name = undefined
  category: item.category,
  rating: item.rating || 0,
  distance: item.distance,
  photos: item.photos || [],
  contact: item.contact
}
```
**Field status**: `data.name` = "Café Roma" (usually truthy), but if API returns `name: null` → `data.name = null`

#### Events
```javascript
data: {
  ...item,
  _id: item._id || item.id,
  name: item.name || item.title,    // ← Falls back to title
  date: item.date || item.startDate,
  attendees: item.attendees || [],
  distance: item.distance,
  category: item.category,
  coverImage: item.coverImage
}
```
**Field status**: `data.name` = "Friday Night Trivia"

#### Dating
```javascript
data: {
  ...item,
  _id: item._id || item.id,
  displayName: item.displayName || item.mainProfile?.username || 'Anonymous',
  age: item.age,
  photos: item.photos || [],
  avatar: item.mainProfile?.avatar || item.primaryPhoto,
  distance: item.distance,
  compatibilityScore: item.compatibilityScore || 0,
  isOnline: item.mainProfile?.isOnline || item.isOnline || false,
  hasStory: false
}
```
**Field status**: `data.name` = `undefined` (not set), `data.displayName` = "Alice"

#### Groups
```javascript
data: {
  ...item,
  _id: item._id || item.id,
  name: item.name,
  description: item.description,
  coverImage: item.coverImage,
  memberCount: item.memberCount || item.members?.length || 0,
  members: item.members || [],
  isPublic: item.isPublic !== false,
  category: item.category,
  distance: item.distance,
  recentActivity: item.recentActivity || []
}
```
**Field status**: `data.name` = "Delhi Runners Club"

#### Generic 11 Types (voice, activities, meetings, etc.)
```javascript
data: {
  ...item,
  _id: item._id || item.id,
  name: item.name,                  // ← May be undefined for some items
  description: item.description,
  category: item.category,
  rating: item.rating || 0,
  distance: item.distance,
  icon: item.icon,
  status: item.status,
  capacity: item.capacity,
  pricing: item.pricing,
  media: item.media,
  schedule: item.schedule,
  contact: item.contact,
  tags: item.tags || []
}
```

---

## Stage 3: Marker Wrapper Structure (in markers[] array)

After `transformItemToMarker`, every marker in the array has this shape:

```javascript
// Example: Business marker
{
  id: "business-6481c3f",         // ← Top level
  type: "business",                // ← Top level
  layer: "businesses",             // ← Top level
  position: { lat: 28.531, lng: 77.218 },  // ← Top level
  // NO top-level "name" field     // ← CRITICAL: real markers never have this
  data: {
    _id: "6481c3f",
    name: "Café Roma",             // ← Name is HERE (one level deep)
    category: "food",
    rating: 4.2,
    distance: 0.8,
    ...                            // Other fields from API spread
  }
}
```

```javascript
// Example: User/Friend marker
{
  id: "user-6475a2b",
  type: "user",
  layer: "friends",
  position: { lat: 28.523, lng: 77.215 },
  // NO top-level "name" OR "displayName"
  data: {
    _id: "6475a2b",
    displayName: "Alice",          // ← Name is HERE as displayName
    username: "alice_92",
    avatar: "https://...",
    isOnline: true,
    distance: 1.2,
    ...
  }
}
```

---

## Stage 4: MarkerLayer Props

**File**: `client/src/components/map/v2/MarkerLayer.jsx`

MarkerLayer iterates `markers[]` and renders each marker component:

```javascript
<ServiceMarkerV2           // or TieredMarker/AvatarMarker via V3 renderer
  key={marker._id || marker.id}
  serviceType={marker.layer || marker.type || 'userLocation'}
  data={marker}            // ← PASSES FULL MARKER WRAPPER (not marker.data!)
  isSelected={...}
  onClick={onMarkerClick}
  onHover={onMarkerHover}
  zIndexOffset={...}
/>
```

**Critical**: `data` prop = the full marker wrapper object `{ id, type, layer, position, data: {...} }`

---

## Stage 5: ServiceMarkerV2 / V3 Marker onClick

### ServiceMarkerV2 (line 94-98):
```javascript
const handleClick = useCallback(() => {
  onClick({ serviceType, data, config });  // data = full marker wrapper
}, [onClick, serviceType, data, config]);
```

### TieredMarker (line 78-80):
```javascript
const handleClick = useCallback(() => {
  onClick({ serviceType, data, config });  // data = full marker wrapper
}, [onClick, serviceType, data, config]);
```

### AvatarMarker (line 98-102):
```javascript
const handleClick = useCallback(() => {
  onClick({ serviceType: 'friends', data, config: { emoji: '🤝', label: 'Friends' } });
}, [onClick, data]);                       // data = full marker wrapper
```

**All three emit**: `{ serviceType, data: <full marker wrapper>, config }`

---

## Stage 6: handleMarkerClick Transformation

### Path 1: Map marker click (serviceType branch) — FIXED

**Input**: `{ serviceType: "businesses", data: { id, type, layer, position, data: { name: "Café Roma", ... } }, config }`

```javascript
// AdvancedMapV2.jsx line 245-267
if (marker?.serviceType && marker?.data) {
  dispatch({
    type: ACTIONS.SELECT_MARKER,
    payload: {
      id: marker.data?._id || marker.data?.id,        // "business-6481c3f" (wrong! gets wrapper id)
      _id: marker.data?._id || marker.data?.id,
      layer: marker.serviceType,                       // "businesses"
      type: marker.serviceType,                        // "businesses"
      position: resolvedPosition,                      // { lat, lng }
      name: resolveMarkerName(marker.data),            // resolves from marker.data (the wrapper)
      rating: marker.data?.rating,                     // undefined (rating is in wrapper.data.rating)
      data: marker.data,                               // the full marker wrapper
    },
  });
  return;
}
```

**`resolveMarkerName(marker.data)` receives the full wrapper**:
- Checks `marker.data.data?.data?.name` → undefined
- Checks `marker.data.data?.data?.displayName` → undefined  
- Checks `marker.data.data?.data?.title` → undefined
- Checks `marker.data.data?.name` → **"Café Roma"** ✅ (wrapper.data.name)

**Output selectedMarker shape (Path 1)**:
```javascript
{
  id: "business-6481c3f",
  _id: "business-6481c3f",
  layer: "businesses",
  type: "businesses",
  position: { lat: 28.531, lng: 77.218 },
  name: "Café Roma",              // ← SET by resolveMarkerName ✅
  rating: undefined,              // ← BUG: looks at wrapper.rating (doesn't exist)
  data: {                         // ← This is the FULL MARKER WRAPPER
    id: "business-6481c3f",
    type: "business",
    layer: "businesses",
    position: { lat: 28.531, lng: 77.218 },
    data: {                       // ← The ACTUAL data is nested one more level
      _id: "6481c3f",
      name: "Café Roma",
      category: "food",
      rating: 4.2,
      ...
    }
  }
}
```

### Path 2: Search select — NOT FIXED

**Input**: raw marker from `markers[]` array

```javascript
// AdvancedMapV2.jsx line 398-400
dispatch({ type: ACTIONS.SELECT_MARKER, payload: marker });
```

**Output selectedMarker shape (Path 2)**:
```javascript
{
  id: "business-6481c3f",
  type: "business",
  layer: "businesses",
  position: { lat: 28.531, lng: 77.218 },
  // NO top-level "name"          // ← MISSING
  data: {
    _id: "6481c3f",
    name: "Café Roma",            // ← Name is HERE
    category: "food",
    rating: 4.2,
    ...
  }
}
```

### Path 3: Discovery select / second branch of handleMarkerClick — NOT FIXED

**Input**: raw marker from `markers[]` (no serviceType at top level)

```javascript
// AdvancedMapV2.jsx line 270
dispatch({ type: ACTIONS.SELECT_MARKER, payload: marker });
```

**Output**: Same as Path 2 — raw marker, no top-level `name`.

---

## Stage 7: Detail Card Rendering

### ImmersiveBottomSheet — `markerLabel(selectedMarker)`

```javascript
function markerLabel(marker) {
  return marker?.name ||                // Path 1: "Café Roma" ✅ | Path 2/3: undefined
         marker?.displayName ||          // undefined for all paths
         marker?.data?.name ||           // Path 2/3 business: "Café Roma" ✅ | Path 2/3 user: undefined ❌
         marker?.data?.displayName ||    // Path 2/3 user: "Alice" ✅ | Path 2/3 dating: "Alice" ✅
         marker?.data?.title ||          // rarely used
         marker?.title ||                // never set
         'Unknown';                      // ← REACHED for edge cases
}
```

### DetailContent — `resolveMarkerName(marker)`

```javascript
// With Path 1 selectedMarker:
resolveMarkerName(selectedMarker)
  → marker?.data?.data?.name           // selectedMarker.data.data.name = "Café Roma" ✅ (because data = wrapper)

// With Path 2/3 selectedMarker:
resolveMarkerName(selectedMarker)
  → marker?.data?.data?.name           // undefined (data = actual data obj, no nested .data)
  → marker?.data?.data?.displayName    // undefined
  → marker?.data?.data?.title          // undefined
  → marker?.data?.name                 // "Café Roma" ✅ for businesses
  → marker?.data?.displayName          // "Alice" ✅ for users/dating
```

---

## Field Tracking Table: Where Each Field Is Lost/Renamed/Nested

### `name`

| Stage | Business | User/Friend | Dating | Event | Voice |
|-------|----------|-------------|--------|-------|-------|
| API response | `item.name = "Café Roma"` | ❌ absent | ❌ absent | `item.name = "Trivia"` | `item.name = "Gaming"` |
| transformItemToMarker | `data.name = "Café Roma"` | ❌ not set | ❌ not set | `data.name = "Trivia"` | `data.name = "Gaming"` |
| markers[] array | `marker.data.name = "Café Roma"` | `marker.data.name` = undefined | `marker.data.name` = undefined | `marker.data.name = "Trivia"` | `marker.data.name = "Gaming"` |
| MarkerLayer→data prop | `data.data.name = "Café Roma"` | `data.data.name` = undefined | `data.data.name` = undefined | `data.data.name = "Trivia"` | `data.data.name = "Gaming"` |
| Path 1 payload.name | ✅ resolved | ❌ **"Unknown"** if only `displayName` set and resolver misses | ✅ resolved via `displayName` | ✅ resolved | ✅ resolved |
| Path 2/3 payload | ❌ not set (raw marker) | ❌ not set | ❌ not set | ❌ not set | ❌ not set |
| ImmersiveBottomSheet | `marker?.data?.name` ✅ | `marker?.data?.displayName` ✅ | `marker?.data?.displayName` ✅ | `marker?.data?.name` ✅ | `marker?.data?.name` ✅ |

### `displayName`

| Stage | Business | User/Friend | Dating |
|-------|----------|-------------|--------|
| API response | ❌ absent | `item.displayName = "Alice"` or `item.username = "alice_92"` | `item.displayName = "Alice"` |
| transformItemToMarker | ❌ not set | `data.displayName = item.username \|\| item.displayName` | `data.displayName = item.displayName \|\| mainProfile.username` |
| markers[] array | N/A | `marker.data.displayName = "alice_92"` | `marker.data.displayName = "Alice"` |
| Path 1 payload | N/A | Top-level `name` resolved from wrapper | Top-level `name` resolved from wrapper |
| Path 2/3 payload | N/A | No top-level, but `marker.data.displayName` exists | No top-level, but `marker.data.displayName` exists |
| ImmersiveBottomSheet | N/A | ✅ caught at position 4: `marker?.data?.displayName` | ✅ caught at position 4 |

### `title`

| Stage | Events | Others |
|-------|--------|--------|
| API response | `item.title = "Friday Trivia"` (fallback if no `name`) | ❌ absent |
| transformItemToMarker | Consumed into `data.name = item.name \|\| item.title` | N/A |
| markers[] array | `marker.data.name = "Friday Trivia"` (via title) | N/A |
| Detail card | Caught via `data.name` chain | N/A |

### `description`

| Stage | All Types |
|-------|-----------|
| API response | `item.description = "A cozy café..."` |
| transformItemToMarker | `data.description = item.description` (groups, generic types); spread for others |
| markers[] array | `marker.data.description = "A cozy café..."` |
| Path 1 payload | Not extracted (only `name`, `rating`, `data`) |
| Path 2/3 payload | Exists at `marker.data.description` |
| DetailContent | ✅ `marker.description \|\| marker.data?.description` |
| ImmersiveBottomSheet | ❌ Not displayed |

### `avatar`

| Stage | User/Friend | Dating |
|-------|-------------|--------|
| API response | `item.avatar = "https://..."` | `item.mainProfile.avatar` or `item.primaryPhoto` |
| transformItemToMarker | `data.avatar = item.avatar` | `data.avatar = mainProfile.avatar \|\| primaryPhoto` |
| markers[] array | `marker.data.avatar = "https://..."` | `marker.data.avatar = "https://..."` |
| Path 1 payload | Not extracted to top level; lives in `payload.data.data.avatar` | Same |
| Path 2/3 payload | `marker.data.avatar` | `marker.data.avatar` |
| FriendCard | ✅ `marker?.data?.avatar` | N/A |
| ImmersiveBottomSheet | ❌ Not used for avatar display | ❌ |

### `distance`

| Stage | All Types |
|-------|-----------|
| API response | `item.distance = 0.8` (km, pre-computed by server) |
| transformItemToMarker | `data.distance = item.distance` |
| markers[] array | `marker.data.distance = 0.8` |
| Path 1 payload | Not extracted; lives in `payload.data.data.distance` |
| Path 2/3 payload | `marker.data.distance = 0.8` |
| ImmersiveBottomSheet | ❌ Computes fresh via `haversineDistance(userLocation, markerPosition)` — ignores pre-computed |
| DetailContent | ❌ Same — computes from position, ignores `data.distance` |

### `rating`

| Stage | Business/Generic |
|-------|------------------|
| API response | `item.rating = 4.2` |
| transformItemToMarker | `data.rating = item.rating \|\| 0` |
| markers[] array | `marker.data.rating = 4.2` |
| Path 1 payload | `payload.rating = marker.data?.rating` → **undefined** (checks wrapper, not wrapper.data) ❌ |
| Path 2/3 payload | `marker.data.rating = 4.2` |
| DetailContent | `marker.rating \|\| marker.data?.rating` → Path 1: undefined then `payload.data.data.rating` = 4.2 ✅ |

---

## Why "Unknown" Still Appears — Remaining Cases

### Case 1: Path 2/3 with marker that has NO `data.name` AND NO `data.displayName`

If the API returns an item where `name` is `null` or `undefined`, and the type doesn't use `displayName`:

```javascript
// Generic marker (e.g., voice channel with missing name from API)
{
  id: "voice-64b1c9d",
  type: "voice",
  layer: "voice",
  position: {...},
  data: {
    _id: "64b1c9d",
    name: undefined,        // ← API returned null/undefined
    description: "...",
    ...
  }
}
```

ImmersiveBottomSheet chain:
- `marker?.name` → undefined (no top-level name)
- `marker?.displayName` → undefined
- `marker?.data?.name` → **undefined** (explicitly set as undefined)
- `marker?.data?.displayName` → undefined
- `marker?.data?.title` → undefined
- `marker?.title` → undefined
- → **"Unknown"** ❌

### Case 2: Path 1 resolver receives double-wrapped data

When `marker.data` (the wrapper) is passed to `resolveMarkerName()`:

```javascript
resolveMarkerName(marker.data)
// marker.data = { id: "user-abc", type: "user", layer: "friends", position: {...}, data: { displayName: "Alice" } }

// Chain:
// marker.data.data?.data?.name → undefined
// marker.data.data?.data?.displayName → undefined  
// marker.data.data?.data?.title → undefined
// marker.data.data?.name → undefined (user markers have no data.name!)
// marker.data.data?.displayName → "Alice" ✅
```

For users: Works (catches at depth 2).
For businesses: `marker.data.data?.name` = "Café Roma" ✅

**But**: If a marker's `data.data` doesn't exist (structural anomaly), all nested checks fail → "Unknown".

### Case 3: `...item` spread followed by explicit `name: item.name`

```javascript
data: {
  ...item,              // If item has name: "Café Roma" from some field
  name: item.name,      // ← EXPLICIT OVERRIDE: if item.name is undefined, this sets data.name = undefined
                        //    even if ...item had set a truthy value from item['name']
}
```

This is NOT actually a problem (spread then override is the same key), but it means `data.name` is EXACTLY `item.name` — no fallback applied at this stage.

---

## The Nesting Depth Problem

The core architectural issue is **inconsistent nesting depth** across the three paths:

| Path | `selectedMarker.name` | Actual name location | Depth to reach name |
|------|----------------------|---------------------|---------------------|
| Path 1 (map click) | ✅ Set by resolver | `selectedMarker.name` | 0 (top-level) |
| Path 1 (map click) | Also at | `selectedMarker.data.data.name` | 2 levels deep |
| Path 2/3 (raw) | ❌ Not set | `selectedMarker.data.name` | 1 level deep |
| Path 2/3 (raw, user) | ❌ Not set | `selectedMarker.data.displayName` | 1 level deep |

**ImmersiveBottomSheet `markerLabel()`** handles depth 0 and depth 1, which covers Paths 1, 2, and 3 for MOST types.

**`resolveMarkerName()`** handles depth 0, 1, and 2, which covers Path 1's double-wrapped structure.

**The "Unknown" appears when**:
1. The marker arrives via Path 2/3 (no top-level name)
2. AND `marker.data.name` is explicitly `undefined` or `null` (not just absent)
3. AND `marker.data.displayName` is also undefined
4. AND `marker.data.title` is also undefined

This occurs with **malformed API data** or **voice/meeting markers where the MongoDB document uses `channelName` or `title` instead of `name`**.

---

## Recommended Fix Targets

| # | Fix | Eliminates |
|---|-----|------------|
| 1 | Normalize Path 2/3 to set top-level `name` (like Path 1) | All remaining "Unknown" from search/discovery selection |
| 2 | Fix `transformItemToMarker` to never set `data.name = undefined` (use fallback) | Edge cases where API returns null name |
| 3 | Fix Path 1 `rating` extraction (`marker.data?.data?.rating` not `marker.data?.rating`) | Missing ratings on Path 1 selections |
| 4 | Add `data.description` to ImmersiveBottomSheet display | Missing descriptions |

---

## Complete Field Access Map

```
                    API Item
                       │
              transformItemToMarker()
                       │
                       ▼
              ┌─────────────────┐
              │  markers[] item  │
              │                  │
              │  .id             │ ─── "business-abc"
              │  .type           │ ─── "business"
              │  .layer          │ ─── "businesses"
              │  .position       │ ─── { lat, lng }
              │  .data           │ ─┐
              │    ._id          │  │── "abc"
              │    .name         │  │── "Café Roma" (or undefined for users)
              │    .displayName  │  │── "Alice" (users/dating only)
              │    .description  │  │── "A cozy café..."
              │    .avatar       │  │── "https://..."
              │    .rating       │  │── 4.2
              │    .distance     │  │── 0.8
              │    .category     │  │── "food"
              │    .photos       │  │── [...]
              │    .isOnline     │  │── true/false
              └─────────────────┘  │
                                   │
            ┌──────────────────────┘
            │
            ▼  MarkerLayer passes data={marker} (whole wrapper)
            
     ┌──────────────────────────────────────────┐
     │  ServiceMarkerV2/TieredMarker/AvatarMarker│
     │  receives: data = marker wrapper          │
     │                                           │
     │  onClick emits:                           │
     │    { serviceType, data: wrapper, config } │
     └──────────────────────────────────────────┘
                       │
                       ▼
         ┌─────────────────────────────┐
         │   handleMarkerClick          │
         │                              │
         │  PATH 1 (serviceType exists):│
         │    payload.name = resolveMarkerName(marker.data)  ← wrapper
         │    payload.data = marker.data                      ← wrapper
         │    → name found at wrapper.data.name (depth 2)    │
         │                              │
         │  PATH 2/3 (raw marker):      │
         │    payload = marker           ← raw from markers[]│
         │    → no top-level name       │
         └─────────────────────────────┘
                       │
                       ▼
         ┌─────────────────────────────┐
         │  state.selectedMarker        │
         │                              │
         │  PATH 1 shape:               │
         │    .name = "Café Roma"       │  ← SET ✅
         │    .data.data.name           │  ← also available
         │                              │
         │  PATH 2/3 shape:             │
         │    .name = undefined         │  ← NOT SET ❌
         │    .data.name = "Café Roma"  │  ← available at depth 1
         └─────────────────────────────┘
                       │
                       ▼
         ┌─────────────────────────────┐
         │  ImmersiveBottomSheet        │
         │  markerLabel(selectedMarker) │
         │                              │
         │  Chain:                      │
         │  1. marker?.name             │  P1:✅  P2/3:❌
         │  2. marker?.displayName      │  ❌     ❌
         │  3. marker?.data?.name       │  N/A    P2/3:✅(biz) ❌(user)
         │  4. marker?.data?.displayName│  N/A    P2/3:✅(user)
         │  5. marker?.data?.title      │  N/A    rarely
         │  6. marker?.title            │  ❌     ❌
         │  7. "Unknown"                │  ←      REACHED for edge cases
         └─────────────────────────────┘
```

---

## Summary of Where Fields Are Lost

| Field | Where Lost | Why |
|-------|-----------|-----|
| `name` (top-level) | Stage 2 (transformItemToMarker) | Never created on real markers; only mocks set it |
| `name` (in payload) | Stage 6 (Path 2/3) | `handleSearchSelect` and second branch dispatch raw marker without name resolution |
| `displayName` | Not lost — always present in `data` for users/dating | Correctly found by ImmersiveBottomSheet at position 4 |
| `rating` | Stage 6 (Path 1) | `marker.data?.rating` checks wrapper (has no rating); should be `marker.data?.data?.rating` |
| `description` | Stage 7 | ImmersiveBottomSheet doesn't display it; DetailContent does |
| `avatar` | Not lost | Present in `data` for users/dating; accessed correctly by FriendCard |
| `distance` (pre-computed) | Stage 7 | Both detail components recompute via haversine instead of using `data.distance` |
