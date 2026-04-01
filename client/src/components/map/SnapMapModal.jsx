/**
 * SnapMapModal - Snapchat-style 2D map with Bitmoji avatars
 * Uses existing LeafletMapContainer (DRY principle)
 */

import React, { useState, useEffect } from 'react';
import GlassModal from '../ui/GlassModal';
import LeafletMapContainer from '../maps/LeafletMapContainer';
import { useMapData } from '../../hooks/useMapData';
import { useMapLayers } from '../../hooks/useMapLayers';
import toast from 'react-hot-toast';

const SnapMapModal = ({
  isOpen,
  onClose,
  context = 'dating',
  initialLayers = [],
  centerOn = null,
  initialFilters = {},
  onMarkerClick = null
}) => {
  const [userLocation, setUserLocation] = useState(centerOn || null);
  const [filters, setFilters] = useState({
    distance: 10,
    ...initialFilters
  });
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [showFilters, setShowFilters] = useState(false);

  // Determine available layers based on context
  const getAvailableLayers = () => {
    switch (context) {
      case 'dating':
        return ['dating'];
      case 'business':
        return ['business'];
      case 'events':
        return ['event'];
      case 'users':
        return ['user'];
      case 'all':
        return ['dating', 'business', 'event', 'user'];
      default:
        return initialLayers;
    }
  };

  const availableLayers = getAvailableLayers();
  const { activeLayers, toggleLayer } = useMapLayers(
    initialLayers.length > 0 ? initialLayers : availableLayers
  );

  // Fetch map data
  const { data: markers, loading, error, refresh } = useMapData(
    userLocation,
    activeLayers,
    filters,
    filters.distance
  );

  // Get user's current location
  useEffect(() => {
    if (!centerOn && isOpen) {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setUserLocation({
              lat: position.coords.latitude,
              lng: position.coords.longitude
            });
          },
          (error) => {
            console.error('Error getting location:', error);
            // Default to a location if geolocation fails
            setUserLocation({ lat: 28.5868, lng: 77.2309 }); // Delhi
          }
        );
      } else {
        setUserLocation({ lat: 28.5868, lng: 77.2309 });
      }
    }
  }, [isOpen, centerOn]);

  // Convert markers to Leaflet format
  const getLeafletMarkers = () => {
    const allMarkers = Object.values(markers).flat();
    
    return allMarkers.map(marker => ({
      lat: marker.latitude,
      lng: marker.longitude,
      title: marker.label,
      icon: createCustomIcon(marker),
      data: marker
    }));
  };

  // Create custom Leaflet icon for Bitmoji-style avatars
  const createCustomIcon = (marker) => {
    if (typeof window === 'undefined' || !window.L) return null;

    const iconHtml = `
      <div class="snap-marker" style="
        width: 60px;
        height: 60px;
        position: relative;
        cursor: pointer;
        transform: translate(-50%, -50%);
      ">
        <div style="
          width: 100%;
          height: 100%;
          border-radius: 50%;
          overflow: hidden;
          border: 3px solid ${marker.type === 'dating' ? '#FF006E' : '#4285F4'};
          background: white;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        ">
          ${marker.avatar 
            ? `<img src="${marker.avatar}" alt="${marker.label}" style="width: 100%; height: 100%; object-fit: cover;" />`
            : `<div style="
                width: 100%;
                height: 100%;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                display: flex;
                align-items: center;
                justify-content: center;
                color: white;
                font-size: 24px;
                font-weight: bold;
              ">${marker.label.charAt(0)}</div>`
          }
        </div>
        ${marker.compatibilityScore > 0 ? `
          <div style="
            position: absolute;
            bottom: -8px;
            left: 50%;
            transform: translateX(-50%);
            background: #FF006E;
            color: white;
            padding: 2px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: bold;
            white-space: nowrap;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
          ">
            ${marker.compatibilityScore}% 💕
          </div>
        ` : ''}
      </div>
    `;

    return window.L.divIcon({
      html: iconHtml,
      className: 'custom-snap-marker',
      iconSize: [60, 60],
      iconAnchor: [30, 30]
    });
  };

  const handleMarkerClick = (markerData) => {
    setSelectedMarker(markerData.data);
    if (onMarkerClick) {
      onMarkerClick(markerData.data);
    }
  };

  const handleRefresh = () => {
    refresh();
    toast.success('Map refreshed');
  };

  const getTitle = () => {
    switch (context) {
      case 'dating':
        return '💕 Snap Map';
      case 'business':
        return '🏪 Business Map';
      case 'events':
        return '🎉 Events Map';
      case 'users':
        return '👥 Users Map';
      case 'all':
        return '🗺️ Snap Map';
      default:
        return '🗺️ Map View';
    }
  };

  const getTotalMarkers = () => {
    return Object.values(markers).reduce((sum, layer) => sum + layer.length, 0);
  };

  if (!userLocation) {
    return (
      <GlassModal
        isOpen={isOpen}
        onClose={onClose}
        title={getTitle()}
        size="full"
      >
        <div className="flex items-center justify-center h-[calc(100vh-120px)]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <div className="text-slate-600 dark:text-slate-400">Getting your location...</div>
          </div>
        </div>
      </GlassModal>
    );
  }

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title={getTitle()}
      size="full"
    >
      <div className="flex h-[calc(100vh-120px)] gap-4">
        {/* Filters sidebar */}
        {showFilters && (
          <div className="w-80 flex-shrink-0 overflow-y-auto bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg p-4">
            <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">
              Filters
            </h3>

            {/* Layer toggles */}
            <div className="space-y-2 mb-4">
              {availableLayers.map(layer => (
                <label key={layer} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={activeLayers.includes(layer)}
                    onChange={() => toggleLayer(layer)}
                    className="w-4 h-4 rounded border-slate-300"
                  />
                  <span className="text-sm text-slate-700 dark:text-slate-300 capitalize">
                    {layer === 'dating' && '💕 Dating'}
                    {layer === 'business' && '🏪 Business'}
                    {layer === 'event' && '🎉 Events'}
                    {layer === 'user' && '👥 Users'}
                  </span>
                </label>
              ))}
            </div>

            {/* Distance slider */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Search Radius: {filters.distance}km
              </label>
              <input
                type="range"
                min="1"
                max="50"
                value={filters.distance}
                onChange={(e) => setFilters(prev => ({ ...prev, distance: parseInt(e.target.value) }))}
                className="w-full"
              />
            </div>

            {/* Stats */}
            <div className="mt-6 bg-slate-100 dark:bg-slate-700 rounded-lg p-4">
              <h4 className="text-sm font-semibold mb-2 text-slate-900 dark:text-white">
                Map Stats
              </h4>
              <div className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
                <div>Nearby: {getTotalMarkers()}</div>
                <div>Radius: {filters.distance}km</div>
              </div>
            </div>
          </div>
        )}

        {/* Map view */}
        <div className="flex-1 relative rounded-lg overflow-hidden">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm z-10">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <div className="text-slate-600 dark:text-slate-400">Loading map data...</div>
              </div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm z-10">
              <div className="text-center">
                <span className="material-symbols-outlined text-6xl mb-4 text-red-500">error</span>
                <div className="text-lg mb-2 text-slate-900 dark:text-white">Failed to load map</div>
                <div className="text-sm text-slate-600 dark:text-slate-400 mb-4">{error}</div>
                <button
                  onClick={handleRefresh}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          <LeafletMapContainer
            center={userLocation}
            zoom={13}
            markers={getLeafletMarkers()}
            onMarkerClick={handleMarkerClick}
            className="w-full h-full"
            showUserLocation={true}
          />

          {/* Controls overlay */}
          <div className="absolute top-4 right-4 flex flex-col gap-2 z-[1000]">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="p-3 bg-white dark:bg-slate-800 rounded-lg shadow-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              title={showFilters ? 'Hide filters' : 'Show filters'}
            >
              <span className="material-symbols-outlined">
                {showFilters ? 'visibility_off' : 'tune'}
              </span>
            </button>

            <button
              onClick={handleRefresh}
              className="p-3 bg-white dark:bg-slate-800 rounded-lg shadow-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
              title="Refresh map"
            >
              <span className="material-symbols-outlined">refresh</span>
            </button>
          </div>

          {/* Selected marker info */}
          {selectedMarker && (
            <div className="absolute bottom-4 left-4 right-4 bg-white dark:bg-slate-800 rounded-lg p-4 shadow-xl z-[1000]">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-semibold text-lg text-slate-900 dark:text-white mb-1">
                    {selectedMarker.label}
                  </h3>
                  
                  {selectedMarker.distance && (
                    <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                      📍 {selectedMarker.distance < 1 
                        ? `${Math.round(selectedMarker.distance * 1000)}m away`
                        : `${selectedMarker.distance.toFixed(1)}km away`
                      }
                    </div>
                  )}

                  {selectedMarker.type === 'dating' && selectedMarker.compatibilityScore > 0 && (
                    <div className="text-sm text-pink-600 dark:text-pink-400 mb-1">
                      💕 {selectedMarker.compatibilityScore}% compatible
                    </div>
                  )}

                  {selectedMarker.age && (
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      Age: {selectedMarker.age}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setSelectedMarker(null)}
                  className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
                >
                  <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">
                    close
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </GlassModal>
  );
};

export default SnapMapModal;
