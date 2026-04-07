import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Marker, Tooltip } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import toast from 'react-hot-toast';
import MapView from './MapView';
import DarkMapTiles from './DarkMapTiles';
import DatingProfileMarker from './markers/DatingProfileMarker';
import EventMarker from './markers/EventMarker';
import BusinessMarker from './markers/BusinessMarker';
import FriendMarker from './markers/FriendMarker';
import GroupMarker from './markers/GroupMarker';
import MapSearchBar from './controls/MapSearchBar';
import LayerPills from './controls/LayerPills';
import MapHUD from './overlays/MapHUD';
import MapBottomSheet from './overlays/MapBottomSheet';
import RouteLine from './overlays/RouteLine';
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
  const [routeTarget, setRouteTarget] = useState(null); // {lat, lng} for route line
  const [isSharing, setIsSharing] = useState(false);
  const [touchStartTime, setTouchStartTime] = useState(null);
  const [touchedMarker, setTouchedMarker] = useState(null);
  const [highContrastMode, setHighContrastMode] = useState(false);

  // Layer management
  const { activeLayers, toggleLayer } = useMapLayers(['dating', 'events', 'businesses', 'friends']);
  
  // Fetch map data
  const { markers, loading, error, refetch } = useMapData(
    initialCenter || mapCenter,
    distanceRadius,
    activeLayers
  );

  // Search and filter
  const { filteredMarkers, matchCount } = useMarkerSearch(markers, searchQuery);

  // Stable ref for refetch so real-time handlers don't cause re-subscriptions
  const refetchRef = useRef(refetch);
  refetchRef.current = refetch;

  // Real-time update handlers — stable references via useCallback + ref
  const handleLocationUpdate = useCallback((userId, location) => {
    refetchRef.current();
  }, []);

  const handleUserOnline = useCallback((userId) => {
    refetchRef.current();
  }, []);

  const handleUserOffline = useCallback((userId) => {
    refetchRef.current();
  }, []);

  const handleNewContent = useCallback((content) => {
    setNotificationCount(prev => prev + 1);
    refetchRef.current();
  }, []);

  // Real-time updates
  const { connected, reconnecting, broadcastLocation } = useRealTimeUpdates(
    enableRealTime,
    handleLocationUpdate,
    handleUserOnline,
    handleUserOffline,
    handleNewContent
  );

  // Detect mobile and reduced motion preference
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMotionChange = () => {
      if (mediaQuery.matches) {
        // Disable animations if user prefers reduced motion
        document.documentElement.style.setProperty('--animation-duration', '0s');
      }
    };
    handleMotionChange();
    mediaQuery.addEventListener('change', handleMotionChange);
    
    return () => {
      window.removeEventListener('resize', checkMobile);
      mediaQuery.removeEventListener('change', handleMotionChange);
    };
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

  // Get user's current location once on mount
  useEffect(() => {
    if (initialCenter || !navigator.geolocation) return;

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
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []); // Run once on mount only

  // Broadcast location once when we have it and are connected
  useEffect(() => {
    if (userLocation && connected && !ghostMode) {
      broadcastLocation(userLocation, ghostMode);
    }
  }, [userLocation, connected]); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle map movement — debounced to avoid state churn during pan/zoom
  const moveTimerRef = useRef(null);
  const handleMapMove = useCallback((data) => {
    if (moveTimerRef.current) clearTimeout(moveTimerRef.current);
    moveTimerRef.current = setTimeout(() => {
      setMapCenter(data.center);
      setMapZoom(data.zoom);
    }, 300);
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

  // Handle tap-and-hold for tooltips on mobile (500ms)
  const handleTouchStart = useCallback((marker) => {
    if (!isMobile) return;
    setTouchStartTime(Date.now());
    setTouchedMarker(marker);
  }, [isMobile]);

  const handleTouchEnd = useCallback(() => {
    if (!isMobile || !touchStartTime) return;
    const duration = Date.now() - touchStartTime;
    if (duration >= 500 && touchedMarker) {
      // Show tooltip for tap-and-hold
      // Tooltip is already shown by marker component
    } else if (duration < 500 && touchedMarker) {
      // Quick tap - open detail card
      handleMarkerClickInternal(touchedMarker);
    }
    setTouchStartTime(null);
    setTouchedMarker(null);
  }, [isMobile, touchStartTime, touchedMarker, handleMarkerClickInternal]);

  // Keyboard navigation support
  useEffect(() => {
    const handleKeyDown = (e) => {
      // ESC to close detail card
      if (e.key === 'Escape' && selectedMarker) {
        setSelectedMarker(null);
        setRouteTarget(null);
      }
      
      // Tab navigation for controls
      if (e.key === 'Tab') {
        // Let browser handle default tab navigation
        return;
      }
      
      // Arrow keys for map navigation
      if (mapInstance && !selectedMarker) {
        const panAmount = 50;
        switch(e.key) {
          case 'ArrowUp':
            e.preventDefault();
            mapInstance.panBy([0, -panAmount]);
            break;
          case 'ArrowDown':
            e.preventDefault();
            mapInstance.panBy([0, panAmount]);
            break;
          case 'ArrowLeft':
            e.preventDefault();
            mapInstance.panBy([-panAmount, 0]);
            break;
          case 'ArrowRight':
            e.preventDefault();
            mapInstance.panBy([panAmount, 0]);
            break;
          case '+':
          case '=':
            e.preventDefault();
            handleZoomIn();
            break;
          case '-':
          case '_':
            e.preventDefault();
            handleZoomOut();
            break;
          default:
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedMarker, mapInstance, handleZoomIn, handleZoomOut]);

  // High contrast mode toggle
  const toggleHighContrast = useCallback(() => {
    setHighContrastMode(prev => !prev);
  }, []);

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

  return (
    <div className={`relative ${fullScreen ? 'w-full h-screen' : 'w-full h-full'}`} style={{ background: '#1a1a2e' }}>
      {/* ===== SEARCH BAR (top: 50px per mockup) ===== */}
      <div style={{
        position: 'absolute',
        top: '50px',
        left: '16px',
        right: '16px',
        zIndex: 1100, // Increased from 10 to be above map
        pointerEvents: 'auto',
      }}>
        <MapSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          onClear={() => setSearchQuery('')}
          resultCount={matchCount}
        />
      </div>

      {/* ===== TOP-RIGHT: FLOATING BUTTONS ===== */}
      {showControls && (
        <div style={{
          position: 'absolute',
          top: '104px',
          right: '16px',
          zIndex: 1100, // Increased from 10 to be above map
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          pointerEvents: 'auto', // Ensure clicks work
        }}>
          <button onClick={handleZoomIn} style={floatBtnStyle} aria-label="Zoom in">+</button>
          <button onClick={handleZoomOut} style={floatBtnStyle} aria-label="Zoom out">−</button>
          <button 
            onClick={() => handleLocationFound && navigator.geolocation?.getCurrentPosition(
              pos => handleLocationFound({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
              () => {}
            )} 
            style={floatBtnStyle}
            aria-label="My location"
          >
            📍
          </button>
        </div>
      )}

      {/* ===== RIGHT PANEL: Detail card (desktop) ===== */}
      {!isMobile && selectedMarker && (
        <div style={{
          position: 'absolute',
          top: '50px',
          right: '20px',
          width: '320px',
          zIndex: 30,
        }}>
          <MarkerDetailCard
            marker={selectedMarker}
            isOpen={true}
            onClose={() => { setSelectedMarker(null); setRouteTarget(null); }}
            onAction={(action, data) => {
              if (action === 'navigate' && selectedMarker?.position) {
                setRouteTarget(selectedMarker.position);
              }
              if (['like', 'rsvp', 'join'].includes(action)) refetch();
            }}
          />
        </div>
      )}

      {/* ===== MAP ===== */}
      <MapView
        center={initialCenter || mapCenter}
        zoom={mapZoom}
        onMove={handleMapMove}
        onLoad={handleMapLoad}
      >
        {/* Dark map tiles overlay - renders behind all markers */}
        <DarkMapTiles isDark={true} />
        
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
          {markersByType.dating.map(profile => (
            <DatingProfileMarker
              key={`dating-${profile._id}`}
              profile={profile}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `dating-${profile._id}`}
            />
          ))}
          {markersByType.events.map(event => (
            <EventMarker
              key={`event-${event._id}`}
              event={event}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `event-${event._id}`}
            />
          ))}
          {markersByType.businesses.map(business => (
            <BusinessMarker
              key={`business-${business._id}`}
              business={business}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `business-${business._id}`}
            />
          ))}
          {markersByType.friends.map(friend => (
            <FriendMarker
              key={`friend-${friend._id}`}
              friend={friend}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `friend-${friend._id}`}
            />
          ))}
          {markersByType.groups.map(group => (
            <GroupMarker
              key={`group-${group._id}`}
              group={group}
              onClick={handleMarkerClickInternal}
              isSelected={selectedMarker?.id === `group-${group._id}`}
            />
          ))}
        </MarkerClusterGroup>

        {/* Route Line */}
        {userLocation && routeTarget && (
          <RouteLine from={userLocation} to={routeTarget} profile="walking" color="#6366f1" />
        )}
      </MapView>

      {/* ===== BOTTOM AREA (Mobile) ===== */}
      {isMobile && (
        <>
          {/* Layer pills - bottom: 220px per mockup */}
          <div style={{
            position: 'absolute',
            bottom: '220px',
            left: 0,
            right: 0,
            zIndex: 1100, // Increased from 10 to be above map
            pointerEvents: 'auto',
          }}>
            <LayerPills
              activeLayers={activeLayers}
              onLayerToggle={toggleLayer}
              markerCounts={markerCounts}
            />
          </div>
          
          {/* HUD - bottom: 172px per mockup */}
          <div style={{
            position: 'absolute',
            bottom: '172px',
            left: '16px',
            right: '16px',
            zIndex: 1100, // Increased from 10 to be above map
            pointerEvents: 'auto',
          }}>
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
          </div>
          
          {/* Bottom sheet - height: 168px per mockup */}
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 1000, // Increased from 20 to ensure visibility
            pointerEvents: 'auto', // Ensure clicks work
          }}>
            <MapBottomSheet
              isSharing={isSharing}
              isMobile={true}
              onShareLocation={() => {
                if (isSharing) {
                  setIsSharing(false); setGhostMode(true);
                  api.post('/location/privacy', { mode: 'ghost' }).catch(() => {});
                } else {
                  setIsSharing(true); setGhostMode(false);
                  if (userLocation) broadcastLocation(userLocation, false);
                }
              }}
              onFindFriends={() => { if (!activeLayers.includes('friends')) toggleLayer('friends'); refetch(); }}
              onNearbyEvents={() => { if (!activeLayers.includes('events')) toggleLayer('events'); refetch(); }}
              onCreateEvent={() => {
                // Navigate to event creation with current location
                console.log('[Map] Create Event clicked', userLocation);
                toast('Create Event feature coming soon!', { icon: '🎉' });
              }}
            />
          </div>
          
          {/* Mobile detail card */}
          {selectedMarker && (
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              zIndex: 30,
            }}>
              <MarkerDetailCard
                marker={selectedMarker}
                isOpen={true}
                onClose={() => { setSelectedMarker(null); setRouteTarget(null); }}
                onAction={(action) => {
                  if (action === 'navigate' && selectedMarker?.position) setRouteTarget(selectedMarker.position);
                  if (['like', 'rsvp', 'join'].includes(action)) refetch();
                }}
              />
            </div>
          )}
        </>
      )}

      {/* ===== BOTTOM AREA (Desktop) ===== */}
      {!isMobile && (
        <>
          {/* Layer pills - bottom: 220px per mockup */}
          <div style={{
            position: 'absolute',
            bottom: '220px',
            left: 0,
            right: 0,
            zIndex: 1100, // Increased from 10 to be above map
            pointerEvents: 'auto',
          }}>
            <LayerPills
              activeLayers={activeLayers}
              onLayerToggle={toggleLayer}
              markerCounts={markerCounts}
            />
          </div>
          
          {/* HUD - bottom: 172px per mockup */}
          <div style={{
            position: 'absolute',
            bottom: '172px',
            left: '16px',
            right: '16px',
            zIndex: 1100, // Increased from 10 to be above map
            pointerEvents: 'auto',
          }}>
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
          </div>
          
          {/* Bottom sheet - height: 168px per mockup */}
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: 1000, // Increased from 20 to ensure visibility
            pointerEvents: 'auto', // Ensure clicks work
          }}>
            <MapBottomSheet
              isSharing={isSharing}
              isMobile={false}
              onShareLocation={() => {
                if (isSharing) {
                  setIsSharing(false); setGhostMode(true);
                  api.post('/location/privacy', { mode: 'ghost' }).catch(() => {});
                } else {
                  setIsSharing(true); setGhostMode(false);
                  if (userLocation) broadcastLocation(userLocation, false);
                }
              }}
              onFindFriends={() => { if (!activeLayers.includes('friends')) toggleLayer('friends'); refetch(); }}
              onNearbyEvents={() => { if (!activeLayers.includes('events')) toggleLayer('events'); refetch(); }}
              onCreateEvent={() => {
                console.log('[Map] Create Event clicked', userLocation);
                toast('Create Event feature coming soon!', { icon: '🎉' });
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}

// Float button style matching mockup
const floatBtnStyle = {
  width: '42px',
  height: '42px',
  borderRadius: '50%',
  background: 'rgba(30,30,50,0.92)',
  backdropFilter: 'blur(20px)',
  border: '1px solid rgba(255,255,255,0.1)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '18px',
  cursor: 'pointer',
  color: 'rgba(255,255,255,0.7)',
  boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
  transition: 'all 0.15s',
  fontFamily: 'inherit',
};

export default InteractiveMapEnhanced;
