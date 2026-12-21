# Map Issues & Fixes

## Issues Identified

### 1. Missing Filter Buttons & Create Event Button
**Problem:** The bottom action buttons (Share Location, Find Friends, Nearby Events, Create Event) are not visible in the UI.

**Root Cause:** 
- Buttons exist in code but may have z-index conflicts
- `onCreateEvent` handler is empty `() => {}`
- Possible CSS/styling issue hiding the buttons

**Current Code Location:**
- `client/src/components/map/overlays/MapBottomSheet.jsx` - Button component
- `client/src/components/map/InteractiveMapEnhanced.jsx` - Integration

### 2. Marker Positions Unstable (Jumping Around)
**Problem:** User markers (pink/purple pins) change position slightly between refreshes even though users haven't moved.

**Root Cause:**
- GPS coordinates have natural variance (±10-50 meters)
- Real-time updates trigger too frequently without smoothing
- No position debouncing or threshold filtering
- Each update causes immediate re-render

**Example:**
- Screenshot 1: Marker at (lat: 28.xxx, lng: 77.yyy)
- Screenshot 2: Marker at (lat: 28.xxx+0.0001, lng: 77.yyy+0.0002)
- Visual jump: ~10-20 meters on map

## Solutions

### Fix 1: Ensure Bottom Buttons Are Visible

**Option A: Check Z-Index Conflicts**
```jsx
// In InteractiveMapEnhanced.jsx, ensure MapBottomSheet has proper z-index
<div style={{
  position: 'absolute',
  bottom: 0,
  left: 0,
  right: 0,
  zIndex: 1000, // Increase from 20 to 1000
  pointerEvents: 'auto', // Ensure clicks work
}}>
  <MapBottomSheet ... />
</div>
```

**Option B: Implement Create Event Handler**
```jsx
onCreateEvent={() => {
  // Navigate to event creation page
  navigate('/events/create', {
    state: { location: userLocation }
  });
}}
```

### Fix 2: Stabilize Marker Positions

**Solution: Position Smoothing & Debouncing**

Create a utility to smooth GPS coordinates:

```javascript
// client/src/utils/locationUtils.js

/**
 * Calculate distance between two coordinates in meters
 */
export function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

/**
 * Smooth position updates - only update if moved significantly
 * @param {Object} newPos - New position {lat, lng}
 * @param {Object} oldPos - Previous position {lat, lng}
 * @param {number} threshold - Minimum distance in meters to trigger update (default: 20m)
 * @returns {Object} - Position to use (either new or old)
 */
export function smoothPosition(newPos, oldPos, threshold = 20) {
  if (!oldPos) return newPos;
  
  const distance = getDistance(
    oldPos.lat, oldPos.lng,
    newPos.lat, newPos.lng
  );
  
  // Only update if moved more than threshold
  if (distance < threshold) {
    return oldPos; // Keep old position (ignore GPS jitter)
  }
  
  return newPos; // Significant movement, update position
}

/**
 * Exponential moving average for smooth transitions
 * @param {Object} newPos - New position {lat, lng}
 * @param {Object} oldPos - Previous position {lat, lng}
 * @param {number} alpha - Smoothing factor (0-1, default: 0.3)
 * @returns {Object} - Smoothed position
 */
export function exponentialSmooth(newPos, oldPos, alpha = 0.3) {
  if (!oldPos) return newPos;
  
  return {
    lat: oldPos.lat + alpha * (newPos.lat - oldPos.lat),
    lng: oldPos.lng + alpha * (newPos.lng - oldPos.lng)
  };
}
```

**Apply in useMapData hook:**

```javascript
// client/src/hooks/useMapData.js

import { smoothPosition } from '../utils/locationUtils';

// Store previous positions
const previousPositions = useRef(new Map());

// When processing markers
const processedMarkers = rawMarkers.map(marker => {
  const markerId = marker.userId || marker.id;
  const prevPos = previousPositions.current.get(markerId);
  
  // Smooth the position (only update if moved >20m)
  const smoothedPos = smoothPosition(
    { lat: marker.latitude, lng: marker.longitude },
    prevPos,
    20 // 20 meter threshold
  );
  
  // Store for next update
  previousPositions.current.set(markerId, smoothedPos);
  
  return {
    ...marker,
    position: smoothedPos
  };
});
```

### Fix 3: Reduce Update Frequency

**Debounce real-time location updates:**

```javascript
// In InteractiveMapEnhanced.jsx

const debouncedBroadcast = useCallback(
  debounce((location) => {
    broadcastLocation(location, false);
  }, 5000), // Only broadcast every 5 seconds
  []
);

// Use debounced version
useEffect(() => {
  if (userLocation && isSharing && !ghostMode) {
    debouncedBroadcast(userLocation);
  }
}, [userLocation, isSharing, ghostMode]);
```

## Implementation Priority

1. **High Priority:** Fix marker position stability (user experience issue)
2. **Medium Priority:** Ensure bottom buttons are visible
3. **Low Priority:** Implement Create Event handler

## Testing Checklist

After fixes:
- [ ] Markers stay in same position when user hasn't moved
- [ ] Markers update smoothly when user moves >20 meters
- [ ] Bottom action buttons are visible on both mobile and desktop
- [ ] Create Event button navigates to event creation
- [ ] No performance degradation from smoothing logic

## Notes

- GPS accuracy varies: ±5-50 meters depending on device/conditions
- 20-meter threshold is a good balance between stability and responsiveness
- Consider adding visual indicator when position is "locked" vs "updating"
- May want to make threshold configurable per user preference
