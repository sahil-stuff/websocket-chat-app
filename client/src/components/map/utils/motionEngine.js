/**
 * P2.02 — Alive Map Motion Engine
 *
 * Implements 8-sample / 10s ring buffer, monotonic epoch+sequence ordering,
 * adaptive delay clamping [2200ms, 4000ms], time-linear lerp, cubic Bezier easing
 * (0.22, 1, 0.36, 1) via bisection, exponential velocity smoothing, and bounded
 * dead reckoning per ASTRA Motion Specification (02_motion_interaction.md).
 */

import {
  isValidCoordinate,
  projectToLocalMeters,
  unprojectFromLocalMeters,
  computeHeadingDeg,
  shouldRebaseOrigin,
} from './spatialMath.js';

export const MAX_BUFFER_SAMPLES = 8;
export const MAX_BUFFER_WINDOW_MS = 10000;
export const BASELINE_DELAY_MS = 2200;
export const MAX_DELAY_MS = 4000;
export const MAX_PREDICTION_MS = 2000;
export const MAX_PREDICTION_METERS = 20;
export const STALE_AGE_MS = 10000;
export const REMOVE_AGE_MS = 30000;

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, u) {
  return (1 - u) * a + u * b;
}

/**
 * Cubic Bezier easing with control points (0.22, 1), (0.36, 1).
 * Solves B_x(s) = u by 20-iteration bisection on [0, 1], then returns B_y(s).
 */
export function cubicBezierEase(u) {
  const clamped = clamp(u, 0, 1);
  if (clamped === 0 || clamped === 1) return clamped;

  let lo = 0;
  let hi = 1;
  let s = clamped;

  for (let i = 0; i < 20; i++) {
    s = 0.5 * (lo + hi);
    const inv = 1 - s;
    const bx = 3 * inv * inv * s * 0.22 + 3 * inv * s * s * 0.36 + s * s * s;
    if (bx < clamped) {
      lo = s;
    } else {
      hi = s;
    }
  }

  const inv = 1 - s;
  return 3 * inv * inv * s * 1 + 3 * inv * s * s * 1 + s * s * s;
}

/**
 * Compute adaptive display delay D = clamp(p95 + 200ms, 2200ms, 4000ms).
 */
export function computeAdaptiveDelayMs(interArrivalIntervalsMs) {
  if (!Array.isArray(interArrivalIntervalsMs) || interArrivalIntervalsMs.length === 0) {
    return BASELINE_DELAY_MS;
  }
  const valid = interArrivalIntervalsMs.filter((n) => Number.isFinite(n) && n >= 0).sort((a, b) => a - b);
  if (valid.length === 0) return BASELINE_DELAY_MS;
  const idx = Math.min(valid.length - 1, Math.max(0, Math.ceil(0.95 * valid.length) - 1));
  const p95 = valid[idx];
  return clamp(p95 + 200, BASELINE_DELAY_MS, MAX_DELAY_MS);
}

/**
 * Estimate server clock offset from low-RTT (< 1000ms) request midpoints (median of last 5).
 */
export function estimateClockOffsetMs(samples) {
  if (!Array.isArray(samples) || samples.length === 0) return 0;
  const valid = samples
    .filter((s) => s && Number.isFinite(s.rttMs) && s.rttMs >= 0 && s.rttMs <= 1000 && Number.isFinite(s.offsetMs))
    .slice(-5)
    .map((s) => s.offsetMs)
    .sort((a, b) => a - b);
  if (valid.length === 0) return 0;
  const mid = Math.floor(valid.length / 2);
  return valid.length % 2 === 1 ? valid[mid] : 0.5 * (valid[mid - 1] + valid[mid]);
}

/**
 * Reconcile a rendered position difference against the corrected timeline:
 * - <= 5m: 250ms blend
 * - 5-30m: 500ms blend
 * - > 30m or > max(50m, 3*accuracyM): reset + 120ms crossfade
 */
export function getReconciliationMode(errorMeters, accuracyM = 10, reducedMotion = false) {
  if (reducedMotion) {
    return { mode: 'IMMEDIATE', durationMs: 0 };
  }
  const teleportThreshold = Math.max(50, 3 * accuracyM);
  if (errorMeters > 30 || errorMeters > teleportThreshold) {
    return { mode: 'CROSSFADE_RESET', durationMs: 120 };
  }
  if (errorMeters > 5) {
    return { mode: 'BLEND', durationMs: 500 };
  }
  return { mode: 'BLEND', durationMs: 250 };
}

/**
 * Per-entity motion state buffer and evaluator.
 */
export class MotionEntityBuffer {
  constructor(entityId, origin = null) {
    this.entityId = entityId;
    this.origin = origin; // { lat, lng }
    this.samples = []; // { epoch, sequence, serverTime, x, y, accuracyM, precision, expiresAt }
    this.epoch = null;
    this.lastSequence = -1;
    this.vx = 0;
    this.vy = 0;
    this.lastHeadingDeg = null;
    this.interArrivals = [];
    this.delayMs = BASELINE_DELAY_MS;
    this.arrivalsSinceDelayUpdate = 0;
    this.lastServerTime = null;
    this.revoked = false;
  }

  /**
   * Immediately purge buffer, velocity, and state on visibility revocation.
   */
  revoke() {
    this.samples = [];
    this.vx = 0;
    this.vy = 0;
    this.lastHeadingDeg = null;
    this.interArrivals = [];
    this.revoked = true;
  }

  /**
   * Rebase local tangent origin and transform all buffered points consistently.
   */
  rebaseOrigin(newOriginLat, newOriginLng) {
    if (!isValidCoordinate(newOriginLat, newOriginLng)) return;
    if (!this.origin) {
      this.origin = { lat: newOriginLat, lng: newOriginLng };
      return;
    }
    const oldOrigin = this.origin;
    this.samples = this.samples.map((s) => {
      const wgs = unprojectFromLocalMeters(s.x, s.y, oldOrigin.lat, oldOrigin.lng);
      const next = projectToLocalMeters(wgs.lat, wgs.lng, newOriginLat, newOriginLng);
      return { ...s, x: next.x, y: next.y };
    });
    this.origin = { lat: newOriginLat, lng: newOriginLng };
  }

  /**
   * Push a validated display sample. Returns true if accepted, false if dropped.
   */
  pushSample(packet, nowMs = Date.now()) {
    if (!packet || !packet.displayPosition) return false;
    const { lat, lng } = packet.displayPosition;
    if (!isValidCoordinate(lat, lng)) return false;

    const epoch = Number(packet.epoch ?? 0);
    const sequence = Number(packet.sequence ?? 0);
    const serverTime = Number(packet.serverTime);
    if (!Number.isFinite(epoch) || !Number.isFinite(sequence) || !Number.isFinite(serverTime)) {
      return false;
    }
    if (packet.expiresAt && Number(packet.expiresAt) <= nowMs) {
      return false;
    }

    // Epoch & sequence ordering
    if (this.epoch !== null) {
      if (epoch < this.epoch) return false;
      if (epoch === this.epoch && sequence <= this.lastSequence) return false;
    }

    // Reset state if epoch advanced
    if (this.epoch !== null && epoch > this.epoch) {
      this.samples = [];
      this.vx = 0;
      this.vy = 0;
      this.lastHeadingDeg = null;
      this.lastServerTime = null;
    }

    if (!this.origin) {
      this.origin = { lat, lng };
    }

    let { x, y } = projectToLocalMeters(lat, lng, this.origin.lat, this.origin.lng);
    if (shouldRebaseOrigin(x, y)) {
      this.rebaseOrigin(lat, lng);
      ({ x, y } = projectToLocalMeters(lat, lng, this.origin.lat, this.origin.lng));
    }

    const prev = this.samples[this.samples.length - 1] || null;
    if (prev && serverTime <= prev.serverTime) {
      return false; // Zero or negative sample interval rejected
    }

    const precision = packet.precision || 'exact';
    const accuracyM = Number.isFinite(packet.accuracyM) ? packet.accuracyM : 999;

    // Velocity smoothing
    if (prev) {
      const dtSec = (serverTime - prev.serverTime) / 1000;
      if (dtSec > 10 || prev.precision !== precision) {
        this.vx = 0;
        this.vy = 0;
      } else if (dtSec >= 0.2) {
        const rawVx = (x - prev.x) / dtSec;
        const rawVy = (y - prev.y) / dtSec;
        const alpha = 1 - Math.exp(-dtSec / 1.5);
        this.vx = alpha * rawVx + (1 - alpha) * this.vx;
        this.vy = alpha * rawVy + (1 - alpha) * this.vy;

        const heading = computeHeadingDeg(this.vx, this.vy);
        if (heading !== null) this.lastHeadingDeg = heading;
      }
    }

    // Adaptive delay update every 10 arrivals
    if (this.lastServerTime !== null) {
      this.interArrivals.push(serverTime - this.lastServerTime);
      if (this.interArrivals.length > 20) this.interArrivals.shift();
      this.arrivalsSinceDelayUpdate++;
      if (this.arrivalsSinceDelayUpdate >= 10) {
        this.delayMs = computeAdaptiveDelayMs(this.interArrivals);
        this.arrivalsSinceDelayUpdate = 0;
      }
    }

    this.epoch = epoch;
    this.lastSequence = sequence;
    this.lastServerTime = serverTime;
    this.revoked = false;

    this.samples.push({
      epoch,
      sequence,
      serverTime,
      x,
      y,
      accuracyM,
      precision,
      expiresAt: packet.expiresAt || null,
    });

    // Keep at most 8 samples within 10s window
    const cutoff = serverTime - MAX_BUFFER_WINDOW_MS;
    this.samples = this.samples.filter((s) => s.serverTime >= cutoff).slice(-MAX_BUFFER_SAMPLES);
    return true;
  }

  /**
   * Evaluate deterministic position at estimated server time tServerEstimateMs.
   */
  evaluate(tServerEstimateMs, options = {}) {
    if (this.revoked || this.samples.length === 0 || !this.origin) {
      return null;
    }

    const newest = this.samples[this.samples.length - 1];
    const ageMs = tServerEstimateMs - newest.serverTime;

    if (ageMs > REMOVE_AGE_MS) {
      return { status: 'EXPIRED', position: null };
    }

    const stale = ageMs > STALE_AGE_MS;
    const renderTimeMs = tServerEstimateMs - (options.delayMs ?? this.delayMs);

    let x = newest.x;
    let y = newest.y;

    if (this.samples.length === 1 || renderTimeMs <= this.samples[0].serverTime) {
      x = this.samples[0].x;
      y = this.samples[0].y;
    } else if (renderTimeMs < newest.serverTime) {
      // Find bracketing samples
      for (let i = 0; i < this.samples.length - 1; i++) {
        const a = this.samples[i];
        const b = this.samples[i + 1];
        if (renderTimeMs >= a.serverTime && renderTimeMs <= b.serverTime) {
          const span = b.serverTime - a.serverTime;
          const u = span > 0 ? clamp((renderTimeMs - a.serverTime) / span, 0, 1) : 1;
          x = lerp(a.x, b.x, u);
          y = lerp(a.y, b.y, u);
          break;
        }
      }
    } else {
      // Bounded dead reckoning past newest sample
      const hSec = Math.max(0, (renderTimeMs - newest.serverTime) / 1000);
      const speed = Math.hypot(this.vx, this.vy);
      const allowPrediction =
        !options.isStatic &&
        !options.isBackground &&
        !options.reducedMotion &&
        newest.precision === 'exact' &&
        newest.accuracyM <= 25 &&
        this.samples.length >= 2 &&
        speed > 0.001;

      if (allowPrediction) {
        const cappedSec = Math.min(hSec, MAX_PREDICTION_MS / 1000, MAX_PREDICTION_METERS / Math.max(speed, 0.001));
        x = newest.x + this.vx * cappedSec;
        y = newest.y + this.vy * cappedSec;
      } else {
        x = newest.x;
        y = newest.y;
      }
    }

    const wgs = unprojectFromLocalMeters(x, y, this.origin.lat, this.origin.lng);
    return {
      status: stale ? 'STALE' : 'LIVE',
      position: wgs,
      localMeters: { x, y },
      headingDeg: this.lastHeadingDeg,
    };
  }
}
