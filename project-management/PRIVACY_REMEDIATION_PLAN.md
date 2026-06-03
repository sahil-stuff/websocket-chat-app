# Privacy Remediation Plan

**Source**: LS2-007 Privacy Enforcement Audit  
**Date**: 2026-06-02  
**Status**: Plan created — awaiting implementation  
**Total Gaps**: 4  
**Blocking GA**: No (all are defense-in-depth improvements; client-side guards are active)

---

## Gap Summary

| Gap | Title | Severity | Layer | Story | Milestone | Blocks Release? |
|-----|-------|----------|-------|-------|-----------|-----------------|
| G1 | `getFriends()` missing ghost filter | Medium | Backend | LS2-011 | M2 | No |
| G2 | No server-side WS broadcast guard | Low | Backend | LS2-011 | M2 | No |
| G3 | Dating coords unblurred in API response | Medium | Backend | LS2-183 | M3 | No |
| G4 | Incognito dating profiles not filtered | Medium | Backend | LS2-184 | M3 | No |

---

## Gap G1: `getFriends()` Missing Ghost Filter

| Field | Value |
|-------|-------|
| **Severity** | Medium |
| **User Impact** | A ghost-mode user's last-known location still appears to friends via the `/api/map/data?layers=friends` endpoint. The user believes they are invisible, but friends see their marker on the map. |
| **Root Cause** | `mapDataService.js:499` — `Location.find({ user: { $in: friendIds } })` has no `ghostMode: { $ne: true }` condition |
| **Recommended Fix** | Add `ghostMode: { $ne: true }` to the Location query in `getFriends()` at line 499. This matches the pattern already used in `getNearbyUsers()` at `locationController.js:284`. |
| **Layer** | Backend (`src/services/mapDataService.js`) |
| **Story** | LS2-011 (expanded scope — AC added) |
| **Milestone** | M2 (Foundation & Consolidation) |
| **Blocking Status** | **Not blocking** — Client already prevents location broadcasting when ghost mode is active (`useRealTimeUpdates.js:225`), so the Location document's coordinates are stale/outdated when in ghost mode. Risk is exposure of last-known (not live) position. |

---

## Gap G2: No Server-Side WS Broadcast Guard

| Field | Value |
|-------|-------|
| **Severity** | Low |
| **User Impact** | If a modified/malicious client bypasses the `ghostMode` check and emits `location:update` while in ghost mode, the backend will broadcast the update to friends. Normal users are unaffected because the standard client never emits. |
| **Root Cause** | `locationHandlers.js:99` — `realTimeService.broadcastLocationUpdate(userId, location)` is called unconditionally after any `location:update` event |
| **Recommended Fix** | After updating the Location document (line 56), read back `location.ghostMode`. If truthy, skip the broadcast at line 99. One-line guard: `if (location.ghostMode) return;` |
| **Layer** | Backend (`src/websocket/locationHandlers.js`) |
| **Story** | LS2-011 (expanded scope — AC added) |
| **Milestone** | M2 (Foundation & Consolidation) |
| **Blocking Status** | **Not blocking** — This is defense-in-depth. The standard client already prevents the emission (`useRealTimeUpdates.js:225`). Only a deliberately modified client could trigger this path. |

---

## Gap G3: Dating Coordinates Unblurred in API Response

| Field | Value |
|-------|-------|
| **Severity** | Medium |
| **User Impact** | The API response from `GET /api/map/data?layers=dating` contains exact latitude/longitude for dating profiles. While the UI renders pins at a blurred position (`DatingProfileMarker.jsx:19-32`), any user inspecting browser DevTools → Network tab can extract the precise coordinates of dating profiles. This undermines the privacy expectation of approximate location. |
| **Root Cause** | `mapDataService.js:266-267` — Returns `profile.location.coordinates[1]` and `[0]` directly without applying the `DatingLocation.applyBlur()` method that exists at `DatingLocation.js:133-153` |
| **Recommended Fix** | In `getDatingProfiles()`, apply server-side blur before returning coordinates. Either: (a) use `DatingLocation.applyBlur()` if querying the DatingLocation model, or (b) inline a similar randomization (±1km) in the map service for coordinates returned from DatingProfile. Blur should be stable per-session (seed by `profileId + date`) to prevent triangulation via repeated requests. |
| **Layer** | Backend (`src/services/mapDataService.js`) |
| **Story** | **LS2-183** (new) |
| **Milestone** | M3 (Requirements Completion) |
| **Blocking Status** | **Not blocking release** — Client-side blur is active and all normal users see blurred pins. However, this is a data-at-rest and data-in-transit privacy concern. Should be fixed before GA for any dating feature marketed with "approximate location" promise. |

---

## Gap G4: Incognito Dating Profiles Not Filtered

| Field | Value |
|-------|-------|
| **Severity** | Medium |
| **User Impact** | A dating user who enables `privacy.incognitoMode` (via profile settings) expects to be invisible on the map. However, `getDatingProfiles()` in the map service does NOT filter this field — their profile still appears as a marker on other users' maps. The `DatingProfile.findDiscoverable()` static method (line 458-464) correctly excludes incognito profiles, but the map service builds its own query without this filter. |
| **Root Cause** | `mapDataService.js:230-243` — Query checks `isActive` and `privacy.pauseProfile` but NOT `privacy.incognitoMode` |
| **Recommended Fix** | Add `'privacy.incognitoMode': { $ne: true }` to the query object at line 233 (after the `pauseProfile` check). Alternatively, refactor to use `DatingProfile.findDiscoverable()` which already includes this filter. |
| **Layer** | Backend (`src/services/mapDataService.js`) |
| **Story** | **LS2-184** (new) |
| **Milestone** | M3 (Requirements Completion) |
| **Blocking Status** | **Not blocking release** — Incognito mode is a dating-specific feature, not the global ghost mode. However, it is a broken privacy promise — the user has explicitly opted out of map visibility and the system is not respecting that choice. XS effort to fix. |

---

## Implementation Order

```
M2 (Phase 1):
  LS2-011 — Ghost mode HTTP-ack + G1 + G2
    ├── Frontend: timeout/loading/revert logic
    └── Backend: getFriends ghost filter + WS handler guard

M3 (Phase 2):
  LS2-184 — Incognito filter (XS, one-line query fix)
  LS2-183 — Server-side blur (S, needs stable randomization design)
```

**Rationale**: G1/G2 are fixed with LS2-011 in M2 because they directly relate to ghost mode (the same code path). G3/G4 are deferred to M3 because they are dating-specific and require backend changes that don't affect the core map functionality being stabilized in M2.

---

## Architecture Constraints

- All fixes are **backend-only** (no new frontend code needed for G1-G4)
- No new npm dependencies required
- No changes to API response shape (coords are still lat/lng — just blurred values)
- No changes to WebSocket event contracts
- Client-side blur remains as defense-in-depth (not removed)

---

## Risk Assessment

| Scenario | Without Fix | With Fix |
|----------|-------------|----------|
| Ghost user's friends see stale marker | Possible via `/api/map/data?layers=friends` | Blocked by G1 fix |
| Modified client broadcasts ghost location | Possible (no server guard) | Blocked by G2 fix |
| Network sniffing reveals exact dating location | Possible (raw coords in JSON) | Blocked by G3 fix |
| Incognito user appears on others' maps | Happening now | Blocked by G4 fix |

**Overall privacy posture today**: Adequate for normal users (client guards work). Insufficient against informed adversaries or for regulatory compliance claims of "approximate location."

---

*This plan does not implement any fixes. It documents the gaps, assigns them to stories, and provides implementation guidance for the executing agent.*
