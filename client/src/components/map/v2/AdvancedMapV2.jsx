/**
 * AdvancedMapV2 — Root orchestrator component for the V2 map experience
 *
 * Self-contained via hooks. Composes all child components, manages local UI
 * state via useMapV2Reducer, and wires up real-time updates, search, layers,
 * and map interactions.
 *
 * @module components/map/v2/AdvancedMapV2
 */

import React, { Suspense, lazy, useEffect, useCallback, useMemo, useRef, useState } from 'react';
import { useMap } from 'react-leaflet';
import L from 'leaflet';
import { useMapV2Reducer, ACTIONS } from './useMapV2Reducer';
import MapCore from './MapCore';
import MarkerLayer from './MarkerLayer';
import MapHUD from './MapHUD';
import GhostModeBanner from './GhostModeBanner';
import MarkerTooltip from './MarkerTooltip';
import FloatingSearch from './FloatingSearch';
import FloatingControls from './FloatingControls';
import ImmersiveBottomSheet from './ImmersiveBottomSheet';
import MapCategoryHub, {
  MAP_HUB_CATEGORIES,
  mapCategoryIncludesMarker,
} from './MapCategoryHub';
import { SERVICE_TYPES } from './constants';
import useMapData from '../../../hooks/useMapData';
import useMapLayers from '../../../hooks/useMapLayers';
import useMapState from '../../../hooks/useMapState';
import useRealTimeUpdates from '../../../hooks/useRealTimeUpdates';
import useMarkerSearch from '../../../hooks/useMarkerSearch';
import useGeolocation from '../../../hooks/useGeolocation';
// QuickActions removed — V3 chrome recession hides FAB
import CreateMeetingModal from '../../meetings/CreateMeetingModal';
import FriendCard from '../v3/FriendCard';
import { useV3MarkerRenderer } from '../v3/useV3MarkerRenderer.jsx';
import { useFriendPresence } from '../v3/useFriendPresence';
import WelcomeMoment from '../v3/WelcomeMoment';
import DiscoverySheet, { SHEET_STATES } from '../v3/DiscoverySheet';
import PeopleTab from '../v3/PeopleTab';
import NowTab from '../v3/NowTab';
import ExploreTab from '../v3/ExploreTab';
import ActivityTab from '../v3/ActivityTab';
import { useActivityFeed } from '../v3/useActivityFeed';
import { useSocialNavigation } from '../v3/useSocialNavigation';
import ETAPill from '../v3/ETAPill';
import api from '../../../services/api';
import toast from 'react-hot-toast';
import './advancedMapV2.css';
import '../v3/v3-social-presence.css';
import '../v3/v3-discovery-sheet.css';
import '../v3/v3-activity-feed.css';
import '../v3/v3-social-navigation.css';

const HeatmapOverlay = lazy(() => import('./HeatmapOverlay'));
const RouteOverlay = lazy(() => import('./RouteOverlay'));

/**
 * MapRefGetter — Internal component that captures the Leaflet map instance
 * via react-leaflet's useMap hook and passes it to the parent via a setter.
 */
function MapRefGetter({ onMapReady }) {
  const map = useMap();

  useEffect(() => {
    if (map && onMapReady) {
      onMapReady(map);
    }
  }, [map, onMapReady]);

  return null;
}

/**
 * AdvancedMapV2 — Main map component
 * @param {Object} props
 * @param {boolean} [props.fullScreen=true] - Whether to render full-screen
 */
function AdvancedMapV2({ fullScreen = true }) {
  // ─── HOOKS ───────────────────────────────────────────────────────────────
  const {
    viewportCenter,
    setViewportCenter,
    dataCenter,
    setDataCenter,
    mapZoom,
    setMapZoom,
    ghostMode,
    setGhostMode,
    distanceRadius,
  } = useMapState();

  const { activeLayers, toggleLayer } = useMapLayers();

  const { markers, loading, error, refetch } = useMapData(
    dataCenter,
    viewportCenter,
    distanceRadius,
    activeLayers
  );

  const [state, dispatch] = useMapV2Reducer();

  const { filteredMarkers } = useMarkerSearch(markers, state.searchQuery);

  // ─── LOCAL STATE ─────────────────────────────────────────────────────────
  const [mapInstance, setMapInstance] = useState(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [ghostModeLoading, setGhostModeLoading] = useState(false);
  const [viewportBounds, setViewportBounds] = useState(null);
  const [discoverySheetState, setDiscoverySheetState] = useState(SHEET_STATES.PEEK);
  const rootRef = useRef(null);

  // ─── GEOLOCATION ────────────────────────────────────────────────────────
  const { position: geoPosition, getCurrentPosition: requestGeolocation } = useGeolocation();
  const [userLocation, setUserLocation] = useState(null);
  const hasAutoCentered = useRef(false);

  useEffect(() => {
    requestGeolocation();
  }, [requestGeolocation]);

  useEffect(() => {
    if (geoPosition) {
      setUserLocation(geoPosition);
      setDataCenter(geoPosition);
      setViewportCenter(geoPosition);
      if (!hasAutoCentered.current && mapInstance) {
        mapInstance.flyTo([geoPosition.lat, geoPosition.lng], 14, { duration: 1.2 });
        hasAutoCentered.current = true;
      }
    }
  }, [geoPosition, setDataCenter, setViewportCenter, mapInstance]);

  // ─── REAL-TIME UPDATES ───────────────────────────────────────────────────
  const handleMarkerCreated = useCallback((payload) => {
    // marker:created adds to markers without refetch — handled by useMapData cache
    // We trigger a refetch to pick up the new marker
    refetch();
  }, [refetch]);

  const handleMarkerUpdated = useCallback((payload) => {
    // marker:updated updates in place — trigger refetch
    refetch();
  }, [refetch]);

  const handleLocationUpdate = useCallback((userId, location) => {
    // Location updates are handled by useMapData's smart refetch logic
    // The 10m threshold is enforced by useMapData's position smoothing
  }, []);

  const { connected, reconnecting, pollingActive, broadcastLocation, flushViewportBuffer } = useRealTimeUpdates(
    true,
    handleLocationUpdate,
    null, // onUserOnline
    null, // onUserOffline
    null, // onNewContent
    handleMarkerCreated,
    handleMarkerUpdated,
    viewportBounds
  );

  // ─── MOBILE DETECTION (ResizeObserver, debounced 150ms) ──────────────────
  useEffect(() => {
    if (!rootRef.current) return;

    let timer = null;
    const observer = new ResizeObserver((entries) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        for (const entry of entries) {
          const width = entry.contentRect.width;
          dispatch({ type: ACTIONS.SET_MOBILE, payload: width < 768 });
        }
      }, 150);
    });

    observer.observe(rootRef.current);

    return () => {
      if (timer) clearTimeout(timer);
      observer.disconnect();
    };
  }, [dispatch]);

  // ─── COMPUTED VALUES ─────────────────────────────────────────────────────
  const markerCounts = useMemo(() => {
    const counts = {};
    for (const marker of filteredMarkers) {
      const layer = marker.layer || marker.type;
      counts[layer] = (counts[layer] || 0) + 1;
    }
    return counts;
  }, [filteredMarkers]);

  const categoryFilteredMarkers = useMemo(() => {
    const selectedCategory = MAP_HUB_CATEGORIES.find((category) => category.id === selectedCategoryId);
    if (!selectedCategory || selectedCategory.id === 'all') return filteredMarkers;

    return filteredMarkers.filter((marker) => mapCategoryIncludesMarker(marker, selectedCategory));
  }, [filteredMarkers, selectedCategoryId]);

  // V3 Social Presence Layer
  const { friendPresence, summary: friendSummary, presenceMap } = useFriendPresence(categoryFilteredMarkers, userLocation);
  const v3RenderMarker = useV3MarkerRenderer(presenceMap);
  const hasFriendsNearby = friendSummary.nearbyCount > 0;
  const activityFeed = useActivityFeed(friendPresence, categoryFilteredMarkers, userLocation);
  const socialNav = useSocialNavigation(userLocation);

  const liveCount = useMemo(() => {
    return categoryFilteredMarkers.filter((m) => m.data?.isLive || m.status?.isLive).length;
  }, [categoryFilteredMarkers]);

  const onlineCount = useMemo(() => {
    return categoryFilteredMarkers.filter((m) => m.data?.isOnline === true).length;
  }, [categoryFilteredMarkers]);

  // ─── HANDLERS ────────────────────────────────────────────────────────────
  const handleMoveEnd = useCallback(
    (center, zoom) => {
      setViewportCenter(center);
      setMapZoom(zoom);
      if (mapInstance) {
        const b = mapInstance.getBounds();
        const newBounds = {
          north: b.getNorth(),
          south: b.getSouth(),
          east: b.getEast(),
          west: b.getWest(),
        };
        setViewportBounds(newBounds);
        flushViewportBuffer(newBounds);
      }
    },
    [setViewportCenter, setMapZoom, mapInstance, flushViewportBuffer]
  );

  const handleMarkerClick = useCallback(
    (marker) => {
      if (marker?.serviceType && marker?.data) {
        const resolvedPosition = marker.data?.latitude && marker.data?.longitude
          ? { lat: marker.data.latitude, lng: marker.data.longitude }
          : marker.data?.location?.coordinates
            ? { lat: marker.data.location.coordinates[1], lng: marker.data.location.coordinates[0] }
            : marker.data?.lat && marker.data?.lng
              ? { lat: marker.data.lat, lng: marker.data.lng }
              : null;

        dispatch({
          type: ACTIONS.SELECT_MARKER,
          payload: {
            id: marker.data?._id || marker.data?.id,
            _id: marker.data?._id || marker.data?.id,
            layer: marker.serviceType,
            type: marker.serviceType,
            position: resolvedPosition,
            name: marker.data?.name || marker.data?.displayName,
            rating: marker.data?.rating,
            data: marker.data,
          },
        });
        return;
      }

      dispatch({ type: ACTIONS.SELECT_MARKER, payload: marker });
    },
    [dispatch]
  );

  const handleMarkerHover = useCallback(
    (marker) => {
      dispatch({ type: ACTIONS.HOVER_MARKER, payload: marker });
    },
    [dispatch]
  );

  const handleClusterPreview = useCallback(
    (clusterData) => {
      if (!mapInstance || !clusterData) return;
      const { markers: previewMarkers, total, center } = clusterData;
      const listHtml = previewMarkers.map((m) => {
        const cfg = SERVICE_TYPES[m.type] || SERVICE_TYPES.userLocation;
        return `<div style="display:flex;align-items:center;gap:6px;padding:3px 0;"><span>${cfg.emoji}</span><span style="font-size:12px;color:#eee8ff;">${m.name}</span></div>`;
      }).join('');
      const moreText = total > 6 ? `<div style="font-size:11px;color:#a09abc;margin-top:4px;">+${total - 6} more</div>` : '';
      const html = `<div style="min-width:140px;">${listHtml}${moreText}</div>`;
      L.popup({ className: 'v2-cluster-popup', closeButton: true, maxWidth: 220 })
        .setLatLng(center)
        .setContent(html)
        .openOn(mapInstance);
    },
    [mapInstance]
  );

  const handleCloseDetail = useCallback(() => {
    dispatch({ type: ACTIONS.DESELECT_MARKER });
  }, [dispatch]);

  const handleNavigate = useCallback(
    (marker) => {
      const position = marker?.position || marker?.data?.position;
      if (!position) return;

      const destination = {
        lat: position.lat,
        lng: position.lng,
        name: marker?.name || marker?.data?.name || marker?.data?.displayName || 'Destination',
      };

      if (userLocation) {
        dispatch({
          type: ACTIONS.SET_ROUTE,
          payload: [
            { lat: userLocation.lat, lng: userLocation.lng, name: 'My Location' },
            destination,
          ],
        });
        toast.success(`Route to ${destination.name}`);
      } else {
        dispatch({
          type: ACTIONS.SET_ROUTE,
          payload: [destination],
        });
        toast('Add another point to see route', { icon: '📍' });
      }
    },
    [dispatch, userLocation]
  );

  const handleGhostModeToggle = useCallback(async () => {
    if (ghostModeLoading) return;
    const newGhostMode = !ghostMode;
    setGhostModeLoading(true);
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      await api.post('/location/privacy', { ghostMode: newGhostMode }, { signal: controller.signal });
      clearTimeout(timeout);
      setGhostMode(newGhostMode);
      toast.success(newGhostMode ? 'Ghost mode enabled' : 'Ghost mode disabled');
    } catch (err) {
      if (err.name === 'AbortError' || err.code === 'ERR_CANCELED') {
        toast.error('Privacy update timed out. Please try again.');
      } else {
        toast.error('Failed to update privacy settings');
      }
    } finally {
      setGhostModeLoading(false);
    }
  }, [ghostMode, ghostModeLoading, setGhostMode]);

  const handleShareToggle = useCallback(() => {
    dispatch({ type: ACTIONS.TOGGLE_SHARING });
    if (!state.isSharing && userLocation) {
      broadcastLocation(userLocation, ghostMode);
      toast.success('Location sharing started');
    } else {
      toast('Location sharing stopped', { icon: '📍' });
    }
  }, [dispatch, state.isSharing, userLocation, broadcastLocation, ghostMode]);

  const handleCreateEvent = useCallback(() => {
    dispatch({ type: ACTIONS.OPEN_CREATE_EVENT });
  }, [dispatch]);

  const handleCloseCreateEvent = useCallback(() => {
    dispatch({ type: ACTIONS.CLOSE_CREATE_EVENT });
  }, [dispatch]);

  const handleCenterOnMe = useCallback(() => {
    if (mapInstance && userLocation) {
      mapInstance.flyTo([userLocation.lat, userLocation.lng], 15);
    }
  }, [mapInstance, userLocation]);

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

  const handleToggleHeatmap = useCallback(() => {
    dispatch({ type: ACTIONS.TOGGLE_HEATMAP });
  }, [dispatch]);

  const handleSearchSelect = useCallback(
    (marker) => {
      dispatch({ type: ACTIONS.SELECT_MARKER, payload: marker });
      // Fly to the selected marker
      const position = marker?.position || marker?.data?.position;
      if (mapInstance && position) {
        mapInstance.flyTo([position.lat, position.lng], 16);
      }
    },
    [dispatch, mapInstance]
  );

  const handleSearchChange = useCallback(
    (query) => {
      dispatch({ type: ACTIONS.SET_SEARCH, payload: query });
    },
    [dispatch]
  );

  const handleFindNearby = useCallback(() => {
    if (mapInstance && userLocation) {
      mapInstance.flyTo([userLocation.lat, userLocation.lng], 15);
    }
    refetch();
  }, [mapInstance, userLocation, refetch]);

  const handleDiscoverySelect = useCallback(
    (marker) => {
      handleMarkerClick(marker);
      const position = marker?.position || marker?.data?.position;
      if (mapInstance && position) {
        mapInstance.flyTo([position.lat, position.lng], 16);
      }
      setDiscoverySheetState(SHEET_STATES.COLLAPSED);
    },
    [handleMarkerClick, mapInstance]
  );

  const handleRemoveWaypoint = useCallback(
    (index) => {
      dispatch({ type: ACTIONS.REMOVE_WAYPOINT, payload: index });
    },
    [dispatch]
  );

  const handleReorderWaypoints = useCallback(
    (fromIndex, toIndex) => {
      dispatch({
        type: ACTIONS.REORDER_WAYPOINTS,
        payload: { fromIndex, toIndex },
      });
    },
    [dispatch]
  );

  const handleTravelModeChange = useCallback(
    (mode) => {
      dispatch({ type: ACTIONS.SET_TRAVEL_MODE, payload: mode });
    },
    [dispatch]
  );

  const handleCloseRoute = useCallback(() => {
    // Clear all waypoints by removing them one by one from the end
    for (let i = state.routeWaypoints.length - 1; i >= 0; i--) {
      dispatch({ type: ACTIONS.REMOVE_WAYPOINT, payload: i });
    }
  }, [dispatch, state.routeWaypoints.length]);

  const handleMapReady = useCallback((map) => {
    setMapInstance(map);
    const b = map.getBounds();
    setViewportBounds({
      north: b.getNorth(),
      south: b.getSouth(),
      east: b.getEast(),
      west: b.getWest(),
    });
  }, []);

  // ─── LOCATION BROADCASTING ──────────────────────────────────────────────
  useEffect(() => {
    if (state.isSharing && userLocation && !ghostMode) {
      broadcastLocation(userLocation, ghostMode);
    }
  }, [state.isSharing, userLocation, ghostMode, broadcastLocation]);

  // ─── HEATMAP DATA ───────────────────────────────────────────────────────
  const heatmapMarkers = useMemo(() => {
    if (!state.heatmapEnabled) return [];
    return categoryFilteredMarkers
      .filter((m) => m.position)
      .map((m) => ({
        lat: m.position.lat,
        lng: m.position.lng,
        intensity: 0.6,
      }));
  }, [categoryFilteredMarkers, state.heatmapEnabled]);

  // ─── RENDER ──────────────────────────────────────────────────────────────
  const rootClassName = `map-v2 v3-has-discovery v3-chrome-receded${state.highContrastMode ? ' high-contrast' : ''}`;

  return (
    <div
      ref={rootRef}
      className={rootClassName}
      style={{
        width: '100%',
        height: fullScreen ? '100vh' : '100%',
        position: 'relative',
        background: '#09080f',
        overflow: 'hidden',
      }}
    >
      {/* Ghost Mode Banner */}
      <GhostModeBanner isActive={ghostMode} isLoading={ghostModeLoading} />

      {/* V3 Welcome Moment */}
      <WelcomeMoment summary={friendSummary} visible={!loading && !ghostMode} />

      {/* V3 ETA Pill (social navigation active) */}
      <ETAPill
        socialNav={socialNav}
        onTap={() => {
          if (socialNav.target?.marker) handleMarkerClick(socialNav.target.marker);
        }}
        onCancel={() => socialNav.cancelNavigation()}
      />

      {/* V3 Live Happenings Badge */}
      {liveCount > 0 && (
        <button
          type="button"
          className="v3-live-badge-edge"
          onClick={() => setDiscoverySheetState(SHEET_STATES.HALF)}
          aria-label={`${liveCount} live happenings`}
        >
          <span className="v3-live-badge-dot" />
          <span className="v3-live-badge-text">{liveCount} live</span>
        </button>
      )}

      {/* Floating Search */}
      <FloatingSearch
        markers={categoryFilteredMarkers}
        onSearchSelect={handleSearchSelect}
        onSearchChange={handleSearchChange}
        onToggleFilters={() => dispatch({ type: ACTIONS.TOGGLE_SEARCH_OPEN, payload: !state.searchOpen })}
        userLocation={userLocation}
        onNavigate={handleNavigate}
      />

      {/* V3: Hide category hub on mobile — Discovery Sheet replaces it */}
      {!state.isMobile && (
        <MapCategoryHub
          markers={filteredMarkers}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          isMobile={state.isMobile}
        />
      )}

      {/* V3 Discovery Sheet (replaces mobile pill bar) */}
      <DiscoverySheet
        isMobile={state.isMobile}
        sheetState={discoverySheetState}
        onSheetStateChange={setDiscoverySheetState}
      >
        <PeopleTab
          tabId="people"
          friendPresence={friendPresence}
          onFriendSelect={handleDiscoverySelect}
          onNavigate={handleNavigate}
        />
        <ActivityTab
          tabId="activity"
          feed={activityFeed}
          onItemSelect={handleDiscoverySelect}
        />
        <NowTab
          tabId="now"
          markers={categoryFilteredMarkers}
          userLocation={userLocation}
          onMarkerSelect={handleDiscoverySelect}
        />
        <ExploreTab
          tabId="explore"
          markers={categoryFilteredMarkers}
          userLocation={userLocation}
          onMarkerSelect={handleDiscoverySelect}
        />
      </DiscoverySheet>

      {/* HUD */}
      <MapHUD
        loading={loading}
        error={error}
        connected={connected}
        reconnecting={reconnecting}
        pollingActive={pollingActive}
        markerCounts={markerCounts}
        onRetry={refetch}
      />

      {/* Map Core */}
      <div className="v2-map-canvas">
        <MapCore
          center={viewportCenter}
          zoom={mapZoom}
          onMoveEnd={handleMoveEnd}
        >
          {/* Map ref getter */}
          <MapRefGetter onMapReady={handleMapReady} />

          {/* Marker Layer */}
          <MarkerLayer
            markers={categoryFilteredMarkers}
            activeLayers={activeLayers}
            viewportBounds={viewportBounds}
            selectedMarkerId={state.selectedMarker?.id || state.selectedMarker?._id}
            onMarkerClick={handleMarkerClick}
            onMarkerHover={handleMarkerHover}
            onClusterPreview={handleClusterPreview}
            renderMarker={v3RenderMarker}
          />

          {/* Heatmap Overlay (lazy) */}
          <Suspense fallback={null}>
            {state.heatmapEnabled && (
              <HeatmapOverlay markers={heatmapMarkers} enabled={state.heatmapEnabled} />
            )}
          </Suspense>

          {/* Route Overlay (lazy) */}
          <Suspense fallback={null}>
            {state.routeWaypoints.length >= 2 && (
              <RouteOverlay
                waypoints={state.routeWaypoints}
                travelMode={state.travelMode}
                onRemoveWaypoint={handleRemoveWaypoint}
                onReorder={handleReorderWaypoints}
                onClose={handleCloseRoute}
                onTravelModeChange={handleTravelModeChange}
              />
            )}
          </Suspense>
        </MapCore>
      </div>

      {/* Floating Controls */}
      <FloatingControls
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onCenterOnMe={handleCenterOnMe}
        onToggleHeatmap={handleToggleHeatmap}
        heatmapEnabled={state.heatmapEnabled}
        activeLayers={activeLayers}
        onToggleLayer={toggleLayer}
      />

      {/* Quick Actions FAB — hidden in V3 (absorbed into Discovery Sheet + chrome recession) */}

      {/* V3 Friend Card (social-first detail) or V2 Immersive Detail Panel */}
      {state.selectedMarker && (state.selectedMarker.layer === 'friends' || state.selectedMarker.type === 'friends') ? (
        <FriendCard
          marker={state.selectedMarker}
          userLocation={userLocation}
          onNavigate={handleNavigate}
          onClose={handleCloseDetail}
          isMobile={state.isMobile}
          socialNav={socialNav}
        />
      ) : (
        <ImmersiveBottomSheet
          isMobile={state.isMobile}
          selectedMarker={state.selectedMarker}
          markers={categoryFilteredMarkers}
          userLocation={userLocation}
          onClose={handleCloseDetail}
          onNavigate={handleNavigate}
          onSelectMarker={handleSearchSelect}
        />
      )}

      {/* Marker Tooltip (desktop only) */}
      {!state.isMobile && state.hoveredMarker && (
        <MarkerTooltip
          marker={state.hoveredMarker}
          userLocation={userLocation}
        />
      )}

      {/* Create Event Modal */}
      {state.createEventModalOpen && (
        <CreateMeetingModal
          isOpen={state.createEventModalOpen}
          onClose={handleCloseCreateEvent}
        />
      )}
    </div>
  );
}

export default AdvancedMapV2;
