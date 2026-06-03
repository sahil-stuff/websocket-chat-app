import { useState, useEffect } from 'react';

/**
 * All 16 supported map layer types
 */
const ALL_LAYER_TYPES = [
  'dating', 'friends', 'groups',
  'events', 'activities', 'meetings',
  'businesses', 'marketplace', 'workspaces',
  'food', 'entertainment', 'culture',
  'transport', 'health', 'voice', 'userLocation'
];

/**
 * Original layer types from before the 16-service expansion.
 * Used for migration detection.
 */
const LEGACY_LAYER_TYPES = ['dating', 'events', 'businesses', 'friends', 'groups'];

/**
 * Custom hook to manage map layers
 * Persists layer preferences to localStorage
 * Supports all 16 service types with migration from old saved state
 */
function useMapLayers(initialLayers = ALL_LAYER_TYPES) {
  const [activeLayers, setActiveLayers] = useState(() => {
    const saved = localStorage.getItem('mapActiveLayers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Migration: if saved state is missing new layer types, add them
        // Check if any of the new (non-legacy) types are present in saved state
        const newTypes = initialLayers.filter(t => !LEGACY_LAYER_TYPES.includes(t));
        const hasNewTypes = newTypes.some(t => parsed.includes(t));
        if (!hasNewTypes && parsed.length > 0) {
          // Old saved state — merge new types as active
          return [...new Set([...parsed, ...newTypes])];
        }
        return parsed;
      } catch {
        // invalid JSON ignored
      }
    }
    return initialLayers;
  });

  // Save to localStorage when layers change
  useEffect(() => {
    localStorage.setItem('mapActiveLayers', JSON.stringify(activeLayers));
  }, [activeLayers]);

  const toggleLayer = (layerId) => {
    setActiveLayers(prev => {
      if (prev.includes(layerId)) {
        return prev.filter(id => id !== layerId);
      } else {
        return [...prev, layerId];
      }
    });
  };

  const isLayerActive = (layerId) => {
    return activeLayers.includes(layerId);
  };

  const setLayers = (layers) => {
    setActiveLayers(layers);
  };

  return {
    activeLayers,
    toggleLayer,
    isLayerActive,
    setLayers
  };
}

export default useMapLayers;
export { useMapLayers, ALL_LAYER_TYPES, LEGACY_LAYER_TYPES };
