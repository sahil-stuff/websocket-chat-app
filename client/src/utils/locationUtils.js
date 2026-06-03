/**
 * Location Utilities
 * Helpers for GPS coordinate smoothing and distance calculations
 */

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - First latitude
 * @param {number} lng1 - First longitude
 * @param {number} lat2 - Second latitude
 * @param {number} lng2 - Second longitude
 * @returns {number} Distance in meters
 */
export function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371e3; // Earth radius in meters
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
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - First latitude
 * @param {number} lon1 - First longitude
 * @param {number} lat2 - Second latitude
 * @param {number} lon2 - Second longitude
 * @returns {number} Distance in meters
 */
export function getDistance(lat1, lon1, lat2, lon2) {
  return calculateDistance(lat1, lon1, lat2, lon2);
}

/**
 * Smooth position updates - only update if moved significantly
 * Prevents GPS jitter from causing markers to jump around
 * 
 * @param {Object} newPos - New position {lat, lng}
 * @param {Object} oldPos - Previous position {lat, lng}
 * @param {number} threshold - Minimum distance in meters to trigger update (default: 20m)
 * @returns {Object} - Position to use (either new or old)
 */
export function smoothPosition(newPos, oldPos, threshold = 20) {
  if (!oldPos || !newPos) return newPos;

  const distance = getDistance(oldPos.lat, oldPos.lng, newPos.lat, newPos.lng);

  // Only update if moved more than threshold
  if (distance < threshold) {
    return oldPos; // Keep old position (ignore GPS jitter)
  }

  return newPos; // Significant movement, update position
}

/**
 * Exponential moving average for smooth position transitions
 * Creates gradual movement instead of instant jumps
 * 
 * @param {Object} newPos - New position {lat, lng}
 * @param {Object} oldPos - Previous position {lat, lng}
 * @param {number} alpha - Smoothing factor (0-1, default: 0.3)
 * @returns {Object} - Smoothed position
 */
export function exponentialSmooth(newPos, oldPos, alpha = 0.3) {
  if (!oldPos || !newPos) return newPos;

  return {
    lat: oldPos.lat + alpha * (newPos.lat - oldPos.lat),
    lng: oldPos.lng + alpha * (newPos.lng - oldPos.lng),
  };
}

/**
 * Debounce function for limiting update frequency
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} - Debounced function
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Check if two positions are approximately equal
 * @param {Object} pos1 - First position {lat, lng}
 * @param {Object} pos2 - Second position {lat, lng}
 * @param {number} tolerance - Tolerance in meters (default: 10m)
 * @returns {boolean} - True if positions are within tolerance
 */
export function positionsEqual(pos1, pos2, tolerance = 10) {
  if (!pos1 || !pos2) return false;
  const distance = getDistance(pos1.lat, pos1.lng, pos2.lat, pos2.lng);
  return distance < tolerance;
}
