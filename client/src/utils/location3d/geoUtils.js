/**
 * Geo utility functions
 */

/**
 * Convert lat/lng to 3D coordinates
 * @param {number} lng - Longitude
 * @param {number} lat - Latitude
 * @param {number} scale - Scale factor
 * @returns {object} {x, y, z}
 */
export const latLngTo3D = (lng, lat, scale = 1) => {
  const x = lng * scale;
  const z = -lat * scale; // Negative for correct orientation
  const y = 0;
  
  return { x, y, z };
};

/**
 * Convert 3D coordinates to lat/lng
 * @param {number} x
 * @param {number} z
 * @param {number} scale
 * @returns {object} {lng, lat}
 */
export const threeDToLatLng = (x, z, scale = 1) => {
  const lng = x / scale;
  const lat = -z / scale;
  
  return { lng, lat };
};

/**
 * Calculate distance between two points (Haversine formula)
 * @param {object} point1 - {lng, lat}
 * @param {object} point2 - {lng, lat}
 * @returns {number} Distance in kilometers
 */
export const calculateDistance = (point1, point2) => {
  const R = 6371; // Earth radius in km
  const dLat = toRad(point2.lat - point1.lat);
  const dLng = toRad(point2.lng - point1.lng);
  
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(point1.lat)) * Math.cos(toRad(point2.lat)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Convert degrees to radians
 */
const toRad = (degrees) => degrees * (Math.PI / 180);

/**
 * Convert radians to degrees
 */
export const toDeg = (radians) => radians * (180 / Math.PI);

/**
 * Calculate bounding box from center and radius
 * @param {number} lng - Center longitude
 * @param {number} lat - Center latitude
 * @param {number} radiusKm - Radius in kilometers
 * @returns {object} {minLng, minLat, maxLng, maxLat}
 */
export const getBoundsFromRadius = (lng, lat, radiusKm) => {
  const latDelta = radiusKm / 111; // 1 degree lat ≈ 111 km
  const lngDelta = radiusKm / (111 * Math.cos(toRad(lat)));
  
  return {
    minLng: lng - lngDelta,
    minLat: lat - latDelta,
    maxLng: lng + lngDelta,
    maxLat: lat + latDelta
  };
};

/**
 * Geohash encoding (simple implementation)
 * @param {number} lng
 * @param {number} lat
 * @param {number} precision
 * @returns {string} Geohash
 */
export const encodeGeohash = (lng, lat, precision = 8) => {
  const base32 = '0123456789bcdefghjkmnpqrstuvwxyz';
  let hash = '';
  let bits = 0;
  let bitsTotal = 0;
  let minLng = -180, maxLng = 180;
  let minLat = -90, maxLat = 90;

  while (hash.length < precision) {
    if (bitsTotal % 2 === 0) {
      const mid = (minLng + maxLng) / 2;
      if (lng > mid) {
        bits |= (1 << (4 - (bitsTotal % 5)));
        minLng = mid;
      } else {
        maxLng = mid;
      }
    } else {
      const mid = (minLat + maxLat) / 2;
      if (lat > mid) {
        bits |= (1 << (4 - (bitsTotal % 5)));
        minLat = mid;
      } else {
        maxLat = mid;
      }
    }

    bitsTotal++;

    if (bitsTotal % 5 === 0) {
      hash += base32[bits];
      bits = 0;
    }
  }

  return hash;
};

/**
 * Check if point is within bounds
 * @param {object} point - {lng, lat}
 * @param {object} bounds - {minLng, minLat, maxLng, maxLat}
 * @returns {boolean}
 */
export const isPointInBounds = (point, bounds) => {
  return (
    point.lng >= bounds.minLng &&
    point.lng <= bounds.maxLng &&
    point.lat >= bounds.minLat &&
    point.lat <= bounds.maxLat
  );
};
