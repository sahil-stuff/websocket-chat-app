import { useState, useEffect, useCallback, useMemo } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import MapView from './MapView';
import DatingProfileMarker from './markers/DatingProfileMarker';
import EventMarker from './markers/EventMarker';
import BusinessMarker from './markers/BusinessMarker';
import FriendMarker from './markers/FriendMarker';
import GroupMarker from './markers/GroupMarker';
import MapControls from './controls/MapControls';
import MapHUD from './overlays/MapHUD';
import MarkerDetailCard from './MarkerDetailCard';
import useMapData from '../../hooks/useMapData';
import useMapLayers from '../../hooks/useMapLayers';
import useMapState from '../../hooks/useMapState';
import useRealTimeUpdates from '../../hooks/useRealTimeUpdates';
import useMarkerSearch from '../../hooks/useMarkerSearch';
import api from '../../services/api';
import { 
  createUserLocationIcon,
  createClusterIcon,
  createProfileIcon
} from './utils/markerUtils';

/**
 * InteractiveMapEnhanced - Fully-featured interactive map
 * Includes all controls, real-time updates, search, and privacy features
 */
function InteractiveMapEnhanced({ 
  context = 'all',
  initialCenter = null,
  initialZoom = 13,
  onMarkerClick = null,
  showControls = true,
  fullScreen = false,
  enableRealTime = true
}) {
  // Map state
  const {
    mapCenter,
    mapZoom,
    distanceRadius,
    ghostMode,
    setMapCenter,
    setMapZoom,
    setDistanceRadius,
    setGhostMode
  } = useMapState();

  const [userLocation, setUserLocation] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [mapInstance, setMapInstance] = useState(null);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationCount, setNotificationCount] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  // Layer management
  const { activeLayers, toggleLayer } = useMapLayers(['dating', 'events', 'businesses']);
  
  // Fetch map data
  const { markers, loading, error, refetch } = useMapData(
    initialCenter || mapCenter,
    distanceRadius,
    activeLayers
  );

  // Search and filter
  const { filteredMarkers, matchCount } = useMarkerSearch(markers, searchQuery);

  // Real-time updates
  const { connected, reconnecting, broadcastLocation } = useRealTimeUpdates(
    enableRealTime,
    handleLocationUpdate,
    handleUserOnline,
    handleUserOffline,
    handleNewContent
  );

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch current user's dating profile
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const response = await api.get('/dating/profile');
        if (response.data?.success && response.data.data) {
          setCurrentUserProfile(response.data.data);
        }
      } catch (err) {
        console.log('[InteractiveMapEnhanced] No dating profile found');
      }
    };
    fetchUserProfile();
  }, []);

  // Get user's current location
  useEffect(() => {
    if (!initialCenter && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
          setUserLocation(location);
          setMapCenter(location);
          
          // Broadcast location if not in ghost mode
          if (!ghostMode) {
            broadcastLocation(location, ghostMode);
          }
        },
        (error) => {
          console.error('Geolocation error:', error);
        }
      );
    }
  }, [initialCenter, ghostMode, broadcastLocation, setMapCenter]);

  // Broadcast location when it changes (if not in ghost mode)
  useEffect(() => {
    if (userLocation && !ghostMode) {
      broadcastLocation(userLocation, ghostMode);
    }
  }, [userLocation, ghostMode, broadcastLocation]);

  // Real-time update handlers
  function handleLocationUpdate(userId, location) {
    console.log('[InteractiveMapEnhanced] Location update:', userId, location);
    // Update marker position in real-time
    // This would require updating the markers state
    refetch();
  }

  function handleUserOnline(userId) {
    console.log('[InteractiveMapEnhanced] User online:', userId);
    refetch();
  }

  function handleUserOffline(userId) {
    console.log('[InteractiveMapEnhanced] User offline:', userId);
    refetch();
  }

  function handleNewContent(content) {
    console.log('[InteractiveMapEnhanced] New content:', content);
    setNotificationCount(prev => prev + 1);
    refetch();
  }

  // Handle map movement
  const handleMapMove = useCallback((data) => {
    setMapCenter(data.center);
    setMapZoom(data.zoom);
  }, [setMapCenter, setMapZoom]);

  // Handle map load
  const handleMapLoad = useCallback((map) => {
    setMapInstance(map);
  }, []);

  // Handle marker click
  const handleMarkerClickInternal = useCallback((marker) => {
    setSelectedMarker(marker);
    if (onMarkerClick) {
      onMarkerClick(marker);
    }
  }, [onMarkerClick]);

  // Handle zoom controls
  const handleZoomIn = useCallback(() => {
    if (mapInstance && mapZoom < 18) {
      mapInstance.setZoom(mapZoom + 1);
    }
  }, [mapInstance, mapZoom]);

  const handleZoomOut = useCallback(() => {
    if (mapInstance && mapZoom > 1) {
      mapInstance.setZoom(mapZoom - 1);
    }
  }, [mapInstance, mapZoom]);

  // Handle location button
  const handleLocationFound = useCallback((location) => {
    setUserLocation(location);
    setMapCenter(location);
    setMapZoom(15);
    if (mapInstance) {
      mapInstance.flyTo([location.lat, location.lng], 15, {
        duration: 0.5
      });
    }
  }, [setMapCenter, setMapZoom, mapInstance]);

  // Handle privacy change
  const handlePrivacyChange = useCallback((mode) => {
    const isGhostMode = mode === 'ghost';
    setGhostMode(isGhostMode);
    
    // Stop broadcasting if ghost mode enabled
    if (isGhostMode && userLocation) {
      // Notify server to hide location
      api.post('/location/privacy', { mode }).catch(console.error);
    } else if (userLocation) {
      // Resume broadcasting
      broadcastLocation(userLocation, isGhostMode);
    }
  }, [setGhostMode, userLocation, broadcastLocation]);

  // Group markers by type
  const markersByType = useMemo(() => {
    const grouped = {
      dating: [],
      events: [],
      businesses: [],
      friends: [],
      groups: []
    };

    filteredMarkers.forEach(marker => {
      if (marker.type === 'dating') {
        grouped.dating.push(marker.data);
      } else if (marker.type === 'event') {
        grouped.events.push(marker.data);
      } else if (marker.type === 'business') {
        grouped.businesses.push(marker.data);
      } else if (marker.type === 'user') {
        grouped.friends.push(marker.data);
      } else if (marker.type === 'group') {
        grouped.groups.push(marker.data);
      }
    });

    return grouped;
  }, [filteredMarkers]);

  // Marker counts for display
  const markerCounts = useMemo(() => ({
    dating: markersByType.dating.length,
    events: markersByType.events.length,
    businesses: markersByType.businesses.length,
    friends: markersByType.friends.length,
    groups: markersByType.groups.length
  }), [markersByType]);

  // Layer configuration
  const layerConfig = [
    { id: 'dating', label: 'Dating Profiles', icon: '💕', color: 'text-pink-500' },
    { id: 'events', label: 'Events', icon: '📅', color: 'text-orange-500' },
    { id: 'businesses', label: 'Businesses', icon: '🏪', color: 'text-blue-500' },
    { id: 'friends', label: 'Friends', icon: '👥', color: 'text-green-500' },
    { id: 'groups', label: 'Groups', icon: '👨‍👩‍👧‍👦', color: 'text-purple-500' }
  ];

  return (
    <div className={`relative ${fullScreen ? 'w-full h-screen' : 'w-full h-full'}`}>
      {/* Map HUD */}
      <MapHUD
        loading={loading}
        error={error}
        onRetry={refetch}
        totalMarkers={filteredMarkers.length}
        markersByType={markerCounts}
        notificationCount={notificationCount}
        notificationMessage={notificationCount > 0 ? 'new items nearby' : ''}
        onDismissNotification={() => setNotificationCount(0)}
      />

      {/* Map Controls */}
      {showControls && (
        <MapControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          currentZoom={mapZoom}
          onLocationFound={handleLocationFound}
          isLocationActive={!!userLocation}
          distanceRadius={distanceRadius}
          onDistanceChange={setDistanceRadius}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSearchClear={() => setSearchQuery('')}
          searchResultCount={matchCount}
          privacyMode={ghostMode ? 'ghost' : 'visible'}
          onPrivacyChange={handlePrivacyChange}
          layers={layerConfig}
          activeLayers={activeLayers}
          onLayerToggle={toggleLayer}
          markerCounts={markerCounts}
          isMobile={isMobile}
        />
      )}

      <MapView
        center={initialCenter || mapCenter}
        zoom={mapZoom}
        onMove={handleMapMove}
        onLoad={handleMapLoad}
      >
        {/* User location marker */}
        {userLocation && !ghostMode && (
          <Marker
            position={[userLocation.lat, userLocation.lng]}
            icon={createUserLocationIcon()}
            zIndexOffset={2000}
          >
            <Tooltip direction="top" offset={[0, -10]} permanent>
              <div className="text-sm font-semibold">You are here</div>
            </Tooltip>
          </Marker>
        )}

        {/* Current user's dating profile marker */}
        {currentUserProfile && currentUserProfile.location?.coordinates && !ghostMode && (
          <Marker
            position={[currentUserProfile.location.coordinates[1], currentUserProfile.location.coordinates[0]]}
            icon={createProfileIcon(currentUserProfile)}
            zIndexOffset={1500}
          >
            <Tooltip direction="top" offset={[0, -25]} permanent className="custom-tooltip">
              <div className="text-sm">
                <div className="font-semibold text-white">Your Profile</div>
                <div className="text-green-400 text-xs">🟢 Visible to others</div>
              </div>
            </Tooltip>
          </Marker>
        )}

        {/* Clustered markers */}
        <MarkerClusterGroup
          chunkedLoading
          maxClusterRadius={60}
          spiderfyOnMaxZoom={true}
          showCoverageOnHover={false}
          zoomToBoundsOnClick={true}
          iconCreateFunction={createClusterIcon}
        >
          {/* Dating profile markers */}
          {markersByType.dating.map(profile => (
            <DatingProfileMarker
              key={`dating-${profile._id}`}
              profile={profile}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `dating-${profile._id}`}
            />
          ))}

          {/* Event markers */}
          {markersByType.events.map(event => (
            <EventMarker
              key={`event-${event._id}`}
              event={event}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `event-${event._id}`}
            />
          ))}

          {/* Business markers */}
          {markersByType.businesses.map(business => (
            <BusinessMarker
              key={`business-${business._id}`}
              business={business}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `business-${business._id}`}
            />
          ))}

          {/* Friend markers */}
          {markersByType.friends.map(friend => (
            <FriendMarker
              key={`friend-${friend._id}`}
              friend={friend}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `friend-${friend._id}`}
            />
          ))}

          {/* Group markers */}
          {markersByType.groups.map(group => (
            <GroupMarker
              key={`group-${group._id}`}
              group={group}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `group-${group._id}`}
            />
          ))}
        </MarkerClusterGroup>
      </MapView>

      {/* Marker Detail Card */}
      <MarkerDetailCard
        marker={selectedMarker}
        isOpen={!!selectedMarker}
        onClose={() => setSelectedMarker(null)}
        onAction={(action, data) => {
          console.log('[InteractiveMapEnhanced] Action:', action, data);
          // Refetch data after actions that might change state
          if (['like', 'rsvp', 'join'].includes(action)) {
            refetch();
          }
        }}
      />
    </div>
  );
}

export default InteractiveMapEnhanced;
