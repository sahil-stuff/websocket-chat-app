/**
 * P1.06 — Map Projection Service
 * Shared authorized DTO builder for REST snapshots and WebSocket deltas.
 * Enforces deny-first privacy, Ghost Mode, block lists, and coarse rounding.
 */

const EARTH_DEG_PER_M = 1 / 111000;

function coarsenCoordinates(lat, lng, radiusMeters = 250) {
  const effectiveRadius = Math.max(50, Number.isFinite(Number(radiusMeters)) ? Number(radiusMeters) : 250);
  const stepLat = Math.max(0.00045, effectiveRadius * EARTH_DEG_PER_M);
  const cosLat = Math.max(0.1, Math.cos((lat * Math.PI) / 180));
  const stepLng = stepLat / cosLat;
  const snappedLat = Math.max(-90, Math.min(90, Math.round(lat / stepLat) * stepLat));
  const snappedLng = Math.max(-180, Math.min(180, Math.round(lng / stepLng) * stepLng));
  return {
    latitude: snappedLat,
    longitude: snappedLng,
    precision: 'coarse',
    coarseRadiusMeters: effectiveRadius,
  };
}

function projectUserEntity(viewerId, targetState, accessDecision) {
  if (!targetState || !accessDecision || !accessDecision.allowed) {
    return null;
  }

  const rawLat = targetState.latitude ?? targetState.coordinates?.coordinates?.[1];
  const rawLng = targetState.longitude ?? targetState.coordinates?.coordinates?.[0];
  if (typeof rawLat !== 'number' || typeof rawLng !== 'number') {
    return null;
  }

  let coords = {
    latitude: rawLat,
    longitude: rawLng,
    precision: accessDecision.precision || 'exact',
    coarseRadiusMeters: null,
  };

  if (accessDecision.precision === 'coarse') {
    coords = coarsenCoordinates(rawLat, rawLng, accessDecision.coarseRadiusMeters || 250);
  }

  return {
    id: String(targetState.user?._id || targetState.user || targetState.id),
    layer: accessDecision.layer || 'friends',
    latitude: coords.latitude,
    longitude: coords.longitude,
    precision: coords.precision,
    coarseRadiusMeters: coords.coarseRadiusMeters,
    heading: coords.precision === 'coarse' ? null : (targetState.heading ?? null),
    speed: coords.precision === 'coarse' ? null : (targetState.speed ?? 0),
    epoch: targetState.epoch ?? 0,
    seq: targetState.seq ?? 0,
    policyRevision: targetState.policyRevision ?? accessDecision.policyRevision ?? 0,
    sampleTimestampMs: targetState.sampleTimestampMs ?? Date.now(),
  };
}

function buildRevocationDelta(targetUserId, reason = 'PRIVACY_REVOKED', policyRevision = 0) {
  return {
    type: 'entity:revoked',
    entityId: String(targetUserId),
    reason,
    policyRevision,
    timestampMs: Date.now(),
  };
}

function toLegacyV1LocationPayload(projected) {
  if (!projected) return null;
  return {
    userId: projected.id,
    latitude: projected.latitude,
    longitude: projected.longitude,
    heading: projected.heading,
    speed: projected.speed,
    isApproximate: projected.precision === 'coarse',
    timestamp: projected.sampleTimestampMs,
  };
}

module.exports = {
  coarsenCoordinates,
  projectUserEntity,
  buildRevocationDelta,
  toLegacyV1LocationPayload,
};

