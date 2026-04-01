/**
 * Geospatial utility functions
 */

/**
 * Calculate distance between two points (Haversine formula)
 * @param {Array} point1 - [lng, lat]
 * @param {Array} point2 - [lng, lat]
 * @returns {number} Distance in kilometers
 */
const calculateDistance = (point1, point2) => {
  const R = 6371; // Earth radius in km
  const [lng1, lat1] = point1;
  const [lng2, lat2] = point2;

  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Convert degrees to radians
 */
const toRad = (degrees) => degrees * (Math.PI / 180);

/**
 * Validate coordinates
 * @param {number} lng - Longitude
 * @param {number} lat - Latitude
 * @returns {boolean}
 */
const validateCoordinates = (lng, lat) => {
  return (
    typeof lng === 'number' &&
    typeof lat === 'number' &&
    lng >= -180 &&
    lng <= 180 &&
    lat >= -90 &&
    lat <= 90
  );
};

/**
 * Create GeoJSON Point
 * @param {number} lng
 * @param {number} lat
 * @returns {object} GeoJSON Point
 */
const createGeoJSONPoint = (lng, lat) => {
  if (!validateCoordinates(lng, lat)) {
    throw new Error('Invalid coordinates');
  }

  return {
    type: 'Point',
    coordinates: [lng, lat]
  };
};

/**
 * Calculate bounding box from center and radius
 * @param {number} lng - Center longitude
 * @param {number} lat - Center latitude
 * @param {number} radiusKm - Radius in kilometers
 * @returns {object} {minLng, minLat, maxLng, maxLat}
 */
const getBoundsFromRadius = (lng, lat, radiusKm) => {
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
 * Simple geohash encoding
 * @param {number} lng
 * @param {number} lat
 * @param {number} precision
 * @returns {string} Geohash
 */
const encodeGeohash = (lng, lat, precision = 8) => {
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

module.exports = {
  calculateDistance,
  validateCoordinates,
  createGeoJSONPoint,
  getBoundsFromRadius,
  encodeGeohash,
  toRad
};
