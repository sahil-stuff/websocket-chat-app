/**
 * Compute adaptive fetch radius from current map zoom level.
 *
 * Calibration: zoom 12 → 15 km, zoom 18 → 300 m.
 * Formula: radius = 15000 × 50^((12 − zoom) / 6)
 * Clamped to [500 m, 50 000 m].
 *
 * @param {number} zoom - Current Leaflet zoom level (1–20)
 * @returns {number} Radius in meters, rounded to nearest integer
 */
export function computeAdaptiveRadius(zoom) {
  const raw = 15000 * Math.pow(50, (12 - zoom) / 6);
  return Math.max(300, Math.min(50000, Math.round(raw)));
}

/**
 * Compute viewport bounds from center + radius for API forward-compat hint.
 * Returns "sw_lat,sw_lng,ne_lat,ne_lng" string.
 *
 * @param {{ lat: number, lng: number }} center
 * @param {number} radius - Radius in meters
 * @returns {string} Bounds string for API query param
 */
export function computeBoundsParam(center, radius) {
  const radiusKm = radius / 1000;
  const latDelta = radiusKm / 111;
  const lngDelta = radiusKm / (111 * Math.cos(center.lat * Math.PI / 180));

  const swLat = (center.lat - latDelta).toFixed(6);
  const swLng = (center.lng - lngDelta).toFixed(6);
  const neLat = (center.lat + latDelta).toFixed(6);
  const neLng = (center.lng + lngDelta).toFixed(6);

  return `${swLat},${swLng},${neLat},${neLng}`;
}

export default computeAdaptiveRadius;
