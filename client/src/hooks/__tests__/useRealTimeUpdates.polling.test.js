import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

vi.mock('@/services/socketService', () => import('@/tests/mocks/socketService'));
vi.mock('@/services/api', () => import('@/tests/mocks/api'));

import { useRealTimeUpdates } from '@/hooks/useRealTimeUpdates';
import socketService from '@/services/socketService';
import api from '@/services/api';

describe('useRealTimeUpdates — polling fallback (LS2-131)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    socketService.__reset();
    api.__reset();
    socketService.socket = { connected: true };
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('WS connected state', () => {
    it('pollingActive is false when WS is connected', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      expect(result.current.pollingActive).toBe(false);
      expect(result.current.connected).toBe(true);
    });

    it('does not poll when WS is connected', () => {
      renderHook(() => useRealTimeUpdates(true));
      vi.advanceTimersByTime(60000);
      expect(api.get).not.toHaveBeenCalled();
    });
  });

  describe('WS disconnected state', () => {
    it('sets connected=false on disconnect', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('disconnect');
      });
      expect(result.current.connected).toBe(false);
    });

    it('does not immediately start polling on disconnect (waits for reconnect_failed)', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('disconnect');
      });
      expect(result.current.pollingActive).toBe(false);
    });
  });

  describe('polling activation after reconnect_failed', () => {
    it('activates polling after reconnect_failed event', () => {
      const { result } = renderHook(() =>
        useRealTimeUpdates(true, null, null, null, null, null, null, {
          north: 41, south: 40, east: -73, west: -75
        })
      );

      act(() => {
        socketService.__simulateEvent('disconnect');
        socketService.__simulateEvent('reconnect_failed');
      });

      expect(result.current.pollingActive).toBe(true);
      expect(result.current.reconnecting).toBe(false);
    });

    it('calls GET /map/data immediately on polling activation', async () => {
      api.__setResponse('GET', '/map/data', {
        data: { success: true, data: { friends: [] } }
      });

      renderHook(() =>
        useRealTimeUpdates(true, vi.fn(), null, null, null, null, null, {
          north: 41, south: 40, east: -73, west: -75
        })
      );

      act(() => {
        socketService.__simulateEvent('reconnect_failed');
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(api.get).toHaveBeenCalledWith('/map/data', expect.objectContaining({
        params: expect.objectContaining({
          lat: 40.5,
          lng: -74,
          radius: 20000,
          layers: 'friends',
        }),
      }));
    });

    it('polls every 30 seconds', async () => {
      api.__setResponse('GET', '/map/data', {
        data: { success: true, data: { friends: [] } }
      });

      renderHook(() =>
        useRealTimeUpdates(true, vi.fn(), null, null, null, null, null, {
          north: 41, south: 40, east: -73, west: -75
        })
      );

      act(() => {
        socketService.__simulateEvent('reconnect_failed');
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(api.get).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(30000);
      });

      expect(api.get).toHaveBeenCalledTimes(2);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(30000);
      });

      expect(api.get).toHaveBeenCalledTimes(3);
    });

    it('delivers friend location updates from poll response', async () => {
      const onLocationUpdate = vi.fn();
      api.__setResponse('GET', '/map/data', {
        data: {
          success: true,
          data: {
            friends: [
              { _id: 'f1', location: { coordinates: [-74.0, 40.7] }, updatedAt: '2026-06-03T12:00:00Z' },
              { _id: 'f2', location: { coordinates: [-73.9, 40.8] }, updatedAt: '2026-06-03T12:00:00Z' },
            ]
          }
        }
      });

      renderHook(() =>
        useRealTimeUpdates(true, onLocationUpdate, null, null, null, null, null, {
          north: 41, south: 40, east: -73, west: -75
        })
      );

      act(() => {
        socketService.__simulateEvent('reconnect_failed');
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(onLocationUpdate).toHaveBeenCalledWith('f1', { lat: 40.7, lng: -74.0 });
      expect(onLocationUpdate).toHaveBeenCalledWith('f2', { lat: 40.8, lng: -73.9 });
    });

    it('deduplicates — does not re-deliver unchanged positions', async () => {
      const onLocationUpdate = vi.fn();
      api.__setResponse('GET', '/map/data', {
        data: {
          success: true,
          data: {
            friends: [
              { _id: 'f1', location: { coordinates: [-74.0, 40.7] }, updatedAt: '2026-06-03T12:00:00Z' },
            ]
          }
        }
      });

      renderHook(() =>
        useRealTimeUpdates(true, onLocationUpdate, null, null, null, null, null, {
          north: 41, south: 40, east: -73, west: -75
        })
      );

      act(() => {
        socketService.__simulateEvent('reconnect_failed');
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(onLocationUpdate).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(30000);
      });

      // Same updatedAt → no re-delivery
      expect(onLocationUpdate).toHaveBeenCalledTimes(1);
    });
  });

  describe('WS reconnect stops polling', () => {
    it('stops polling when WS reconnects', async () => {
      api.__setResponse('GET', '/map/data', {
        data: { success: true, data: { friends: [] } }
      });

      const { result } = renderHook(() =>
        useRealTimeUpdates(true, vi.fn(), null, null, null, null, null, {
          north: 41, south: 40, east: -73, west: -75
        })
      );

      act(() => {
        socketService.__simulateEvent('reconnect_failed');
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(result.current.pollingActive).toBe(true);
      expect(api.get).toHaveBeenCalledTimes(1);

      // WS reconnects
      act(() => {
        socketService.__simulateEvent('connect');
      });

      expect(result.current.pollingActive).toBe(false);
      expect(result.current.connected).toBe(true);

      // No further polling
      await act(async () => {
        await vi.advanceTimersByTimeAsync(60000);
      });

      expect(api.get).toHaveBeenCalledTimes(1);
    });

    it('resets reconnect attempt counter on successful connect', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));

      act(() => {
        socketService.__simulateEvent('reconnecting', 3);
      });
      expect(result.current.reconnecting).toBe(true);

      act(() => {
        socketService.__simulateEvent('connect');
      });
      expect(result.current.reconnecting).toBe(false);
      expect(result.current.connected).toBe(true);
    });
  });

  describe('polling does not activate without viewport', () => {
    it('does not call API when viewportBounds is null', async () => {
      renderHook(() =>
        useRealTimeUpdates(true, vi.fn(), null, null, null, null, null, null)
      );

      act(() => {
        socketService.__simulateEvent('reconnect_failed');
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(30000);
      });

      expect(api.get).not.toHaveBeenCalled();
    });
  });

  describe('cleanup on unmount', () => {
    it('stops polling interval on unmount', async () => {
      api.__setResponse('GET', '/map/data', {
        data: { success: true, data: { friends: [] } }
      });

      const { unmount } = renderHook(() =>
        useRealTimeUpdates(true, vi.fn(), null, null, null, null, null, {
          north: 41, south: 40, east: -73, west: -75
        })
      );

      act(() => {
        socketService.__simulateEvent('reconnect_failed');
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      expect(api.get).toHaveBeenCalledTimes(1);

      unmount();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(60000);
      });

      expect(api.get).toHaveBeenCalledTimes(1);
    });
  });

  describe('polling resilience', () => {
    it('continues polling after API error', async () => {
      api.__setError('GET', '/map/data', 'Network error');

      renderHook(() =>
        useRealTimeUpdates(true, vi.fn(), null, null, null, null, null, {
          north: 41, south: 40, east: -73, west: -75
        })
      );

      act(() => {
        socketService.__simulateEvent('reconnect_failed');
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });

      // First call failed
      expect(api.get).toHaveBeenCalledTimes(1);

      // Reset to success for next poll
      api.__reset();
      api.__setResponse('GET', '/map/data', {
        data: { success: true, data: { friends: [] } }
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(30000);
      });

      // Second call attempted (polling continued despite previous error)
      expect(api.get).toHaveBeenCalledTimes(1);
    });
  });
});
