import { useEffect, useRef } from 'react';
import toast from 'react-hot-toast';

export default function HeatMap({
  map,
  data = [],
  options = {},
  visible = true
}) {
  const heatmapRef = useRef(null);

  useEffect(() => {
    if (!map || !window.google || !window.google.maps.visualization) {
      return;
    }

    // Convert data to LatLng objects with weights
    const heatmapData = data.map(point => {
      if (point.weight !== undefined) {
        return {
          location: new window.google.maps.LatLng(point.lat, point.lng),
          weight: point.weight
        };
      }
      return new window.google.maps.LatLng(point.lat, point.lng);
    });

    // Default heatmap options
    const defaultOptions = {
      radius: 20,
      opacity: 0.6,
      gradient: [
        'rgba(0, 255, 255, 0)',
        'rgba(0, 255, 255, 1)',
        'rgba(0, 191, 255, 1)',
        'rgba(0, 127, 255, 1)',
        'rgba(0, 63, 255, 1)',
        'rgba(0, 0, 255, 1)',
        'rgba(0, 0, 223, 1)',
        'rgba(0, 0, 191, 1)',
        'rgba(0, 0, 159, 1)',
        'rgba(0, 0, 127, 1)',
        'rgba(63, 0, 91, 1)',
        'rgba(127, 0, 63, 1)',
        'rgba(191, 0, 31, 1)',
        'rgba(255, 0, 0, 1)'
      ],
      ...options
    };

    // Create or update heatmap
    if (!heatmapRef.current) {
      heatmapRef.current = new window.google.maps.visualization.HeatmapLayer({
        data: heatmapData,
        map: visible ? map : null,
        ...defaultOptions
      });
    } else {
      heatmapRef.current.setData(heatmapData);
      heatmapRef.current.setMap(visible ? map : null);
      heatmapRef.current.setOptions(defaultOptions);
    }

    return () => {
      if (heatmapRef.current) {
        heatmapRef.current.setMap(null);
      }
    };
  }, [map, data, options, visible]);

  return null; // This component doesn't render anything
}

// Preset gradients
export const HeatMapGradients = {
  default: [
    'rgba(0, 255, 255, 0)',
    'rgba(0, 255, 255, 1)',
    'rgba(0, 191, 255, 1)',
    'rgba(0, 127, 255, 1)',
    'rgba(0, 63, 255, 1)',
    'rgba(0, 0, 255, 1)',
    'rgba(0, 0, 223, 1)',
    'rgba(0, 0, 191, 1)',
    'rgba(0, 0, 159, 1)',
    'rgba(0, 0, 127, 1)',
    'rgba(63, 0, 91, 1)',
    'rgba(127, 0, 63, 1)',
    'rgba(191, 0, 31, 1)',
    'rgba(255, 0, 0, 1)'
  ],
  fire: [
    'rgba(255, 255, 0, 0)',
    'rgba(255, 255, 0, 1)',
    'rgba(255, 200, 0, 1)',
    'rgba(255, 150, 0, 1)',
    'rgba(255, 100, 0, 1)',
    'rgba(255, 50, 0, 1)',
    'rgba(255, 0, 0, 1)'
  ],
  ocean: [
    'rgba(0, 255, 255, 0)',
    'rgba(0, 200, 255, 1)',
    'rgba(0, 150, 255, 1)',
    'rgba(0, 100, 255, 1)',
    'rgba(0, 50, 255, 1)',
    'rgba(0, 0, 255, 1)'
  ],
  forest: [
    'rgba(0, 255, 0, 0)',
    'rgba(50, 255, 50, 1)',
    'rgba(0, 200, 0, 1)',
    'rgba(0, 150, 0, 1)',
    'rgba(0, 100, 0, 1)',
    'rgba(0, 50, 0, 1)'
  ]
};
