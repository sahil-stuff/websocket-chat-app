# V3-013 Location Confidence UX

**Date**: 2026-06-06  
**Branch**: feature/location_services  
**Status**: Complete  
**Build**: Pass (76.98 KB raw / 22.40 KB gzip — within 80KB budget)

---

## Summary

Detect coarse location quality from the Geolocation API, surface confidence level to users, show a warning banner when accuracy is poor, and prefix all distance displays with "~" to indicate approximation.

---

## Confidence Tiers

| Tier | Accuracy | Source | Indicator |
|------|----------|--------|-----------|
| HIGH | ≤200m | GPS / fine WiFi | Normal display |
| MEDIUM | ≤500m | WiFi / cell tower | Normal display |
| LOW | >500m | IP-based / stale cache | Warning banner + "~" prefix |

---

## Changes Made

### 1. `useGeolocation.js` — Confidence State

- Added `CONFIDENCE_TIERS` enum: `{ HIGH: 'high', MEDIUM: 'medium', LOW: 'low' }`
- Added threshold constants: `ACCURACY_THRESHOLD = 200`, `MEDIUM_THRESHOLD = 500`, `LOW_THRESHOLD = 1000`
- Added `getConfidence(accuracyMeters)` classifier function
- Hook now returns: `confidence`, `accuracy`, `isCoarse`
- Exports: `ACCURACY_THRESHOLD`, `CONFIDENCE_TIERS`, `LOW_THRESHOLD`

### 2. `AdvancedMapV2.jsx` — Orchestration

- Destructures `confidence` from `useGeolocation()`
- Renders warning banner when `confidence === 'low'`:
  - Amber alert with warning icon, explanation text, and "Refresh" button
  - "Refresh" calls `refreshLocation` to force GPS re-acquisition
- Passes `locationConfidence={confidence}` to all child components:
  - FloatingSearch
  - NowTab
  - ExploreTab
  - FriendCard
  - ImmersiveBottomSheet

### 3. `ImmersiveBottomSheet.jsx` — Distance Display

- `formatDistance(km, confidence)` now accepts confidence parameter
- Prefixes distances with "~" when `confidence === 'low'`
- Applied to both detail card distance and nearby list distances

### 4. `NowTab.jsx` — Distance Display

- `NowCard` and `NowRow` accept `locationConfidence` prop
- Distance displays prefixed with "~" when confidence is low
- Parent passes `locationConfidence` through render calls

### 5. `ExploreTab.jsx` — Distance Display

- `ExploreRow` and `ExploreCard` accept `locationConfidence` prop
- Same "~" prefix treatment for low confidence
- Parent passes `locationConfidence` through render calls

### 6. `FriendCard.jsx` — Distance Display

- `formatDistance(km, confidence)` updated to accept confidence
- `FriendCard` accepts `locationConfidence` prop
- Distance in friend card meta shows "~" prefix when low

### 7. `FloatingSearch.jsx` — Distance Display

- `formatDistance(km, confidence)` updated to accept confidence
- `FloatingSearch` accepts `locationConfidence` prop
- Both local search results and geocode results show "~" prefix

### 8. `FloatingControls.jsx` — Visual Indicator

- 📍 button gains `.v2-coarse-location` class when `isCoarseLocation` is true
- Amber pulsing animation draws attention to location quality

### 9. `advancedMapV2.css` — Styles

- `.v2-location-warning` banner: amber glassmorphism, flex layout
- `.v2-location-warning-icon`: warning emoji container
- `.v2-location-warning-text`: explanation text
- `.v2-location-warning-btn`: refresh action button with hover state
- `.v2-coarse-pulse` keyframes: pulsing amber ring on 📍 button
- Mobile responsive adjustments
- `prefers-reduced-motion` disables pulse animation

---

## Affected Screens

| Screen | Component | Distance Display | Confidence Applied |
|--------|-----------|-----------------|-------------------|
| Map (top) | Warning Banner | — | Banner shown for LOW |
| Map search | FloatingSearch | Local + geocode results | "~" prefix |
| Now tab | NowTab → NowCard/NowRow | Live + nearby cards | "~" prefix |
| Explore tab | ExploreTab → ExploreRow/ExploreCard | Nearest + categories | "~" prefix |
| Friend detail | FriendCard | Distance meta | "~" prefix |
| Place detail | ImmersiveBottomSheet | Card + nearby list | "~" prefix |
| 📍 button | FloatingControls | N/A | Pulse animation |

---

## User Experience

### When confidence is HIGH or MEDIUM:
- No changes to existing UX
- Distances display normally without prefix

### When confidence is LOW (IP-based, >500m accuracy):
1. **Warning banner** appears below search bar:
   > ⚠ Location accuracy is low. Nearby results and navigation may be inaccurate. [Refresh]
2. **All distances** prefixed with "~" (e.g., "~2.3km" instead of "2.3km")
3. **📍 button** pulses amber to indicate degraded state
4. **Refresh button** (banner + double-click 📍) forces `getCurrentPosition({ maximumAge: 0 })` to attempt fresh GPS fix

---

## Architecture Notes

- Single source of truth: `useGeolocation.confidence` → `AdvancedMapV2` → all children via `locationConfidence` prop
- No new state management — piggybacks on existing geolocation hook
- No conditional rendering of distance sections (distances still show, just prefixed)
- Confidence updates in real-time as `watchPosition` improves accuracy
- Banner auto-dismisses when accuracy improves (no manual dismiss needed)

---

## Bundle Impact

| Metric | Before | After | Delta |
|--------|--------|-------|-------|
| AdvancedMapV2 chunk (raw) | 75.8 KB | 76.98 KB | +1.18 KB |
| AdvancedMapV2 chunk (gzip) | 22.1 KB | 22.40 KB | +0.30 KB |

Within 80KB raw / 25KB gzip budget.

---

*Implementation complete.*
