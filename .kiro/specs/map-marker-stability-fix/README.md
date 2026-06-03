# Map Marker Stability Fix

## Quick Summary

**Problem**: Map markers jump around when users pan/drag the map, even though users haven't actually moved.

**Root Cause**: The `useMapData` hook refetches data every time the viewport center changes, causing position smoothing to reset and markers to appear to jump.

**Solution**: Separate viewport state (where user is looking) from data center (where data is fetched from). Only refetch when user's actual location changes significantly, not when they pan the viewport.

## Files

- `requirements.md` - Detailed bug description, test cases, acceptance criteria
- `design.md` - Architecture changes, code examples, implementation strategy
- `tasks.md` - 15 implementation tasks with testing procedures

## Quick Start

### To Implement This Fix:

1. Open `tasks.md` and follow tasks in order
2. Start with Phase 1 (State Management)
3. Test each task before moving to the next
4. Use test accounts:
   - hehe_beka (bekajames@gmail.com / Apply@2021)
   - aevin_black (blackaevin@gmail.com / Apply@2021)

### Expected Results:

- ✅ Markers stay at absolute geographic positions when panning
- ✅ 90% reduction in API calls
- ✅ Smooth, stable map experience
- ✅ Real-time updates still work

## Key Changes

### State Structure
```javascript
// Before
const { mapCenter } = useMapState();

// After
const { viewportCenter, dataCenter } = useMapState();
```

### Data Fetching
```javascript
// Before: Refetch on every pan
useMapData(mapCenter, radius, layers);

// After: Only refetch on significant location change
useMapData(dataCenter, viewportCenter, radius, layers);
```

### Refetch Logic
```javascript
// Only refetch when:
- Cache expires (60s)
- User moves >100m
- Viewport moves >15km from data center
- Explicit refresh
```

## Testing

Run manual tests from `tasks.md` Phase 4:
- Task 4.1: Basic stability (pan in all directions)
- Task 4.2: Multi-user stability
- Task 4.3: Cache & refetch behavior
- Task 4.4: Real-time updates
- Task 4.5: Performance metrics

## Status

- [x] Requirements complete
- [x] Design complete
- [x] Tasks defined
- [ ] Implementation in progress
- [ ] Testing complete
- [ ] Deployed

## Estimated Time

6-7 hours total for full implementation and testing.
