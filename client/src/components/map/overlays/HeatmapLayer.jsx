import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';

/**
 * HeatmapLayer - Density visualization overlay using leaflet.heat
 * Shows marker concentration as a heat gradient overlay on the map.
 *
 * Features:
 * - Uses leaflet.heat npm package for Leaflet heat overlay
 * - Takes visible marker coordinates as data points
 * - Gradient: blue (low) → cyan → yellow/amber (medium) → orange → red (high density)
 * - Updates dynamically when layers toggle or viewport changes
 * - Coexists with marker clusters (renders on separate canvas layer)
 *
 * @param {Object[]} markers - Array of marker objects with position.lat and position.lng
 * @param {boolean} enabled - Whether the heatmap layer is visible
 * @param {Object} options - Optional overrides for leaflet.heat configuration
 *
 * Requirements: 9.1, 9.2, 9.3, 9.4, 9.5
 */
export default function HeatmapLayer({ markers = [], enabled = true, options = {} }) {
  const map = useMap();
  const heatLayerRef = useRef(null);

  useEffect(() => {
    if (!map) return;

    if (!enabled) {
      // Remove layer if disabled
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
      return;
    }

    // Convert markers to heat points [lat, lng, intensity]
    const points = markers
      .filter(m => m.position && m.position.lat != null && m.position.lng != null)
      .map(m => [m.position.lat, m.position.lng, getIntensity(m)]);

    if (heatLayerRef.current) {
      // Update existing layer data points
      heatLayerRef.current.setLatLngs(points);
    } else {
      // Create new heat layer with configured gradient
      heatLayerRef.current = L.heatLayer(points, {
        radius: 25,
        blur: 15,
        maxZoom: 17,
        max: 1.0,
        minOpacity: 0.3,
        gradient: {
          0.0: '#3b82f6',  // blue (low density)
          0.3: '#22d3ee',  // cyan
          0.5: '#f59e0b',  // yellow/amber (medium density)
          0.7: '#f97316',  // orange
          1.0: '#ef4444'   // red (high density)
        },
        ...options
      });
      heatLayerRef.current.addTo(map);
    }

    // Cleanup on unmount or when dependencies change
    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
    };
  }, [map, markers, enabled, options]);

  // This component renders via Leaflet canvas, not React DOM
  return null;
}

/**
 * Get intensity value for a marker based on its type.
 * Higher intensity for more "active" service types.
 * @param {Object} marker - Marker object with type field
 * @returns {number} Intensity between 0 and 1
 */
function getIntensity(marker) {
  const intensityMap = {
    dating: 0.7,
    events: 1.0,
    activities: 0.9,
    meetings: 0.8,
    voice: 0.9,
    businesses: 0.6,
    marketplace: 0.6,
    workspaces: 0.5,
    food: 0.7,
    entertainment: 0.8,
    culture: 0.7,
    transport: 0.4,
    health: 0.5,
    friends: 0.6,
    groups: 0.8,
    userLocation: 0.3
  };
  return intensityMap[marker.type] || 0.5;
}
