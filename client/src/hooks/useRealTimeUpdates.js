import { useState, useEffect, useCallback, useRef } from 'react';
import socketService from '../services/socketService';
import api from '../services/api';
import toast from 'react-hot-toast';

const POLLING_INTERVAL = 30000;

function isWithinPaddedBounds(location, bounds, padding = 0.5) {
  if (!bounds || !location) return true;
  const latSpan = bounds.north - bounds.south;
  const lngSpan = bounds.east - bounds.west;
  const padded = {
    north: bounds.north + latSpan * padding,
    south: bounds.south - latSpan * padding,
    east: bounds.east + lngSpan * padding,
    west: bounds.west - lngSpan * padding,
  };
  return (
    location.lat >= padded.south &&
    location.lat <= padded.north &&
    location.lng >= padded.west &&
    location.lng <= padded.east
  );
}

function useRealTimeUpdates(
  enabled = true,
  onLocationUpdate = null,
  onUserOnline = null,
  onUserOffline = null,
  onNewContent = null,
  onMarkerCreated = null,
  onMarkerUpdated = null,
  viewportBounds = null,
  onEventUpdated = null
) {
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [pollingActive, setPollingActive] = useState(false);

  const viewportBoundsRef = useRef(viewportBounds);
  viewportBoundsRef.current = viewportBounds;

  const onLocationUpdateRef = useRef(onLocationUpdate);
  onLocationUpdateRef.current = onLocationUpdate;

  const backgroundBufferRef = useRef(new Map());
  const offlineQueueRef = useRef([]);
  const pollingIntervalRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const lastPollTimestampRef = useRef(null);
  const pollingDataCenterRef = useRef(null);

  const startPolling = useCallback(() => {
    if (pollingIntervalRef.current) return;
    setPollingActive(true);
    toast('Switched to polling mode', { icon: '📡', duration: 3000 });

    const poll = async () => {
      const bounds = viewportBoundsRef.current;
      if (!bounds) return;
      const lat = (bounds.north + bounds.south) / 2;
      const lng = (bounds.east + bounds.west) / 2;
      pollingDataCenterRef.current = { lat, lng };

      try {
        const response = await api.get('/map/data', {
          params: { lat, lng, radius: 20000, layers: 'friends' },
          timeout: 8000,
        });

        let mapData;
        if (response.data?.success === true && response.data.data) {
          mapData = response.data.data;
        } else if (response.data && typeof response.data === 'object') {
          mapData = response.data;
        }

        if (mapData && onLocationUpdateRef.current) {
          const friends = mapData.friends || mapData.nearbyUsers || [];
          const now = Date.now();
          for (const friend of friends) {
            const loc = friend.location?.coordinates
              ? { lat: friend.location.coordinates[1], lng: friend.location.coordinates[0] }
              : friend.latitude != null
                ? { lat: friend.latitude, lng: friend.longitude }
                : null;
            if (!loc) continue;
            const id = friend._id || friend.id;
            if (!id) continue;
            const lastSeen = lastPollTimestampRef.current?.get(id);
            const updated = friend.updatedAt || friend.lastSeen;
            if (lastSeen && updated && new Date(updated).getTime() <= lastSeen) continue;
            onLocationUpdateRef.current(id, loc);
            if (!lastPollTimestampRef.current) lastPollTimestampRef.current = new Map();
            lastPollTimestampRef.current.set(id, updated ? new Date(updated).getTime() : now);
          }
        }
      } catch {
        // Silently fail — next poll will retry
      }
    };

    poll();
    pollingIntervalRef.current = setInterval(poll, POLLING_INTERVAL);
  }, []);

  const stopPolling = useCallback(() => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
    setPollingActive(false);
    lastPollTimestampRef.current = null;
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleConnect = () => {
      setConnected(true);
      setReconnecting(false);
      reconnectAttemptsRef.current = 0;
      if (pollingIntervalRef.current) {
        stopPolling();
        toast.success('Real-time updates restored', { duration: 2000 });
      } else {
        toast.success('Real-time updates connected', { duration: 2000 });
      }
      const queue = offlineQueueRef.current;
      if (queue.length > 0) {
        for (const { event, data } of queue) {
          socketService.emit(event, data);
        }
        offlineQueueRef.current = [];
      }
    };

    const handleDisconnect = () => {
      setConnected(false);
      toast.error('Real-time updates disconnected');
    };

    const handleReconnecting = (attemptNumber) => {
      setReconnecting(true);
      reconnectAttemptsRef.current = typeof attemptNumber === 'number' ? attemptNumber : reconnectAttemptsRef.current + 1;
      toast('Reconnecting...', { icon: '🔄', duration: 2000 });
    };

    const handleReconnectFailed = () => {
      setReconnecting(false);
      startPolling();
    };

    const handleError = () => {
      toast.error('Real-time connection error');
    };

    socketService.on('connect', handleConnect);
    socketService.on('disconnect', handleDisconnect);
    socketService.on('reconnecting', handleReconnecting);
    socketService.on('reconnect_failed', handleReconnectFailed);
    socketService.on('error', handleError);

    if (socketService.socket?.connected) {
      setConnected(true);
    }

    return () => {
      socketService.off('connect', handleConnect);
      socketService.off('disconnect', handleDisconnect);
      socketService.off('reconnecting', handleReconnecting);
      socketService.off('reconnect_failed', handleReconnectFailed);
      socketService.off('error', handleError);
      stopPolling();
    };
  }, [enabled, startPolling, stopPolling]);

  useEffect(() => {
    if (!enabled) return;

    const handleLocationUpdate = (data) => {
      if (!data || !data.userId || !data.location) return;

      const loc = data.location;
      const bounds = viewportBoundsRef.current;

      if (!isWithinPaddedBounds(loc, bounds)) {
        backgroundBufferRef.current.set(data.userId, loc);
        return;
      }

      if (onLocationUpdateRef.current) {
        onLocationUpdateRef.current(data.userId, loc);
      }
    };

    socketService.on('location:update', handleLocationUpdate);

    return () => {
      socketService.off('location:update', handleLocationUpdate);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !onUserOnline) return;

    const handleUserOnline = (data) => {
      if (data && data.userId) {
        onUserOnline(data.userId);
        toast(`${data.username || 'A friend'} is now online`, {
          icon: '🟢',
          duration: 3000
        });
      }
    };

    socketService.on('user:online', handleUserOnline);
    return () => { socketService.off('user:online', handleUserOnline); };
  }, [enabled, onUserOnline]);

  useEffect(() => {
    if (!enabled || !onUserOffline) return;

    const handleUserOffline = (data) => {
      if (data && data.userId) {
        onUserOffline(data.userId);
      }
    };

    socketService.on('user:offline', handleUserOffline);
    return () => { socketService.off('user:offline', handleUserOffline); };
  }, [enabled, onUserOffline]);

  useEffect(() => {
    if (!enabled || !onNewContent) return;

    const handleNewContent = (data) => {
      if (data && data.type && data.data) {
        onNewContent(data);
        const messages = {
          dating: 'New profile nearby',
          event: 'New event nearby',
          business: 'New business nearby',
          group: 'New group nearby'
        };
        toast(messages[data.type] || 'New content nearby', {
          icon: '📍',
          duration: 4000
        });
      }
    };

    socketService.on('content:new', handleNewContent);
    return () => { socketService.off('content:new', handleNewContent); };
  }, [enabled, onNewContent]);

  useEffect(() => {
    if (!enabled || !onMarkerCreated) return;

    const handleMarkerCreated = (data) => {
      if (data && data.serviceType && (data.data || data.marker)) {
        const normalized = {
          serviceType: data.serviceType,
          data: data.data || data.marker,
          location: data.location || data.marker?.location || data.data?.location
        };
        onMarkerCreated(normalized);
      }
    };

    socketService.on('marker:created', handleMarkerCreated);
    return () => { socketService.off('marker:created', handleMarkerCreated); };
  }, [enabled, onMarkerCreated]);

  useEffect(() => {
    if (!enabled || !onMarkerUpdated) return;

    const handleMarkerUpdated = (data) => {
      if (data && data.serviceType && data.markerId) {
        const normalized = {
          serviceType: data.serviceType,
          markerId: data.markerId,
          data: data.data || data.changes || {}
        };
        onMarkerUpdated(normalized);
      }
    };

    socketService.on('marker:updated', handleMarkerUpdated);
    return () => { socketService.off('marker:updated', handleMarkerUpdated); };
  }, [enabled, onMarkerUpdated]);

  useEffect(() => {
    if (!enabled || !onEventUpdated) return;

    const handleEventUpdated = (data) => {
      if (data && data.eventId) {
        onEventUpdated(data);
      }
    };

    socketService.on('event:updated', handleEventUpdated);
    return () => { socketService.off('event:updated', handleEventUpdated); };
  }, [enabled, onEventUpdated]);

  const flushViewportBuffer = useCallback((newBounds) => {
    if (!newBounds || !onLocationUpdateRef.current) return;
    const buffer = backgroundBufferRef.current;
    for (const [userId, loc] of buffer) {
      if (isWithinPaddedBounds(loc, newBounds)) {
        onLocationUpdateRef.current(userId, loc);
        buffer.delete(userId);
      }
    }
  }, []);

  const lastBroadcastRef = useRef(0);
  const BROADCAST_INTERVAL = 10000;

  const broadcastLocation = useCallback((location, ghostMode = false) => {
    if (!enabled || ghostMode) return;
    if (!location || location.lat == null || location.lng == null) return;

    const now = Date.now();
    if (now - lastBroadcastRef.current < BROADCAST_INTERVAL) return;
    lastBroadcastRef.current = now;

    const payload = {
      location: { lat: location.lat, lng: location.lng },
      timestamp: new Date().toISOString()
    };

    if (connected) {
      socketService.emit('location:update', payload);
    } else {
      offlineQueueRef.current.push({ event: 'location:update', data: payload });
    }
  }, [enabled, connected]);

  return {
    connected,
    reconnecting,
    pollingActive,
    broadcastLocation,
    flushViewportBuffer,
    bufferedCount: backgroundBufferRef.current.size,
  };
}

export default useRealTimeUpdates;
export { useRealTimeUpdates, isWithinPaddedBounds };
