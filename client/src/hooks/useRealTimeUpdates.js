import { useState, useEffect, useCallback, useRef } from 'react';
import socketService from '../services/socketService';
import toast from 'react-hot-toast';

/**
 * Custom hook for real-time map updates via WebSocket
 * Handles location updates, online/offline status, and new content notifications
 */
function useRealTimeUpdates(
  enabled = true,
  onLocationUpdate = null,
  onUserOnline = null,
  onUserOffline = null,
  onNewContent = null
) {
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);

  // Handle connection events
  useEffect(() => {
    if (!enabled) return;

    const handleConnect = () => {
      console.log('[useRealTimeUpdates] Connected to WebSocket');
      setConnected(true);
      setReconnecting(false);
      toast.success('Real-time updates connected', { duration: 2000 });
    };

    const handleDisconnect = () => {
      console.log('[useRealTimeUpdates] Disconnected from WebSocket');
      setConnected(false);
      toast.error('Real-time updates disconnected');
    };

    const handleReconnecting = (attemptNumber) => {
      console.log(`[useRealTimeUpdates] Reconnecting... (attempt ${attemptNumber})`);
      setReconnecting(true);
      toast('Reconnecting...', { icon: '🔄', duration: 2000 });
    };

    const handleReconnectFailed = () => {
      console.error('[useRealTimeUpdates] Reconnection failed');
      setReconnecting(false);
      toast.error('Failed to reconnect. Please refresh the page.');
    };

    const handleError = (error) => {
      console.error('[useRealTimeUpdates] WebSocket error:', error);
      toast.error('Real-time connection error');
    };

    // Register connection event handlers
    socketService.on('connect', handleConnect);
    socketService.on('disconnect', handleDisconnect);
    socketService.on('reconnecting', handleReconnecting);
    socketService.on('reconnect_failed', handleReconnectFailed);
    socketService.on('error', handleError);

    // Check initial connection state
    if (socketService.socket?.connected) {
      setConnected(true);
    }

    return () => {
      socketService.off('connect', handleConnect);
      socketService.off('disconnect', handleDisconnect);
      socketService.off('reconnecting', handleReconnecting);
      socketService.off('reconnect_failed', handleReconnectFailed);
      socketService.off('error', handleError);
    };
  }, [enabled]);

  // Handle location updates
  useEffect(() => {
    if (!enabled || !onLocationUpdate) return;

    const handleLocationUpdate = (data) => {
      console.log('[useRealTimeUpdates] Location update:', data);
      
      if (data && data.userId && data.location) {
        onLocationUpdate(data.userId, data.location);
      }
    };

    socketService.on('location:update', handleLocationUpdate);

    return () => {
      socketService.off('location:update', handleLocationUpdate);
    };
  }, [enabled, onLocationUpdate]);

  // Handle user online status
  useEffect(() => {
    if (!enabled || !onUserOnline) return;

    const handleUserOnline = (data) => {
      console.log('[useRealTimeUpdates] User online:', data);
      
      if (data && data.userId) {
        onUserOnline(data.userId);
        toast(`${data.username || 'A friend'} is now online`, {
          icon: '🟢',
          duration: 3000
        });
      }
    };

    socketService.on('user:online', handleUserOnline);

    return () => {
      socketService.off('user:online', handleUserOnline);
    };
  }, [enabled, onUserOnline]);

  // Handle user offline status
  useEffect(() => {
    if (!enabled || !onUserOffline) return;

    const handleUserOffline = (data) => {
      console.log('[useRealTimeUpdates] User offline:', data);
      
      if (data && data.userId) {
        onUserOffline(data.userId);
      }
    };

    socketService.on('user:offline', handleUserOffline);

    return () => {
      socketService.off('user:offline', handleUserOffline);
    };
  }, [enabled, onUserOffline]);

  // Handle new content notifications
  useEffect(() => {
    if (!enabled || !onNewContent) return;

    const handleNewContent = (data) => {
      console.log('[useRealTimeUpdates] New content:', data);
      
      if (data && data.type && data.data) {
        onNewContent(data);
        
        // Show notification based on content type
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

    return () => {
      socketService.off('content:new', handleNewContent);
    };
  }, [enabled, onNewContent]);

  // Broadcast user's location (throttled — max once per 10 seconds)
  const lastBroadcastRef = useRef(0);
  const BROADCAST_INTERVAL = 10000; // 10 seconds

  const broadcastLocation = useCallback((location, ghostMode = false) => {
    if (!enabled || !connected || ghostMode) return;
    if (!location || location.lat == null || location.lng == null) return;

    const now = Date.now();
    if (now - lastBroadcastRef.current < BROADCAST_INTERVAL) return;
    lastBroadcastRef.current = now;

    console.log('[useRealTimeUpdates] Broadcasting location:', location);
    
    socketService.emit('location:update', {
      location: {
        lat: location.lat,
        lng: location.lng
      },
      timestamp: new Date().toISOString()
    });
  }, [enabled, connected]);

  return {
    connected,
    reconnecting,
    broadcastLocation
  };
}

export default useRealTimeUpdates;
export { useRealTimeUpdates };
