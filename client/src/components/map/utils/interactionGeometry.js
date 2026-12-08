/**
 * P3.03 — Interaction Geometry, Radial Spiderfy & Critically Damped Spring
 *
 * Implements deterministic spiderfy wheel layout with 48px hit targets,
 * safe-rectangle containment & 320px list fallback, analytic critically damped
 * spring physics, and unobscured camera focus center calculation.
 */

export const HIT_DIAMETER_PX = 48;
export const TARGET_GAP_PX = 8;
export const MIN_RING_RADIUS_PX = 64;
export const RING_STEP_PX = 64;
export const MAX_WHEEL_ITEMS = 24;
export const MAX_FIRST_RING_ITEMS = 8;
export const SAFE_MARGIN_PX = 24;

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

/**
 * Compute deterministic spiderfy radial layout or list fallback.
 * Members are sorted by String(m.id) — never arrival order.
 */
export function computeSpiderfyLayout(members, center, availableRect) {
  if (!Array.isArray(members) || members.length === 0) {
    return { mode: 'empty', items: [], origin: center };
  }

  const sorted = [...members].sort((a, b) => String(a.id).localeCompare(String(b.id)));

  if (sorted.length === 1) {
    return { mode: 'detail', items: sorted, origin: center };
  }

  if (sorted.length > MAX_WHEEL_ITEMS) {
    return { mode: 'list', items: sorted, origin: center };
  }

  const firstRingCount = Math.min(sorted.length, MAX_FIRST_RING_ITEMS);
  const firstRadius = Math.max(
    MIN_RING_RADIUS_PX,
    (HIT_DIAMETER_PX + TARGET_GAP_PX) / (2 * Math.sin(Math.PI / firstRingCount))
  );

  // Build concentric rings if > 8 items
  const rings = [];
  let remaining = sorted.slice();
  let ringRadius = firstRadius;

  while (remaining.length > 0) {
    const cap = rings.length === 0
      ? MAX_FIRST_RING_ITEMS
      : Math.max(1, Math.floor((2 * Math.PI * ringRadius) / (HIT_DIAMETER_PX + TARGET_GAP_PX)));
    const slice = remaining.slice(0, cap);
    rings.push({ radius: ringRadius, members: slice });
    remaining = remaining.slice(cap);
    ringRadius += RING_STEP_PX;
  }

  const outerRadius = rings[rings.length - 1].radius;
  const requiredSpan = 2 * outerRadius + HIT_DIAMETER_PX;

  const rect = availableRect || { left: 0, top: 0, right: 390, bottom: 844 };
  const availW = rect.right - rect.left - 2 * SAFE_MARGIN_PX;
  const availH = rect.bottom - rect.top - 2 * SAFE_MARGIN_PX;

  // Never squeeze targets below 48px+8px: fall back to list mode
  if (availW < requiredSpan || availH < requiredSpan) {
    return { mode: 'list', items: sorted, origin: center };
  }

  // Translate wheel center minimally so bounding box fits within safe rect
  const minCenterX = rect.left + SAFE_MARGIN_PX + outerRadius + HIT_DIAMETER_PX / 2;
  const maxCenterX = rect.right - SAFE_MARGIN_PX - outerRadius - HIT_DIAMETER_PX / 2;
  const minCenterY = rect.top + SAFE_MARGIN_PX + outerRadius + HIT_DIAMETER_PX / 2;
  const maxCenterY = rect.bottom - SAFE_MARGIN_PX - outerRadius - HIT_DIAMETER_PX / 2;

  const wheelCenter = {
    x: clamp(center.x, minCenterX, maxCenterX),
    y: clamp(center.y, minCenterY, maxCenterY),
  };

  const items = [];
  for (const ring of rings) {
    const n = ring.members.length;
    for (let i = 0; i < n; i++) {
      const theta = -Math.PI / 2 + (2 * Math.PI * i) / n;
      items.push({
        member: ring.members[i],
        x: wheelCenter.x + ring.radius * Math.cos(theta),
        y: wheelCenter.y + ring.radius * Math.sin(theta),
        theta,
        radius: ring.radius,
      });
    }
  }

  return {
    mode: 'wheel',
    origin: center,
    wheelCenter,
    outerRadius,
    items,
  };
}

/**
 * Analytic critically damped spring: m=1, k=240, c=2*sqrt(m*k).
 * Settles when |error| < 0.5px and |velocity| < 5px/s or at 600ms.
 */
export function evaluateCriticallyDampedSpring(e0, v0, tSec, k = 240, m = 1) {
  if (tSec >= 0.6) {
    return { error: 0, velocity: 0, settled: true };
  }
  const omega = Math.sqrt(k / m);
  const decay = Math.exp(-omega * tSec);
  const coeff = v0 + omega * e0;
  const error = (e0 + coeff * tSec) * decay;
  const velocity = (v0 - omega * coeff * tSec) * decay;
  const settled = Math.abs(error) < 0.5 && Math.abs(velocity) < 5;
  return {
    error: settled ? 0 : error,
    velocity: settled ? 0 : velocity,
    settled,
  };
}

/**
 * Compute desired projected map center P(center) = P(marker) + (W/2, H/2) - q,
 * where q = ((left + right)/2, top + 0.45 * (bottom - top)).
 */
export function computeFocusCenterPixels(markerPx, viewport, availableRect) {
  const qx = (availableRect.left + availableRect.right) / 2;
  const qy = availableRect.top + 0.45 * (availableRect.bottom - availableRect.top);
  return {
    x: markerPx.x + viewport.width / 2 - qx,
    y: markerPx.y + viewport.height / 2 - qy,
  };
}

/**
 * Compute camera animation duration in seconds: clamp(distancePx / 1000, 0.25, 0.75).
 */
export function computeCameraDurationSec(distancePx) {
  return clamp(distancePx / 1000, 0.25, 0.75);
}

