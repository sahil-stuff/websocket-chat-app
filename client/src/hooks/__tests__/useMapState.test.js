import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import useMapState from '@/hooks/useMapState';
import { computeAdaptiveRadius } from '@/components/map/v2/computeAdaptiveRadius';

describe('useMapState', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns default center when no saved state', () => {
    const { result } = renderHook(() => useMapState());
    expect(result.current.viewportCenter).toEqual({ lat: 40.7128, lng: -74.006 });
    expect(result.current.dataCenter).toEqual({ lat: 40.7128, lng: -74.006 });
  });

  it('returns default zoom and adaptive radius for that zoom', () => {
    const { result } = renderHook(() => useMapState());
    expect(result.current.mapZoom).toBe(13);
    expect(result.current.distanceRadius).toBe(computeAdaptiveRadius(13));
  });

  it('initializes ghost mode as false', () => {
    const { result } = renderHook(() => useMapState());
    expect(result.current.ghostMode).toBe(false);
  });

  it('restores state from localStorage and computes adaptive radius from zoom', () => {
    const saved = {
      viewportCenter: { lat: 51.5074, lng: -0.1278 },
      dataCenter: { lat: 51.5074, lng: -0.1278 },
      zoom: 15,
      distanceRadius: 5000,
      ghostMode: true,
    };
    localStorage.setItem('mapState', JSON.stringify(saved));

    const { result } = renderHook(() => useMapState());
    expect(result.current.viewportCenter).toEqual({ lat: 51.5074, lng: -0.1278 });
    expect(result.current.mapZoom).toBe(15);
    expect(result.current.distanceRadius).toBe(computeAdaptiveRadius(15));
    expect(result.current.ghostMode).toBe(true);
  });

  it('validates setViewportCenter rejects invalid coordinates', () => {
    const { result } = renderHook(() => useMapState());
    act(() => {
      result.current.setViewportCenter({ lat: 999, lng: -74.006 });
    });
    expect(result.current.viewportCenter).toEqual({ lat: 40.7128, lng: -74.006 });
  });

  it('validates setMapZoom clamps to valid range', () => {
    const { result } = renderHook(() => useMapState());
    act(() => {
      result.current.setMapZoom(25);
    });
    expect(result.current.mapZoom).toBe(18);
  });

  it('setMapZoom updates distanceRadius adaptively', () => {
    const { result } = renderHook(() => useMapState());
    act(() => {
      result.current.setMapZoom(18);
    });
    expect(result.current.distanceRadius).toBe(computeAdaptiveRadius(18));
    act(() => {
      result.current.setMapZoom(10);
    });
    expect(result.current.distanceRadius).toBe(computeAdaptiveRadius(10));
  });

  it('validates setDistanceRadius rejects out-of-range values', () => {
    const { result } = renderHook(() => useMapState());
    const initialRadius = result.current.distanceRadius;
    act(() => {
      result.current.setDistanceRadius(100);
    });
    expect(result.current.distanceRadius).toBe(initialRadius);
    act(() => {
      result.current.setDistanceRadius(100000);
    });
    expect(result.current.distanceRadius).toBe(initialRadius);
  });

  it('resets state to defaults', () => {
    const { result } = renderHook(() => useMapState());
    act(() => {
      result.current.setMapZoom(16);
      result.current.setGhostMode(true);
    });
    expect(result.current.mapZoom).toBe(16);
    expect(result.current.ghostMode).toBe(true);

    act(() => {
      result.current.resetState();
    });
    expect(result.current.mapZoom).toBe(13);
    expect(result.current.ghostMode).toBe(false);
    expect(result.current.distanceRadius).toBe(computeAdaptiveRadius(13));
  });

  it('provides backward-compatible mapCenter alias', () => {
    const { result } = renderHook(() => useMapState());
    expect(result.current.mapCenter).toEqual(result.current.viewportCenter);
  });
});
