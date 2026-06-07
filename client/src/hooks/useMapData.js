import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import api from '../services/api';
import { smoothPosition, calculateDistance } from '../utils/locationUtils';
import { SERVICE_TYPES } from '../components/map/v2/constants';
import { computeBoundsParam } from '../components/map/v2/computeAdaptiveRadius';

const EMPTY_FILTERS = {};

/**
 * Custom hook to fetch and manage map data
 * 
 * KEY CHANGE: Separates viewport from data fetching
 * - dataCenter: Where data is fetched from (user's actual location)
 * - viewportCenter: Where user is looking (for bounds checking only)
 * 
 * Smart refetch logic:
 * - Only refetch when cache expires, user moves significantly, or viewport moves outside bounds
 * - Preserves position smoothing history across viewport changes
 * 
 * Enhanced features:
 * - Support for friends and groups layers
 * - Batch loading (100 markers at a time)
 * - Improved cache invalidation (60s TTL)
 * - Error handling and retry logic
 * - Position smoothing to prevent GPS jitter
 */
function useMapData(
  dataCenter,           // User's actual location (for fetching)
  viewportCenter,       // Where user is looking (for bounds check)
  radius = 20000,       // 20km radius (increased from 10km)
  layers = ['dating', 'events', 'businesses'],
  filters = EMPTY_FILTERS
) {
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const cacheRef = useRef(new Map());
  const abortControllerRef = useRef(null);
  const retryCountRef = useRef(0);
  const previousPositionsRef = useRef(new Map()); // Persists across refetches!
  const lastFetchCenterRef = useRef(null); // Track last fetch location
  
  // Create stable string representations to prevent unnecessary re-renders
  const layersKey = useMemo(() => layers.join(','), [layers]);
  const filtersKey = useMemo(() => JSON.stringify(filters), [filters]);

  const fetchData = useCallback(async (forceRefresh = false) => {
    if (!dataCenter || !dataCenter.lat || !dataCenter.lng) {
      return;
    }

    // Create cache key based on DATA center (not viewport)
    const cacheKey = `${dataCenter.lat.toFixed(4)},${dataCenter.lng.toFixed(4)},${radius},${layers.join(',')}`;
    
    // Check cache
    const cached = cacheRef.current.get(cacheKey);
    const cacheAge = cached ? Date.now() - cached.timestamp : Infinity;
    
    // Calculate distance from last fetch center
    const distanceFromLastFetch = lastFetchCenterRef.current
      ? calculateDistance(
          lastFetchCenterRef.current.lat,
          lastFetchCenterRef.current.lng,
          dataCenter.lat,
          dataCenter.lng
        )
      : Infinity;

    // Smart refetch logic — threshold scales with radius (5% of fetch radius)
    const movementThreshold = Math.max(100, radius * 0.05);
    const shouldRefetch = (
      forceRefresh ||
      !cached ||
      cacheAge > 60000 ||                    // Cache expired (60s)
      distanceFromLastFetch > movementThreshold  // User moved significantly relative to viewport
    );

    if (!shouldRefetch) {
      setMarkers(cached.data);
      setLoading(false);
      return;
    }

    // Only clear position history if user moved significantly (>1km)
    if (distanceFromLastFetch > 1000) {
      previousPositionsRef.current.clear();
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

      // Use existing api service (DRY principle)
      const response = await api.get('/map/data', {
        params: {
          lat: dataCenter.lat,
          lng: dataCenter.lng,
          radius,
          bounds: computeBoundsParam(dataCenter, radius),
          layers: layers.join(','),
          ...filters
        },
        signal: abortControllerRef.current.signal,
        timeout: 10000 // 10 second timeout
      });

      // Handle both response formats:
      // 1. {success: true, data: {...}} - standard format
      // 2. {...} - direct data (backward compatibility)
      let mapData;
      if (response.data && typeof response.data === 'object') {
        if (response.data.success === true && response.data.data) {
          // Standard format
          mapData = response.data.data;
        } else if (response.data.success === false) {
          throw new Error(response.data.message || 'Failed to fetch map data');
        } else {
          // Direct data format (backward compatibility)
          mapData = response.data;
        }
      } else {
        throw new Error('Invalid response format');
      }

      // Transform markers with batch loading (100 at a time) and position smoothing
      let transformedMarkers = await transformToMarkersBatched(mapData, previousPositionsRef, dataCenter);

      const hasNonUserMarkers = transformedMarkers.some(
        (marker) => marker.layer !== 'userLocation'
      );

      // Keep the map visually testable: auto-generate nearby mocks when API returns no usable markers.
      if (!hasNonUserMarkers) {
        const mockMarkers = generateMockMarkers(dataCenter, 50);
        transformedMarkers = [createLocalUserMarker(dataCenter), ...mockMarkers];
      }
      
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
      
      // Update last fetch center
      lastFetchCenterRef.current = { ...dataCenter };
    } catch (err) {
      if (err.name !== 'AbortError' && err.name !== 'CanceledError') {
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
          const delay = Math.pow(2, retryCountRef.current) * 1000;
          setTimeout(() => fetchData(true), delay);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [dataCenter?.lat, dataCenter?.lng, radius, layersKey, filtersKey]);

  // Only fetch on mount or when dataCenter changes significantly
  useEffect(() => {
    fetchData();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchData]);

  const refetch = useCallback(() => {
    // Clear cache for current location
    cacheRef.current.clear();
    retryCountRef.current = 0; // Reset retry count
    fetchData(true); // Immediate fetch, force refresh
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
async function transformToMarkersBatched(apiData, previousPositionsRef, dataCenter) {
  const BATCH_SIZE = 100;
  const allMarkers = [createLocalUserMarker(dataCenter)];
  
  // Collect all items to process
  const items = [];
  
  // Original 5 layer types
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
  
  // 11 new layer types from MapService
  if (apiData.activities && Array.isArray(apiData.activities)) {
    items.push(...apiData.activities.map(item => ({ type: 'activities', data: item })));
  }
  if (apiData.meetings && Array.isArray(apiData.meetings)) {
    items.push(...apiData.meetings.map(item => ({ type: 'meetings', data: item })));
  }
  if (apiData.voice && Array.isArray(apiData.voice)) {
    items.push(...apiData.voice.map(item => ({ type: 'voice', data: item })));
  }
  if (apiData.marketplace && Array.isArray(apiData.marketplace)) {
    items.push(...apiData.marketplace.map(item => ({ type: 'marketplace', data: item })));
  }
  if (apiData.workspaces && Array.isArray(apiData.workspaces)) {
    items.push(...apiData.workspaces.map(item => ({ type: 'workspaces', data: item })));
  }
  if (apiData.health && Array.isArray(apiData.health)) {
    items.push(...apiData.health.map(item => ({ type: 'health', data: item })));
  }
  if (apiData.culture && Array.isArray(apiData.culture)) {
    items.push(...apiData.culture.map(item => ({ type: 'culture', data: item })));
  }
  if (apiData.transport && Array.isArray(apiData.transport)) {
    items.push(...apiData.transport.map(item => ({ type: 'transport', data: item })));
  }
  if (apiData.food && Array.isArray(apiData.food)) {
    items.push(...apiData.food.map(item => ({ type: 'food', data: item })));
  }
  if (apiData.entertainment && Array.isArray(apiData.entertainment)) {
    items.push(...apiData.entertainment.map(item => ({ type: 'entertainment', data: item })));
  }
  if (apiData.userLocation && Array.isArray(apiData.userLocation)) {
    items.push(...apiData.userLocation.map(item => ({ type: 'userLocation', data: item })));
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
 * Create a stable marker for the local user so current location is always visible.
 */
function createLocalUserMarker(dataCenter) {
  return {
    id: 'local-user',
    type: 'userLocation',
    layer: 'userLocation',
    position: {
      lat: dataCenter.lat,
      lng: dataCenter.lng,
    },
    name: 'My Location',
    data: {
      _id: 'local-user',
      name: 'My Location',
      displayName: 'My Location',
      isOnline: true,
      category: 'userLocation',
    },
  };
}

/**
 * Generate deterministic-feeling mock markers within ~2km radius of user center.
 */
function generateMockMarkers(dataCenter, count = 50) {
  const serviceTypeKeys = Object.keys(SERVICE_TYPES);
  const markers = [];

  for (let i = 0; i < count; i += 1) {
    const type = serviceTypeKeys[i % serviceTypeKeys.length];
    const config = SERVICE_TYPES[type] || SERVICE_TYPES.userLocation;
    const distanceKm = Math.sqrt(Math.random()) * 2;
    const angle = Math.random() * Math.PI * 2;
    const dLat = (distanceKm / 111.32) * Math.cos(angle);
    const dLng = (distanceKm / (111.32 * Math.cos((dataCenter.lat * Math.PI) / 180))) * Math.sin(angle);
    const lat = dataCenter.lat + dLat;
    const lng = dataCenter.lng + dLng;

    const markerId = `mock-${type}-${i + 1}`;
    const placeName = `${config.label} Spot ${i + 1}`;

    markers.push({
      id: markerId,
      type,
      layer: type,
      name: placeName,
      position: { lat, lng },
      data: {
        _id: markerId,
        name: placeName,
        displayName: placeName,
        description: `Sample ${config.label.toLowerCase()} marker for map testing.`,
        category: config.label,
        icon: config.emoji,
        color: config.color,
        gradient: config.gradient,
        rating: Number((3.5 + Math.random() * 1.5).toFixed(1)),
        distance: Number(distanceKm.toFixed(2)),
        tags: ['mock', 'sample', type],
        status: {
          isLive: Math.random() < 0.2,
        },
        isOnline: Math.random() < 0.45,
      },
    });
  }

  return markers;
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
    return null;
  }
  
  // Validate coordinates
  if (typeof lat !== 'number' || typeof lng !== 'number' || 
      lat < -90 || lat > 90 || lng < -180 || lng > 180) {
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
          displayName: item.name || item.displayName || item.username || item.handle,
          name: item.name || item.displayName,
          handle: item.handle || item.username,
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

    // 11 new layer types from MapService
    case 'activities':
    case 'meetings':
    case 'voice':
    case 'marketplace':
    case 'workspaces':
    case 'health':
    case 'culture':
    case 'transport':
    case 'food':
    case 'entertainment':
    case 'userLocation':
      return {
        ...baseMarker,
        data: {
          ...item,
          _id: item._id || item.id,
          name: item.name,
          description: item.description,
          category: item.category,
          rating: item.rating || 0,
          distance: item.distance,
          icon: item.icon,
          status: item.status,
          capacity: item.capacity,
          pricing: item.pricing,
          media: item.media,
          schedule: item.schedule,
          contact: item.contact,
          tags: item.tags || []
        },
        layer: type
      };
      
    default:
      return null;
  }
}

export default useMapData;
