/**
 * Universal Map Utilities
 * DRY utility functions for coordinate conversion and map calculations
 */

import * as THREE from 'three';

/**
 * Convert latitude/longitude to Three.js Vector3 position
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {number} radius - Sphere radius (default: 5)
 * @returns {THREE.Vector3}
 */
export const latLngToVector3 = (lat, lng, radius = 5) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);

  return new THREE.Vector3(x, y, z);
};

/**
 * Convert Vector3 position back to lat/lng
 * @param {THREE.Vector3} vector
 * @param {number} radius
 * @returns {{lat: number, lng: number}}
 */
export const vector3ToLatLng = (vector, radius = 5) => {
  const lat = 90 - (Math.acos(vector.y / radius) * 180) / Math.PI;
  const lng = ((270 + (Math.atan2(vector.x, vector.z) * 180) / Math.PI) % 360) - 180;
  return { lat, lng };
};

/**
 * Calculate distance between two coordinates (Haversine formula)
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (lat1, lng1, lat2, lng2) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Format distance for display
 * @param {number} distanceKm - Distance in kilometers
 * @returns {string}
 */
export const formatDistance = (distanceKm) => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)}m`;
  }
  return `${distanceKm.toFixed(1)}km`;
};

/**
 * Apply location blur for privacy (1km radius)
 * @param {number} lat
 * @param {number} lng
 * @returns {{lat: number, lng: number}}
 */
export const blurLocation = (lat, lng) => {
  const blurRadius = 0.01; // ~1km
  const randomLat = lat + (Math.random() - 0.5) * blurRadius;
  const randomLng = lng + (Math.random() - 0.5) * blurRadius;
  return { lat: randomLat, lng: randomLng };
};

/**
 * Get color based on value (for compatibility scores, ratings, etc.)
 * @param {number} value - Value between 0-100
 * @returns {string} Hex color
 */
export const getColorByValue = (value) => {
  if (value >= 80) return '#10b981'; // green
  if (value >= 60) return '#f59e0b'; // yellow
  if (value >= 40) return '#f97316'; // orange
  return '#ef4444'; // red
};

/**
 * Create marker label sprite
 * @param {string} text
 * @param {string} color
 * @returns {THREE.Sprite}
 */
export const createLabelSprite = (text, color = '#ffffff') => {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  canvas.width = 256;
  canvas.height = 64;

  context.fillStyle = 'rgba(0, 0, 0, 0.7)';
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.font = 'Bold 24px Arial';
  context.fillStyle = color;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
  const sprite = new THREE.Sprite(spriteMaterial);
  sprite.scale.set(2, 0.5, 1);

  return sprite;
};

/**
 * Cluster nearby markers
 * @param {Array} markers - Array of marker objects with lat/lng
 * @param {number} clusterRadius - Clustering radius in km
 * @returns {Array} Clustered markers
 */
export const clusterMarkers = (markers, clusterRadius = 0.5) => {
  const clusters = [];
  const processed = new Set();

  markers.forEach((marker, index) => {
    if (processed.has(index)) return;

    const cluster = {
      ...marker,
      count: 1,
      items: [marker]
    };

    markers.forEach((other, otherIndex) => {
      if (index === otherIndex || processed.has(otherIndex)) return;

      const distance = calculateDistance(
        marker.latitude,
        marker.longitude,
        other.latitude,
        other.longitude
      );

      if (distance <= clusterRadius) {
        cluster.count++;
        cluster.items.push(other);
        processed.add(otherIndex);
      }
    });

    processed.add(index);
    clusters.push(cluster);
  });

  return clusters;
};

/**
 * Animate camera to position
 * @param {THREE.Camera} camera
 * @param {THREE.Vector3} targetPosition
 * @param {number} duration - Duration in ms
 */
export const animateCameraTo = (camera, targetPosition, duration = 1000) => {
  const startPosition = camera.position.clone();
  const startTime = Date.now();

  const animate = () => {
    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / duration, 1);

    // Ease in-out
    const eased = progress < 0.5
      ? 2 * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;

    camera.position.lerpVectors(startPosition, targetPosition, eased);

    if (progress < 1) {
      requestAnimationFrame(animate);
    }
  };

  animate();
};

/**
 * Get current user location using browser geolocation API
 * @returns {Promise<{lat: number, lng: number}>}
 */
export const getCurrentLocation = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      },
      (error) => {
        reject(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  });
};

/**
 * Geocode address to coordinates (placeholder - requires geocoding service)
 * @param {string} address
 * @returns {Promise<{lat: number, lng: number}>}
 */
export const geocodeAddress = async (address) => {
  // TODO: Implement with actual geocoding service (Mapbox, Google Maps, etc.)
  console.warn('geocodeAddress not yet implemented');
  throw new Error('Geocoding service not configured');
};
