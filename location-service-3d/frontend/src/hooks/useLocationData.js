import { useState, useEffect, useCallback } from 'react';
import { locationAPI } from '../services/api';
import websocket from '../services/websocket';

/**
 * Hook for fetching and managing location data
 */
export const useLocationData = (bounds) => {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchLocations = useCallback(async () => {
    if (!bounds) return;

    setLoading(true);
    setError(null);

    try {
      const response = await locationAPI.getWithinBounds(bounds);
      setLocations(response.data);
    } catch (err) {
      setError(err.message || 'Failed to fetch locations');
      console.error('Error fetching locations:', err);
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
