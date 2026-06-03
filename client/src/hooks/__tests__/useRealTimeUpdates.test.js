import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('@/services/socketService', () => import('@/tests/mocks/socketService'));

import { useRealTimeUpdates } from '@/hooks/useRealTimeUpdates';
import socketService from '@/services/socketService';

describe('useRealTimeUpdates — core lifecycle (LS2-063)', () => {
  beforeEach(() => {
    socketService.__reset();
    socketService.socket = { connected: true };
  });

  describe('connection state', () => {
    it('initializes as disconnected when socket not connected', () => {
      socketService.socket = { connected: false };
      const { result } = renderHook(() => useRealTimeUpdates(true));
      expect(result.current.connected).toBe(false);
    });

    it('initializes as connected when socket already connected', () => {
      socketService.socket = { connected: true };
      const { result } = renderHook(() => useRealTimeUpdates(true));
      expect(result.current.connected).toBe(true);
    });

    it('sets connected=true on connect event', () => {
      socketService.socket = { connected: false };
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('connect');
      });
      expect(result.current.connected).toBe(true);
    });

    it('sets connected=false on disconnect event', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('disconnect');
      });
      expect(result.current.connected).toBe(false);
    });

    it('sets reconnecting=true on reconnecting event', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('reconnecting', 1);
      });
      expect(result.current.reconnecting).toBe(true);
    });

    it('clears reconnecting on connect after reconnect', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('reconnecting', 1);
      });
      expect(result.current.reconnecting).toBe(true);
      act(() => {
        socketService.__simulateEvent('connect');
      });
      expect(result.current.reconnecting).toBe(false);
    });
  });

  describe('enabled flag', () => {
    it('does not register listeners when disabled', () => {
      renderHook(() => useRealTimeUpdates(false));
      expect(socketService.on).not.toHaveBeenCalled();
    });

    it('registers listeners when enabled', () => {
      renderHook(() => useRealTimeUpdates(true));
      expect(socketService.on).toHaveBeenCalled();
    });
  });

  describe('marker:created', () => {
    it('calls onMarkerCreated with normalized payload', () => {
      const onMarkerCreated = vi.fn();
      renderHook(() => useRealTimeUpdates(true, null, null, null, null, onMarkerCreated));
      act(() => {
        socketService.__simulateEvent('marker:created', {
          serviceType: 'events',
          data: { _id: 'e1', name: 'Party' },
          location: { lat: 40, lng: -74 },
        });
      });
      expect(onMarkerCreated).toHaveBeenCalledWith({
        serviceType: 'events',
        data: { _id: 'e1', name: 'Party' },
        location: { lat: 40, lng: -74 },
      });
    });

    it('ignores malformed marker:created events', () => {
      const onMarkerCreated = vi.fn();
      renderHook(() => useRealTimeUpdates(true, null, null, null, null, onMarkerCreated));
      act(() => {
        socketService.__simulateEvent('marker:created', { noServiceType: true });
      });
      expect(onMarkerCreated).not.toHaveBeenCalled();
    });
  });

  describe('marker:updated', () => {
    it('calls onMarkerUpdated with normalized payload', () => {
      const onMarkerUpdated = vi.fn();
      renderHook(() => useRealTimeUpdates(true, null, null, null, null, null, onMarkerUpdated));
      act(() => {
        socketService.__simulateEvent('marker:updated', {
          serviceType: 'events',
          markerId: 'e1',
          data: { name: 'Updated Party' },
        });
      });
      expect(onMarkerUpdated).toHaveBeenCalledWith({
        serviceType: 'events',
        markerId: 'e1',
        data: { name: 'Updated Party' },
      });
    });
  });

  describe('broadcastLocation', () => {
    it('emits location:update with coordinates', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('connect');
      });
      act(() => {
        result.current.broadcastLocation({ lat: 40.7, lng: -74.0 });
      });
      expect(socketService.emit).toHaveBeenCalledWith('location:update', expect.objectContaining({
        location: { lat: 40.7, lng: -74.0 },
      }));
    });

    it('does not broadcast in ghost mode', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('connect');
      });
      act(() => {
        result.current.broadcastLocation({ lat: 40.7, lng: -74.0 }, true);
      });
      expect(socketService.emit).not.toHaveBeenCalled();
    });

    it('does not broadcast when disabled', () => {
      const { result } = renderHook(() => useRealTimeUpdates(false));
      act(() => {
        result.current.broadcastLocation({ lat: 40.7, lng: -74.0 });
      });
      expect(socketService.emit).not.toHaveBeenCalled();
    });

    it('throttles broadcasts to 10s interval', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('connect');
      });
      act(() => {
        result.current.broadcastLocation({ lat: 40.7, lng: -74.0 });
      });
      expect(socketService.emit).toHaveBeenCalledTimes(1);
      act(() => {
        result.current.broadcastLocation({ lat: 40.8, lng: -74.1 });
      });
      expect(socketService.emit).toHaveBeenCalledTimes(1);
    });

    it('rejects null/undefined location', () => {
      const { result } = renderHook(() => useRealTimeUpdates(true));
      act(() => {
        socketService.__simulateEvent('connect');
      });
      act(() => {
        result.current.broadcastLocation(null);
      });
      expect(socketService.emit).not.toHaveBeenCalled();
    });
  });

  describe('user online/offline', () => {
    it('calls onUserOnline when user comes online', () => {
      const onUserOnline = vi.fn();
      renderHook(() => useRealTimeUpdates(true, null, onUserOnline));
      act(() => {
        socketService.__simulateEvent('user:online', { userId: 'u1', username: 'Alice' });
      });
      expect(onUserOnline).toHaveBeenCalledWith('u1');
    });

    it('calls onUserOffline when user goes offline', () => {
      const onUserOffline = vi.fn();
      renderHook(() => useRealTimeUpdates(true, null, null, onUserOffline));
      act(() => {
        socketService.__simulateEvent('user:offline', { userId: 'u2' });
      });
      expect(onUserOffline).toHaveBeenCalledWith('u2');
    });
  });

  describe('content:new', () => {
    it('calls onNewContent for new content events', () => {
      const onNewContent = vi.fn();
      renderHook(() => useRealTimeUpdates(true, null, null, null, onNewContent));
      act(() => {
        socketService.__simulateEvent('content:new', { type: 'event', data: { name: 'Concert' } });
      });
      expect(onNewContent).toHaveBeenCalledWith({ type: 'event', data: { name: 'Concert' } });
    });
  });

  describe('cleanup', () => {
    it('removes listeners on unmount', () => {
      const { unmount } = renderHook(() => useRealTimeUpdates(true));
      unmount();
      expect(socketService.off).toHaveBeenCalled();
    });
  });
});
