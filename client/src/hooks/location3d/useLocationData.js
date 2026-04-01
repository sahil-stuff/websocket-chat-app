import { useState, useEffect, useCallback } from 'react';
import { locationAPI } from '../../services/location3d/api';
import websocket from '../../services/location3d/websocket';

/**
 * Hook for fetching and managing location data
 */
export const useLocationData = (bounds) => {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  console.log('[useLocationData] Hook called with bounds:', bounds);

  const fetchLocations = useCallback(async () => {
    console.log('[useLocationData] fetchLocations called, bounds:', bounds);
    
    if (!bounds) {
      console.log('[useLocationData] No bounds provided, skipping fetch');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      console.log('[useLocationData] Calling API with bounds:', bounds);
      const response = await locationAPI.getWithinBounds(bounds);
      console.log('[useLocationData] API response:', response);
      setLocations(response.data);
      console.log('[useLocationData] Locations set:', response.data?.length);
    } catch (err) {
      console.error('[useLocationData] Error fetching locations:', err);
      setError(err.message || 'Failed to fetch locations');
    } finally {
      setLoading(false);
    }
  }, [bounds]);

  useEffect(() => {
    fetchLocations();
  }, [fetchLocations]);

  // Setup WebSocket for real-time updates
  useEffect(() => {
    if (!bounds) return;

    websocket.connect();
    websocket.joinLocationRoom(bounds);

    const handleLocationUpdate = (data) => {
      setLocations(prev => {
        const index = prev.findIndex(loc => loc._id === data.locationId);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...data.updates };
          return updated;
        }
        return prev;
      });
    };

    websocket.on('location:updated', handleLocationUpdate);

    return () => {
      websocket.off('location:updated', handleLocationUpdate);
      websocket.leaveLocationRoom(bounds);
    };
  }, [bounds]);

  return {
    locations,
    loading,
    error,
    refetch: fetchLocations
  };
};
