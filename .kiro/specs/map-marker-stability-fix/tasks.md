# Map Marker Stability Fix - Implementation Tasks

## Task Overview

This task list breaks down the fix into manageable, testable chunks. Each task should be completed and tested before moving to the next.

---

## Phase 1: State Management Refactoring

### Task 1.1: Update useMapState Hook
**Priority**: High  
**Estimated Time**: 30 minutes

**Description**: Separate viewport state from data fetching state

**Changes**:
- [ ] Rename `mapCenter` to `viewportCenter`
- [ ] Add `dataCenter` state for data fetching
- [ ] Add `cachedBounds` state for tracking cached area
- [ ] Add `calculateBounds()` helper function
- [ ] Add `isViewportOutsideBounds()` function
- [ ] Update `setDataCenter` to recalculate bounds

**Files**:
- `client/src/hooks/useMapState.js`

**Testing**:
```javascript
// Test that viewport and data centers are independent
const { viewportCenter, dataCenter, setViewportCenter } = useMapState();
setViewportCenter({ lat: 10, lng: 20 });
expect(dataCenter).not.toEqual(viewportCenter);
```

**Acceptance Criteria**:
- [ ] `viewportCenter` and `dataCenter` are separate states
- [ ] `cachedBounds` calculated correctly
- [ ] `isViewportOutsideBounds()` returns true when viewport outside bounds
- [ ] No breaking changes to existing code

---

### Task 1.2: Add Distance Calculation Utility
**Priority**: High  
**Estimated Time**: 15 minutes

**Description**: Add helper function to calculate distance between coordinates

**Changes**:
- [ ] Add `calculateDistance(lat1, lng1, lat2, lng2)` function
- [ ] Use Haversine formula for accuracy
- [ ] Return distance in meters
- [ ] Add JSDoc comments

**Files**:
- `client/src/utils/locationUtils.js`

**Testing**:
```javascript
// Test distance calculation
const dist = calculateDistance(0, 0, 0, 0.001);
expect(dist).toBeCloseTo(111, 0); // ~111 meters per 0.001 degrees
```

**Acceptance Criteria**:
- [ ] Function returns accurate distances
- [ ] Works with negative coordinates
- [ ] Handles edge cases (same point, antipodes)

---

## Phase 2: Data Fetching Logic

### Task 2.1: Refactor useMapData Hook - Part 1 (Parameters)
**Priority**: High  
**Estimated Time**: 20 minutes

**Description**: Update hook to accept separate viewport and data centers

**Changes**:
- [ ] Change parameter from `center` to `dataCenter`
- [ ] Add `viewportCenter` parameter (for bounds checking)
- [ ] Update cache key to use `dataCenter` only
- [ ] Add `lastFetchCenterRef` to track last fetch location

**Files**:
- `client/src/hooks/useMapData.js`

**Testing**:
```javascript
// Test that cache key uses dataCenter, not viewportCenter
const { result } = renderHook(() => useMapData(
  { lat: 10, lng: 20 },  // dataCenter
  { lat: 11, lng: 21 },  // viewportCenter
  20000,
  ['dating']
));
// Cache key should be "10.0000,20.0000,20000,dating"
```

**Acceptance Criteria**:
- [ ] Hook accepts both `dataCenter` and `viewportCenter`
- [ ] Cache key based on `dataCenter` only
- [ ] No breaking changes to return values

---

### Task 2.2: Refactor useMapData Hook - Part 2 (Smart Refetch)
**Priority**: High  
**Estimated Time**: 45 minutes

**Description**: Implement smart refetch logic to prevent unnecessary fetches

**Changes**:
- [ ] Calculate distance from last fetch center
- [ ] Add `shouldRefetch` logic:
  - Force refresh flag
  - No cache exists
  - Cache age > 60s
  - User moved >100m
- [ ] Only clear `previousPositionsRef` if user moved >1km
- [ ] Update dependency array to use `dataCenter` only
- [ ] Add console logs for debugging

**Files**:
- `client/src/hooks/useMapData.js`

**Testing**:
```javascript
// Test that viewport changes don't trigger refetch
const { rerender } = renderHook(({ dataCenter, viewportCenter }) => 
  useMapData(dataCenter, viewportCenter, 20000, ['dating']),
  { initialProps: { 
    dataCenter: { lat: 10, lng: 20 },
    viewportCenter: { lat: 10, lng: 20 }
  }}
);

// Change viewport
rerender({ 
  dataCenter: { lat: 10, lng: 20 },
  viewportCenter: { lat: 10.1, lng: 20.1 }
});

// Should not trigger refetch
expect(fetchSpy).toHaveBeenCalledTimes(1);
```

**Acceptance Criteria**:
- [ ] Viewport changes don't trigger refetch
- [ ] Cache expires after 60s
- [ ] Refetch when user moves >100m
- [ ] Position history preserved unless user moves >1km
- [ ] Console logs show refetch reasons

---

### Task 2.3: Increase Fetch Radius
**Priority**: Medium  
**Estimated Time**: 10 minutes

**Description**: Increase default fetch radius to reduce refetch frequency

**Changes**:
- [ ] Change default radius from 10km to 20km
- [ ] Update `REFETCH_THRESHOLD` to 15km (75% of radius)
- [ ] Update comments to reflect new values

**Files**:
- `client/src/hooks/useMapData.js`
- `client/src/components/map/InteractiveMapEnhanced.jsx`

**Testing**:
```javascript
// Test that larger radius is used
const { result } = renderHook(() => useMapData(
  { lat: 10, lng: 20 },
  { lat: 10, lng: 20 },
  20000, // 20km
  ['dating']
));
expect(apiSpy).toHaveBeenCalledWith(expect.objectContaining({
  params: expect.objectContaining({ radius: 20000 })
}));
```

**Acceptance Criteria**:
- [ ] Default radius is 20km
- [ ] Refetch threshold is 15km
- [ ] Backend handles larger radius without performance issues

---

## Phase 3: Component Integration

### Task 3.1: Update InteractiveMapEnhanced - State Usage
**Priority**: High  
**Estimated Time**: 30 minutes

**Description**: Update component to use new state structure

**Changes**:
- [ ] Destructure `viewportCenter` and `dataCenter` from `useMapState()`
- [ ] Pass both centers to `useMapData()`
- [ ] Update `MapView` to use `viewportCenter`
- [ ] Update all references from `mapCenter` to `viewportCenter`

**Files**:
- `client/src/components/map/InteractiveMapEnhanced.jsx`

**Testing**:
```javascript
// Test that MapView uses viewportCenter
render(<InteractiveMapEnhanced />);
const mapView = screen.getByTestId('map-view');
expect(mapView).toHaveAttribute('center', expect.stringContaining('viewportCenter'));
```

**Acceptance Criteria**:
- [ ] Component uses `viewportCenter` for display
- [ ] Component uses `dataCenter` for data fetching
- [ ] No console errors
- [ ] Map renders correctly

---

### Task 3.2: Update InteractiveMapEnhanced - Map Movement Handler
**Priority**: High  
**Estimated Time**: 30 minutes

**Description**: Update map movement handler to only update viewport

**Changes**:
- [ ] Update `handleMapMove` to call `setViewportCenter` only
- [ ] Add bounds checking with `isViewportOutsideBounds()`
- [ ] Trigger refetch if viewport moves outside cached bounds
- [ ] Add console logs for debugging

**Files**:
- `client/src/components/map/InteractiveMapEnhanced.jsx`

**Testing**:
```javascript
// Test that panning only updates viewport
const { result } = renderHook(() => useMapState());
act(() => {
  result.current.setViewportCenter({ lat: 10.1, lng: 20.1 });
});
expect(result.current.dataCenter).toEqual({ lat: 10, lng: 20 }); // Unchanged
```

**Acceptance Criteria**:
- [ ] Panning updates `viewportCenter` only
- [ ] `dataCenter` unchanged during pan
- [ ] Refetch triggered when viewport outside bounds
- [ ] Smooth panning with no jumps

---

### Task 3.3: Update InteractiveMapEnhanced - Location Change Handler
**Priority**: High  
**Estimated Time**: 45 minutes

**Description**: Add handler for user location changes

**Changes**:
- [ ] Create `handleUserLocationChange()` function
- [ ] Calculate distance from current `dataCenter`
- [ ] Update `dataCenter` only if user moved >100m
- [ ] Update `viewportCenter` on initial location
- [ ] Add `geolocation.watchPosition()` for continuous tracking
- [ ] Add console logs for debugging

**Files**:
- `client/src/components/map/InteractiveMapEnhanced.jsx`

**Testing**:
```javascript
// Test that small movements don't update dataCenter
const { result } = renderHook(() => useMapState());
const initialDataCenter = result.current.dataCenter;

// Simulate 50m movement
act(() => {
  handleUserLocationChange({ lat: 10.0005, lng: 20.0005 });
});

expect(result.current.dataCenter).toEqual(initialDataCenter); // Unchanged

// Simulate 150m movement
act(() => {
  handleUserLocationChange({ lat: 10.0015, lng: 20.0015 });
});

expect(result.current.dataCenter).not.toEqual(initialDataCenter); // Changed
```

**Acceptance Criteria**:
- [ ] Small movements (<100m) don't update `dataCenter`
- [ ] Large movements (>100m) update `dataCenter`
- [ ] `geolocation.watchPosition()` tracks user location
- [ ] Initial location sets both viewport and data center

---

## Phase 4: Testing & Validation

### Task 4.1: Manual Testing - Basic Stability
**Priority**: High  
**Estimated Time**: 30 minutes

**Description**: Test basic marker stability during panning

**Test Steps**:
1. [ ] Login as hehe_beka
2. [ ] Open map at `/map`
3. [ ] Note marker positions
4. [ ] Pan map 100px to the right
5. [ ] Verify markers moved exactly 100px (not jumped)
6. [ ] Pan map back to original position
7. [ ] Verify markers in exact same positions
8. [ ] Repeat for all directions (up, down, left, right)

**Expected Results**:
- [ ] Markers stay at absolute geographic positions
- [ ] No visual jumps or glitches
- [ ] Smooth panning experience

**Actual Results**:
- [ ] (To be filled during testing)

---

### Task 4.2: Manual Testing - Multi-User Stability
**Priority**: High  
**Estimated Time**: 30 minutes

**Description**: Test marker stability with multiple users

**Test Steps**:
1. [ ] Login as hehe_beka in window 1
2. [ ] Login as aevin_black in window 2
3. [ ] In window 1, note aevin_black's marker position
4. [ ] In window 1, pan map in various directions
5. [ ] Verify aevin_black's marker stays stable
6. [ ] In window 2, move around (simulate location change)
7. [ ] In window 1, verify aevin_black's marker updates smoothly

**Expected Results**:
- [ ] Other users' markers stay stable during panning
- [ ] Real-time location updates still work
- [ ] No marker jumps

**Actual Results**:
- [ ] (To be filled during testing)

---

### Task 4.3: Manual Testing - Cache & Refetch
**Priority**: Medium  
**Estimated Time**: 20 minutes

**Description**: Test cache expiry and refetch logic

**Test Steps**:
1. [ ] Login as hehe_beka
2. [ ] Open map, note console logs
3. [ ] Pan map around - verify no refetch
4. [ ] Wait 60 seconds
5. [ ] Pan map - verify refetch triggered (cache expired)
6. [ ] Pan map >15km from original position
7. [ ] Verify refetch triggered (outside bounds)

**Expected Results**:
- [ ] No refetch during normal panning
- [ ] Refetch after 60s cache expiry
- [ ] Refetch when viewport moves >15km

**Actual Results**:
- [ ] (To be filled during testing)

---

### Task 4.4: Manual Testing - Real-Time Updates
**Priority**: High  
**Estimated Time**: 20 minutes

**Description**: Verify real-time location updates still work

**Test Steps**:
1. [ ] Login as hehe_beka in window 1
2. [ ] Login as aevin_black in window 2
3. [ ] In window 2, enable location sharing
4. [ ] In window 2, simulate movement (change GPS)
5. [ ] In window 1, verify aevin_black's marker updates within 2s
6. [ ] Verify update is smooth (no jump)

**Expected Results**:
- [ ] Real-time updates work within 2s
- [ ] Position smoothing still applies
- [ ] No marker jumps

**Actual Results**:
- [ ] (To be filled during testing)

---

### Task 4.5: Performance Testing
**Priority**: Medium  
**Estimated Time**: 30 minutes

**Description**: Measure performance improvements

**Metrics to Collect**:
- [ ] API calls per minute (before vs after)
- [ ] Network data usage (before vs after)
- [ ] Frame rate during panning (before vs after)
- [ ] Time to first marker render

**Expected Improvements**:
- [ ] API calls reduced by >90%
- [ ] Network usage reduced by >90%
- [ ] Frame rate stable at 60fps
- [ ] No performance regression

**Actual Results**:
- [ ] (To be filled during testing)

---

## Phase 5: Bug Fixes & Polish

### Task 5.1: Fix Any Issues Found in Testing
**Priority**: High  
**Estimated Time**: Variable

**Description**: Address any bugs or issues discovered during testing

**Issues Found**:
- [ ] (To be filled during testing)

**Fixes Applied**:
- [ ] (To be filled during implementation)

---

### Task 5.2: Add Console Logging for Debugging
**Priority**: Low  
**Estimated Time**: 15 minutes

**Description**: Add helpful console logs for debugging

**Changes**:
- [ ] Log when refetch is triggered (with reason)
- [ ] Log when cache is used
- [ ] Log when position history is cleared
- [ ] Log when viewport moves outside bounds
- [ ] Use `[useMapData]` prefix for easy filtering

**Files**:
- `client/src/hooks/useMapData.js`
- `client/src/components/map/InteractiveMapEnhanced.jsx`

**Acceptance Criteria**:
- [ ] Console logs are helpful for debugging
- [ ] Logs can be filtered by component
- [ ] No excessive logging (only important events)

---

### Task 5.3: Update Documentation
**Priority**: Low  
**Estimated Time**: 20 minutes

**Description**: Update code comments and documentation

**Changes**:
- [ ] Add JSDoc comments to new functions
- [ ] Update component documentation
- [ ] Add inline comments explaining refetch logic
- [ ] Update README if necessary

**Files**:
- `client/src/hooks/useMapData.js`
- `client/src/hooks/useMapState.js`
- `client/src/components/map/InteractiveMapEnhanced.jsx`

**Acceptance Criteria**:
- [ ] All functions have JSDoc comments
- [ ] Complex logic is explained with comments
- [ ] Documentation is up to date

---

## Summary

**Total Tasks**: 15  
**Estimated Total Time**: 6-7 hours  
**Priority Breakdown**:
- High: 11 tasks
- Medium: 3 tasks
- Low: 2 tasks

**Critical Path**:
1. Phase 1: State Management (Tasks 1.1, 1.2)
2. Phase 2: Data Fetching (Tasks 2.1, 2.2, 2.3)
3. Phase 3: Component Integration (Tasks 3.1, 3.2, 3.3)
4. Phase 4: Testing (Tasks 4.1, 4.2, 4.3, 4.4, 4.5)
5. Phase 5: Polish (Tasks 5.1, 5.2, 5.3)

**Success Criteria**:
- [ ] All high-priority tasks completed
- [ ] All test cases pass
- [ ] No marker jumps during panning
- [ ] Real-time updates still work
- [ ] API calls reduced by >90%
- [ ] User feedback is positive
