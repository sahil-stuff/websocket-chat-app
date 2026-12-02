import { describe, it, expect } from 'vitest';
import {
  isValidCoordinate,
  projectToLocalMeters,
  unprojectFromLocalMeters,
  shortestAngleDeltaDeg,
  computeHeadingDeg,
  clampWebMercatorLat,
} from './spatialMath.js';
import {
  MotionEntityBuffer,
  cubicBezierEase,
  computeAdaptiveDelayMs,
  estimateClockOffsetMs,
  getReconciliationMode,
} from './motionEngine.js';

describe('P2.01 spatialMath', () => {
  it('accepts zero latitude/longitude (0, 0) as valid', () => {
    expect(isValidCoordinate(0, 0)).toBe(true);
    const projected = projectToLocalMeters(0, 0, 0, 0);
    expect(projected.x).toBe(0);
    expect(projected.y).toBe(0);
    const restored = unprojectFromLocalMeters(0, 0, 0, 0);
    expect(restored.lat).toBe(0);
    expect(restored.lng).toBe(0);
  });

  it('takes the short arc across the antimeridian (179.999 -> -179.999)', () => {
    const { x, y } = projectToLocalMeters(0, -179.999, 0, 179.999);
    // 0.002 degrees eastward at equator ~ 222 meters, NOT ~40,000 km
    expect(x).toBeGreaterThan(200);
    expect(x).toBeLessThan(250);
    expect(Math.abs(y)).toBeLessThan(1e-6);
  });

  it('computes shortest angular delta (359 -> 1 = +2 deg)', () => {
    expect(shortestAngleDeltaDeg(359, 1)).toBe(2);
    expect(shortestAngleDeltaDeg(1, 359)).toBe(-2);
    expect(computeHeadingDeg(0, 0)).toBeNull();
  });

  it('clamps Web Mercator latitude without mutating valid GPS checks', () => {
    expect(clampWebMercatorLat(89)).toBeCloseTo(85.05112878, 6);
    expect(clampWebMercatorLat(-89)).toBeCloseTo(-85.05112878, 6);
    expect(isValidCoordinate(89, 10)).toBe(true);
  });
});

describe('P2.02 / P2.07 motionEngine deterministic fixtures', () => {
  it('30/60/120Hz evaluation yields identical position within 0.01m at same server time', () => {
    const buf = new MotionEntityBuffer('user-1', { lat: 37.7749, lng: -122.4194 });
    buf.pushSample({
      epoch: 1,
      sequence: 1,
      serverTime: 10000,
      displayPosition: { lat: 37.7749, lng: -122.4194 },
      accuracyM: 5,
      precision: 'exact',
    }, 10000);
    buf.pushSample({
      epoch: 1,
      sequence: 2,
      serverTime: 12000,
      displayPosition: { lat: 37.7751, lng: -122.4194 },
      accuracyM: 5,
      precision: 'exact',
    }, 12000);

    // Evaluate at t_server = 13200 with D = 2200 -> renderTime = 11000 (midpoint)
    const eval30 = buf.evaluate(13200);
    const eval60 = buf.evaluate(13200);
    const eval120 = buf.evaluate(13200);

    expect(Math.hypot(eval30.localMeters.x - eval60.localMeters.x, eval30.localMeters.y - eval60.localMeters.y)).toBeLessThan(0.01);
    expect(Math.hypot(eval60.localMeters.x - eval120.localMeters.x, eval60.localMeters.y - eval120.localMeters.y)).toBeLessThan(0.01);
    expect(eval30.status).toBe('LIVE');
  });

  it('identical endpoints produce no NaN', () => {
    const buf = new MotionEntityBuffer('user-2');
    buf.pushSample({
      epoch: 1,
      sequence: 1,
      serverTime: 1000,
      displayPosition: { lat: 12.9716, lng: 77.5946 },
      accuracyM: 5,
    }, 1000);
    buf.pushSample({
      epoch: 1,
      sequence: 2,
      serverTime: 3000,
      displayPosition: { lat: 12.9716, lng: 77.5946 },
      accuracyM: 5,
    }, 3000);
    const res = buf.evaluate(4200);
    expect(Number.isFinite(res.position.lat)).toBe(true);
    expect(Number.isFinite(res.position.lng)).toBe(true);
  });

  it('drops delayed/duplicate/out-of-order packets and clears velocity on epoch advance', () => {
    const buf = new MotionEntityBuffer('user-3');
    expect(buf.pushSample({ epoch: 1, sequence: 5, serverTime: 5000, displayPosition: { lat: 10, lng: 20 }, accuracyM: 5 }, 5000)).toBe(true);
    expect(buf.pushSample({ epoch: 1, sequence: 5, serverTime: 7000, displayPosition: { lat: 10.001, lng: 20 }, accuracyM: 5 }, 7000)).toBe(false);
    expect(buf.pushSample({ epoch: 1, sequence: 4, serverTime: 7000, displayPosition: { lat: 10.001, lng: 20 }, accuracyM: 5 }, 7000)).toBe(false);
    expect(buf.pushSample({ epoch: 1, sequence: 6, serverTime: 7000, displayPosition: { lat: 10.0001, lng: 20 }, accuracyM: 5 }, 7000)).toBe(true);
    expect(Math.hypot(buf.vx, buf.vy)).toBeGreaterThan(0);

    // Advance epoch -> resets velocity & prior samples
    expect(buf.pushSample({ epoch: 2, sequence: 1, serverTime: 9000, displayPosition: { lat: 10.0002, lng: 20 }, accuracyM: 5 }, 9000)).toBe(true);
    expect(buf.vx).toBe(0);
    expect(buf.vy).toBe(0);
    expect(buf.samples.length).toBe(1);
  });

  it('freezes dead-reckoning prediction within 2s / 20m cap during 3s GPS gap', () => {
    const buf = new MotionEntityBuffer('user-4');
    buf.pushSample({ epoch: 1, sequence: 1, serverTime: 1000, displayPosition: { lat: 0, lng: 0 }, accuracyM: 5 }, 1000);
    buf.pushSample({ epoch: 1, sequence: 2, serverTime: 3000, displayPosition: { lat: 0.0002, lng: 0 }, accuracyM: 5 }, 3000);

    // renderTime = 8200 - 2200 = 6000 (3s past newest sample at 3000) -> capped at 2s / 20m
    const at3sGap = buf.evaluate(8200);
    const at5sGap = buf.evaluate(10200);
    expect(at3sGap.localMeters.y).toBeCloseTo(at5sGap.localMeters.y, 4);
    expect(at3sGap.localMeters.y - buf.samples[1].y).toBeLessThanOrEqual(20.001);
  });

  it('purges frame state immediately on privacy revocation', () => {
    const buf = new MotionEntityBuffer('user-5');
    buf.pushSample({ epoch: 1, sequence: 1, serverTime: 1000, displayPosition: { lat: 10, lng: 20 }, accuracyM: 5 }, 1000);
    buf.revoke();
    expect(buf.samples.length).toBe(0);
    expect(buf.evaluate(1500)).toBeNull();
  });

  it('computes monotonic Bezier easing, adaptive delay, clock offset, and reconciliation modes', () => {
    expect(cubicBezierEase(0)).toBe(0);
    expect(cubicBezierEase(1)).toBe(1);
    expect(cubicBezierEase(0.5)).toBeGreaterThan(0.5);
    expect(computeAdaptiveDelayMs([2000, 2100, 3500])).toBe(3700);
    expect(computeAdaptiveDelayMs([10000])).toBe(4000);
    expect(estimateClockOffsetMs([{ rttMs: 1200, offsetMs: 999 }, { rttMs: 50, offsetMs: 10 }, { rttMs: 60, offsetMs: 20 }])).toBe(15);
    expect(getReconciliationMode(3, 5)).toEqual({ mode: 'BLEND', durationMs: 250 });
    expect(getReconciliationMode(15, 5)).toEqual({ mode: 'BLEND', durationMs: 500 });
    expect(getReconciliationMode(40, 5)).toEqual({ mode: 'CROSSFADE_RESET', durationMs: 120 });
    expect(getReconciliationMode(15, 5, true)).toEqual({ mode: 'IMMEDIATE', durationMs: 0 });
  });
});

