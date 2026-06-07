# V3 Friend Label Trace — "Aevin Black" → "Unknown"

**Date**: 2026-06-07  
**Status**: Root cause identified  
**Symptom**: Friend marker shows "Unknown" instead of "Aevin Black" / @yo_aevin  
**Conclusion**: Backend query selects non-existent fields (`username`, `displayName`) instead of actual User model fields (`name`, `handle`). Every name-related field arrives as `undefined`, and `normalizeMarker()` correctly returns `'Unknown'` for data that genuinely contains no name.

---

## Executive Summary

This is NOT a frontend normalization bug. V3-016's `normalizeMarker()` works correctly — it returns `'Unknown'` because the API payload genuinely contains no name data.

The root cause is a **field name mismatch between the backend query and the User model schema**:

| Backend Query Selects | User Model Has | Result |
|---|---|---|
| `username` | `handle` | `friend.username = undefined` |
| `displayName` | `name` | `friend.displayName = undefined` |

The `.select('username displayName avatar isOnline location lastSeen')` query at `src/services/mapDataService.js:503` asks for fields that don't exist in the User schema. Mongoose returns `undefined` for non-existent fields. The API response for friends contains **zero name data**.

---

## Complete Pipeline Trace

### Stage 1: Backend Query

**File**: `src/services/mapDataService.js` (line 501-505)

```javascript
const [friends, friendLocations] = await Promise.all([
  User.find(userQuery)
    .select('username displayName avatar isOnline location lastSeen')  // ← BUG
    .limit(100)
    .lean(),
  ...
]);
```

**User model** (`src/models/User.js` line 27-65):
```javascript
const userSchema = new mongoose.Schema({
    handle: { type: String, required: true, unique: true, ... },   // ← NOT "username"
    email:  { type: String, required: true, ... },
    name:   { type: String, required: true, ... },                 // ← NOT "displayName"
    bio:    { type: String, default: '' },
    avatar: { type: String, default: null },
    ...
});
```

**Mongoose `.select()` behavior with `.lean()`**: When selecting fields that don't exist in the schema, Mongoose with `.lean()` returns plain objects where those fields are simply absent (not even `undefined`). The resulting `friend` object has NO `username` and NO `displayName` property.

### Stage 2: API Response Construction

**File**: `src/services/mapDataService.js` (lines 545-560)

```javascript
results.push({
  _id: friend._id,
  id: friend._id,
  latitude: lat,
  longitude: lng,
  username: friend.username,           // ← undefined (field doesn't exist)
  displayName: friend.displayName || friend.username,  // ← undefined || undefined = undefined
  avatar: friend.avatar,              // ← works (field exists in schema)
  isOnline: friend.isOnline || false,  // ← works (field exists in schema)
  lastSeen: friend.lastSeen,          // ← works (field exists in schema)
  distance: dist,
  location: { type: 'Point', coordinates: [lng, lat] }
});
```

**Actual API response for "Aevin Black"**:
```javascript
{
  _id: "...",
  id: "...",
  latitude: 27.xxx,
  longitude: 77.xxx,
  username: undefined,        // ← MISSING
  displayName: undefined,     // ← MISSING
  avatar: "...",              // ← present
  isOnline: false,
  lastSeen: "...",
  distance: 55.4,
  location: { type: 'Point', coordinates: [...] }
}
```

**What SHOULD be in the response**:
```javascript
{
  _id: "...",
  name: "Aevin Black",        // ← from User.name
  handle: "yo_aevin",         // ← from User.handle
  avatar: "...",
  ...
}
```

### Stage 3: `transformItemToMarker('user', item)`

**File**: `client/src/hooks/useMapData.js` (lines 475-488)

```javascript
case 'user':
  return {
    ...baseMarker,            // { id: "user-<id>", type: "user", position }
    data: {
      ...item,                // spreads ALL item fields (username: undefined IS NOT in object keys)
      _id: item._id || item.id,
      displayName: item.username || item.displayName,  // ← undefined || undefined = undefined
      avatar: item.avatar,
      isOnline: item.isOnline || false,
      distance: item.distance,
      mutualFriends: item.mutualFriends
    },
    layer: 'friends'
  };
```

**Resulting marker in `markers[]`**:
```javascript
{
  id: "user-<mongoId>",
  type: "user",
  layer: "friends",
  position: { lat: 27.xxx, lng: 77.xxx },
  data: {
    _id: "<mongoId>",
    displayName: undefined,    // ← UNDEFINED
    avatar: "...",
    isOnline: false,
    distance: 55.4,
    mutualFriends: undefined,
    // ...item spread has NO name, NO username, NO handle, NO displayName
    // (because API didn't include them)
    lastSeen: "...",
    latitude: 27.xxx,
    longitude: 77.xxx,
    location: { type: 'Point', coordinates: [...] }
  }
}
```

**Key field values**:
- `marker.name` → does not exist
- `marker.displayName` → does not exist
- `marker.data.name` → does not exist (not in API response)
- `marker.data.displayName` → `undefined` (explicitly set)
- `marker.data.username` → does not exist (not in API response)
- `marker.data.handle` → does not exist (not in API response)

### Stage 4: MarkerLayer → AvatarMarker

**File**: `client/src/components/map/v3/useV3MarkerRenderer.jsx` (line 10-27)

Friend markers route to AvatarMarker. MarkerLayer passes `data={marker}` (the full wrapper).

**AvatarMarker** (`client/src/components/map/v3/AvatarMarker.jsx` line 29):
```javascript
const displayName = data?.data?.displayName || data?.data?.username || data?.name || data?.displayName || 'Friend';
```

- `data?.data?.displayName` → `undefined`
- `data?.data?.username` → does not exist (not in item)
- `data?.name` → does not exist on wrapper
- `data?.displayName` → does not exist on wrapper
- Falls to `'Friend'`

**AvatarMarker shows "Friend" on the map marker itself** — but this is the marker label, not the detail card.

### Stage 5: AvatarMarker onClick → handleMarkerClick (Path 1)

**File**: `client/src/components/map/v3/AvatarMarker.jsx` (line 98-101)

```javascript
onClick({ serviceType: 'friends', data, config: { emoji: '🤝', label: 'Friends' } });
// data = full marker wrapper: { id, type, layer, position, data: { displayName: undefined, ... } }
```

**File**: `client/src/components/map/v2/AdvancedMapV2.jsx` (line 244-265)

```javascript
if (marker?.serviceType && marker?.data) {        // serviceType = 'friends' ✅, data = wrapper ✅
  const normalized = normalizeMarker(marker.data); // normalizes the wrapper
  dispatch({
    type: ACTIONS.SELECT_MARKER,
    payload: {
      id: normalized.id,
      _id: normalized.id,
      layer: marker.serviceType,       // 'friends'
      type: marker.serviceType,        // 'friends'
      position: normalized.position,
      label: normalized.label,         // ← "Unknown" (from normalizeMarker)
      name: normalized.label,          // ← "Unknown"
      ...
      data: marker.data,               // the full wrapper
    },
  });
}
```

### Stage 6: `normalizeMarker(marker.data)` — Where Label Fails

**File**: `client/src/utils/normalizeMarker.js`

`normalizeMarker` receives the full marker wrapper. It calls `resolveLabel(wrapper)`:

```javascript
function resolveLabel(marker) {
  return (
    marker?.name ||                    // wrapper.name → does not exist ❌
    marker?.displayName ||             // wrapper.displayName → does not exist ❌
    marker?.data?.data?.name ||        // wrapper.data.data?.name → wrapper.data has no .data ❌
    marker?.data?.data?.displayName || // same ❌
    marker?.data?.data?.title ||       // same ❌
    marker?.data?.name ||              // wrapper.data.name → NOT IN API RESPONSE ❌
    marker?.data?.displayName ||       // wrapper.data.displayName → explicitly undefined ❌
    marker?.data?.title ||             // wrapper.data.title → does not exist ❌
    marker?.title ||                   // wrapper.title → does not exist ❌
    null                               // → null → falls to 'Unknown'
  );
}
```

**Every single check fails** because the API never included `name`, `handle`, `username`, or `displayName` in the response.

**`normalizeMarker` returns**: `{ ..., label: 'Unknown', ... }`

### Stage 7: selectedMarker State

```javascript
state.selectedMarker = {
  id: "<mongoId>",
  _id: "<mongoId>",
  layer: "friends",          // ← matches FriendCard condition ✅
  type: "friends",
  position: { lat: 27.xxx, lng: 77.xxx },
  label: "Unknown",          // ← SET BY normalizeMarker
  name: "Unknown",
  avatar: "...",
  distance: 55.4,
  status: null,
  rating: null,
  data: { ... }              // full wrapper (inner data also has no name)
}
```

### Stage 8: FriendCard Rendering

**File**: `client/src/components/map/v3/FriendCard.jsx` (line 13-15)

```javascript
const friendData = marker?.data || marker;
const displayName = marker?.label || friendData?.displayName || friendData?.username || marker?.name || 'Friend';
```

- `marker?.label` → `"Unknown"` ← **MATCH! Returns immediately**

**The FriendCard displays "Unknown".**

If `marker?.label` were not set (pre-V3-016 behavior), the chain would be:
- `friendData?.displayName` → `undefined` (wrapper.data has no displayName in API)
- `friendData?.username` → `undefined`
- `marker?.name` → `"Unknown"` (set by normalizeMarker)
- Would have returned `"Unknown"` anyway

**Pre-V3-016 behavior (before normalizeMarker fix):**
- `marker?.label` → does not exist
- `friendData?.displayName` → `undefined`
- `friendData?.username` → `undefined`
- `marker?.name` → does not exist (Path 2/3 raw marker had no name)
- Falls to `'Friend'`

**So V3-016 actually CHANGED the FriendCard display from `'Friend'` to `'Unknown'`** — because `normalizeMarker()` now sets `label: 'Unknown'` explicitly, and FriendCard checks `marker?.label` first (also added in V3-016).

---

## Field Trace Matrix

| Field | User Model | Backend Select | API Response | transformItemToMarker | normalizeMarker | FriendCard |
|---|---|---|---|---|---|---|
| `name` | ✅ `"Aevin Black"` | ❌ NOT selected | ❌ absent | ❌ not mapped | ❌ not found | ❌ |
| `handle` | ✅ `"yo_aevin"` | ❌ NOT selected | ❌ absent | ❌ not mapped | ❌ not found | ❌ |
| `username` | ❌ NOT in schema | ✅ selected | ❌ undefined | maps to `displayName` | checked | ❌ |
| `displayName` | ❌ NOT in schema | ✅ selected | ❌ undefined | maps to `displayName` | checked | ❌ |
| `avatar` | ✅ exists | ✅ selected | ✅ present | ✅ mapped | ✅ found | ✅ |
| `isOnline` | ✅ exists | ✅ selected | ✅ present | ✅ mapped | ✅ found | ✅ |
| `lastSeen` | ✅ exists | ✅ selected | ✅ present | ✅ via spread | — | ✅ |

---

## Where "Aevin Black" Becomes "Unknown"

**Exact location**: `src/services/mapDataService.js` line 503

```javascript
.select('username displayName avatar isOnline location lastSeen')
//       ^^^^^^^^ ^^^^^^^^^^^
//       should be 'handle'  should be 'name'
```

The actual User model fields are `name` and `handle`. The query selects `username` and `displayName` which don't exist. Mongoose returns documents WITHOUT those fields. The entire downstream pipeline correctly propagates this absence.

---

## Whether normalizeMarker() Is Bypassed

**No** — `normalizeMarker()` is called and executes correctly. The problem is upstream: it receives data that genuinely contains no name fields.

However, V3-016 made the problem WORSE for FriendCard specifically:
- **Before V3-016**: FriendCard fell through to `'Friend'` (its own default)
- **After V3-016**: `normalizeMarker()` sets `label: 'Unknown'`, and FriendCard reads `marker?.label` first → shows `'Unknown'`

---

## normalizeMarker Missing Field Mappings

`normalizeMarker.resolveLabel()` does NOT check:
- `marker?.data?.handle` — the User model's username field
- `marker?.data?.name` would work IF the API actually returned it

Even if the normalizer added `handle` to its chain, it wouldn't help because the backend doesn't select or return `handle` in the response.

---

## Recommended Fixes

### Fix 1: Backend — Correct the field selection (ROOT CAUSE)

**File**: `src/services/mapDataService.js` line 503

```javascript
// Before:
.select('username displayName avatar isOnline location lastSeen')

// After:
.select('name handle avatar isOnline location lastSeen')
```

### Fix 2: Backend — Correct the response construction

**File**: `src/services/mapDataService.js` lines 545-560

```javascript
// Before:
results.push({
  ...
  username: friend.username,
  displayName: friend.displayName || friend.username,
  ...
});

// After:
results.push({
  ...
  name: friend.name,
  handle: friend.handle,
  displayName: friend.name,        // backwards compat for frontend
  username: friend.handle,         // backwards compat for frontend
  ...
});
```

### Fix 3: Frontend — `transformItemToMarker` should map `name`/`handle`

**File**: `client/src/hooks/useMapData.js` lines 475-488

```javascript
// Before:
displayName: item.username || item.displayName,

// After:
displayName: item.name || item.displayName || item.username || item.handle,
name: item.name || item.displayName,
handle: item.handle || item.username,
```

### Fix 4: Frontend — `normalizeMarker` should check `handle`

**File**: `client/src/utils/normalizeMarker.js`

Add to `resolveLabel()`:
```javascript
marker?.data?.handle ||       // after marker?.data?.displayName
```

### Fix 5: Frontend — FriendCard should not show 'Unknown'

**File**: `client/src/components/map/v3/FriendCard.jsx` line 15

Change to skip the `'Unknown'` label set by normalizeMarker:
```javascript
const rawLabel = marker?.label;
const displayName = (rawLabel && rawLabel !== 'Unknown' ? rawLabel : null)
  || friendData?.displayName || friendData?.name || friendData?.username
  || friendData?.handle || marker?.name || 'Friend';
```

---

## Summary

The bug is a **backend field name mismatch**, not a frontend normalization issue. The User model uses `name` and `handle`; the map data service queries for `username` and `displayName`. Mongoose returns nothing for non-existent fields. The entire frontend pipeline faithfully propagates this absence, and `normalizeMarker()` correctly identifies it as having no label.

V3-016 inadvertently worsened the symptom for friends by setting `label: 'Unknown'` (which FriendCard now reads first), changing the display from the gentler `'Friend'` fallback to the harsher `'Unknown'`.
