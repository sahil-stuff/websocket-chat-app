import { useState, useEffect, useCallback, useRef } from 'react';
import { computeAdaptiveRadius } from '../components/map/v2/computeAdaptiveRadius';

/**
 * Custom hook to manage map state with localStorage persistence
 * Manages viewport center, data center, zoom, distance radius, and ghost mode
 * 
 * Key Concept:
 * - viewportCenter: Where the user is looking (changes on pan/zoom)
 * - dataCenter: Where data is fetched from (user's actual location)
 * - These are independent to prevent refetching on every viewport change
 * 
 * @returns {Object} Map state and setters
 */
function useMapState() {
  // Default values
  const DEFAULT_CENTER = { lat: 40.7128, lng: -74.0060 }; // New York City
  const DEFAULT_ZOOM = 13;
  const DEFAULT_GHOST_MODE = false;

  // Initialize viewport center from localStorage or defaults
  const [viewportCenter, setViewportCenterState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.viewportCenter || parsed.center || DEFAULT_CENTER; // Backward compatible
      } catch {
        // invalid JSON ignored
      }
    }
    return DEFAULT_CENTER;
  });

  // Initialize data center from localStorage or defaults
  const [dataCenter, setDataCenterState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.dataCenter || parsed.center || DEFAULT_CENTER; // Backward compatible
      } catch {
        // invalid JSON ignored
      }
    }
    return DEFAULT_CENTER;
  });

  // Track cached bounds for data area
  const [cachedBounds, setCachedBounds] = useState(null);

  const [mapZoom, setMapZoomState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.zoom || DEFAULT_ZOOM;
      } catch {
        // invalid JSON ignored
      }
    }
    return DEFAULT_ZOOM;
  });

  const [distanceRadius, setDistanceRadiusState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const savedZoom = parsed.zoom || DEFAULT_ZOOM;
        return computeAdaptiveRadius(savedZoom);
      } catch {
        // invalid JSON ignored
      }
    }
    return computeAdaptiveRadius(DEFAULT_ZOOM);
  });

  const [ghostMode, setGhostModeState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.ghostMode !== undefined ? parsed.ghostMode : DEFAULT_GHOST_MODE;
      } catch {
        // invalid JSON ignored
      }
    }
    return DEFAULT_GHOST_MODE;
  });

  // Debounced localStorage persistence (save at most once per 2 seconds)
  const saveTimerRef = useRef(null);
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      const state = {
        viewportCenter,
        dataCenter,
        zoom: mapZoom,
        distanceRadius,
        ghostMode,
        lastUpdated: new Date().toISOString()
      };
      localStorage.setItem('mapState', JSON.stringify(state));
    }, 2000);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [viewportCenter, dataCenter, mapZoom, distanceRadius, ghostMode]);

  /**
   * Calculate bounds for a given center and radius
   * @param {Object} center - {lat, lng}
   * @param {Number} radius - Radius in meters
   * @returns {Object} Bounds {north, south, east, west}
   */
  const calculateBounds = useCallback((center, radius) => {
    if (!center || !radius) return null;
    
    const radiusInKm = radius / 1000;
    const latDelta = radiusInKm / 111; // 1 degree latitude ≈ 111km
    const lngDelta = radiusInKm / (111 * Math.cos(center.lat * Math.PI / 180));
    
    return {
      north: center.lat + latDelta,
      south: center.lat - latDelta,
      east: center.lng + lngDelta,
      west: center.lng - lngDelta
    };
  }, []);

  /**
   * Check if viewport is outside cached bounds
   * Uses a buffer zone to prevent excessive refetching on small pans
   * Only triggers when viewport is >50% outside the cached area
   * @returns {Boolean} True if viewport is significantly outside cached area
   */
  const isViewportOutsideBounds = useCallback(() => {
    if (!cachedBounds || !viewportCenter) return false;
    
    // Calculate buffer zone (50% of the radius)
    const buffer = distanceRadius * 0.5 / 111000; // Convert meters to degrees (approx)
    
    // Check if viewport is significantly outside bounds (with buffer)
    return (
      viewportCenter.lat > cachedBounds.north + buffer ||
      viewportCenter.lat < cachedBounds.south - buffer ||
      viewportCenter.lng > cachedBounds.east + buffer ||
      viewportCenter.lng < cachedBounds.west - buffer
    );
  }, [viewportCenter, cachedBounds, distanceRadius]);

  // Setters with validation
  const setViewportCenter = useCallback((center) => {
    if (!center || typeof center.lat !== 'number' || typeof center.lng !== 'number') return;
    if (center.lat < -90 || center.lat > 90 || center.lng < -180 || center.lng > 180) return;
    setViewportCenterState(prev => {
      if (Math.abs(prev.lat - center.lat) < 0.0001 && Math.abs(prev.lng - center.lng) < 0.0001) {
        return prev; // No meaningful change
      }
      return center;
    });
  }, []);

  const setDataCenter = useCallback((center) => {
    if (!center || typeof center.lat !== 'number' || typeof center.lng !== 'number') return;
    if (center.lat < -90 || center.lat > 90 || center.lng < -180 || center.lng > 180) return;
    setDataCenterState(prev => {
      if (Math.abs(prev.lat - center.lat) < 0.0001 && Math.abs(prev.lng - center.lng) < 0.0001) {
        return prev; // No meaningful change
      }
      // Recalculate bounds when data center changes
      const bounds = calculateBounds(center, distanceRadius);
      setCachedBounds(bounds);
      return center;
    });
  }, [calculateBounds, distanceRadius]);

  const setMapZoom = useCallback((zoom) => {
    if (typeof zoom !== 'number') return;
    const validZoom = Math.max(1, Math.min(18, zoom));
    setMapZoomState(prev => {
      if (Math.abs(prev - validZoom) < 0.01) return prev;
      setDistanceRadiusState(computeAdaptiveRadius(validZoom));
      return validZoom;
    });
  }, []);

  const setDistanceRadius = useCallback((radius) => {
    if (typeof radius !== 'number' || radius < 300 || radius > 50000) {
      return;
    }
    setDistanceRadiusState(radius);
  }, []);

  const setGhostMode = useCallback((enabled) => {
    if (typeof enabled !== 'boolean') {
      return;
    }
    setGhostModeState(enabled);
  }, []);

  // Reset to defaults
  const resetState = useCallback(() => {
    setViewportCenterState(DEFAULT_CENTER);
    setDataCenterState(DEFAULT_CENTER);
    setMapZoomState(DEFAULT_ZOOM);
    setDistanceRadiusState(computeAdaptiveRadius(DEFAULT_ZOOM));
    setGhostModeState(DEFAULT_GHOST_MODE);
    setCachedBounds(null);
    localStorage.removeItem('mapState');
  }, []);

  return {
    // Viewport state (where user is looking)
    viewportCenter,
    setViewportCenter,
    
    // Data state (where data is fetched from)
    dataCenter,
    setDataCenter,
    
    // Cached bounds
    cachedBounds,
    isViewportOutsideBounds,
    
    // Other state
    mapZoom,
    distanceRadius,
    ghostMode,
    setMapZoom,
    setDistanceRadius,
    setGhostMode,
    resetState,
    
    // Backward compatibility (deprecated)
    mapCenter: viewportCenter,
    setMapCenter: setViewportCenter
  };
}

export default useMapState;
export { useMapState }; // Named export for compatibility
