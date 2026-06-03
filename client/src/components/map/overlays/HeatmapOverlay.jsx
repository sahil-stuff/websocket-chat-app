import { useEffect, useRef } from 'react';
import { useMap } from 'react-leaflet';
import 'leaflet.heat';

/**
 * HeatmapOverlay - Displays density heatmap of markers
 * Uses Leaflet.heat plugin for visualization
 * 
 * Requirements: Requirement 12 (Heatmap Overlay)
 * - Uses Leaflet.heat plugin for heatmap
 * - Calculates density from marker positions
 * - Color gradient: blue (low) → yellow (medium) → red (high)
 * - Opacity: 0.6
 * - Radius: 25px, Blur: 15px
 * - Toggleable via layers control
 */
function HeatmapOverlay({ markers = [], isVisible = true, excludeUserLocation = true }) {
  const map = useMap();
  const heatLayerRef = useRef(null);

  useEffect(() => {
    if (!map || !window.L || !window.L.heatLayer) {
      console.warn('[HeatmapOverlay] Leaflet.heat not loaded');
      return;
    }

    // Prepare heatmap data points
    const heatData = markers
      .filter(marker => {
        // Exclude user's own location if specified
        if (excludeUserLocation && marker.type === 'user-location') {
          return false;
        }
        return marker.position && marker.position.lat && marker.position.lng;
      })
      .map(marker => {
        // [lat, lng, intensity]
        // Intensity can be based on marker type or other factors
        const intensity = getMarkerIntensity(marker);
        return [marker.position.lat, marker.position.lng, intensity];
      });

    // Remove existing heat layer
    if (heatLayerRef.current) {
      map.removeLayer(heatLayerRef.current);
      heatLayerRef.current = null;
    }

    // Create new heat layer if visible and has data
    if (isVisible && heatData.length > 0) {
      heatLayerRef.current = window.L.heatLayer(heatData, {
        radius: 25,
        blur: 15,
        maxZoom: 18,
        max: 1.0,
        minOpacity: 0.3,
        gradient: {
          0.0: 'blue',    // Low density
          0.5: 'yellow',  // Medium density
          1.0: 'red'      // High density
        }
      }).addTo(map);

      // Set opacity
      heatLayerRef.current.setOptions({ opacity: 0.6 });
    }

    // Cleanup on unmount or when dependencies change
    return () => {
      if (heatLayerRef.current) {
        map.removeLayer(heatLayerRef.current);
        heatLayerRef.current = null;
      }
    };
  }, [map, markers, isVisible, excludeUserLocation]);

  // Get marker intensity for heatmap
  const getMarkerIntensity = (marker) => {
    // Different marker types can have different intensities
    const intensityMap = {
      dating: 0.8,
      event: 1.0,    // Events are "hot" spots
      business: 0.7,
      friend: 0.6,
      user: 0.6,
      group: 0.9,
      voice: 1.0     // Voice channels are active spots
    };
    return intensityMap[marker.type] || 0.5;
  };

  // This component doesn't render anything directly
  return null;
}

export default HeatmapOverlay;
