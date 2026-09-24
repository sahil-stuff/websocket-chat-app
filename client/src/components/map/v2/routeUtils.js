import api from '../../../services/api';

const PROFILE_MAP = {
  walking: 'walking',
  cycling: 'cycling',
  driving: 'driving',
  wheelchair: 'wheelchair',
};

/**
 * Normalize a step from any routing provider (local/OSRM/ORS) into a consistent shape.
 */
export function normalizeStep(step) {
  if (!step) return null;
  return {
    instruction: step.instruction || step.maneuver_type || 'Continue',
    modifier:    step.modifier   || 'straight',
    name:        step.name       || '',
    distance:    step.distance   || 0,
    duration:    step.duration   || 0,
    bearing:     step.bearing    || 0,
    maneuver_type: step.maneuver_type || step.type || 'continue',
  };
}

export function haversineMeters(a, b) {
  const R = 6371000;
  const dLat = (b.lat - a.lat) * Math.PI / 180;
  const dLng = (b.lng - a.lng) * Math.PI / 180;
  const lat1 = a.lat * Math.PI / 180;
  const lat2 = b.lat * Math.PI / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function straightLineLeg(from, to) {
  return {
    coords: [[from.lat, from.lng], [to.lat, to.lng]],
    distance: haversineMeters(from, to),
    duration: 0,
    fromApi: false,
  };
}

export async function fetchRouteLegs(waypoints, travelMode, signal) {
  const profile = PROFILE_MAP[travelMode] || 'walking';
  const legs = [];

  for (let i = 0; i < waypoints.length - 1; i++) {
    if (signal?.aborted) return legs;
    const from = waypoints[i];
    const to = waypoints[i + 1];

    try {
      const response = await api.get('/map/route', {
        params: {
          from: `${from.lat},${from.lng}`,
          to: `${to.lat},${to.lng}`,
          profile,
        },
        signal,
        timeout: 8000,
      });

      if (response?.success && response.data?.geometry) {
        const { geometry, distance, duration } = response.data;
        const coords = geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        legs.push({ coords, distance, duration, fromApi: true });
      } else {
        legs.push(straightLineLeg(from, to));
      }
    } catch {
      if (signal?.aborted) return legs;
      legs.push(straightLineLeg(from, to));
    }
  }

  return legs;
}

export function computeRouteSummary(legs) {
  const hasApiRoute = legs.some((leg) => leg.fromApi);
  const totalMeters = legs.reduce((acc, leg) => acc + (leg.distance || 0), 0);
  const totalSeconds = legs.reduce((acc, leg) => acc + (leg.duration || 0), 0);

  return {
    totalDistanceKm: totalMeters / 1000,
    estimatedMinutes: Math.round(totalSeconds / 60),
    hasApiRoute,
  };
}

/**
 * Fetch full route data including steps for turn-by-turn navigation.
 * Returns the raw API response data including geometry and steps.
 */
export async function fetchRouteWithSteps(from, to, travelMode, signal) {
  const profile = PROFILE_MAP[travelMode] || 'walking';
  try {
    const response = await api.get('/map/route', {
      params: {
        from: `${from.lat},${from.lng}`,
        to:   `${to.lat},${to.lng}`,
        profile,
      },
      signal,
      timeout: 8000,
    });
    if (response?.success && response.data) {
      const { geometry, distance, duration, steps = [], provider } = response.data;
      const coords = geometry?.coordinates?.map(([lng, lat]) => [lat, lng]) || [];
      return {
        geometry,
        coords,
        distance,
        duration,
        steps: steps.map(normalizeStep),
        provider,
      };
    }
    return null;
  } catch {
    return null;
  }
}
