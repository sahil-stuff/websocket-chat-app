import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('@/services/socketService', () => import('@/tests/mocks/socketService'));

import { useRealTimeUpdates, isWithinPaddedBounds } from '@/hooks/useRealTimeUpdates';
import socketService from '@/services/socketService';

describe('useRealTimeUpdates — viewport filter (LS2-072)', () => {
  beforeEach(() => {
    socketService.__reset();
    socketService.socket = { connected: true };
  });

  describe('isWithinPaddedBounds', () => {
    const bounds = { north: 41, south: 40, east: -73, west: -75 };

    it('returns true when location is inside bounds', () => {
      expect(isWithinPaddedBounds({ lat: 40.5, lng: -74 }, bounds)).toBe(true);
    });

    it('returns true when location is within 50% padding', () => {
      expect(isWithinPaddedBounds({ lat: 41.4, lng: -74 }, bounds)).toBe(true);
    });

    it('returns false when location is outside padded bounds', () => {
      expect(isWithinPaddedBounds({ lat: 42, lng: -74 }, bounds)).toBe(false);
    });

    it('returns false when location is far south of padded bounds', () => {
      expect(isWithinPaddedBounds({ lat: 38, lng: -74 }, bounds)).toBe(false);
    });

    it('returns false when location is far east of padded bounds', () => {
      expect(isWithinPaddedBounds({ lat: 40.5, lng: -71 }, bounds)).toBe(false);
    });

    it('returns true when bounds is null (passes all through)', () => {
      expect(isWithinPaddedBounds({ lat: 99, lng: 99 }, null)).toBe(true);
    });

    it('returns true when location is null (defensive)', () => {
      expect(isWithinPaddedBounds(null, bounds)).toBe(true);
    });

    it('uses custom padding factor', () => {
      expect(isWithinPaddedBounds({ lat: 41, lng: -74 }, bounds, 0)).toBe(true);
      expect(isWithinPaddedBounds({ lat: 41.01, lng: -74 }, bounds, 0)).toBe(false);
    });
  });

  describe('viewport filter integration', () => {
    it('discards location updates for users outside viewport', () => {
      const onLocationUpdate = vi.fn();
      const bounds = { north: 41, south: 40, east: -73, west: -75 };

      renderHook(() => useRealTimeUpdates(true, onLocationUpdate, null, null, null, null, null, bounds));

      act(() => {
        socketService.__simulateEvent('location:update', {
          userId: 'user-far-away',
          location: { lat: 50, lng: -74 },
        });
      });

      expect(onLocationUpdate).not.toHaveBeenCalled();
    });

    it('processes location updates for users inside viewport', () => {
      const onLocationUpdate = vi.fn();
      const bounds = { north: 41, south: 40, east: -73, west: -75 };

      renderHook(() => useRealTimeUpdates(true, onLocationUpdate, null, null, null, null, null, bounds));

      act(() => {
        socketService.__simulateEvent('location:update', {
          userId: 'user-nearby',
          location: { lat: 40.5, lng: -74 },
        });
      });

      expect(onLocationUpdate).toHaveBeenCalledWith('user-nearby', { lat: 40.5, lng: -74 });
    });

    it('processes updates when no viewport bounds set (null)', () => {
      const onLocationUpdate = vi.fn();

      renderHook(() => useRealTimeUpdates(true, onLocationUpdate, null, null, null, null, null, null));

      act(() => {
        socketService.__simulateEvent('location:update', {
          userId: 'user-anywhere',
          location: { lat: 99, lng: 99 },
        });
      });

      expect(onLocationUpdate).toHaveBeenCalledWith('user-anywhere', { lat: 99, lng: 99 });
    });

    it('flushes buffered updates when viewport changes to include them', () => {
      const onLocationUpdate = vi.fn();
      const narrowBounds = { north: 41, south: 40, east: -73, west: -75 };
      const wideBounds = { north: 55, south: 35, east: -70, west: -80 };

      const { result } = renderHook(() =>
        useRealTimeUpdates(true, onLocationUpdate, null, null, null, null, null, narrowBounds)
      );

      act(() => {
        socketService.__simulateEvent('location:update', {
          userId: 'user-buffered',
          location: { lat: 50, lng: -74 },
        });
      });

      expect(onLocationUpdate).not.toHaveBeenCalled();

      act(() => {
        result.current.flushViewportBuffer(wideBounds);
      });

      expect(onLocationUpdate).toHaveBeenCalledWith('user-buffered', { lat: 50, lng: -74 });
    });

    it('does not flush buffered updates still outside new viewport', () => {
      const onLocationUpdate = vi.fn();
      const narrowBounds = { north: 41, south: 40, east: -73, west: -75 };
      const slightlyWider = { north: 42, south: 39, east: -72, west: -76 };

      const { result } = renderHook(() =>
        useRealTimeUpdates(true, onLocationUpdate, null, null, null, null, null, narrowBounds)
      );

      act(() => {
        socketService.__simulateEvent('location:update', {
          userId: 'user-very-far',
          location: { lat: 80, lng: -74 },
        });
      });

      act(() => {
        result.current.flushViewportBuffer(slightlyWider);
      });

      expect(onLocationUpdate).not.toHaveBeenCalled();
    });
  });
});
