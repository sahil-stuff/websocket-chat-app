import { useState, useEffect, useCallback, useMemo } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import MapView from './MapView';
import DatingProfileMarker from './markers/DatingProfileMarker';
import EventMarker from './markers/EventMarker';
import BusinessMarker from './markers/BusinessMarker';
import ZoomControls from './controls/ZoomControls';
import LocationButton from './controls/LocationButton';
import useMapData from '../../hooks/useMapData';
import useMapLayers from '../../hooks/useMapLayers';
import api from '../../services/api'; // Import api service
import { 
  createUserLocationIcon,
  createClusterIcon,
  createProfileIcon
} from './utils/markerUtils';
import LoadingSpinner from '../common/LoadingSpinner'; // Reusing existing component

/**
 * InteractiveMap - Main map container component
 * Orchestrates all map functionality
 */
function InteractiveMap({ 
  context = 'all',
  initialCenter = null,
  initialZoom = 13,
  onMarkerClick = null,
  showControls = true,
  fullScreen = false
}) {
  const [mapCenter, setMapCenter] = useState(initialCenter || { lat: 40.7128, lng: -74.0060 });
  const [mapZoom, setMapZoom] = useState(initialZoom);
  const [userLocation, setUserLocation] = useState(null);
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [mapInstance, setMapInstance] = useState(null);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);

  const { activeLayers } = useMapLayers(['dating', 'events', 'businesses']);
  
  const { markers, loading, error } = useMapData(
    mapCenter,
    50000, // 50km radius for more data
    activeLayers
  );

  // Filter markers by active layers (must be defined before use in useEffect)
  const filteredMarkers = useMemo(() => {
    return markers.filter(marker => activeLayers.includes(marker.layer));
  }, [markers, activeLayers]);

  // Fetch current user's dating profile
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const response = await api.get('/dating/profile');
        if (response.data && response.data.success && response.data.data) {
          setCurrentUserProfile(response.data.data);
          console.log('[InteractiveMap] Current user profile:', response.data.data);
        } else if (response.data && !response.data.success) {
          console.log('[InteractiveMap] No dating profile found:', response.data.message);
        }
      } catch (err) {
        console.log('[InteractiveMap] No dating profile found for current user:', err.response?.status);
      }
    };
    fetchUserProfile();
  }, []);

  // Get user's current location on mount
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
        },
        (error) => {
          console.error('Geolocation error:', error);
          // Keep default location (NYC)
        }
      );
    }
  }, [initialCenter]);

  // Debug logging
  useEffect(() => {
    console.log('[InteractiveMap] Markers loaded:', markers.length);
    console.log('[InteractiveMap] Markers data:', markers);
    console.log('[InteractiveMap] Markers by type:', {
      dating: markers.filter(m => m.type === 'dating').length,
      events: markers.filter(m => m.type === 'event').length,
      businesses: markers.filter(m => m.type === 'business').length
    });
    console.log('[InteractiveMap] Active layers:', activeLayers);
    console.log('[InteractiveMap] Filtered markers:', filteredMarkers.length);
  }, [markers, activeLayers, filteredMarkers]);

  // Handle map movement
  const handleMapMove = useCallback((data) => {
    setMapCenter(data.center);
    setMapZoom(data.zoom);
  }, []);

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

  // Zoom controls handlers
  const handleZoomIn = useCallback(() => {
    if (mapInstance) {
      mapInstance.zoomIn();
    }
  }, [mapInstance]);

  const handleZoomOut = useCallback(() => {
    if (mapInstance) {
      mapInstance.zoomOut();
    }
  }, [mapInstance]);

  const handleRecenter = useCallback(() => {
    if (mapInstance && userLocation) {
      mapInstance.flyTo([userLocation.lat, userLocation.lng], 15, {
        duration: 1.5
      });
    }
  }, [mapInstance, userLocation]);

  // Group markers by type for rendering
  const markersByType = useMemo(() => {
    const grouped = {
      dating: [],
      events: [],
      businesses: []
    };

    filteredMarkers.forEach(marker => {
      if (marker.type === 'dating') {
        grouped.dating.push(marker.data);
      } else if (marker.type === 'event') {
        grouped.events.push(marker.data);
      } else if (marker.type === 'business') {
        grouped.businesses.push(marker.data);
      }
    });

    return grouped;
  }, [filteredMarkers]);

  return (
    <div className={`relative ${fullScreen ? 'w-full h-screen' : 'w-full h-full'}`}>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-[2000]">
          <LoadingSpinner /> {/* Reusing existing component */}
        </div>
      )}

      {error && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[2000]">
          <div className="bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg">
            {error}
          </div>
        </div>
      )}

      {/* Marker count display */}
      {!loading && markers.length > 0 && (
        <div className="absolute top-4 left-4 z-[2000]">
          <div className="bg-white/90 backdrop-blur-sm px-4 py-2 rounded-lg shadow-lg">
            <div className="text-sm font-semibold text-gray-700">
              {markers.length} locations found
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {markersByType.dating.length} profiles • {markersByType.events.length} events • {markersByType.businesses.length} businesses
            </div>
          </div>
        </div>
      )}

      {/* No data message */}
      {!loading && markers.length === 0 && !error && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-[2000]">
          <div className="bg-yellow-500 text-white px-4 py-2 rounded-lg shadow-lg">
            No profiles or locations found nearby. Try zooming out or moving the map.
          </div>
        </div>
      )}

      <MapView
        center={mapCenter}
        zoom={mapZoom}
        onMove={handleMapMove}
        onLoad={handleMapLoad}
      >
        {/* Zoom Controls */}
        <div className="absolute bottom-4 right-4 z-[1000]">
          <ZoomControls
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onRecenter={handleRecenter}
            currentZoom={mapZoom}
            minZoom={2}
            maxZoom={20}
          />
        </div>

        {/* User location marker */}
        {userLocation && (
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
        {currentUserProfile && currentUserProfile.location && currentUserProfile.location.coordinates && (
          <Marker
            position={[currentUserProfile.location.coordinates[1], currentUserProfile.location.coordinates[0]]}
            icon={createProfileIcon(currentUserProfile)}
            zIndexOffset={1500}
          >
            <Tooltip direction="top" offset={[0, -25]} permanent className="custom-tooltip">
              <div className="text-sm">
                <div className="font-semibold text-white">
                  Your Profile
                </div>
                <div className="text-green-400 text-xs">
                  🟢 Visible to others
                </div>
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
        </MarkerClusterGroup>

        {/* Location button - inside MapView */}
        <LocationButton 
          onLocationFound={(location) => {
            setUserLocation(location);
            setMapCenter(location);
          }}
        />
      </MapView>
    </div>
  );
}

export default InteractiveMap;
