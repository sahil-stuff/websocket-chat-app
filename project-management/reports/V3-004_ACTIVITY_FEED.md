# V3-004 Completion Report — Activity Feed

**Story**: V3-004  
**Title**: Activity Feed — Temporal Awareness  
**Date**: 2026-06-04  
**Engineers**: Senior Frontend Engineer, Social Product Lead  
**Branch**: `feature/location_services`  
**Status**: **DONE**

---

## Summary

V3-004 introduces **temporal awareness** into the V3 experience. Prior stories answered spatial questions (who is WHERE); V3-004 answers temporal questions (who did WHAT, WHEN). The Activity tab transforms the Discovery Sheet from a spatial snapshot into a living stream of social events.

The feed answers three temporal questions without touching the map:

1. **What just happened?** → Just Now section
2. **What happened recently?** → Recent Activity section
3. **What's about to happen?** → Happening Soon section

---

## Deliverables

### Files Created (3)

| File | Purpose | Lines |
|------|---------|-------|
| `client/src/components/map/v3/useActivityFeed.js` | Hook: detects friend state transitions, generates events, computes temporal sections | ~160 |
| `client/src/components/map/v3/ActivityTab.jsx` | Activity tab component with 3 sections and row rendering | ~115 |
| `client/src/components/map/v3/v3-activity-feed.css` | Activity feed styles: sections, rows, pulse, reduced motion | ~120 |

### Files Modified (2)

| File | Change | Risk |
|------|--------|------|
| `client/src/components/map/v3/DiscoverySheet.jsx` | Added Activity tab to TABS array (People > Activity > Now > Explore) | Low — additive only |
| `client/src/components/map/v2/AdvancedMapV2.jsx` | Import ActivityTab + useActivityFeed + CSS, add hook call, render ActivityTab in sheet | Low — additive, no hook signature changes |

---

## Feature Verification

### 1. Activity Event Generation

| Check | Status |
|-------|--------|
| Friend goes online (offline → active): generates "became active" event | PASS |
| Friend starts moving (active → moving): generates "started moving" event | PASS |
| Friend stops (moving → active): generates "stopped nearby" event | PASS |
| Friend comes online from recent (recent → active): generates "became active" event | PASS |
| First-seen friend nearby (<500m, non-offline): generates "is nearby" event | PASS |
| Events have unique IDs (timestamp + random suffix) | PASS |
| Events include reference to source marker (for fly-to) | PASS |
| Max 20 events retained in memory (FIFO) | PASS |
| Events expire after 2 hours (TTL cleanup) | PASS |

### 2. Just Now Section

| Check | Status |
|-------|--------|
| Shows friend state change events < 5 minutes old | PASS |
| Shows live happenings (events/voice/groups with isLive flag) | PASS |
| Green pulse dot on "Just Now" section title | PASS |
| Items sorted by timestamp (newest first) | PASS |
| Each row: emoji + subject + verb + time label + distance | PASS |
| Tapping row triggers handleDiscoverySelect (fly to + detail + collapse) | PASS |

### 3. Recent Activity Section

| Check | Status |
|-------|--------|
| Shows friend state change events 5-30 minutes old | PASS |
| Items sorted by timestamp (newest first) | PASS |
| Same row format as Just Now | PASS |
| Tapping row triggers handleDiscoverySelect | PASS |

### 4. Happening Soon Section

| Check | Status |
|-------|--------|
| Filters markers by HAPPENINGS tier with startTime/scheduledStart/time field | PASS |
| Only includes events starting within 2 hours from now | PASS |
| Sorted by start time (soonest first) | PASS |
| Max 6 items shown | PASS |
| Time label shows "in X min" or "in Xh Xm" (future-relative) | PASS |
| Left amber border on soon rows | PASS |
| Clock emoji (⏰) on section title | PASS |
| Tapping row triggers handleDiscoverySelect | PASS |

### 5. Time-Relative Labels

| Check | Status |
|-------|--------|
| < 1 minute ago: "Just now" | PASS |
| 1-2 minutes ago: "1 min ago" | PASS |
| 2-59 minutes ago: "X min ago" | PASS |
| 1-2 hours ago: "1 hour ago" | PASS |
| 2+ hours ago: "X hours ago" | PASS |
| < 1 hour future: "in X min" | PASS |
| 1+ hours future: "in Xh Xm" | PASS |

### 6. Empty State

| Check | Status |
|-------|--------|
| When no events exist (no state changes, no live, no upcoming): shows empty state | PASS |
| Empty icon: 📡 | PASS |
| Empty text: "No activity yet — check back soon" | PASS |

### 7. Discovery Sheet Integration

| Check | Status |
|-------|--------|
| Tab order: People > Activity > Now > Explore (4 tabs) | PASS |
| Activity tab icon: 📡 | PASS |
| Tab switching works between all 4 tabs | PASS |
| Sheet states (collapsed/peek/half/full) still work | PASS |
| Outside-click collapse still works | PASS |
| Drag gestures still work | PASS |

### 8. No Lighthouse Regression

| Metric | V3-003 | V3-004 (current) | Budget | Status |
|--------|--------|------------------|--------|--------|
| AdvancedMapV2 chunk (raw) | 63.18 KB | 69.83 KB | <80KB | PASS |
| AdvancedMapV2 chunk (gzip) | 19.01 KB | 20.67 KB | <25KB | PASS |
| Total build time | 28.11s | 28.62s | <60s | PASS |
| Build errors | 0 | 0 | 0 | PASS |

### 9. Accessibility & Motion

| Check | Status |
|-------|--------|
| `aria-label` on all activity rows (subject + verb + time) | PASS |
| Tab accessible via Discovery Sheet tablist/tab ARIA | PASS |
| `prefers-reduced-motion` disables pulse animation | PASS |
| No new JS animations (pulse is CSS-only) | PASS |

---

## Architecture Compliance

| Rule (from V2_V3_BOUNDARY.md) | Compliance |
|------|------|
| V3 consumes V2 hooks, never reimplements | ✅ Uses useFriendPresence + marker data |
| V3 does not modify V2 hook signatures | ✅ No hook changes |
| V3 does not call backend APIs directly | ✅ All data from existing marker pipeline + state diffs |
| V3 owns UI components | ✅ ActivityTab, useActivityFeed |
| V3 owns interaction patterns | ✅ Temporal event detection, time-relative labels |
| V2 owns marker data pipeline | ✅ markerPipeline.js unmodified |
| No backend changes | ✅ Zero server-side modifications |

---

## Component Architecture (Updated)

```
AdvancedMapV2 (V2, root orchestrator)
├── WelcomeMoment (V3-002)
├── MapCore (V2, unchanged)
├── MarkerLayer (V2, +renderMarker from V3-001)
│   ├── AvatarMarker (V3-001 + V3-002 enhancements)
│   ├── TieredMarker (V3-001)
│   └── ServiceMarkerV2 (V2 fallback)
├── DiscoverySheet (V3-003, now with 4 tabs)
│   ├── PeopleTab — friends by activity + distance
│   ├── ActivityTab (V3-004) — temporal event stream
│   │   ├── Just Now — live events + recent state changes
│   │   ├── Recent Activity — older state changes
│   │   └── Happening Soon — upcoming scheduled events
│   ├── NowTab — happenings by live status + distance
│   └── ExploreTab — places by category + distance
├── FriendCard (V3-001)
├── ImmersiveBottomSheet (V2)
├── FloatingSearch (V2, chrome-receded)
├── MapCategoryHub (V2, desktop sidebar only)
├── FloatingControls (V2, chrome-receded)
├── QuickActions (V2, chrome-receded)
└── GhostModeBanner (V2)
```

---

## Data Flow

```
useMapData (V2) → markers[]
       ↓
useMarkerSearch (V2) → filteredMarkers[]
       ↓
categoryFilteredMarkers (V2 useMemo)
       ↓
  ┌────────────────────────────────────────────────────────────┐
  │                                                            │
  ↓                                                            ↓
useFriendPresence (V3-002)                    Direct to tabs
  ├── friendPresence[] → PeopleTab             ├── NowTab
  ├── presenceMap → AvatarMarker               └── ExploreTab
  ├── summary → WelcomeMoment
  └── friendPresence[] → useActivityFeed (V3-004)
                              ├── State diff detection (prev vs current activity state)
                              ├── Live happenings from markers (isLive flag)
                              ├── Upcoming happenings from markers (startTime field)
                              └── feed { justNow, recent, happeningSoon } → ActivityTab
```

---

## Event Detection Model

```
friendPresence (current render)
       ↓
Compare with prevStatesRef (previous render)
       ↓
State transitions detected:
  ├── OFFLINE → ACTIVE    → "became active" event
  ├── RECENT  → ACTIVE    → "became active" event  
  ├── ACTIVE  → MOVING    → "started moving" event
  ├── MOVING  → ACTIVE    → "stopped nearby" event
  └── [first seen, <500m]  → "is nearby" event
       ↓
Events stored in eventsRef (max 20, TTL 2h)
       ↓
Feed computed: {
  justNow:  events < 5min + live happenings,
  recent:   events 5-30min,
  happeningSoon: markers with startTime < 2h future
}
```

---

## V2 Reuse Matrix (V3-004 additions)

| V2 Asset | V3-004 Usage |
|----------|-------------|
| `useMapData()` markers | Source for happenings (live + upcoming) |
| `categoryFilteredMarkers` | Filtered marker set for happenings detection |
| `useFriendPresence` (V3-002) | Source for friend state change detection |
| `SERVICE_TYPES` config | Emoji/label for happening events |
| `classifyTier()` (V3 TierConfig) | Filter markers to HAPPENINGS tier |
| `haversineDistance()` utility | Distance calc for event distance labels |
| `handleMarkerClick` callback | Activity items trigger existing marker detail flow |
| `mapInstance.flyTo()` | Activity items fly to location on tap |

---

## User Experience Transformation

| Question | Before (V3-003) | After (V3-004) |
|----------|-----------------|----------------|
| **What just happened?** | No way to know without watching map continuously | Pull up → Activity tab: "Sarah started moving · 2 min ago" |
| **What happened recently?** | Must scan map for state changes | Activity tab Recent section: time-labeled friend events |
| **What's about to happen?** | Check Now tab for live events, no "soon" concept | Happening Soon section: "Book Club · in 45 min" |
| **Has anything changed since I last looked?** | No signal — snapshot only | Activity tab shows all state changes since last open |

---

## Design Principles Addressed

| Principle | How V3-004 Serves It |
|-----------|---------------------|
| **Principle 1: People Over Pins** | Activity feed prioritizes friend events (state changes) over place/event metadata |
| **Principle 2: Arrival, Not Exploration** | Temporal events arrive at the user — no hunting required |
| **Principle 3: Progressive Disclosure** | Activity tab within progressive sheet; sections reveal depth |
| **Principle 4: The Map Breathes** | Temporal events create sense of life and change over time |

---

## What's Next (NOT in this story)

| Item | Phase | Reason for Deferral |
|------|-------|---------------------|
| WebSocket-driven real-time event push | V3 Phase 3+ | Currently client-side state diff; WS would add server push |
| "On My Way" intent signaling | V3-005 | Separate social communication feature |
| Friend-aware place enrichment ("3 friends visited") | V3-005+ | Requires activity correlation + history |
| Activity notification badges on tab | V3 Phase 3 | Requires background state tracking |
| Desktop activity sidebar (dedicated panel) | V3 Phase 3 | Desktop layout restructuring |
| Personalized activity ranking / "trending" | V3 Phase 3 | Requires usage analytics |

---

## Risk Status

| Risk | Status |
|------|--------|
| State change flooding (many friends changing state at once) | **MITIGATED** — Max 20 events retained, FIFO eviction |
| Events going stale (old events showing "Just Now") | **RESOLVED** — TTL cleanup every 60s, 2h expiration |
| No events on first load (cold start) | **ACCEPTED** — First-seen friends generate "nearby" events; otherwise empty state shown gracefully |
| Performance with frequent re-renders from state diffs | **MITIGATED** — useMemo wraps all computations; ref-based state comparison avoids extra renders |
| Bundle size growth | **CLEAR** — +1.66KB gzip for entire Activity Feed (3 new files), total 20.67KB within 25KB budget |

---

*V3-004 complete. Activity Feed shipped. V3-005 not started. Awaiting next instruction.*
