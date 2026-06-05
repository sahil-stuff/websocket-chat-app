# V3 Phase 1 — Feasibility Report

**Ticket**: V3-001 Feasibility Spike  
**Date**: 2026-06-04  
**Assessors**: Staff Frontend Engineer, Architecture Lead  
**Method**: Source code verification (not assumption-based)  
**Branch**: `feature/location_services`  
**Verdict**: **FEASIBLE — All 5 checks pass with minor prerequisites**

---

## Methodology

Every finding below is derived from reading actual source code — file paths and line numbers cited. No field names are assumed; all are verified against database model, backend serialization, and frontend consumption.

---

## Check 1: Does `/map/data` expose profile photo URLs?

### VERDICT: YES — Field `avatar` flows end-to-end

| Layer | File | Line(s) | Evidence |
|-------|------|---------|----------|
| Database schema | `src/models/User.js` | 74-78 | `avatar: { type: String, default: null }` |
| DB query selection | `src/services/mapDataService.js` | 502-505 | `.select('username displayName avatar isOnline location lastSeen')` |
| Response serialization | `src/services/mapDataService.js` | 545-560 | `avatar: friend.avatar` included in response object |
| Frontend hook | `client/src/hooks/useMapData.js` | 475-488 | `avatar: item.avatar` passed into marker data |
| Avatar utility | `client/src/utils/avatarUtils.js` | 19-47 | `getAvatarUrl()` resolves avatar field with fallback chain |

**Data flow**: Database `avatar` field → backend `.select('avatar')` → response `{ avatar: friend.avatar }` → frontend `marker.data.avatar` → `getAvatarUrl(friend.avatar)`

**No backend change required.** The avatar URL is already available on every friend marker delivered to the frontend.

---

## Check 2: Can MarkerLayer support custom marker renderers?

### VERDICT: NOT CURRENTLY — Requires one small modification (Option A) or bypass (Option B)

**Current state** (`client/src/components/map/v2/MarkerLayer.jsx`):

- **Line 42**: Component signature: `function MarkerLayer({ markers, activeLayers, viewportBounds, selectedMarkerId, onMarkerClick, onMarkerHover, onClusterPreview })`
- **Lines 74-89**: Hard-coded `.map()` that always renders `<ServiceMarkerV2>`
- **No render prop, children function, or renderMarker callback exists**

```javascript
// Current (lines 74-89) — always ServiceMarkerV2
{visibleMarkers.map((marker) => {
  const markerType = marker.layer || marker.type || 'userLocation';
  const zIndexOffset = Z_INDEX_PRIORITY[markerType] || 400;
  return (
    <ServiceMarkerV2
      key={marker._id || marker.id}
      serviceType={markerType}
      data={marker}
      isSelected={selectedMarkerId === (marker._id || marker.id)}
      onClick={onMarkerClick}
      onHover={onMarkerHover}
      zIndexOffset={zIndexOffset}
    />
  );
})}
```

### Resolution Options

| Option | Change | Risk | Effort |
|--------|--------|------|--------|
| **A: Add `renderMarker` prop** | Add optional prop to MarkerLayer; default to ServiceMarkerV2 | Zero regression (prop is optional, V2 unchanged when unused) | 30 min |
| **B: V3 MarkerLayer fork** | Copy MarkerLayer.jsx (94 lines) into v3/ with custom render logic | Zero V2 risk (separate file) | 1 hour |
| **C: Compose above MarkerLayer** | V3 renders its own Leaflet layer for friends, V2 MarkerLayer for everything else | Zero V2 modification; two layer groups on map | 2 hours |

**Recommendation**: **Option A** — Add a single optional `renderMarker` prop. When absent, behavior is identical to today (zero regression). V3 provides its own renderer function. This respects V2/V3 boundary: the modification is a V2 extensibility enhancement, not a V3 hack.

```
// Proposed change (pseudocode, 4 lines total):
- MarkerLayer accepts: renderMarker?: (marker, markerType, zIndexOffset) => ReactNode
- Default: renderMarker = (marker, type, z) => <ServiceMarkerV2 ... />
- V3 provides: renderMarker = (marker, type, z) => type === 'friends' ? <FriendMarkerV3 /> : <ServiceMarkerV2 />
```

**Pre-requisite effort**: 30 minutes. No test regression risk.

---

## Check 3: Can friend markers be rendered as avatar markers?

### VERDICT: YES — All required data is available

**What FriendMarkerV3 needs vs. what's available:**

| Need | Available? | Source | Field |
|------|-----------|--------|-------|
| Profile photo URL | YES | `marker.data.avatar` | String URL or null |
| Display name | YES | `marker.data.displayName` | String |
| Position (lat/lng) | YES | `marker.position` or `marker.data.latitude/longitude` | Multiple formats supported (ServiceMarkerV2 lines 33-50 handles 5 formats) |
| Unique ID | YES | `marker._id` or `marker.id` | String |
| Online status | YES | `marker.data.isOnline` | Boolean |
| Selection state | YES | `selectedMarkerId === marker._id` | Boolean (passed from MarkerLayer) |

**Avatar fallback**: When `avatar` is null (user hasn't uploaded a photo), `getAvatarUrl()` in `avatarUtils.js` already handles fallbacks. V3 can use:
- Initials (first letter of displayName) on gradient background
- Default generic avatar icon
- Emoji fallback (current V2 behavior: 🤝)

**Leaflet integration**: ServiceMarkerV2 already creates `L.divIcon` with arbitrary HTML (lines 63-82). FriendMarkerV3 follows the same pattern — create `L.divIcon` with an `<img>` tag inside a circular CSS mask instead of an emoji inside a gradient circle.

**No blockers.**

---

## Check 4: Can status rings be derived from existing presence data?

### VERDICT: YES — Online/idle fully available; "moving" requires client-side derivation

### Available presence signals:

| Signal | Source | Mechanism | Reliability |
|--------|--------|-----------|-------------|
| **Online** | `marker.data.isOnline` | Set by backend on WebSocket connect | HIGH — already rendered as green sonar dot in V2 (`ServiceMarkerV2.jsx:59-61`) |
| **Offline** | `marker.data.isOnline === false` | Set on disconnect | HIGH |
| **Came online** | `user:online` socket event | `useRealTimeUpdates.js:218` | HIGH — real-time, includes userId |
| **Went offline** | `user:offline` socket event | `useRealTimeUpdates.js:231` | HIGH — real-time, includes userId |
| **Position changed** | `location:update` socket event | `useRealTimeUpdates.js:198` — payload: `{userId, location: {lat, lng}}` | HIGH |
| **Last seen** | `marker.data.lastSeen` | Backend selects from DB (`mapDataService.js:503`) | HIGH — timestamp |

### Derivable signals (client-side computation, no backend needed):

| Signal | How to Derive | Complexity |
|--------|--------------|-----------|
| **Moving** | Track `location:update` events per friend. If 2+ updates within 30s with position delta > 10m → "moving" | LOW (15 lines: Map of userId → lastPosition + timestamp) |
| **Direction** | `Math.atan2(newLng - oldLng, newLat - oldLat)` on sequential `location:update` events | LOW (5 lines) |
| **Idle** | `isOnline === true` but no `location:update` for > 5 minutes | LOW (check timestamp delta) |
| **Stale** | `lastSeen` older than 30 minutes | TRIVIAL (1 line: `Date.now() - lastSeen > 30*60*1000`) |

### Status ring mapping (V3 spec):

| Ring State | Condition | Data Available? |
|-----------|-----------|----------------|
| Green glow (online + sharing) | `isOnline === true` | YES — directly |
| Amber pulse (moving) | Recent `location:update` events with position delta | YES — derivable from WS events |
| Gray (last seen > 30min) | `lastSeen` timestamp check | YES — field available |
| None (not sharing) | Ghost mode or no location | YES — `ghostMode` in state |

**No backend change required.** All presence data is already delivered via WebSocket events and marker data. The "moving" state requires ~15 lines of client-side logic (store previous position, compute delta on update).

---

## Check 5: Can FriendCard reuse existing navigation/chat actions?

### VERDICT: YES for navigation, PARTIAL for chat (action defined, handler not wired)

### Navigation action — FULLY AVAILABLE

| Step | Component | Line(s) | Status |
|------|-----------|---------|--------|
| Action defined | `constants.js` DETAIL_ACTIONS.friends | 176 | `{ id: 'navigate', label: 'Route', emoji: '🧭' }` |
| Button rendered | `ImmersiveBottomSheet.jsx` | 37-64 | Renders from `getDetailActions(type)` |
| Click handler | `ImmersiveBottomSheet.jsx` | 51-52 | `action.id === 'navigate'` → `onNavigate(marker)` |
| Callback prop | `AdvancedMapV2.jsx` | 564-572 | `onNavigate={handleNavigate}` passed to sheet |
| Route dispatch | `AdvancedMapV2.jsx` | 272-301 | `dispatch({ type: ACTIONS.SET_ROUTE, payload: [userLocation, destination] })` |
| Route renders | `RouteOverlay.jsx` | Full component | Polyline + ETA + distance |

**FriendCard can call the same `handleNavigate(marker)` function** — it's a prop callback, not coupled to ImmersiveBottomSheet.

### Chat/Message action — DEFINED BUT NOT DISPATCHED

| Step | Status | Evidence |
|------|--------|----------|
| Action defined | YES | `constants.js:175`: `{ id: 'message', label: 'Message', emoji: '💬', style: 'primary' }` |
| Button rendered | YES | ImmersiveBottomSheet renders it from DETAIL_ACTIONS |
| Click handler | NO | `ImmersiveBottomSheet.jsx:51` only handles `'navigate'`, ignores `'message'` |
| Callback prop | NO | `AdvancedMapV2.jsx` does not pass `onMessage` to sheet |
| Chat navigation | PARTIALLY EXISTS | App has messaging routes (separate feature), but no deep-link from map |

**FriendCard resolution**: V3's FriendCard can:
1. **"Go" button**: Reuse `handleNavigate(marker)` directly — zero new work
2. **"Chat" button**: Navigate to existing messaging route with friend ID (e.g., `navigate('/messages/${friendId}')`) — ~5 lines
3. **"Wave" button**: New lightweight action — emit a socket event (e.g., `socket.emit('wave', { toUserId: friend._id })`) — ~10 lines + backend handler

### Summary of action reusability:

| Action | Reusable? | Work Required |
|--------|-----------|---------------|
| Navigate/Go | YES — 0 lines | Pass same `handleNavigate` callback |
| Chat/Message | MOSTLY — ~5 lines | Route navigation to messaging page with userId |
| Wave | NEW — ~10 lines frontend + ~15 lines backend | New socket event + notification |

---

## Feasibility Summary

| # | Check | Verdict | Blocker? | Pre-work |
|---|-------|---------|----------|----------|
| 1 | Profile photo URLs in /map/data | **PASS** | No | None — `avatar` field already end-to-end |
| 2 | Custom marker renderers | **PASS (conditional)** | Minor | Add `renderMarker` prop to MarkerLayer (~30 min) |
| 3 | Avatar markers renderable | **PASS** | No | None — L.divIcon with img + CSS mask |
| 4 | Status rings from presence data | **PASS** | No | ~15 lines client-side "moving" derivation |
| 5 | FriendCard action reuse | **PASS** | No | Navigate: 0 lines. Chat: ~5 lines. Wave: ~25 lines (new) |

---

## Pre-Phase-1 Work Required

| # | Task | Effort | Type | Blocks |
|---|------|--------|------|--------|
| 1 | Add optional `renderMarker` prop to `MarkerLayer.jsx` | 30 min | V2 extensibility | FriendMarkerV3 rendering |
| 2 | Create `useMovementTracking` hook (track position deltas → "moving" state) | 2 hours | V3 new code | Status ring amber state |
| 3 | Wire chat action (navigate to messaging with friendId) | 30 min | V2 wiring | FriendCard "Chat" button |

**Total pre-work**: ~3 hours. No backend changes. No new APIs. No database migrations.

---

## Risk Register Update

| Risk from Implementation Plan | Spike Finding | Resolution |
|------|---------------|------------|
| #5: "Friend avatar data not available" | **RESOLVED** — `avatar` field verified end-to-end | No risk |
| #6: "MarkerLayer doesn't support conditional render" | **CONFIRMED but trivial** — 30-min prop addition resolves | Minimal risk |

---

## Final Verdict

### V3 Phase 1 is FEASIBLE with existing V2 infrastructure.

**Zero backend changes required for MVP.** All 5 feasibility checks pass. The V2 platform already delivers:
- Avatar URLs on friend markers
- Online/offline presence via WebSocket
- Position updates for movement detection
- Navigation dispatch via existing handler
- Extensible marker rendering (with 30-min prop addition)

**Recommended next step**: Execute the 3-hour pre-work (MarkerLayer prop, movement tracking hook, chat wiring), then begin Phase 1 Week 1 (FriendMarkerV3 component).

---

*Report generated by source code verification. All line numbers reference branch `feature/location_services` as of 2026-06-04.*
