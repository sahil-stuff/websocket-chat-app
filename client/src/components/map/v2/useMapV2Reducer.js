/**
 * useMapV2Reducer — Local UI state management for AdvancedMapV2
 *
 * Manages all transient UI state (selected marker, search, heatmap, route,
 * sharing, mobile detection, etc.) via useReducer. Marker data itself lives
 * in the existing hooks (useMapData, useMapLayers, etc.).
 *
 * @module components/map/v2/useMapV2Reducer
 */

import { useReducer } from 'react';

// ─── ACTION TYPES ────────────────────────────────────────────────────────────
export const ACTIONS = {
  SELECT_MARKER: 'SELECT_MARKER',
  DESELECT_MARKER: 'DESELECT_MARKER',
  HOVER_MARKER: 'HOVER_MARKER',
  SET_SEARCH: 'SET_SEARCH',
  TOGGLE_SEARCH_OPEN: 'TOGGLE_SEARCH_OPEN',
  TOGGLE_HEATMAP: 'TOGGLE_HEATMAP',
  ADD_WAYPOINT: 'ADD_WAYPOINT',
  REMOVE_WAYPOINT: 'REMOVE_WAYPOINT',
  REORDER_WAYPOINTS: 'REORDER_WAYPOINTS',
  SET_ROUTE: 'SET_ROUTE',
  SET_TRAVEL_MODE: 'SET_TRAVEL_MODE',
  TOGGLE_SHARING: 'TOGGLE_SHARING',
  SET_MOBILE: 'SET_MOBILE',
  TOGGLE_HIGH_CONTRAST: 'TOGGLE_HIGH_CONTRAST',
  OPEN_CREATE_EVENT: 'OPEN_CREATE_EVENT',
  CLOSE_CREATE_EVENT: 'CLOSE_CREATE_EVENT',
  TOGGLE_PRIVACY_PANEL: 'TOGGLE_PRIVACY_PANEL',
};

// ─── INITIAL STATE ───────────────────────────────────────────────────────────
export const initialState = {
  // Marker interaction
  selectedMarker: null,
  hoveredMarker: null,

  // Search
  searchQuery: '',
  searchOpen: false,

  // Features
  heatmapEnabled: (() => {
    try { return localStorage.getItem('mapHeatmapEnabled') === 'true'; } catch { return false; }
  })(),
  routeWaypoints: [], // Array of { lat, lng, name }
  travelMode: 'walking', // 'walking' | 'cycling' | 'driving'

  // UI
  detailPanelOpen: false,
  createEventModalOpen: false,
  isSharing: false,
  isMobile: false,
  highContrastMode: false,

  // Privacy
  privacyPanelOpen: false,
};

// ─── REDUCER ─────────────────────────────────────────────────────────────────
/**
 * Reducer function for AdvancedMapV2 local UI state.
 * @param {typeof initialState} state
 * @param {{ type: string, payload?: any }} action
 * @returns {typeof initialState}
 */
export function mapV2Reducer(state, action) {
  switch (action.type) {
    case ACTIONS.SELECT_MARKER:
      return {
        ...state,
        selectedMarker: action.payload,
        detailPanelOpen: true,
        hoveredMarker: null,
      };

    case ACTIONS.DESELECT_MARKER:
      return {
        ...state,
        selectedMarker: null,
        detailPanelOpen: false,
      };

    case ACTIONS.HOVER_MARKER:
      return {
        ...state,
        hoveredMarker: action.payload,
      };

    case ACTIONS.SET_SEARCH:
      return {
        ...state,
        searchQuery: action.payload,
        searchOpen: action.payload.length >= 2,
      };

    case ACTIONS.TOGGLE_SEARCH_OPEN:
      return {
        ...state,
        searchOpen: action.payload !== undefined ? action.payload : !state.searchOpen,
      };

    case ACTIONS.TOGGLE_HEATMAP: {
      const next = !state.heatmapEnabled;
      try { localStorage.setItem('mapHeatmapEnabled', String(next)); } catch { /* quota */ }
      return { ...state, heatmapEnabled: next };
    }

    case ACTIONS.ADD_WAYPOINT: {
      if (state.routeWaypoints.length >= 8) return state;
      return {
        ...state,
        routeWaypoints: [...state.routeWaypoints, action.payload],
      };
    }

    case ACTIONS.REMOVE_WAYPOINT: {
      const idx = action.payload;
      return {
        ...state,
        routeWaypoints: state.routeWaypoints.filter((_, i) => i !== idx),
      };
    }

    case ACTIONS.REORDER_WAYPOINTS: {
      const { fromIndex, toIndex } = action.payload;
      const waypoints = [...state.routeWaypoints];
      const [moved] = waypoints.splice(fromIndex, 1);
      waypoints.splice(toIndex, 0, moved);
      return {
        ...state,
        routeWaypoints: waypoints,
      };
    }

    case ACTIONS.SET_ROUTE:
      return {
        ...state,
        routeWaypoints: action.payload,
      };

    case ACTIONS.SET_TRAVEL_MODE:
      return {
        ...state,
        travelMode: action.payload,
      };

    case ACTIONS.TOGGLE_SHARING:
      return {
        ...state,
        isSharing: !state.isSharing,
      };

    case ACTIONS.SET_MOBILE:
      return {
        ...state,
        isMobile: action.payload,
      };

    case ACTIONS.TOGGLE_HIGH_CONTRAST:
      return {
        ...state,
        highContrastMode: !state.highContrastMode,
      };

    case ACTIONS.OPEN_CREATE_EVENT:
      return {
        ...state,
        createEventModalOpen: true,
      };

    case ACTIONS.CLOSE_CREATE_EVENT:
      return {
        ...state,
        createEventModalOpen: false,
      };

    case ACTIONS.TOGGLE_PRIVACY_PANEL:
      return {
        ...state,
        privacyPanelOpen: action.payload !== undefined ? action.payload : !state.privacyPanelOpen,
      };

    default:
      return state;
  }
}

// ─── HOOK ────────────────────────────────────────────────────────────────────
/**
 * Custom hook wrapping useReducer with the mapV2Reducer.
 * @returns {[typeof initialState, Function]} [state, dispatch]
 */
export function useMapV2Reducer() {
  return useReducer(mapV2Reducer, initialState);
}
