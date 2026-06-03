/**
 * Distance and Travel Time Utilities
 * Provides Haversine distance calculation and travel time estimates
 */

/**
 * Calculate distance between two points using Haversine formula
 * @param {number} lat1 - Latitude of point 1
 * @param {number} lng1 - Longitude of point 1
 * @param {number} lat2 - Latitude of point 2
 * @param {number} lng2 - Longitude of point 2
 * @returns {number} Distance in meters
 */
export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Format distance for display
 * @param {number} meters - Distance in meters
 * @returns {string} Formatted distance (e.g., "1.2 km" or "350 m")
 */
export function formatDistance(meters) {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Calculate travel time estimates for different modes
 * @param {number} distanceMeters - Distance in meters
 * @returns {Object} Travel times for walking, driving, and cycling
 */
export function calculateTravelTimes(distanceMeters) {
  // Average speeds (km/h)
  const WALKING_SPEED = 5; // 5 km/h
  const CYCLING_SPEED = 15; // 15 km/h
  const DRIVING_SPEED = 40; // 40 km/h (city average)

  const distanceKm = distanceMeters / 1000;

  const walkingMinutes = Math.round((distanceKm / WALKING_SPEED) * 60);
  const cyclingMinutes = Math.round((distanceKm / CYCLING_SPEED) * 60);
  const drivingMinutes = Math.round((distanceKm / DRIVING_SPEED) * 60);

  return {
    walking: formatTravelTime(walkingMinutes),
    cycling: formatTravelTime(cyclingMinutes),
    driving: formatTravelTime(drivingMinutes),
    walkingMinutes,
    cyclingMinutes,
    drivingMinutes
  };
}

/**
 * Format travel time for display
 * @param {number} minutes - Time in minutes
 * @returns {string} Formatted time (e.g., "5 min" or "1h 15min")
 */
export function formatTravelTime(minutes) {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${mins}min`;
}

/**
 * Get travel mode icon
 * @param {string} mode - Travel mode (walking, cycling, driving)
 * @returns {string} Icon emoji
 */
export function getTravelModeIcon(mode) {
  const icons = {
    walking: '🚶',
    cycling: '🚴',
    driving: '🚗'
  };
  return icons[mode] || '📍';
}

/**
 * Calculate distance between two point objects using Haversine formula
 * @param {{lat: number, lng: number}} a - Point A
 * @param {{lat: number, lng: number}} b - Point B
 * @returns {number|null} Distance in kilometers, or null if invalid
 */
export function haversineDistance(a, b) {
  if (!a || !b || a.lat == null || a.lng == null || b.lat == null || b.lng == null) return null;
  return calculateDistance(a.lat, a.lng, b.lat, b.lng) / 1000;
}
