import { useEffect, useRef } from 'react';

/**
 * MarkerCluster Component
 * Groups nearby markers into clusters for better performance and UX
 * 
 * Note: This uses a simple clustering algorithm. For production,
 * consider using @googlemaps/markerclusterer library
 */

export default function MarkerCluster({
  map,
  markers = [],
  onClusterClick,
  gridSize = 60,
  maxZoom = 15,
  minimumClusterSize = 2
}) {
  const clustersRef = useRef([]);
  const clusterMarkersRef = useRef([]);

  useEffect(() => {
    if (!map || !window.google || markers.length === 0) {
      return;
    }

    // Clear existing cluster markers
    clusterMarkersRef.current.forEach(marker => marker.setMap(null));
    clusterMarkersRef.current = [];

    const zoom = map.getZoom();

    // Don't cluster at high zoom levels
    if (zoom >= maxZoom) {
      // Show all individual markers
      return;
    }

    // Create clusters
    const clusters = createClusters(markers, gridSize, map);

    // Create cluster markers
    clusters.forEach(cluster => {
      if (cluster.markers.length < minimumClusterSize) {
        // Show individual markers
        return;
      }

      const clusterMarker = new window.google.maps.Marker({
        position: cluster.center,
        map: map,
        icon: createClusterIcon(cluster.markers.length),
        title: `${cluster.markers.length} locations`,
        zIndex: window.google.maps.Marker.MAX_ZINDEX + cluster.markers.length
      });

      // Add click listener
      clusterMarker.addListener('click', () => {
        if (onClusterClick) {
          onClusterClick(cluster);
        } else {
          // Default behavior: zoom in
          map.setCenter(cluster.center);
          map.setZoom(map.getZoom() + 2);
        }
      });

      clusterMarkersRef.current.push(clusterMarker);
    });

    return () => {
      clusterMarkersRef.current.forEach(marker => marker.setMap(null));
      clusterMarkersRef.current = [];
    };
  }, [map, markers, gridSize, maxZoom, minimumClusterSize, onClusterClick]);

  return null;
}

// Helper function to create clusters
function createClusters(markers, gridSize, map) {
  const clusters = [];
  const bounds = map.getBounds();
  
  if (!bounds) return clusters;

  const projection = map.getProjection();
  if (!projection) return clusters;

  // Convert markers to pixel coordinates
  const markersWithPixels = markers.map(marker => {
    const latLng = new window.google.maps.LatLng(marker.lat, marker.lng);
    const point = projection.fromLatLngToPoint(latLng);
    return {
      ...marker,
      pixel: point
    };
  });

  // Group markers into clusters
  markersWithPixels.forEach(marker => {
    let addedToCluster = false;

    for (const cluster of clusters) {
      const distance = getPixelDistance(marker.pixel, cluster.center);
      
      if (distance < gridSize) {
        cluster.markers.push(marker);
        // Recalculate cluster center
        cluster.center = calculateClusterCenter(cluster.markers, projection);
        addedToCluster = true;
        break;
      }
    }

    if (!addedToCluster) {
      clusters.push({
        center: new window.google.maps.LatLng(marker.lat, marker.lng),
        markers: [marker]
      });
    }
  });

  return clusters;
}

// Calculate distance between two pixel points
function getPixelDistance(point1, point2) {
  const dx = point1.x - point2.x;
  const dy = point1.y - point2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

// Calculate cluster center from markers
function calculateClusterCenter(markers, projection) {
  let totalLat = 0;
  let totalLng = 0;

  markers.forEach(marker => {
    totalLat += marker.lat;
    totalLng += marker.lng;
  });

  return new window.google.maps.LatLng(
    totalLat / markers.length,
    totalLng / markers.length
  );
}

// Create cluster icon
function createClusterIcon(count) {
  let size, color;

  if (count < 10) {
    size = 40;
    color = '#0d59f2';
  } else if (count < 100) {
    size = 50;
    color = '#8b5cf6';
  } else {
    size = 60;
    color = '#ec4899';
  }

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2 - 2}" fill="${color}" stroke="white" stroke-width="3" opacity="0.9"/>
      <text x="${size / 2}" y="${size / 2}" text-anchor="middle" dy=".3em" fill="white" font-family="Arial, sans-serif" font-size="${size / 3}" font-weight="bold">${count}</text>
    </svg>
  `;

  return {
    url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg),
    scaledSize: new window.google.maps.Size(size, size),
    anchor: new window.google.maps.Point(size / 2, size / 2)
  };
}

// Export helper functions for external use
export const ClusterUtils = {
  createClusters,
  createClusterIcon,
  getPixelDistance,
  calculateClusterCenter
};
