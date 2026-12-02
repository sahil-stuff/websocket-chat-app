/**
 * P4.01 — Bounded Alive Map Overlay State Hook
 */

import { useState, useCallback } from 'react';
import { createMapActionAdapter } from '../utils/mapActionAdapter';

export function useAliveMapState({
  initialLayers = { people: true, dating: false, events: true, deals: true, hotspots: false },
  actionHandlers,
} = {}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeLayers, setActiveLayers] = useState(initialLayers);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [sheetState, setSheetState] = useState('collapsed');

  const toggleLayer = useCallback((layerId) => {
    setActiveLayers((prev) => ({ ...prev, [layerId]: !prev[layerId] }));
  }, []);

  const actionAdapter = createMapActionAdapter(actionHandlers);

  return {
    searchQuery,
    setSearchQuery,
    activeLayers,
    toggleLayer,
    selectedEntity,
    setSelectedEntity,
    sheetState,
    setSheetState,
    actionAdapter,
  };
}

