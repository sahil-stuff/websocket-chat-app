/**
 * P2.01 — Spatial Math & Local Tangent Projection Utilities
 *
 * Implements WGS84 <-> local east/north metric tangent projection,
 * dateline-safe angle wrapping, heading math, and Web Mercator / Three.js
 * camera scale conversions per ASTRA Motion Specification (02_motion_interaction.md).
 */

export const EARTH_RADIUS_M = 6371008.8;
export const WEB_MERCATOR_RADIUS_M = 6378137;
export const WEB_MERCATOR_MAX_LAT = 85.05112878;
export const DEFAULT_REBASE_THRESHOLD_M = 5000;

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;
const TWO_PI = 2 * Math.PI;

/**
 * Wrap an angle in radians into [-pi, pi).
 */
export function wrapRadians(rad) {
  if (!Number.isFinite(rad)) return NaN;
  let wrapped = ((rad + Math.PI) % TWO_PI + TWO_PI) % TWO_PI - Math.PI;
  if (wrapped >= Math.PI) wrapped -= TWO_PI;
  return wrapped;
}

/**
 * Wrap an angle in degrees into [-180, 180).
 */
export function wrapDegrees(deg) {
  if (!Number.isFinite(deg)) return NaN;
  let wrapped = ((deg + 180) % 360 + 360) % 360 - 180;
  if (wrapped >= 180) wrapped -= 360;
  return wrapped;
}

/**
 * Validate a WGS84 coordinate pair (0, 0 is valid).
 */
export function isValidCoordinate(lat, lng) {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

/**
 * Clamp latitude only for visual Web Mercator rendering (+/-85.05112878 deg).
 */
export function clampWebMercatorLat(lat) {
  if (!Number.isFinite(lat)) return NaN;
  return Math.max(-WEB_MERCATOR_MAX_LAT, Math.min(WEB_MERCATOR_MAX_LAT, lat));
}

/**
 * Project WGS84 (lat, lng) in degrees into local east/north meters around (originLat, originLng).
 * x = R * cos(phi0) * wrap(lambda - lambda0), y = R * (phi - phi0).
 */
export function projectToLocalMeters(lat, lng, originLat, originLng) {
  if (!isValidCoordinate(lat, lng) || !isValidCoordinate(originLat, originLng)) {
    return { x: NaN, y: NaN };
  }
  const phi = lat * DEG_TO_RAD;
  const lambda = lng * DEG_TO_RAD;
  const phi0 = originLat * DEG_TO_RAD;
  const lambda0 = originLng * DEG_TO_RAD;

  const x = EARTH_RADIUS_M * Math.cos(phi0) * wrapRadians(lambda - lambda0);
  const y = EARTH_RADIUS_M * (phi - phi0);
  return { x, y };
}

/**
 * Inverse-project local east/north meters (x, y) back to WGS84 { lat, lng } in degrees.
 */
export function unprojectFromLocalMeters(x, y, originLat, originLng) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !isValidCoordinate(originLat, originLng)) {
    return { lat: NaN, lng: NaN };
  }
  const phi0 = originLat * DEG_TO_RAD;
  const lambda0 = originLng * DEG_TO_RAD;
  const cosPhi0 = Math.cos(phi0);

  const phi = phi0 + y / EARTH_RADIUS_M;
  const lambda = Math.abs(cosPhi0) < 1e-12
    ? lambda0
    : lambda0 + x / (EARTH_RADIUS_M * cosPhi0);

  const lat = Math.max(-90, Math.min(90, phi * RAD_TO_DEG));
  const lng = wrapDegrees(lambda * RAD_TO_DEG);
  return { lat, lng };
}

/**
 * Convert local metric (east, north) to Three.js world coordinates (east, elevation, -north).
 */
export function toThreeWorldPosition(x, y, terrainElevation = 0) {
  return { x, y: terrainElevation, z: -y };
}

/**
 * Determine whether an actor has moved beyond the local origin rebase threshold (> 5km).
 */
export function shouldRebaseOrigin(x, y, thresholdMeters = DEFAULT_REBASE_THRESHOLD_M) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  return Math.hypot(x, y) > thresholdMeters;
}

/**
 * Compute heading in degrees [0, 360) from east/north velocity components.
 * Returns null if speed < minSpeedMps (1 m/s by default).
 */
export function computeHeadingDeg(eastVelocity, northVelocity, minSpeedMps = 1) {
  if (!Number.isFinite(eastVelocity) || !Number.isFinite(northVelocity)) return null;
  const speed = Math.hypot(eastVelocity, northVelocity);
  if (speed < minSpeedMps) return null;
  const deg = Math.atan2(eastVelocity, northVelocity) * RAD_TO_DEG;
  return ((deg % 360) + 360) % 360;
}

/**
 * Compute shortest signed angular delta in degrees [-180, 180) from fromDeg to toDeg.
 * Example: 359 -> 1 yields +2.
 */
export function shortestAngleDeltaDeg(fromDeg, toDeg) {
  if (!Number.isFinite(fromDeg) || !Number.isFinite(toDeg)) return 0;
  return ((toDeg - fromDeg + 540) % 360) - 180;
}

/**
 * Local ground resolution in meters/pixel at Leaflet zoom z and latitude (degrees).
 */
export function metersPerPixelAtZoom(latDeg, zoom) {
  const phi = clampWebMercatorLat(latDeg) * DEG_TO_RAD;
  return (2 * Math.PI * WEB_MERCATOR_RADIUS_M * Math.cos(phi)) / (256 * Math.pow(2, zoom));
}

/**
 * Top-down Three.js camera altitude (meters) matching Leaflet vertical ground scale.
 */
export function threeCameraAltitudeMeters(viewportHeightPx, metersPerPixel, verticalFovDeg = 60) {
  const halfFovRad = (verticalFovDeg / 2) * DEG_TO_RAD;
  return (viewportHeightPx * metersPerPixel) / (2 * Math.tan(halfFovRad));
}

