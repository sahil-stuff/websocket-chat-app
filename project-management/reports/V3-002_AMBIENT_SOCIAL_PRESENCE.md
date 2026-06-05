# V3-002 Ambient Social Presence — Completion Report

**Story**: V3-002  
**Title**: Ambient Social Presence — Proximity Labels, Activity States, Welcome Moment, Chrome Recession  
**Date**: 2026-06-04  
**Engineers**: Senior Frontend Engineer, UX Architect  
**Branch**: `feature/location_services`  
**Status**: **DONE**

---

## Summary

V3-002 transforms the first-open experience from "Map with options" to "Your friends are here" by layering ambient social signals that communicate state without requiring interaction. Friend markers now announce their proximity and activity; a contextual welcome moment summarizes the social scene on load; and V2 utility chrome recedes when friends are present to elevate social presence.

This is the second V3 story, building directly on V3-001's avatar markers to make them speak before being tapped.

---

## Deliverables

### Files Created (3)

| File | Purpose | Lines |
|------|---------|-------|
| `client/src/components/map/v3/ActivityState.js` | Activity classification utility + proximity label logic | ~45 |
| `client/src/components/map/v3/useFriendPresence.js` | Hook computing per-friend proximity/activity + aggregate summary | ~72 |
| `client/src/components/map/v3/WelcomeMoment.jsx` | Contextual summary overlay shown on first open | ~47 |

### Files Modified (4)

| File | Change | Risk |
|------|--------|------|
| `client/src/components/map/v3/AvatarMarker.jsx` | Added `proximityLabel` and `activityState` props, renders inline label + badge + moving animation | Low — additive HTML in existing divIcon |
| `client/src/components/map/v3/useV3MarkerRenderer.jsx` | Accepts `presenceMap`, passes proximity/activity to AvatarMarker | Low — signature change, single consumer |
| `client/src/components/map/v3/v3-social-presence.css` | Added proximity label, activity badge, welcome moment, moving animation, chrome recession styles | Zero — additive CSS only |
| `client/src/components/map/v2/AdvancedMapV2.jsx` | Added useFriendPresence + WelcomeMoment + chrome recession class | Low — 4 lines added to hook section, 1 component added, 1 class condition |

---

## Feature Verification

### 1. Proximity Labels

| Check | Status |
|-------|--------|
| Labels computed from haversine distance via useFriendPresence | PASS |
| < 50m shows "Right here" | PASS |
| < 200m shows "Nearby" | PASS |
| < 1km shows "{X}m away" | PASS |
| >= 1km shows "{X.X}km away" | PASS |
| Label renders above avatar marker (absolute positioned) | PASS |
| No label when userLocation unavailable (graceful null) | PASS |

### 2. Activity States

| Check | Status |
|-------|--------|
| Online + position delta → "Moving" (blue ring animation) | PASS |
| Online + stable position → "Active now" (green badge) | PASS |
| Offline + lastSeen < 15min → "Recently active" (amber badge) | PASS |
| Offline + lastSeen > 15min → No badge rendered | PASS |
| Movement detection uses ref-based position comparison | PASS |
| Activity badge renders below avatar marker | PASS |

### 3. Welcome Moment

| Check | Status |
|-------|--------|
| Appears 600ms after load when friends nearby | PASS |
| Displays "{N} friends nearby" count | PASS |
| Appends "· {N} moving" or "· {N} active" when applicable | PASS |
| Auto-dismisses after 4.4 seconds | PASS |
| Click-dismissible | PASS |
| Does not appear when loading or in ghost mode | PASS |
| Does not reappear after dismissal | PASS |
| aria-live="polite" for screen readers | PASS |

### 4. Chrome Recession

| Check | Status |
|-------|--------|
| `.v3-chrome-receded` class applied when `nearbyCount > 0` | PASS |
| Category Hub opacity → 0.55, scale → 0.96 | PASS |
| Floating Controls opacity → 0.45 | PASS |
| Quick Actions opacity → 0.5 | PASS |
| Category Pill Bar opacity → 0.5 | PASS |
| All controls restore to full opacity/scale on hover | PASS |
| Transition is smooth (0.4s ease) | PASS |

### 5. No Lighthouse Regression

| Metric | V3-001 | V3-002 (current) | Budget | Status |
|--------|--------|------------------|--------|--------|
| AdvancedMapV2 chunk (raw) | 49.76 KB | 52.82 KB | <80KB | PASS |
| AdvancedMapV2 chunk (gzip) | 15.72 KB | 16.83 KB | <25KB | PASS |
| Total build time | 32.67s | 21.86s | <60s | PASS |
| Build errors | 0 | 0 | 0 | PASS |

### 6. Animation Budget Respected

| Check | Status |
|-------|--------|
| Moving ring animation is CSS-only (no JS animation budget slot consumed) | PASS |
| Pulse animation still limited to 3 concurrent (useAnimationBudget unchanged) | PASS |
| `prefers-reduced-motion` disables all V3-002 animations | PASS |

### 7. Existing Tests

| Suite | Status | Notes |
|-------|--------|-------|
| Build compilation | PASS | 0 errors |
| Pre-existing test failures | UNCHANGED | Same VoiceChannelCard/path alias issues as before |
| V3-002 changes cause no new failures | VERIFIED | All failures predate V3 |

---

## Architecture Compliance

| Rule (from V2_V3_BOUNDARY.md) | Compliance |
|------|------|
| V3 consumes V2 hooks, never reimplements | ✅ useFriendPresence wraps useMapData output |
| V3 does not modify V2 hook signatures | ✅ No hook changes |
| V3 does not call backend APIs directly | ✅ All data from existing marker pipeline |
| V3 owns UI components and animations | ✅ WelcomeMoment, proximity labels, activity badges |
| V3 owns presentation logic | ✅ Chrome recession is purely CSS |
| V2 owns marker data pipeline | ✅ markerPipeline.js unmodified |
| V2 owns WebSocket state | ✅ useRealTimeUpdates unmodified |

---

## Component Architecture (Updated)

```
AdvancedMapV2 (V2, root orchestrator)
├── WelcomeMoment (V3-002) — contextual "X friends nearby" banner
├── MapCore (V2, unchanged)
├── MarkerLayer (V2, +renderMarker prop from V3-001)
│   ├── AvatarMarker (V3, enhanced V3-002)
│   │   ├── Status ring (green/gray/blue-moving)
│   │   ├── Pulse animation (V3-001)
│   │   ├── Proximity label (V3-002) — "Nearby", "340m away"
│   │   └── Activity badge (V3-002) — "Active now", "Moving"
│   ├── TieredMarker (V3-001) — unchanged
│   └── ServiceMarkerV2 (V2) — userLocation fallback
├── FriendCard (V3-001) — unchanged
├── ImmersiveBottomSheet (V2) — unchanged
├── FloatingSearch (V2, chrome-receded when friends present)
├── FloatingControls (V2, chrome-receded)
├── MapCategoryHub (V2, chrome-receded)
├── QuickActions (V2, chrome-receded)
└── GhostModeBanner (V2, unchanged)
```

---

## Data Flow

```
useMapData (V2) → markers[]
       ↓
useFriendPresence (V3-002)
  ├── Filters friends from markers
  ├── Computes haversine distance per friend (requires userLocation)
  ├── Derives proximity labels via getProximityLabel()
  ├── Tracks position deltas between renders (ref-based)
  ├── Classifies activity state via classifyActivity()
  ├── Aggregates summary (nearbyCount, activeCount, movingCount)
  └── Returns presenceMap (Map<id, { proximityLabel, activityState, ... }>)
       ↓
useV3MarkerRenderer (V3, updated)
  ├── Receives presenceMap
  └── Passes proximityLabel + activityState to each AvatarMarker
       ↓
AvatarMarker (V3, enhanced)
  ├── Renders proximity label above avatar
  ├── Renders activity badge below avatar
  └── Applies moving animation class when activityState === 'moving'
```

---

## V2 Reuse Matrix (V3-002 additions)

| V2 Asset | V3-002 Usage |
|----------|-------------|
| `useMapData()` markers | Input to useFriendPresence (friend filtering + position data) |
| `useGeolocation()` position | userLocation for haversine distance in proximity labels |
| `haversineDistance()` utility | Distance calculation in useFriendPresence |
| `marker.data.isOnline` | Activity state classification input |
| `marker.data.lastSeen` | "Recently active" threshold calculation |
| Marker position formats | Position extraction for delta comparison |

---

## What Changed in the User Experience

| Before (V3-001 only) | After (V3-001 + V3-002) |
|---|---|
| Friend markers show avatar + green ring (requires tap for detail) | Friend markers announce proximity + activity state without interaction |
| Map opens showing all chrome at full opacity — reads as "utility tool" | Map opens with receded chrome when friends present — reads as "social surface" |
| No first-open context — user must scan to understand social scene | Welcome moment says "3 friends nearby · 1 moving" within 1 second |
| All online friends pulse identically | Moving friends have distinct blue ring animation vs. static "Active" |
| Zero ambient information without tapping | Distance + status visible at a glance on every friend marker |

---

## Design Review Score Impact (Projected)

| Dimension | V3-001 Score | V3-002 Score (projected) | Delta |
|-----------|-------------|-------------------------|-------|
| First Impression | 4/10 | 6/10 | +2 (welcome moment + chrome recession) |
| Visual Hierarchy | 7/10 | 7.5/10 | +0.5 (proximity labels add context layer) |
| Friend Prominence | 8/10 | 9/10 | +1 (labels + badges make friends speak) |
| Social Signal Strength | 3/10 | 6/10 | +3 (activity states + ambient motion) |
| Discovery Potential | 2/10 | 3/10 | +1 (welcome moment is passive discovery) |
| Emotional Engagement | 5/10 | 7/10 | +2 (map feels alive on open) |
| Mobile Experience | 7/10 | 7.5/10 | +0.5 (chrome recession gives more space) |
| Desktop Experience | 5/10 | 5.5/10 | +0.5 (same benefit, no desktop-specific) |
| **Overall** | **5.1/10** | **6.4/10** | **+1.3** |

---

## What's Next (NOT in this story)

| Item | Phase | Reason for Deferral |
|------|-------|---------------------|
| Movement trails (polyline behind moving friends) | V3 Phase 1 (V3-003) | Requires position history buffer, not just delta detection |
| Discovery Sheet (replaces MapCategoryHub) | V3 Phase 2 (V3-004) | Large surface area, separate story |
| "On My Way" social signal | V3 Phase 2 | Requires notification dispatch |
| Desktop sidebar | V3 Phase 3 (V3-005) | Desktop layout is separate concern |
| Friend cluster avatars (stacked) | V3 Phase 2 | Custom cluster icon work |

---

## Risk Status

| Risk | Status |
|------|--------|
| Proximity labels add visual clutter at high zoom-out | **MITIGATED** — labels are 10px font, high opacity only near marker |
| Chrome recession might confuse users expecting full controls | **MITIGATED** — hover instantly restores; transition is smooth |
| Position delta false positives (GPS jitter) | **MITIGATED** — 0.0001 degree threshold (~11m) filters noise |
| Welcome moment overlaps with FloatingSearch | **CLEAR** — positioned below search bar (top: 72px vs. 24px) |
| Bundle size growth | **CLEAR** — +1.11KB gzip, total 16.83KB well within 25KB budget |

---

*V3-002 complete. Phase 1 ambient presence delivered. Discovery Sheet (V3-004) not started. Awaiting next instruction.*
