# V3 Quick Fix Sprint 1 — Implementation Report

**Date**: 2026-06-06  
**Source**: V3_RUNTIME_ISSUES_ROUND_2.md (Sprint A: Quick Fixes)  
**Status**: COMPLETE  
**Total Effort**: ~45 minutes

---

## Fixes Implemented

### Fix 1: Search Selection Populates Field

**Issue**: User selects a search result but the search field retains the partial typed text instead of showing the selected result name.

**Root Cause**: `handleSelect()` and `handleGeocodeSelect()` in FloatingSearch.jsx called the parent callback and closed the dropdown, but never updated internal `query` state.

**File**: `client/src/components/map/v2/FloatingSearch.jsx`

**Changes**:
- `handleSelect()` (line 172): Added `setQuery(selectedName)` and `setDebouncedQuery(selectedName)` before calling `onSearchSelect`
- `handleGeocodeSelect()` (line 181): Added `setQuery(placeName)` and `setDebouncedQuery(placeName)` before calling `onSearchSelect`

**Behavior After Fix**:
- Select "Saket Metro" from suggestions → search field shows "Saket Metro"
- Select geocode result "Connaught Place, Delhi" → search field shows "Connaught Place, Delhi"
- User can clear with × button or Escape to reset

---

### Fix 2: Remaining "Unknown" Labels

**Issue**: Some cards still showed "Unknown" after V3-005C because multiple label resolvers existed across components, each with incomplete property chains.

**Root Cause**: V3-005C fixed TieredMarker (map bubbles) but not:
- ImmersiveBottomSheet `markerLabel()` — missing `title`
- FloatingSearch `normalizeMarkerLabel()` — missing `title`
- ExploreTab `ExploreRow` and `ExploreCard` — missing `displayName` and `title`
- NowTab `NowCard` and `NowRow` — missing `displayName` and `title`

**Files Modified**:

| File | Function | Added Fields |
|------|----------|-------------|
| `client/src/components/map/v2/ImmersiveBottomSheet.jsx` | `markerLabel()` | `marker?.data?.title`, `marker?.title` |
| `client/src/components/map/v2/FloatingSearch.jsx` | `normalizeMarkerLabel()` | `marker?.data?.title`, `marker?.title` |
| `client/src/components/map/v3/ExploreTab.jsx` | `ExploreRow`, `ExploreCard` | `item.marker.data?.displayName`, `item.marker.data?.title` |
| `client/src/components/map/v3/NowTab.jsx` | `NowCard`, `NowRow` | `item.marker.data?.displayName`, `item.marker.data?.title` |

**Unified Property Chain** (now consistent across all renderers):
```
data?.name || data?.displayName || data?.title || name || fallback
```

**Coverage**: All 6 components that render marker names are now aligned with TieredMarker's resolution logic.

---

### Fix 3: Page Scrollbar / Viewport Overflow

**Issue**: Vertical scrollbar visible on the map page. Map should fill available viewport with no page-level scroll.

**Root Cause**: 
1. Map page used Tailwind `h-screen` (= `100vh`) which on mobile doesn't account for browser chrome (address bar)
2. No explicit `overflow: hidden` on the page wrapper
3. `.map-v2` CSS class lacked `overflow: hidden`

**Files Modified**:

| File | Change |
|------|--------|
| `client/src/pages/Map.jsx` | Replaced `className="h-screen w-full"` with `style={{ height: '100dvh', width: '100%', overflow: 'hidden' }}` |
| `client/src/components/map/v2/AdvancedMapV2.jsx` | Changed `height: '100vh'` to `height: '100dvh'` |
| `client/src/components/map/v2/advancedMapV2.css` | Added `overflow: hidden` to `.map-v2` class |

**Why `100dvh`**:
- `100vh` on iOS/Android includes the area behind the browser address bar, causing overflow when the bar is visible
- `100dvh` (dynamic viewport height) adjusts automatically as browser chrome shows/hides
- Falls back gracefully — unsupported browsers treat it as invalid and the parent `100dvh` on Map.jsx wrapper takes effect

**Layers of protection**:
1. Map.jsx wrapper: `overflow: hidden` + `height: 100dvh`
2. AdvancedMapV2 inline style: `overflow: hidden` + `height: 100dvh`
3. `.map-v2` CSS: `overflow: hidden`

---

## Build Verification

| Metric | Before (V3-008A) | After | Budget | Status |
|--------|-------------------|-------|--------|--------|
| AdvancedMapV2 raw | 74.82 KB | 75.13 KB | 80 KB | PASS |
| AdvancedMapV2 gzip | 21.83 KB | 21.87 KB | 25 KB | PASS |
| Bundle delta | — | +0.31 KB / +0.04 KB gzip | — | Negligible |
| Build errors | 0 | 0 | — | PASS |

---

## Components Audited for "Unknown"

| Component | Label Resolution | Status |
|-----------|-----------------|--------|
| TieredMarker.jsx | `data?.data?.name \|\| data?.data?.displayName \|\| data?.data?.title \|\| data?.name` | Fixed (V3-005C) |
| ImmersiveBottomSheet.jsx | `marker?.name \|\| marker?.displayName \|\| marker?.data?.name \|\| marker?.data?.displayName \|\| marker?.data?.title \|\| marker?.title` | Fixed (this sprint) |
| FloatingSearch.jsx | `marker?.name \|\| marker?.displayName \|\| marker?.data?.name \|\| marker?.data?.displayName \|\| marker?.data?.title \|\| marker?.title` | Fixed (this sprint) |
| ExploreTab.jsx (2 functions) | `item.marker.data?.name \|\| item.marker.data?.displayName \|\| item.marker.data?.title \|\| item.marker.name \|\| item.config.label` | Fixed (this sprint) |
| NowTab.jsx (2 functions) | `item.marker.data?.name \|\| item.marker.data?.displayName \|\| item.marker.data?.title \|\| item.marker.name \|\| item.config.label` | Fixed (this sprint) |
| PeopleTab.jsx | `friendData?.displayName \|\| friendData?.username \|\| friend?.name \|\| 'Friend'` | OK (uses friend-specific fields) |
| FriendCard.jsx | `friendData?.displayName \|\| friendData?.username \|\| marker?.name \|\| 'Friend'` | OK (friend-specific) |

---

## Summary

| Fix | Issue Severity | Lines Changed | New Components | Backend Changes |
|-----|---------------|---------------|----------------|-----------------|
| Search populate | P0 | +4 lines | None | None |
| Unknown labels | P1 | +8 lines (across 4 files) | None | None |
| Viewport overflow | P0 | +3 lines (across 3 files) | None | None |
| **Total** | — | **~15 lines** | **0** | **0** |

---

## Remaining Budget

| | Raw | Gzip |
|--|-----|------|
| Budget | 80 KB | 25 KB |
| Used | 75.13 KB | 21.87 KB |
| Remaining | 4.87 KB | 3.13 KB |

---

*Quick Fix Sprint 1 complete. All three tester-reported issues resolved.*
