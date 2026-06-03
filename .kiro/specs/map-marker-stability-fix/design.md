# Map Marker Stability Fix - Design Document

## Design Overview

This design separates viewport state from data fetching logic, ensuring markers stay at absolute geographic positions while allowing the viewport to move freely.

### Core Principle

**Viewport ≠ Data Source**

- Viewport center: Where the user is looking (can change freely)
- Data center: Where data is fetched from (user's actual location)
- These should be independent!

## Architecture Changes

### 1. State Separation

#### Current (Broken) Architecture
```
User pans map
  ↓
mapCenter updates
  ↓
useMapData refetches (center in deps)
  ↓
New data with reset smoothing
  ↓
Markers jump
```

#### New (Fixed) Architecture
```
User pans map
  ↓
viewportCenter updates (visual only)
  ↓
useMapData ignores viewport changes
  ↓
Markers stay stable
  ↓
Only refetch on:
  - User location change (>100m)
  - Cache expiry (60s)
  - Explicit refresh
  - Viewport moves outside cached bounds
```

### 2. Component Changes

#### A. InteractiveMapEnhanced.jsx

**Current State Structure**:
```javascript
const {
  mapCenter,      // Used for both viewport AND data fetching
  mapZoom,
  setMapCenter,
  setMapZoom
} = useMapState();
```

**New State Structure**:
```javascript
const {
  viewportCenter,     // Where user is looking (changes on pan)
  dataCenter,         // Where data is fetched from (user's actual location)
  mapZoom,
  setViewportCenter,  // Updates on pan
  setDataCenter,      // Updates only on real location change
  setMapZoom
} = useMapState();
```

**Changes Required**:
1. Rename `mapCenter` to `viewportCenter` for clarity
2. Add `dataCenter` for data fetching
3. Update `handleMapMove` to only update `viewportCenter`
4. Add `handleUserLocationChange` to update `dataCenter`

#### B. useMapData.js Hook

**Current Dependencies**:
```javascript
}, [center?.lat, center?.lng, radius, layers.join(','), JSON.stringify(filters)]);
```

**New Dependencies**:
```javascript
}, [dataCenter?.lat, dataCenter?.lng, radius, layers.join(','), JSON.stringify(filters)]);
```

**Key Changes**:
1. Accept `dataCenter` instead of `center` as parameter
2. Remove `center` from dependency array
3. Add viewport bounds checking
4. Add smart refetch logic

**New Refetch Logic**:
```javascript
const shouldRefetch = (
  !cached ||                                    // No cache
  Date.now() - cached.timestamp > 60000 ||     // Cache expired
  userLocationChanged > 100 ||                  // User moved >100m
  viewportOutsideCachedBounds()                 // Viewport moved too far
);
```

#### C. useMapState.js Hook

**New State Management**:
```javascript
const [viewportCenter, setViewportCenter] = useState(initialCenter);
const [dataCenter, setDataCenter] = useState(initialCenter);
const [cachedBounds, setCachedBounds] = useState(null);
```

**Bounds Calculation**:
```javascript
// Calculate bounds for cached data area
const calculateBounds = (center, radius) => {
  return {
    north: center.lat + (radius / 111), // 1 degree ≈ 111km
    south: center.lat - (radius / 111),
    east: center.lng + (radius / (111 * Math.cos(center.lat * Math.PI / 180))),
    west: center.lng - (radius / (111 * Math.cos(center.lat * Math.PI / 180)))
  };
};
```

### 3. Data Fetching Strategy

#### Fetch Once, Cache Large Area

**Current**: Fetch 10km radius on every pan  
**New**: Fetch 20km radius once, cache for 60s

```javascript
// Initial fetch with large radius
const INITIAL_RADIUS = 20000; // 20km
const REFETCH_THRESHOLD = 15000; // 15km (75% of radius)

// Only refetch if viewport moves >15km from data center
if (distanceFromDataCenter > REFETCH_THRESHOLD) {
  refetch();
}
```

#### Smart Cache Invalidation

```javascript
const shouldInvalidateCache = (
  cacheAge > 60000 ||                    // 60s TTL
  userMovedDistance > 100 ||             // User moved >100m
  viewportDistance > REFETCH_THRESHOLD   // Viewport too far
);
```

### 4. Position Smoothing Preservation

**Current Problem**: `previousPositionsRef` gets cleared on refetch

**Solution**: Persist position history across refetches

```javascript
// In useMapData.js
const previousPositionsRef = useRef(new Map()); // Persists across renders

// Only clear on explicit refresh or significant location change
const clearPositionHistory = () => {
  if (userMovedDistance > 1000) { // Only clear if user moved >1km
    previousPositionsRef.current.clear();
  }
};
```

### 5. Real-Time Updates Integration

**Preserve Existing Behavior**:
```javascript
// Real-time location updates should still work
const handleLocationUpdate = useCallback((userId, location) => {
  setMarkers(prevMarkers => {
    // Update specific user's position
    // This should NOT trigger refetch
    // Position smoothing should still apply
  });
}, []);
```

**Key Point**: Real-time updates modify local state, don't trigger refetch

## Implementation Details

### Phase 1: State Separation

**File**: `client/src/hooks/useMapState.js`

```javascript
function useMapState(initialCenter = null) {
  const [viewportCenter, setViewportCenter] = useState(initialCenter || DEFAULT_CENTER);
  const [dataCenter, setDataCenter] = useState(initialCenter || DEFAULT_CENTER);
  const [mapZoom, setMapZoom] = useState(13);
  const [distanceRadius, setDistanceRadius] = useState(20000); // 20km
  const [ghostMode, setGhostMode] = useState(false);
  const [cachedBounds, setCachedBounds] = useState(null);

  // Calculate if viewport is outside cached bounds
  const isViewportOutsideBounds = useCallback(() => {
    if (!cachedBounds || !viewportCenter) return false;
    
    return (
      viewportCenter.lat > cachedBounds.north ||
      viewportCenter.lat < cachedBounds.south ||
      viewportCenter.lng > cachedBounds.east ||
      viewportCenter.lng < cachedBounds.west
    );
  }, [viewportCenter, cachedBounds]);

  // Update data center and recalculate bounds
  const updateDataCenter = useCallback((newCenter) => {
    setDataCenter(newCenter);
    
    const bounds = calculateBounds(newCenter, distanceRadius);
    setCachedBounds(bounds);
  }, [distanceRadius]);

  return {
    viewportCenter,
    dataCenter,
    mapZoom,
    distanceRadius,
    ghostMode,
    cachedBounds,
    setViewportCenter,
    setDataCenter: updateDataCenter,
    setMapZoom,
    setDistanceRadius,
    setGhostMode,
    isViewportOutsideBounds
  };
}
```

### Phase 2: Update useMapData Hook

**File**: `client/src/hooks/useMapData.js`

```javascript
function useMapData(
  dataCenter,           // User's actual location (for fetching)
  viewportCenter,       // Where user is looking (for bounds check)
  radius = 20000,       // Larger radius (20km)
  layers = ['dating', 'events', 'businesses'],
  filters = {}
) {
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const cacheRef = useRef(new Map());
  const abortControllerRef = useRef(null);
  const previousPositionsRef = useRef(new Map()); // Persists!
  const lastFetchCenterRef = useRef(null);

  const fetchData = useCallback(async (forceRefresh = false) => {
    if (!dataCenter || !dataCenter.lat || !dataCenter.lng) {
      return;
    }

    // Create cache key based on DATA center (not viewport)
    const cacheKey = `${dataCenter.lat.toFixed(4)},${dataCenter.lng.toFixed(4)},${radius},${layers.join(',')}`;
    
    // Check cache
    const cached = cacheRef.current.get(cacheKey);
    const cacheAge = cached ? Date.now() - cached.timestamp : Infinity;
    
    // Calculate distance from last fetch center
    const distanceFromLastFetch = lastFetchCenterRef.current
      ? calculateDistance(
          lastFetchCenterRef.current.lat,
          lastFetchCenterRef.current.lng,
          dataCenter.lat,
          dataCenter.lng
        )
      : Infinity;

    // Smart refetch logic
    const shouldRefetch = (
      forceRefresh ||
      !cached ||
      cacheAge > 60000 ||                    // Cache expired (60s)
      distanceFromLastFetch > 100            // User moved >100m
    );

    if (!shouldRefetch) {
      console.log('[useMapData] Using cached data, no refetch needed');
      setMarkers(cached.data);
      setLoading(false);
      return;
    }

    // Only clear position history if user moved significantly
    if (distanceFromLastFetch > 1000) {
      console.log('[useMapData] User moved >1km, clearing position history');
      previousPositionsRef.current.clear();
    }

    // Fetch data (rest of existing logic)
    // ... existing fetch code ...

    // Update last fetch center
    lastFetchCenterRef.current = { ...dataCenter };
  }, [dataCenter?.lat, dataCenter?.lng, radius, layers.join(','), JSON.stringify(filters)]);

  // Only fetch on mount or when dataCenter changes significantly
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    markers,
    loading,
    error,
    refetch: () => fetchData(true)
  };
}
```

### Phase 3: Update InteractiveMapEnhanced

**File**: `client/src/components/map/InteractiveMapEnhanced.jsx`

```javascript
function InteractiveMapEnhanced({ ... }) {
  // Use new state structure
  const {
    viewportCenter,
    dataCenter,
    mapZoom,
    setViewportCenter,
    setDataCenter,
    setMapZoom,
    isViewportOutsideBounds
  } = useMapState();

  const [userLocation, setUserLocation] = useState(null);

  // Fetch map data using DATA center (not viewport)
  const { markers: fetchedMarkers, loading, error, refetch } = useMapData(
    dataCenter,           // Data fetched from user's location
    viewportCenter,       // For bounds checking
    20000,                // 20km radius
    activeLayers
  );

  // Handle map movement - only update VIEWPORT
  const handleMapMove = useCallback((data) => {
    if (moveTimerRef.current) clearTimeout(moveTimerRef.current);
    moveTimerRef.current = setTimeout(() => {
      setViewportCenter(data.center);  // Only viewport changes
      setMapZoom(data.zoom);
      
      // Check if viewport moved too far from cached area
      if (isViewportOutsideBounds()) {
        console.log('[Map] Viewport outside cached bounds, refetching...');
        refetch();
      }
    }, 300);
  }, [setViewportCenter, setMapZoom, isViewportOutsideBounds, refetch]);

  // Handle user location change - update DATA center
  const handleUserLocationChange = useCallback((newLocation) => {
    setUserLocation(newLocation);
    
    // Calculate distance from current data center
    const distance = dataCenter
      ? calculateDistance(
          dataCenter.lat,
          dataCenter.lng,
          newLocation.lat,
          newLocation.lng
        )
      : Infinity;

    // Only update data center if user moved >100m
    if (distance > 100) {
      console.log('[Map] User moved >100m, updating data center');
      setDataCenter(newLocation);
    }
  }, [dataCenter, setDataCenter]);

  // Get user's location
  useEffect(() => {
    if (initialCenter || !navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        handleUserLocationChange(location);
        setViewportCenter(location); // Initial viewport = user location
      },
      (error) => {
        console.error('Geolocation error:', error);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  // Watch for user location changes
  useEffect(() => {
    if (!navigator.geolocation) return;

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        handleUserLocationChange(location);
      },
      (error) => {
        console.error('Geolocation watch error:', error);
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [handleUserLocationChange]);

  // Render with viewport center
  return (
    <MapView
      center={viewportCenter}  // Viewport can move freely
      zoom={mapZoom}
      onMove={handleMapMove}
      onLoad={handleMapLoad}
    >
      {/* Markers use absolute coordinates */}
      {/* They don't care about viewport center */}
    </MapView>
  );
}
```

## Distance Calculation Utility

**File**: `client/src/utils/locationUtils.js`

```javascript
/**
 * Calculate distance between two coordinates (Haversine formula)
 * @returns {number} Distance in meters
 */
export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}
```

## Testing Strategy

### Unit Tests

```javascript
describe('useMapData', () => {
  it('should not refetch when viewport changes', () => {
    const { result } = renderHook(() => useMapData(
      { lat: 10, lng: 20 },  // dataCenter
      { lat: 10.1, lng: 20.1 }, // viewportCenter
      20000,
      ['dating']
    ));
    
    // Change viewport
    rerender({ viewportCenter: { lat: 10.2, lng: 20.2 } });
    
    // Should not trigger refetch
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('should refetch when data center changes >100m', () => {
    const { result, rerender } = renderHook(() => useMapData(
      { lat: 10, lng: 20 },
      { lat: 10, lng: 20 },
      20000,
      ['dating']
    ));
    
    // Move data center >100m
    rerender({ dataCenter: { lat: 10.001, lng: 20.001 } });
    
    // Should trigger refetch
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
```

### Integration Tests

```javascript
describe('Map Marker Stability', () => {
  it('markers should not jump when panning', async () => {
    render(<InteractiveMapEnhanced />);
    
    // Get initial marker position
    const marker = screen.getByTestId('marker-user-123');
    const initialPos = marker.getBoundingClientRect();
    
    // Pan map
    const map = screen.getByTestId('map-container');
    fireEvent.mouseDown(map, { clientX: 100, clientY: 100 });
    fireEvent.mouseMove(map, { clientX: 200, clientY: 200 });
    fireEvent.mouseUp(map);
    
    await waitFor(() => {
      const newPos = marker.getBoundingClientRect();
      
      // Marker should have moved by exactly 100px (the pan distance)
      // Not jumped to a different position
      expect(newPos.left - initialPos.left).toBeCloseTo(100, 1);
      expect(newPos.top - initialPos.top).toBeCloseTo(100, 1);
    });
  });
});
```

### Manual Testing Checklist

- [ ] Pan map in all directions - markers stay stable
- [ ] Zoom in/out - markers stay at same geographic positions
- [ ] Return viewport to original position - markers in exact same spots
- [ ] Walk around with phone - markers update smoothly
- [ ] Real-time updates still work
- [ ] Cache expires after 60s
- [ ] Refetch when viewport moves >15km from data center
- [ ] Position smoothing still filters GPS jitter

## Performance Improvements

### Before Fix
- API calls: ~10-20 per minute (every pan)
- Network usage: High
- Battery drain: High
- User experience: Janky

### After Fix
- API calls: ~1 per minute (only on cache expiry or significant movement)
- Network usage: 90% reduction
- Battery drain: Significantly reduced
- User experience: Smooth and stable

## Rollback Plan

If issues arise:

1. **Quick Rollback**: Revert to single `mapCenter` state
2. **Partial Rollback**: Keep state separation but increase refetch frequency
3. **Feature Flag**: Add `ENABLE_STABLE_MARKERS` flag for gradual rollout

## Success Metrics

- [ ] Zero marker jumps during normal panning
- [ ] API calls reduced by >90%
- [ ] Real-time updates still work within 2s
- [ ] No user complaints about marker stability
- [ ] Positive user feedback on map smoothness

## Notes

This design maintains backward compatibility while fixing the core issue. All existing marker components work without changes. The fix is isolated to state management and data fetching logic.
