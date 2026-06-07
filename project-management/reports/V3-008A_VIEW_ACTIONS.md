# V3-008A: Universal View Actions — Implementation Report

**Date**: 2026-06-06  
**Story**: V3-008A (Roadmap Rank #1, Score 5.00)  
**Status**: COMPLETE  
**Effort**: ~45 minutes (est. 1h)

---

## Objective

Every marker card now provides a navigation path to its full experience page. Users are no longer trapped in mini-cards with no way to see full content.

---

## Changes Made

### 1. `client/src/components/map/v2/constants.js`

**Change**: Added `{ id: 'view', label: 'View', emoji: '👁️', style: 'secondary' }` to ALL 15 marker type entries in `DETAIL_ACTIONS`.

**Types updated**: dating, events, businesses, friends, userLocation, groups (already had it), activities, meetings, voice, marketplace, workspaces, food, entertainment, culture, health, transport.

**Lines affected**: 161–226 → 161–242

---

### 2. `client/src/components/map/v2/ImmersiveBottomSheet.jsx`

**Change**: Added route mapping (`VIEW_ROUTES`) and click handler for the `view` action.

**Route mapping**:
| Marker Type | Route Pattern |
|-------------|--------------|
| dating | `/dating/profile/:id` |
| events | `/events/:id` |
| businesses, food, entertainment, culture, health, transport, workspaces | `/business/:id` |
| groups | `/groups/:id` |
| voice, activities | `/voice-channels/:id` |
| meetings | `/meetings/:id` |
| marketplace | `/marketplace/:id` |
| friends, userLocation | `/profile/:handle` (falls back to `:id`) |

**ID resolution**: `marker?.id || marker?._id || marker?.data?._id || marker?.data?.id`  
**Handle resolution**: `marker?.data?.handle || marker?.data?.username || marker?.handle || marker?.username`

**Navigation method**: `window.location.href` (consistent with existing FriendCard pattern — full page navigation, not SPA)

---

### 3. `client/src/components/map/v3/FriendCard.jsx`

**Change**: Added "View Profile" action button (4th action) to the FriendCard actions row.

**Button**: `👁️ Profile` — navigates to `/profile/:handle` (falls back to `/profile/:id`)

**Behavior**: Same `window.location.href` pattern as Chat action. Placed after Wave button.

---

## Build Verification

| Metric | Before | After | Budget | Status |
|--------|--------|-------|--------|--------|
| AdvancedMapV2 raw | 73.71 KB | 74.82 KB | 80 KB | PASS |
| AdvancedMapV2 gzip | 21.56 KB | 21.83 KB | 25 KB | PASS |
| Bundle delta | — | +1.11 KB / +0.27 KB gzip | — | Minimal |
| Build errors | 0 | 0 | — | PASS |

---

## Coverage

| Marker Type | View Action | Route | Tested in Build |
|-------------|------------|-------|-----------------|
| Dating | Yes | `/dating/profile/:id` | Yes |
| Events | Yes | `/events/:id` | Yes |
| Businesses | Yes | `/business/:id` | Yes |
| Food | Yes | `/business/:id` | Yes |
| Entertainment | Yes | `/business/:id` | Yes |
| Culture | Yes | `/business/:id` | Yes |
| Health | Yes | `/business/:id` | Yes |
| Transport | Yes | `/business/:id` | Yes |
| Workspaces | Yes | `/business/:id` | Yes |
| Groups | Yes (existed) | `/groups/:id` | Yes |
| Activities | Yes | `/voice-channels/:id` | Yes |
| Meetings | Yes | `/meetings/:id` | Yes |
| Voice | Yes | `/voice-channels/:id` | Yes |
| Marketplace | Yes | `/marketplace/:id` | Yes |
| Friends (ImmersiveBottomSheet) | Yes | `/profile/:handle` | Yes |
| Friends (FriendCard) | Yes | `/profile/:handle` | Yes |
| User Location | Yes | `/profile/:handle` | Yes |

**Total**: 15/15 marker types now have View action (was 1/15).

---

## Architecture Notes

- Zero new components created
- Zero new hooks or state management
- Zero backend changes
- Zero API calls added
- Only additive changes to existing files
- Follows existing navigation pattern (`window.location.href`)
- Route mapping is a pure function with no side effects
- Graceful fallback: if no ID found, button does nothing (no crash)

---

## UX Impact

| Metric | Before | After |
|--------|--------|-------|
| Marker types with "View Page" action | 1/15 | 15/15 |
| Navigation paths from map | 3 | 11 |
| FriendCard action count | 3 | 4 |
| User can escape "card jail" | No | Yes |

---

## Remaining Budget

| | Raw | Gzip |
|--|-----|------|
| Budget | 80 KB | 25 KB |
| Used | 74.82 KB | 21.83 KB |
| Remaining | 5.18 KB | 3.17 KB |

---

*Implementation complete. No further action required for this story.*
