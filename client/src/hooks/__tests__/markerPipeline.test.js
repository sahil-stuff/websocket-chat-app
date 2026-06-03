import { describe, it, expect } from 'vitest';
import {
  filterByViewport,
  filterByLayer,
  sortByPriority,
  applySafetyLimit,
  runMarkerPipeline,
} from '@/components/map/v2/markerPipeline';

const makeBounds = (north, south, east, west) => ({ north, south, east, west });

const makeMarker = (id, layer, lat, lng) => ({
  _id: id,
  layer,
  type: layer,
  position: { lat, lng },
});

describe('markerPipeline — Stage 1: filterByViewport', () => {
  const bounds = makeBounds(41, 40, -73, -75);

  it('includes markers inside bounds', () => {
    const markers = [makeMarker('1', 'friends', 40.5, -74)];
    expect(filterByViewport(markers, bounds)).toHaveLength(1);
  });

  it('includes markers within 20% padding outside bounds', () => {
    const markers = [makeMarker('1', 'friends', 41.15, -74)];
    const result = filterByViewport(markers, bounds);
    expect(result).toHaveLength(1);
  });

  it('excludes markers far outside padded bounds', () => {
    const markers = [makeMarker('1', 'friends', 50, -74)];
    expect(filterByViewport(markers, bounds)).toHaveLength(0);
  });

  it('excludes markers without position', () => {
    const markers = [{ _id: '1', layer: 'friends' }];
    expect(filterByViewport(markers, bounds)).toHaveLength(0);
  });

  it('passes all markers through when bounds is null', () => {
    const markers = [makeMarker('1', 'friends', 40.5, -74)];
    expect(filterByViewport(markers, null)).toHaveLength(1);
  });
});

describe('markerPipeline — Stage 2: filterByLayer', () => {
  it('filters markers by active layers', () => {
    const markers = [
      makeMarker('1', 'friends', 40, -74),
      makeMarker('2', 'events', 40, -74),
      makeMarker('3', 'dating', 40, -74),
    ];
    const result = filterByLayer(markers, ['friends', 'events']);
    expect(result).toHaveLength(2);
    expect(result.map((m) => m._id)).toEqual(['1', '2']);
  });

  it('always includes userLocation markers', () => {
    const markers = [
      makeMarker('1', 'userLocation', 40, -74),
      makeMarker('2', 'events', 40, -74),
    ];
    const result = filterByLayer(markers, ['friends']);
    expect(result).toHaveLength(1);
    expect(result[0]._id).toBe('1');
  });

  it('returns empty array when no active layers', () => {
    const markers = [makeMarker('1', 'friends', 40, -74)];
    expect(filterByLayer(markers, [])).toHaveLength(0);
  });

  it('returns empty array when activeLayers is null', () => {
    const markers = [makeMarker('1', 'friends', 40, -74)];
    expect(filterByLayer(markers, null)).toHaveLength(0);
  });
});

describe('markerPipeline — Stage 3: sortByPriority', () => {
  it('sorts by Z_INDEX_PRIORITY descending', () => {
    const markers = [
      makeMarker('1', 'events', 40, -74),
      makeMarker('2', 'userLocation', 40, -74),
      makeMarker('3', 'friends', 40, -74),
    ];
    const sorted = sortByPriority(markers);
    expect(sorted[0]._id).toBe('2'); // userLocation: 2000
    expect(sorted[1]._id).toBe('3'); // friends: 1500
    expect(sorted[2]._id).toBe('1'); // events: 1000
  });

  it('does not mutate original array', () => {
    const markers = [
      makeMarker('1', 'events', 40, -74),
      makeMarker('2', 'userLocation', 40, -74),
    ];
    const original = [...markers];
    sortByPriority(markers);
    expect(markers).toEqual(original);
  });

  it('uses 400 as default priority for unknown types', () => {
    const markers = [
      makeMarker('1', 'unknown_type', 40, -74),
      makeMarker('2', 'friends', 40, -74),
    ];
    const sorted = sortByPriority(markers);
    expect(sorted[0]._id).toBe('2'); // friends: 1500
    expect(sorted[1]._id).toBe('1'); // unknown: 400
  });
});

describe('markerPipeline — Stage 4: applySafetyLimit', () => {
  it('limits markers to default 300', () => {
    const markers = Array.from({ length: 500 }, (_, i) => makeMarker(`${i}`, 'friends', 40, -74));
    const result = applySafetyLimit(markers);
    expect(result).toHaveLength(300);
  });

  it('respects custom limit', () => {
    const markers = Array.from({ length: 50 }, (_, i) => makeMarker(`${i}`, 'friends', 40, -74));
    const result = applySafetyLimit(markers, 10);
    expect(result).toHaveLength(10);
  });

  it('returns all markers when below limit', () => {
    const markers = [makeMarker('1', 'friends', 40, -74)];
    const result = applySafetyLimit(markers);
    expect(result).toHaveLength(1);
  });
});

describe('markerPipeline — Stage 5: runMarkerPipeline (full integration)', () => {
  const bounds = makeBounds(41, 40, -73, -75);

  it('runs all stages in sequence', () => {
    const markers = [
      makeMarker('inside-friend', 'friends', 40.5, -74),
      makeMarker('inside-event', 'events', 40.5, -74),
      makeMarker('outside', 'friends', 50, -74),
      makeMarker('inactive-layer', 'dating', 40.5, -74),
    ];
    const result = runMarkerPipeline(markers, {
      viewportBounds: bounds,
      activeLayers: ['friends', 'events'],
    });
    expect(result).toHaveLength(2);
    expect(result[0]._id).toBe('inside-friend'); // friends: 1500 > events: 1000
    expect(result[1]._id).toBe('inside-event');
  });

  it('returns empty array for null markers', () => {
    expect(runMarkerPipeline(null, { viewportBounds: bounds, activeLayers: ['friends'] })).toEqual([]);
  });

  it('returns empty array for empty markers', () => {
    expect(runMarkerPipeline([], { viewportBounds: bounds, activeLayers: ['friends'] })).toEqual([]);
  });

  it('prioritizes userLocation over all other types', () => {
    const markers = [
      makeMarker('event', 'events', 40.5, -74),
      makeMarker('me', 'userLocation', 40.5, -74),
      makeMarker('friend', 'friends', 40.5, -74),
    ];
    const result = runMarkerPipeline(markers, {
      viewportBounds: bounds,
      activeLayers: ['events', 'friends'],
    });
    expect(result[0]._id).toBe('me');
  });

  it('applies safety limit after sort', () => {
    const markers = Array.from({ length: 500 }, (_, i) =>
      makeMarker(`${i}`, 'friends', 40.5, -74)
    );
    const result = runMarkerPipeline(markers, {
      viewportBounds: bounds,
      activeLayers: ['friends'],
      limit: 100,
    });
    expect(result).toHaveLength(100);
  });

  it('works without viewport bounds (passes all through stage 1)', () => {
    const markers = [
      makeMarker('1', 'friends', 40.5, -74),
      makeMarker('2', 'friends', 99, 99),
    ];
    const result = runMarkerPipeline(markers, {
      viewportBounds: null,
      activeLayers: ['friends'],
    });
    expect(result).toHaveLength(2);
  });
});
