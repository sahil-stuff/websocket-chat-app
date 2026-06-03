# Map Marker Stability Fix - Requirements

## Bug Overview

**Severity**: High  
**Impact**: Core map functionality unusable  
**User Experience**: Confusing and frustrating

### Current Broken Behavior

When users pan/drag the interactive map to look around:
1. Markers (dating profiles, events, businesses, friends) appear to jump or shift positions
2. Even though users haven't actually moved in real life, their markers appear in different spots on screen
3. This happens every time the user pans the map
4. Makes it impossible to trust marker positions or navigate effectively

### Expected Correct Behavior

When users pan/drag the interactive map:
1. Markers should stay at their exact geographic positions
2. Only the viewport should move, not the marker data
3. Markers should only move when users actually move in real life (GPS update)
4. Panning should be smooth with no visual jumps

### Industry Standard Reference

How other apps handle this correctly:
- **Google Maps**: Markers stay at absolute geographic positions when panning
- **Uber**: Driver markers don't jump when you pan the map
- **Snapchat Snap Map**: Friend markers stay stable during viewport changes
- **Find My Friends**: Location markers are stable when panning

## Root Cause Analysis

### The Bug Chain

1. **Trigger**: User pans/drags the map
2. **Event**: `handleMapMove` in `InteractiveMapEnhanced.jsx` updates `mapCenter` state (line 234-239)
3. **Side Effect**: `useMapData` hook has `center` in dependency array, so it refetches (line 95-96)
4. **Problem**: Refetch queries backend with NEW center point
5. **Result**: Backend returns SAME users (they haven't moved), but with positions recalculated relative to new center
6. **Visual Bug**: Position smoothing logic resets, causing markers to jump

### Why This Happens

The `useMapData` hook treats viewport panning as a "location change" and refetches data:

```javascript
// useMapData.js line 95-96
}, [center?.lat, center?.lng, radius, layers.join(','), JSON.stringify(filters)]);
```

Every time `center` changes (which happens on every pan), the entire data fetch cycle runs again.

### Files Involved

- `client/src/hooks/useMapData.js` - Refetches on center change
- `client/src/components/map/InteractiveMapEnhanced.jsx` - Updates mapCenter on pan
- `client/src/utils/locationUtils.js` - Position smoothing logic
- `src/services/mapDataService.js` - Backend query with $near

## Bug Condition Definition

**Given**:
- X = map state with markers at positions P1, P2, ..., Pn
- User pans map by distance D (where D > 0)

**Bug Condition C(X) is TRUE when**:
```
After pan operation:
  For any marker i:
    visual_position_before_pan(i) ≠ visual_position_after_pan(i)
    AND actual_coordinates(i) unchanged
```

In other words: Markers appear to move on screen even though their real-world coordinates haven't changed.

## Requirements

### Functional Requirements

1. **FR1: Stable Marker Positions**
   - Markers MUST stay at their absolute geographic coordinates
   - Panning the viewport MUST NOT cause markers to jump
   - Only real GPS updates should move markers

2. **FR2: Smart Data Fetching**
   - Fetch data based on initial user location + large radius
   - Don't refetch on every viewport pan
   - Only refetch when:
     - User explicitly requests refresh
     - Cache expires (60 seconds)
     - User's actual location changes significantly (>100m)
     - User moves viewport far outside cached area

3. **FR3: Viewport Independence**
   - Map center (viewport) should be independent from data fetch center
   - Data should be fetched based on user's actual location, not viewport center
   - Viewport can move freely without triggering data refetch

4. **FR4: Position Smoothing Preservation**
   - `previousPositionsRef` should persist across viewport changes
   - Only clear position history on explicit refresh or significant location change
   - Smoothing should only apply to actual GPS updates, not viewport changes

### Non-Functional Requirements

1. **NFR1: Performance**
   - Reduce unnecessary API calls (currently refetching on every pan)
   - Improve battery life by reducing network requests
   - Faster map interaction (no loading on every pan)

2. **NFR2: User Experience**
   - Smooth, stable map interaction
   - Predictable marker behavior
   - No visual jumps or glitches

3. **NFR3: Backward Compatibility**
   - Existing marker components should work without changes
   - Real-time location updates should continue working
   - Cache invalidation should still work

## Test Scenarios

### Test Account Setup

- **User 1**: hehe_beka (bekajames@gmail.com / Apply@2021)
- **User 2**: aevin_black (blackaevin@gmail.com / Apply@2021)
- Both accounts on same laptop (identical GPS coordinates)

### Test Cases

#### TC1: Basic Pan Stability
1. Login as hehe_beka
2. Open map, note marker positions
3. Pan map 100 pixels to the right
4. **Expected**: Markers stay in same geographic positions (only viewport moves)
5. **Bug**: Markers jump to different screen positions

#### TC2: Multiple Pan Operations
1. Login as hehe_beka
2. Open map
3. Pan left, then right, then up, then down
4. **Expected**: Markers return to original screen positions when viewport returns to original position
5. **Bug**: Markers are in different positions each time

#### TC3: Real Location Update
1. Login as hehe_beka
2. Open map
3. Simulate GPS update (user actually moves)
4. **Expected**: Marker smoothly moves to new position
5. **Should work**: Real-time updates should still work

#### TC4: Zoom Stability
1. Login as hehe_beka
2. Open map
3. Zoom in and out
4. **Expected**: Markers stay at same geographic positions (scale changes but position doesn't)
5. **Bug**: May cause similar jumping

#### TC5: Multi-User View
1. Login as hehe_beka in window 1
2. Login as aevin_black in window 2
3. In window 1, pan the map
4. **Expected**: aevin_black's marker stays stable in window 1
5. **Bug**: aevin_black's marker jumps when panning

## Success Criteria

### Definition of Done

- [ ] Markers stay at absolute geographic positions when panning
- [ ] No visual jumps or position shifts during viewport changes
- [ ] Data fetching reduced (no refetch on every pan)
- [ ] Real-time location updates still work correctly
- [ ] Position smoothing still prevents GPS jitter
- [ ] Cache invalidation still works (60s TTL)
- [ ] All 5 test cases pass
- [ ] Tested with both test accounts
- [ ] No performance regression

### Acceptance Criteria

1. **AC1**: Pan map 10 times in different directions - markers never jump
2. **AC2**: Return viewport to original position - markers in exact same screen positions
3. **AC3**: API calls reduced by >90% during normal map browsing
4. **AC4**: Real-time location updates still work within 2 seconds
5. **AC5**: GPS jitter (<20m) still filtered out by smoothing

## Out of Scope

- Changing marker icon designs
- Adding new marker types
- Modifying real-time WebSocket logic
- Changing backend query logic (unless necessary for fix)
- Adding new map features

## Dependencies

- Existing `useMapData` hook
- Existing `InteractiveMapEnhanced` component
- Existing position smoothing utilities
- Existing real-time update system

## Risks

1. **Risk**: Breaking real-time location updates
   - **Mitigation**: Separate viewport state from location update logic

2. **Risk**: Stale data if user moves far from cached area
   - **Mitigation**: Detect when viewport moves outside cached bounds, trigger refetch

3. **Risk**: Memory usage from large cached area
   - **Mitigation**: Limit cache size, implement LRU eviction

## Notes

This is a critical bug affecting core map functionality. Users cannot effectively use the location-based features when markers are unstable. Priority should be high for implementation.
