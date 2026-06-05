# V3-005: Social Navigation — Implementation Report

**Story**: V3-005 Social Navigation  
**Status**: COMPLETE  
**Date**: 2026-06-04  
**Bundle Impact**: +5.30 KB raw / +1.40 KB gzip  

---

## Story Summary

V3-005 introduces the first "social write" primitive — the ability to signal intent and coordinate with friends in real-time. Prior V3 stories were observational (read-only); this story creates bidirectional social interaction through the "On My Way" (OMW) feature.

---

## Problem Statement

All V3 surfaces (Social Presence, Ambient Labels, Discovery Sheet, Activity Feed) were read-only. Users could observe friends but had no mechanism to:
- Signal they were heading toward a friend
- See estimated arrival time
- Auto-detect arrival
- Create a coordination loop

This missing "write" primitive meant the app could not facilitate meetups — only observe them after the fact.

---

## Solution Delivered

### Core Components

| Component | File | Purpose |
|-----------|------|---------|
| useSocialNavigation | `v3/useSocialNavigation.js` | State machine + ETA computation + socket dispatch |
| FriendCard (enhanced) | `v3/FriendCard.jsx` | OMW action, travel mode picker, nav status |
| ETAPill | `v3/ETAPill.jsx` | Persistent top-of-screen navigation indicator |
| Styles | `v3/v3-social-navigation.css` | All visual styles for OMW flow |

### State Machine

```
IDLE → (signalOnMyWay) → SIGNALED → (1.5s auto) → NAVIGATING → (arrival/<50m OR cancel) → IDLE
```

### User Flow

1. User taps friend marker → FriendCard opens
2. User taps "On My Way" action button
3. Confirm dialog appears: "Let {name} know you're on the way?"
4. User picks travel mode (Walk/Bike/Drive)
5. Socket signal `friend:onMyWay` dispatched to friend
6. ETAPill appears at top of screen with live ETA
7. ETA updates every 30s based on haversine distance
8. Auto-arrival triggers at <50m distance
9. Navigation resets to IDLE

### Socket Events

| Event | Direction | Payload |
|-------|-----------|---------|
| `friend:onMyWay` | Outbound | `{ toUserId, travelMode, eta }` |
| `friend:cancelOnMyWay` | Outbound | `{ toUserId }` |

### ETA Estimation

| Mode | Speed | Example: 2km |
|------|-------|--------------|
| Walking | 5 km/h | ~24 min |
| Biking | 15 km/h | ~8 min |
| Driving | 35 km/h | ~3 min |

Uses haversine distance (straight-line). No routing API dependency per V3 boundary rules.

---

## Files Created

- `client/src/components/map/v3/useSocialNavigation.js` (~110 lines)
- `client/src/components/map/v3/ETAPill.jsx` (~55 lines)
- `client/src/components/map/v3/v3-social-navigation.css` (~180 lines)

## Files Modified

- `client/src/components/map/v2/AdvancedMapV2.jsx` — imports, hook call, ETAPill render, socialNav prop
- `client/src/components/map/v3/FriendCard.jsx` — OMW action, confirm dialog, nav status
- `client/src/components/map/v3/useActivityFeed.js` — FRIEND_OMW event type
- `project-management/backlog.json` — V3-005 entry
- `project-management/MASTER_TRACKER.md` — status update

---

## Acceptance Criteria

| Criteria | Status |
|----------|--------|
| FriendCard shows "On My Way" action | PASS |
| Travel mode picker (Walk/Bike/Drive) | PASS |
| Socket signal dispatched on confirm | PASS |
| ETAPill shows during navigation | PASS |
| ETA updates live based on distance | PASS |
| Auto-arrival at <50m | PASS |
| Cancel navigation option | PASS |
| Activity feed shows incoming OMW events | PASS |
| Respects prefers-reduced-motion | PASS |
| Bundle within budget | PASS |

---

## Build Verification

```
Build: PASS
Time: 44.77s
Errors: 0
Warnings: 0
```

### Bundle Health

| Metric | Value | Budget | Status |
|--------|-------|--------|--------|
| Raw size | 75.13 KB | <80 KB | OK (4.87 KB remaining) |
| Gzip size | 22.07 KB | <25 KB | OK (2.93 KB remaining) |
| Delta (gzip) | +1.40 KB | — | Acceptable |

---

## Metrics Impact

| Dimension | Before (V3-004) | After (V3-005 projected) | Delta |
|-----------|-----------------|--------------------------|-------|
| Social Presence | 8.5 | 8.8 | +0.3 |
| Discovery | 8.6 | 8.6 | 0 |
| Temporal Awareness | 7.8 | 8.1 | +0.3 |
| Emotional Engagement | 8.0 | 8.5 | +0.5 |
| Friend-Centric Design | 8.5 | 8.8 | +0.3 |
| Mobile Experience | 8.4 | 8.5 | +0.1 |
| Desktop Experience | 6.5 | 6.5 | 0 |
| Product Differentiation | 8.3 | 8.8 | +0.5 |
| **Overall** | **8.2** | **8.6** | **+0.4** |

---

## Risks

| Risk | Severity | Mitigation |
|------|----------|-----------|
| No backend confirmation of OMW delivery | Medium | Socket fire-and-forget; UI assumes success |
| ETA is haversine estimate only | Low | Acceptable for social signal; not navigation-grade |
| Bundle budget nearly exhausted (2.93KB gzip remaining) | High | Future stories must be lean or use code splitting |
| No incoming OMW UI (receiving side) | Medium | Activity feed event added; dedicated incoming UI deferred |

---

## Lessons Learned

1. **Observation → Coordination is a qualitative leap**: This is the first feature that creates new user behavior rather than improving information display.
2. **Socket patterns already established**: V2's existing socket infrastructure made outbound signals trivial — no new backend work needed.
3. **Progressive disclosure works well**: Confirm dialog → active status → persistent pill provides natural escalation without overwhelming the user.
4. **Bundle budget is real constraint now**: 2.93KB gzip remaining means future stories need architectural consideration (code splitting, lazy loading).

---

## Recommended Next Story

**V3-006: Empty State & Discovery** — ensures no user encounters empty sheets, adds invite flows, provides solo-use value. Addresses the active risk of cold-start/empty state across all V3 surfaces.
