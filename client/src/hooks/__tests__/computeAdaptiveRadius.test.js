import { describe, it, expect } from 'vitest';
import { computeAdaptiveRadius, computeBoundsParam } from '@/components/map/v2/computeAdaptiveRadius';

describe('computeAdaptiveRadius (LS2-070)', () => {
  it('returns ~300m at zoom 18', () => {
    const radius = computeAdaptiveRadius(18);
    expect(radius).toBeGreaterThanOrEqual(250);
    expect(radius).toBeLessThanOrEqual(350);
  });

  it('returns ~15km at zoom 12', () => {
    const radius = computeAdaptiveRadius(12);
    expect(radius).toBe(15000);
  });

  it('returns a reasonable radius at zoom 15', () => {
    const radius = computeAdaptiveRadius(15);
    expect(radius).toBeGreaterThan(1500);
    expect(radius).toBeLessThan(5000);
  });

  it('returns a large radius at zoom 10', () => {
    const radius = computeAdaptiveRadius(10);
    expect(radius).toBeGreaterThan(40000);
    expect(radius).toBeLessThanOrEqual(50000);
  });

  it('clamps to minimum 300m at very high zoom', () => {
    const radius = computeAdaptiveRadius(22);
    expect(radius).toBe(300);
  });

  it('clamps to maximum 50000m at very low zoom', () => {
    const radius = computeAdaptiveRadius(5);
    expect(radius).toBe(50000);
  });

  it('decreases monotonically as zoom increases', () => {
    let prev = computeAdaptiveRadius(1);
    for (let z = 2; z <= 20; z++) {
      const current = computeAdaptiveRadius(z);
      expect(current).toBeLessThanOrEqual(prev);
      prev = current;
    }
  });

  it('always returns an integer', () => {
    for (let z = 1; z <= 20; z++) {
      expect(Number.isInteger(computeAdaptiveRadius(z))).toBe(true);
    }
  });
});

describe('computeBoundsParam', () => {
  it('returns sw_lat,sw_lng,ne_lat,ne_lng format', () => {
    const bounds = computeBoundsParam({ lat: 40.7128, lng: -74.006 }, 15000);
    const parts = bounds.split(',');
    expect(parts).toHaveLength(4);

    const [swLat, swLng, neLat, neLng] = parts.map(Number);
    expect(swLat).toBeLessThan(40.7128);
    expect(neLat).toBeGreaterThan(40.7128);
    expect(swLng).toBeLessThan(-74.006);
    expect(neLng).toBeGreaterThan(-74.006);
  });

  it('produces symmetric bounds around center', () => {
    const center = { lat: 40.7128, lng: -74.006 };
    const bounds = computeBoundsParam(center, 10000);
    const [swLat, swLng, neLat, neLng] = bounds.split(',').map(Number);

    const latDelta = neLat - center.lat;
    const latDeltaSouth = center.lat - swLat;
    expect(Math.abs(latDelta - latDeltaSouth)).toBeLessThan(0.0001);
  });

  it('smaller radius produces tighter bounds', () => {
    const center = { lat: 40.7128, lng: -74.006 };
    const smallBounds = computeBoundsParam(center, 1000).split(',').map(Number);
    const largeBounds = computeBoundsParam(center, 20000).split(',').map(Number);

    const smallSpan = smallBounds[2] - smallBounds[0];
    const largeSpan = largeBounds[2] - largeBounds[0];
    expect(smallSpan).toBeLessThan(largeSpan);
  });
});
