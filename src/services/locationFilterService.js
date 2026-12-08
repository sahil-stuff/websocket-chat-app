/**
 * P1.04 — Location Filter Service
 * Drift/outlier filtering, stationary jitter suppression, and heading/speed normalization.
 */

const EARTH_RADIUS_M = 6371000;

function toRad(deg) {
  return (deg * Math.PI) / 180;
}

function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isValidCoordinate(lat, lng) {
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

function normalizeHeading(heading) {
  if (typeof heading !== 'number' || !Number.isFinite(heading)) return null;
  const wrapped = ((heading % 360) + 360) % 360;
  return wrapped;
}

/**
 * Evaluates an incoming sample against the previous accepted sample.
 * Returns { accepted, reason, sample }
 */
function filterLocationSample(incoming, previous = null, options = {}) {
  const maxAccuracyM = options.maxAccuracyM ?? 150;
  const maxSpeedMps = options.maxSpeedMps ?? 110; // ~400 km/h outlier cap
  const jitterThresholdM = options.jitterThresholdM ?? 3;

  if (!incoming || !isValidCoordinate(incoming.latitude, incoming.longitude)) {
    return { accepted: false, reason: 'INVALID_COORDINATES', sample: null };
  }

  const accuracy = typeof incoming.accuracy === 'number' && Number.isFinite(incoming.accuracy)
    ? Math.max(0, incoming.accuracy)
    : 20;

  if (accuracy > maxAccuracyM) {
    return { accepted: false, reason: 'LOW_ACCURACY', sample: null };
  }

  const timestampMs = typeof incoming.timestampMs === 'number' && Number.isFinite(incoming.timestampMs)
    ? incoming.timestampMs
    : Date.now();

  const normalized = {
    latitude: incoming.latitude,
    longitude: incoming.longitude,
    accuracy,
    speed: typeof incoming.speed === 'number' && Number.isFinite(incoming.speed) ? Math.max(0, incoming.speed) : 0,
    heading: normalizeHeading(incoming.heading),
    timestampMs,
  };

  if (previous && isValidCoordinate(previous.latitude, previous.longitude)) {
    const dtSec = Math.max(0.001, (timestampMs - (previous.timestampMs || 0)) / 1000);
    const distM = haversineDistanceMeters(previous.latitude, previous.longitude, normalized.latitude, normalized.longitude);

    if (dtSec > 0 && distM / dtSec > maxSpeedMps && distM > 100) {
      return { accepted: false, reason: 'TELEPORT_OUTLIER', sample: null };
    }

    if (distM < jitterThresholdM && normalized.speed < 0.5) {
      return {
        accepted: true,
        reason: 'JITTER_SUPPRESSED',
        sample: {
          ...normalized,
          latitude: previous.latitude,
          longitude: previous.longitude,
        },
      };
    }
  }

  return { accepted: true, reason: 'ACCEPTED', sample: normalized };
}

module.exports = {
  haversineDistanceMeters,
  isValidCoordinate,
  normalizeHeading,
  filterLocationSample,
};

