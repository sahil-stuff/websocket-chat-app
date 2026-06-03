import { Z_INDEX_PRIORITY } from './constants';

const SAFETY_LIMIT = 300;
const VIEWPORT_PAD = 0.2;

/**
 * Stage 1: Filter markers within padded viewport bounds.
 * Markers without a position are excluded.
 */
export function filterByViewport(markers, bounds) {
  if (!bounds) return markers;

  const { north, south, east, west } = bounds;
  const latPad = (north - south) * VIEWPORT_PAD;
  const lngPad = (east - west) * VIEWPORT_PAD;

  const padded = {
    north: north + latPad,
    south: south - latPad,
    east: east + lngPad,
    west: west - lngPad,
  };

  return markers.filter((m) => {
    const pos = m.position;
    if (!pos || typeof pos.lat !== 'number' || typeof pos.lng !== 'number') return false;
    return (
      pos.lat >= padded.south &&
      pos.lat <= padded.north &&
      pos.lng >= padded.west &&
      pos.lng <= padded.east
    );
  });
}

/**
 * Stage 2: Filter markers by active layer types.
 * userLocation markers always pass.
 */
export function filterByLayer(markers, activeLayers) {
  if (!activeLayers || activeLayers.length === 0) return [];

  return markers.filter((m) => {
    const layer = m.layer || m.type;
    if (layer === 'userLocation') return true;
    return activeLayers.includes(layer);
  });
}

/**
 * Stage 3: Sort markers by priority (Z_INDEX_PRIORITY descending).
 * Higher priority markers appear first so they survive the safety limit.
 */
export function sortByPriority(markers) {
  return [...markers].sort((a, b) => {
    const aLayer = a.layer || a.type;
    const bLayer = b.layer || b.type;
    const aPriority = Z_INDEX_PRIORITY[aLayer] || 400;
    const bPriority = Z_INDEX_PRIORITY[bLayer] || 400;
    return bPriority - aPriority;
  });
}

/**
 * Stage 4: Apply safety limit to prevent rendering too many markers.
 */
export function applySafetyLimit(markers, limit = SAFETY_LIMIT) {
  return markers.slice(0, limit);
}

/**
 * Full 5-stage pipeline.
 * Stage 5 (clustering) is handled by MarkerClusterGroup in the component layer.
 */
export function runMarkerPipeline(markers, { viewportBounds, activeLayers, limit = SAFETY_LIMIT }) {
  if (!markers || markers.length === 0) return [];

  const stage1 = filterByViewport(markers, viewportBounds);
  const stage2 = filterByLayer(stage1, activeLayers);
  const stage3 = sortByPriority(stage2);
  const stage4 = applySafetyLimit(stage3, limit);

  return stage4;
}
