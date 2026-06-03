import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

function HeatmapOverlay({ markers, enabled }) {
  const map = useMap();

  useEffect(() => {
    if (!enabled || !markers || markers.length === 0 || !map) return;
    if (!window.L?.heatLayer) return;

    const points = markers.map((m) => [m.lat, m.lng, m.intensity || 0.5]);
    const heat = window.L.heatLayer(points, {
      radius: 25,
      blur: 15,
      maxZoom: 17,
      gradient: {
        0.2: '#7c3aed',
        0.4: '#a78bfa',
        0.6: '#f59e0b',
        0.8: '#ef4444',
        1.0: '#dc2626',
      },
    }).addTo(map);

    return () => {
      map.removeLayer(heat);
    };
  }, [map, markers, enabled]);

  return null;
}

export default HeatmapOverlay;
