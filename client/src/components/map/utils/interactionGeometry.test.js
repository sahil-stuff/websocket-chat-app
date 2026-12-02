import { describe, it, expect } from 'vitest';
import {
  computeSpiderfyLayout,
  evaluateCriticallyDampedSpring,
  computeFocusCenterPixels,
  computeCameraDurationSec,
} from './interactionGeometry.js';
import { AliveMotionController } from '../v3/useAliveMotion.js';
import {
  DARK_TILE_CSS_FILTER,
  BASEMAP_PROVIDERS,
  resolveTilePaneFilter,
  transformSrgbPixel,
} from './basemapStyle.js';

describe('P3.03 / P2.07 interactionGeometry', () => {
  it('orders wheel members deterministically by entity ID regardless of arrival order', () => {
    const membersA = [{ id: 'c' }, { id: 'a' }, { id: 'b' }];
    const membersB = [{ id: 'b' }, { id: 'c' }, { id: 'a' }];
    const rect = { left: 0, top: 0, right: 390, bottom: 844 };

    const layoutA = computeSpiderfyLayout(membersA, { x: 195, y: 400 }, rect);
    const layoutB = computeSpiderfyLayout(membersB, { x: 195, y: 400 }, rect);

    expect(layoutA.mode).toBe('wheel');
    expect(layoutA.items.map((i) => i.member.id)).toEqual(['a', 'b', 'c']);
    expect(layoutB.items.map((i) => i.member.id)).toEqual(['a', 'b', 'c']);
    expect(layoutA.items[0].x).toBeCloseTo(layoutB.items[0].x, 6);
  });

  it('falls back to list mode on 320px narrow viewport when wheel exceeds safe rect', () => {
    const members = Array.from({ length: 8 }, (_, i) => ({ id: `m-${i}` }));
    const narrowRect = { left: 0, top: 60, right: 320, bottom: 300 };
    const layout = computeSpiderfyLayout(members, { x: 160, y: 180 }, narrowRect);
    expect(layout.mode).toBe('list');
    expect(layout.items.length).toBe(8);
  });

  it('evaluates critically damped spring settlement without overshoot', () => {
    const mid = evaluateCriticallyDampedSpring(100, 0, 0.1);
    expect(mid.error).toBeGreaterThan(0);
    expect(mid.error).toBeLessThan(100);
    const end = evaluateCriticallyDampedSpring(100, 0, 0.6);
    expect(end.settled).toBe(true);
    expect(end.error).toBe(0);
  });

  it('computes unobscured focus center and clamped camera duration', () => {
    const center = computeFocusCenterPixels(
      { x: 500, y: 500 },
      { width: 390, height: 844 },
      { left: 0, top: 80, right: 390, bottom: 520 }
    );
    expect(center.x).toBe(500);
    expect(center.y).toBeCloseTo(500 + 422 - (80 + 0.45 * 440), 5);
    expect(computeCameraDurationSec(100)).toBe(0.25);
    expect(computeCameraDurationSec(1200)).toBe(0.75);
  });

  it('P2.03 / P2.07: interrupted camera flight never resumes without a new request', () => {
    const ctrl = new AliveMotionController();
    ctrl.startCameraFlight({ x: 0, y: 0 }, { x: 400, y: 0 }, 400, 1000);
    const mid = ctrl.stepCamera(1100);
    expect(mid).not.toBeNull();
    expect(mid.x).toBeGreaterThan(0);

    ctrl.cancelCameraFlight();
    expect(ctrl.stepCamera(1200)).toBeNull();
    expect(ctrl.stepCamera(1500)).toBeNull();
  });

  it('P3.05: basemapStyle applies dark filter only to light tiles and bypasses native dark', () => {
    expect(resolveTilePaneFilter(BASEMAP_PROVIDERS.CARTODB_DARK)).toBe('none');
    expect(resolveTilePaneFilter(BASEMAP_PROVIDERS.OSM_LIGHT_FILTERED)).toBe(DARK_TILE_CSS_FILTER);
    const [r, g, b] = transformSrgbPixel(1, 1, 1);
    expect(r).toBeCloseTo(0.05, 5);
    expect(g).toBeCloseTo(0.05, 5);
    expect(b).toBeCloseTo(0.05, 5);
  });
});

