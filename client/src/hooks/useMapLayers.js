import { useState, useEffect, useMemo } from 'react';

/**
 * Custom hook to manage map layers
 * Persists layer preferences to localStorage
 */
function useMapLayers(initialLayers = ['dating', 'events']) {
  const [activeLayers, setActiveLayers] = useState(() => {
    // Load from localStorage
    const saved = localStorage.getItem('mapActiveLayers');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved layers:', e);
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
export { useMapLayers }; // Named export for compatibility
