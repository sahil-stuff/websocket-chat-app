# V3 "Unknown" Label — Runtime Trace

**Date**: 2026-06-07  
**Status**: Root cause identified  
**Conclusion**: Two dispatch paths bypass the name resolver entirely  

---

## Executive Summary

The previous fix (`resolveMarkerName` in `handleMarkerClick`) only covers ONE of THREE dispatch paths for `SELECT_MARKER`. The other two paths pass the raw marker directly, which has no top-level `name` field.

---

## Three Dispatch Paths to SELECT_MARKER

### Path 1: Map marker click (via ServiceMarkerV2/TieredMarker/AvatarMarker)

```
User clicks marker on map
  → TieredMarker.handleClick() / AvatarMarker.handleClick()
  → onClick({ serviceType, data, config })
  → handleMarkerClick(marker)
  → marker.serviceType EXISTS → first branch
  → name: resolveMarkerName(marker.data)  ← ✅ FIXED
```

### Path 2: Search result selection (FloatingSearch)

```
User selects search result
  → FloatingSearch.onSearchSelect(marker)
  → handleSearchSelect(marker)  [line 398]
  → dispatch({ type: ACTIONS.SELECT_MARKER, payload: marker })  ← ❌ NO NAME RESOLUTION
```

`marker` here = raw marker from `markers[]` array = `{ id, type, layer, position, data: { name: "X" } }` — **no top-level `name`**.

### Path 3: Discovery/Accordion selection + second branch of handleMarkerClick

```
User taps item in MapAccordion (NowTab, ExploreTab, PeopleTab)
  → handleDiscoverySelect(marker)  [line 424]
  → handleMarkerClick(marker)
  → marker.serviceType is UNDEFINED (raw marker) → second branch [line 270]
  → dispatch({ type: ACTIONS.SELECT_MARKER, payload: marker })  ← ❌ NO NAME RESOLUTION
```

Same raw marker shape — no top-level `name`.

---

## Runtime Payload Examples

### 1. Friend Marker (from API via `transformItemToMarker('user', item)`)

```javascript
// Object as it exists in markers[] array:
{
  id: "user-6475a2b...",
  type: "user",
  layer: "friends",
  position: { lat: 28.523, lng: 77.215 },
  data: {
    _id: "6475a2b...",
    displayName: "Alice",       // ← name is HERE
    username: "alice_92",
    avatar: "https://...",
    isOnline: true,
    distance: 1.2,
    mutualFriends: 3
  }
}
// Object.keys at top level: [id, type, layer, position, data]
// TOP-LEVEL 'name' field: DOES NOT EXIST
```

### 2. Business Marker (from API via `transformItemToMarker('business', item)`)

```javascript
{
  id: "business-6481c3f...",
  type: "business",
  layer: "businesses",
  position: { lat: 28.531, lng: 77.218 },
  data: {
    _id: "6481c3f...",
    name: "Café Roma",          // ← name is HERE
    category: "food",
    rating: 4.2,
    distance: 0.8,
    photos: [...],
    contact: {...}
  }
}
// Object.keys at top level: [id, type, layer, position, data]
// TOP-LEVEL 'name' field: DOES NOT EXIST
```

### 3. Event Marker (from API via `transformItemToMarker('event', item)`)

```javascript
{
  id: "event-649e1a2...",
  type: "event",
  layer: "events",
  position: { lat: 28.527, lng: 77.220 },
  data: {
    _id: "649e1a2...",
    name: "Friday Night Trivia", // ← name is HERE (from item.name || item.title)
    date: "2026-06-08T19:00:00Z",
    attendees: [...],
    category: "social",
    coverImage: "https://..."
  }
}
// Object.keys at top level: [id, type, layer, position, data]
// TOP-LEVEL 'name' field: DOES NOT EXIST
```

### 4. Group/Community Marker (from API via `transformItemToMarker('group', item)`)

```javascript
{
  id: "group-64a2b7c...",
  type: "group",
  layer: "groups",
  position: { lat: 28.519, lng: 77.212 },
  data: {
    _id: "64a2b7c...",
    name: "Delhi Runners Club",  // ← name is HERE
    description: "...",
    memberCount: 42,
    isPublic: true,
    category: "fitness"
  }
}
// Object.keys at top level: [id, type, layer, position, data]
// TOP-LEVEL 'name' field: DOES NOT EXIST
```

### 5. Generic Service Marker (voice/transport/etc via `transformItemToMarker('voice', item)`)

```javascript
{
  id: "voice-64b1c9d...",
  type: "voice",
  layer: "voice",
  position: { lat: 28.535, lng: 77.225 },
  data: {
    _id: "64b1c9d...",
    name: "Gaming Voice",       // ← name is HERE
    description: "...",
    category: "gaming",
    status: { isLive: true },
    capacity: 10
  }
}
// Object.keys at top level: [id, type, layer, position, data]
// TOP-LEVEL 'name' field: DOES NOT EXIST
```

### 6. Mock Marker (generated when API returns empty)

```javascript
{
  id: "mock-business-1",
  type: "business",
  layer: "business",
  name: "Business Spot 1",     // ← TOP-LEVEL name EXISTS (mocks only!)
  position: { lat: 28.524, lng: 77.217 },
  data: {
    _id: "mock-business-1",
    name: "Business Spot 1",
    displayName: "Business Spot 1",
    description: "Sample business marker...",
    category: "Business",
    tags: ["mock", "sample", "business"]
  }
}
// Object.keys at top level: [id, type, layer, name, position, data]
// TOP-LEVEL 'name' field: EXISTS (mocks set it explicitly)
```

---

## Why Mocks Work But Real Data Doesn't

| Source | Top-level `name`? | `data.name`? | Works via `marker?.name`? |
|--------|---|---|---|
| `generateMockMarkers()` | ✅ YES | ✅ YES | ✅ |
| `transformItemToMarker()` | ❌ NO | ✅ YES | ❌ |

`ImmersiveBottomSheet.markerLabel(selectedMarker)` first checks `selectedMarker?.name`. For Path 1 (map click), this is set by `resolveMarkerName`. For Paths 2 and 3, the raw marker is dispatched unchanged — `selectedMarker?.name` = undefined.

Then it checks `selectedMarker?.data?.name`. But `selectedMarker.data` = `{ _id, name: "X", ... }` so `selectedMarker.data.name` = **"Café Roma"** — this SHOULD catch it.

**WAIT** — re-reading ImmersiveBottomSheet line 21:
```javascript
marker?.name || marker?.displayName || marker?.data?.name || ...
```

If `selectedMarker` = the raw marker dispatched via Path 2/3, then:
- `marker?.name` → undefined ❌
- `marker?.displayName` → undefined ❌
- `marker?.data?.name` → "Café Roma" ← **this should work!**

Unless... the raw marker's `data` object has `name: undefined` explicitly set (overriding what the spread put there). Let me check.

In `transformItemToMarker` for 'business':
```javascript
data: {
  ...item,              // spreads all item fields
  _id: item._id || item.id,
  name: item.name,      // ← if item.name is undefined, this sets data.name = undefined
  ...
}
```

**THIS IS THE BUG.** If the API response item does NOT have a `name` field (e.g., it uses `title` instead, or the field is null), then `name: item.name` explicitly sets `data.name = undefined`. JavaScript treats `undefined` as falsy in `||` chains, so `marker?.data?.name` would be `undefined` and fall through.

But for businesses, `item.name` should come from the MongoDB document. Unless the Business model doesn't consistently have `name`.

---

## The REAL Root Cause (Revised)

The bug exists in **two layers**:

### Layer 1: Missing name resolution on Paths 2 and 3

`handleSearchSelect` and the second branch of `handleMarkerClick` dispatch raw markers without resolving the name. Even though `markerLabel()` in ImmersiveBottomSheet CAN resolve names from `marker.data.name`, it only works if `data.name` is actually truthy.

### Layer 2: `transformItemToMarker` can set `data.name = undefined`

When `item.name` is undefined in the API response (which happens for dating profiles — they only have `displayName`), the explicit `name: item.name` assignment creates `data.name = undefined`. The `...item` spread might have included a truthy name elsewhere, but the explicit assignment overwrites it.

For dating: `transformItemToMarker('dating', item)` sets `displayName` but not `name`. So `data.name` = whatever `item.name` is from the API (likely undefined). The markerLabel resolver checks `data?.name` first (undefined), then `data?.displayName` → should find it.

For VoiceChannel items (meetings/voice): The API returns MongoDB documents directly. The VoiceChannel model may use `title` or `channelName` instead of `name`. The transform does `name: item.name` which would be undefined.

---

## Current Resolver Paths (per component)

| Component | Receives | Current resolver | Catches `data.name`? | Catches `data.displayName`? | Catches nested `data.data.X`? |
|---|---|---|---|---|---|
| **ImmersiveBottomSheet** | `selectedMarker` | `marker?.name \|\| marker?.displayName \|\| marker?.data?.name \|\| marker?.data?.displayName \|\| marker?.data?.title \|\| marker?.title` | ✅ if truthy | ✅ | ❌ |
| **FriendCard** | `selectedMarker` | `friendData?.displayName \|\| friendData?.username \|\| marker?.name` where `friendData = marker?.data \|\| marker` | Checks `marker.data.displayName` | ✅ | ❌ |
| **ServiceMarkerV2** | Full marker wrapper | `resolveMarkerName(data)` | ✅ | ✅ | ✅ |
| **TieredMarker** | Full marker wrapper | `data?.data?.name \|\| data?.data?.displayName \|\| data?.data?.title \|\| data?.name` | ✅ | ✅ | ✅ |
| **AvatarMarker** | Full marker wrapper | `data?.data?.displayName \|\| data?.data?.username \|\| data?.name \|\| data?.displayName` | ✅ | ✅ | ✅ |

---

## Exact Files Requiring Modification

| # | File | Line | Issue |
|---|------|------|-------|
| 1 | `client/src/components/map/v2/AdvancedMapV2.jsx` | 398-400 | `handleSearchSelect` dispatches raw marker without name resolution |
| 2 | `client/src/components/map/v2/AdvancedMapV2.jsx` | 270 | Second branch of `handleMarkerClick` dispatches raw marker without name resolution |

**Both paths need the same fix**: before dispatching the raw marker, set `marker.name = resolveMarkerName(marker)` or construct a normalized payload (like the first branch does).

---

## Recommended Fix

Normalize ALL THREE dispatch paths to use the same resolver:

```javascript
// Path 2: handleSearchSelect
const handleSearchSelect = useCallback((marker) => {
  dispatch({
    type: ACTIONS.SELECT_MARKER,
    payload: { ...marker, name: resolveMarkerName(marker) },
  });
  ...
}, [...]);

// Path 3: second branch of handleMarkerClick
dispatch({ type: ACTIONS.SELECT_MARKER, payload: { ...marker, name: resolveMarkerName(marker) } });
```

This ensures `selectedMarker.name` is ALWAYS populated regardless of entry path.
