import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * Custom hook to manage map state with localStorage persistence
 * Manages center, zoom, distance radius, and ghost mode
 * 
 * @returns {Object} Map state and setters
 */
function useMapState() {
  // Default values
  const DEFAULT_CENTER = { lat: 40.7128, lng: -74.0060 }; // New York City
  const DEFAULT_ZOOM = 13;
  const DEFAULT_RADIUS = 10000; // 10km in meters
  const DEFAULT_GHOST_MODE = false;

  // Initialize state from localStorage or defaults
  const [mapCenter, setMapCenterState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.center || DEFAULT_CENTER;
      } catch (e) {
        console.error('Failed to parse saved map state:', e);
      }
    }
    return DEFAULT_CENTER;
  });

  const [mapZoom, setMapZoomState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.zoom || DEFAULT_ZOOM;
      } catch (e) {
        console.error('Failed to parse saved map state:', e);
      }
    }
    return DEFAULT_ZOOM;
  });

  const [distanceRadius, setDistanceRadiusState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.distanceRadius || DEFAULT_RADIUS;
      } catch (e) {
        console.error('Failed to parse saved map state:', e);
      }
    }
    return DEFAULT_RADIUS;
  });

  const [ghostMode, setGhostModeState] = useState(() => {
    const saved = localStorage.getItem('mapState');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.ghostMode !== undefined ? parsed.ghostMode : DEFAULT_GHOST_MODE;
      } catch (e) {
        console.error('Failed to parse saved map state:', e);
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
        center: mapCenter,
        zoom: mapZoom,
        distanceRadius,
        ghostMode,
        lastUpdated: new Date().toISOString()
      };
      localStorage.setItem('mapState', JSON.stringify(state));
    }, 2000);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [mapCenter, mapZoom, distanceRadius, ghostMode]);

  // Setters with validation — skip updates when value hasn't meaningfully changed
  const setMapCenter = useCallback((center) => {
    if (!center || typeof center.lat !== 'number' || typeof center.lng !== 'number') return;
    if (center.lat < -90 || center.lat > 90 || center.lng < -180 || center.lng > 180) return;
    setMapCenterState(prev => {
      if (Math.abs(prev.lat - center.lat) < 0.0001 && Math.abs(prev.lng - center.lng) < 0.0001) {
        return prev; // No meaningful change — return same reference
      }
      return center;
    });
  }, []);

  const setMapZoom = useCallback((zoom) => {
    if (typeof zoom !== 'number') return;
    const validZoom = Math.max(1, Math.min(18, zoom));
    setMapZoomState(prev => {
      if (Math.abs(prev - validZoom) < 0.01) return prev;
      return validZoom;
    });
  }, []);

  const setDistanceRadius = useCallback((radius) => {
    if (typeof radius !== 'number' || radius < 1000 || radius > 100000) {
      console.error('Invalid distance radius:', radius);
      return;
    }
    setDistanceRadiusState(radius);
  }, []);

  const setGhostMode = useCallback((enabled) => {
    if (typeof enabled !== 'boolean') {
      console.error('Invalid ghost mode value:', enabled);
      return;
    }
    setGhostModeState(enabled);
  }, []);

  // Reset to defaults
  const resetState = useCallback(() => {
    setMapCenterState(DEFAULT_CENTER);
    setMapZoomState(DEFAULT_ZOOM);
    setDistanceRadiusState(DEFAULT_RADIUS);
    setGhostModeState(DEFAULT_GHOST_MODE);
    localStorage.removeItem('mapState');
  }, []);

  return {
    mapCenter,
    mapZoom,
    distanceRadius,
    ghostMode,
    setMapCenter,
    setMapZoom,
    setDistanceRadius,
    setGhostMode,
    resetState
  };
}

export default useMapState;
export { useMapState }; // Named export for compatibility
