import { useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';
import { smoothPosition } from '../utils/locationUtils';

/**
 * Custom hook to fetch and manage map data
 * Reuses existing api service for consistency
 * 
 * Enhanced features:
 * - Support for friends and groups layers
 * - Debounced fetching (100ms on map movement)
 * - Batch loading (100 markers at a time)
 * - Improved cache invalidation (60s TTL)
 * - Error handling and retry logic
 * - Position smoothing to prevent GPS jitter
 */
function useMapData(center, radius = 10000, layers = ['dating', 'events', 'businesses'], filters = {}) {
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const cacheRef = useRef(new Map());
  const abortControllerRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const retryCountRef = useRef(0);
  const previousPositionsRef = useRef(new Map()); // Store previous positions for smoothing

  const fetchData = useCallback(async (immediate = false) => {
    if (!center || !center.lat || !center.lng) {
      console.log('[useMapData] No center coordinates, skipping fetch');
      return;
    }

    // Create cache key
    const cacheKey = `${center.lat.toFixed(4)},${center.lng.toFixed(4)},${radius},${layers.join(',')}`;
    
    // Check cache first (60 second TTL)
    const cached = cacheRef.current.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 60000) {
      console.log('[useMapData] Using cached data');
      setMarkers(cached.data);
      setLoading(false);
      return;
    }

    // Debounce logic: wait 100ms before fetching (unless immediate)
    if (!immediate) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      
      debounceTimerRef.current = setTimeout(() => {
        fetchData(true);
      }, 100);
      return;
    }

    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController();

    try {
      setLoading(true);
      setError(null);

      console.log('[useMapData] Fetching map data:', {
        center,
        radius,
        layers,
        filters
      });

      // Use existing api service (DRY principle)
      const response = await api.get('/map/data', {
        params: {
          lat: center.lat,
          lng: center.lng,
          radius,
          layers: layers.join(','),
          ...filters
        },
        signal: abortControllerRef.current.signal,
        timeout: 10000 // 10 second timeout
      });

      console.log('[useMapData] API response:', response.data);

      // Handle both response formats:
      // 1. {success: true, data: {...}} - standard format
      // 2. {...} - direct data (backward compatibility)
      let mapData;
      if (response.data && typeof response.data === 'object') {
        if (response.data.success === true && response.data.data) {
          // Standard format
          mapData = response.data.data;
        } else if (response.data.success === false) {
          // Error response
          console.error('[useMapData] API returned success=false:', response.data);
          throw new Error(response.data.message || 'Failed to fetch map data');
        } else {
          // Direct data format (backward compatibility)
          mapData = response.data;
        }
      } else {
        throw new Error('Invalid response format');
      }

      // Transform markers with batch loading (100 at a time) and position smoothing
      const transformedMarkers = await transformToMarkersBatched(mapData, previousPositionsRef);
      
      console.log('[useMapData] Transformed markers:', transformedMarkers.length);
      
      // Cache the result with 60s TTL
      cacheRef.current.set(cacheKey, {
        data: transformedMarkers,
        timestamp: Date.now()
      });

      // Clean up old cache entries (keep only last 10)
      if (cacheRef.current.size > 10) {
        const entries = Array.from(cacheRef.current.entries());
        entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
        entries.slice(0, entries.length - 10).forEach(([key]) => {
          cacheRef.current.delete(key);
        });
      }

      setMarkers(transformedMarkers);
      retryCountRef.current = 0; // Reset retry count on success
    } catch (err) {
      if (err.name !== 'AbortError' && err.name !== 'CanceledError') {
        console.error('Map data fetch error:', err);
        console.error('Error details:', {
          message: err.message,
          response: err.response?.data,
          status: err.response?.status
        });
        
        // Determine error message
        let errorMessage = 'Failed to load map data';
        if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
          errorMessage = 'Request timed out. Please check your connection and try again.';
        } else if (err.response?.status >= 500) {
          errorMessage = 'Server error. Please try again later.';
        } else if (!navigator.onLine) {
          errorMessage = 'You are offline. Please check your internet connection.';
        } else if (err.response?.data?.message) {
          errorMessage = err.response.data.message;
        } else if (err.message) {
          errorMessage = err.message;
        }
        
        setError(errorMessage);
        
        // Auto-retry logic (max 3 attempts with exponential backoff)
        if (retryCountRef.current < 3 && err.response?.status >= 500) {
          retryCountRef.current++;
          const delay = Math.pow(2, retryCountRef.current) * 1000; // 2s, 4s, 8s
          console.log(`[useMapData] Auto-retrying in ${delay}ms (attempt ${retryCountRef.current}/3)`);
          setTimeout(() => fetchData(true), delay);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [center?.lat, center?.lng, radius, layers.join(','), JSON.stringify(filters)]);

  useEffect(() => {
    fetchData();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [fetchData]);

  const refetch = useCallback(() => {
    // Clear cache for current location
    cacheRef.current.clear();
    retryCountRef.current = 0; // Reset retry count
    fetchData(true); // Immediate fetch, no debounce
  }, [fetchData]);

  return {
    markers,
    loading,
    error,
    refetch
  };
}

export { useMapData }; // Named export for compatibility

/**
 * Transform API response to marker format with batch loading
 * Processes markers in batches of 100 to avoid blocking the UI
 * Applies position smoothing to prevent GPS jitter
 */
async function transformToMarkersBatched(apiData, previousPositionsRef) {
  const BATCH_SIZE = 100;
  const allMarkers = [];
  
  // Collect all items to process
  const items = [];
  
  if (apiData.dating && Array.isArray(apiData.dating)) {
    items.push(...apiData.dating.map(item => ({ type: 'dating', data: item })));
  }
  if (apiData.events && Array.isArray(apiData.events)) {
    items.push(...apiData.events.map(item => ({ type: 'event', data: item })));
  }
  if (apiData.businesses && Array.isArray(apiData.businesses)) {
    items.push(...apiData.businesses.map(item => ({ type: 'business', data: item })));
  }
  if (apiData.users && Array.isArray(apiData.users)) {
    items.push(...apiData.users.map(item => ({ type: 'user', data: item })));
  }
  if (apiData.groups && Array.isArray(apiData.groups)) {
    items.push(...apiData.groups.map(item => ({ type: 'group', data: item })));
  }
  
  // Process in batches
  for (let i = 0; i < items.length; i += BATCH_SIZE) {
    const batch = items.slice(i, i + BATCH_SIZE);
    
    // Process batch with position smoothing
    const batchMarkers = batch.map(({ type, data }) => {
      return transformItemToMarker(type, data, previousPositionsRef);
    }).filter(marker => marker !== null);
    
    allMarkers.push(...batchMarkers);
    
    // Yield to browser between batches (non-blocking)
    if (i + BATCH_SIZE < items.length) {
      await new Promise(resolve => setTimeout(resolve, 0));
    }
  }
  
  return allMarkers;
}

/**
 * Transform a single item to marker format with position smoothing
 */
function transformItemToMarker(type, item, previousPositionsRef) {
  // Extract coordinates
  let lat, lng;
  
  if (item.location && item.location.coordinates) {
    // Nested format: location.coordinates = [lng, lat]
    lat = item.location.coordinates[1];
    lng = item.location.coordinates[0];
  } else if (item.latitude !== undefined && item.longitude !== undefined) {
    // Direct format: latitude, longitude
    lat = item.latitude;
    lng = item.longitude;
  } else {
    // Skip items without location
    console.warn(`[transformItemToMarker] ${type} missing location:`, item._id || item.id);
    return null;
  }
  
  // Validate coordinates
  if (typeof lat !== 'number' || typeof lng !== 'number' || 
      lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    console.warn(`[transformItemToMarker] Invalid coordinates for ${type}:`, { lat, lng });
    return null;
  }
  
  // Apply position smoothing to prevent GPS jitter
  const markerId = `${type}-${item._id || item.id}`;
  const newPosition = { lat, lng };
  const previousPosition = previousPositionsRef.current.get(markerId);
  
  // Only update position if moved more than 20 meters (prevents GPS jitter)
  const smoothedPosition = smoothPosition(newPosition, previousPosition, 20);
  
  // Store smoothed position for next update
  previousPositionsRef.current.set(markerId, smoothedPosition);
  
  const baseMarker = {
    id: markerId,
    type,
    position: smoothedPosition
  };
  
  // Type-specific data transformation
  switch (type) {
    case 'dating':
      return {
        ...baseMarker,
        data: {
          ...item,
          _id: item._id || item.id,
          displayName: item.displayName || item.mainProfile?.username || 'Anonymous',
          age: item.age,
          photos: item.photos || [],
          avatar: item.mainProfile?.avatar || item.primaryPhoto,
          distance: item.distance,
          compatibilityScore: item.compatibilityScore || 0,
          isOnline: item.mainProfile?.isOnline || item.isOnline || false,
          hasStory: false
        },
        layer: 'dating'
      };
      
    case 'event':
      return {
        ...baseMarker,
        data: {
          ...item,
          _id: item._id || item.id,
          name: item.name || item.title,
          date: item.date || item.startDate,
          attendees: item.attendees || [],
          distance: item.distance,
          category: item.category,
          coverImage: item.coverImage
        },
        layer: 'events'
      };
      
    case 'business':
      return {
        ...baseMarker,
        data: {
          ...item,
          _id: item._id || item.id,
          name: item.name,
          category: item.category,
          rating: item.rating || 0,
          distance: item.distance,
          photos: item.photos || [],
          contact: item.contact
        },
        layer: 'businesses'
      };
      
    case 'user':
      return {
        ...baseMarker,
        data: {
          ...item,
          _id: item._id || item.id,
          displayName: item.username || item.displayName,
          avatar: item.avatar,
          isOnline: item.isOnline || false,
          distance: item.distance,
          mutualFriends: item.mutualFriends
        },
        layer: 'friends'
      };
      
    case 'group':
      return {
        ...baseMarker,
        data: {
          ...item,
          _id: item._id || item.id,
          name: item.name,
          description: item.description,
          coverImage: item.coverImage,
          memberCount: item.memberCount || item.members?.length || 0,
          members: item.members || [],
          isPublic: item.isPublic !== false,
          category: item.category,
          distance: item.distance,
          recentActivity: item.recentActivity || []
        },
        layer: 'groups'
      };
      
    default:
      console.warn(`[transformItemToMarker] Unknown type: ${type}`);
      return null;
  }
}

export default useMapData;
