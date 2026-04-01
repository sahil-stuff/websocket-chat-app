/**
 * UniversalMapModal - Single reusable 3D map for all contexts
 * Uses GlassModal for consistent design (DRY principle)
 */

import React, { useState, useEffect } from 'react';
import GlassModal from '../ui/GlassModal';
import MapScene from './MapScene';
import MapFilters from './controls/MapFilters';
import { useMapData } from '../../hooks/useMapData';
import { useMapLayers } from '../../hooks/useMapLayers';
import toast from 'react-hot-toast';

const UniversalMapModal = ({
  isOpen,
  onClose,
  context = 'all', // 'dating', 'business', 'events', 'users', 'all'
  initialLayers = [],
  centerOn = null,
  initialFilters = {},
  onMarkerClick = null
}) => {
  const [userLocation, setUserLocation] = useState(centerOn || { lat: 0, lng: 0 });
  const [filters, setFilters] = useState({
    distance: 10,
    ...initialFilters
  });
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [showFilters, setShowFilters] = useState(true);

  // Determine available layers based on context
  const getAvailableLayers = () => {
    switch (context) {
      case 'dating':
        return ['dating', 'crossedPath'];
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
  const { activeLayers, toggleLayer, setLayers } = useMapLayers(
    initialLayers.length > 0 ? initialLayers : availableLayers
  );

  // Fetch map data
  const { markers: markersArray, loading, error, refetch } = useMapData(
    userLocation,
    filters.distance * 1000, // Convert km to meters
    activeLayers,
    filters
  );

  // Transform markers array to object format for MapScene (3D globe)
  const markers = React.useMemo(() => {
    if (!markersArray || !Array.isArray(markersArray)) {
      return { dating: [], events: [], businesses: [], users: [] };
    }

    const grouped = {
      dating: [],
      events: [],
      businesses: [],
      users: []
    };

    markersArray.forEach(marker => {
      if (marker.layer === 'dating' && grouped.dating) {
        grouped.dating.push(marker.data);
      } else if (marker.layer === 'events' && grouped.events) {
        grouped.events.push(marker.data);
      } else if (marker.layer === 'businesses' && grouped.businesses) {
        grouped.businesses.push(marker.data);
      } else if (marker.layer === 'friends' && grouped.users) {
        grouped.users.push(marker.data);
      }
    });

    return grouped;
  }, [markersArray]);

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
            toast.error('Could not get your location');
          }
        );
      }
    }
  }, [isOpen, centerOn]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleMarkerClick = (marker) => {
    setSelectedMarker(marker);
    if (onMarkerClick) {
      onMarkerClick(marker);
    }
  };

  const handleRefresh = () => {
    refetch();
    toast.success('Map refreshed');
  };

  const getTitle = () => {
    switch (context) {
      case 'dating':
        return '💕 Dating Map';
      case 'business':
        return '🏪 Business Map';
      case 'events':
        return '🎉 Events Map';
      case 'users':
        return '👥 Users Map';
      case 'all':
        return '🗺️ Universal Map';
      default:
        return '🗺️ Map View';
    }
  };

  const getTotalMarkers = () => {
    if (!markers || typeof markers !== 'object') return 0;
    return Object.values(markers).reduce((sum, layer) => {
      return sum + (Array.isArray(layer) ? layer.length : 0);
    }, 0);
  };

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
          <div className="w-80 flex-shrink-0 overflow-y-auto">
            <MapFilters
              availableLayers={availableLayers}
              activeLayers={activeLayers}
              onLayerToggle={toggleLayer}
              filters={filters}
              onFilterChange={handleFilterChange}
            />

            {/* Stats */}
            <div className="mt-4 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg p-4">
              <h4 className="text-sm font-semibold mb-2 text-slate-900 dark:text-white">
                Map Stats
              </h4>
              <div className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
                <div>Total markers: {getTotalMarkers()}</div>
                <div>Active layers: {activeLayers.length}</div>
                <div>Search radius: {filters.distance}km</div>
              </div>
            </div>
          </div>
        )}

        {/* Map view */}
        <div className="flex-1 relative bg-slate-900 rounded-lg overflow-hidden" style={{ minHeight: '600px' }}>
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm z-10">
              <div className="text-white text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                <div>Loading map data...</div>
              </div>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm z-10">
              <div className="text-white text-center">
                <span className="material-symbols-outlined text-6xl mb-4">error</span>
                <div className="text-lg mb-2">Failed to load map</div>
                <div className="text-sm text-slate-400 mb-4">{error}</div>
                <button
                  onClick={handleRefresh}
                  className="px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          <MapScene
            markers={markers}
            centerLocation={userLocation}
            onMarkerClick={handleMarkerClick}
            selectedMarkerId={selectedMarker?.id}
          />

          {/* Controls overlay */}
          <div className="absolute top-4 right-4 flex flex-col gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg shadow-lg hover:bg-white dark:hover:bg-slate-800 transition-colors"
              title={showFilters ? 'Hide filters' : 'Show filters'}
            >
              <span className="material-symbols-outlined">
                {showFilters ? 'visibility_off' : 'visibility'}
              </span>
            </button>

            <button
              onClick={handleRefresh}
              className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-lg shadow-lg hover:bg-white dark:hover:bg-slate-800 transition-colors"
              title="Refresh map"
            >
              <span className="material-symbols-outlined">refresh</span>
            </button>
          </div>

          {/* Selected marker info */}
          {selectedMarker && (
            <div className="absolute bottom-4 left-4 right-4 bg-white/95 dark:bg-slate-800/95 backdrop-blur-sm rounded-lg p-4 shadow-xl">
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

                  {selectedMarker.type === 'dating' && (
                    <>
                      {selectedMarker.compatibilityScore > 0 && (
                        <div className="text-sm text-pink-600 dark:text-pink-400 mb-1">
                          💕 {selectedMarker.compatibilityScore}% compatible
                        </div>
                      )}
                      {selectedMarker.age && (
                        <div className="text-sm text-slate-600 dark:text-slate-400">
                          Age: {selectedMarker.age}
                        </div>
                      )}
                    </>
                  )}

                  {selectedMarker.type === 'business' && (
                    <>
                      {selectedMarker.rating > 0 && (
                        <div className="text-sm text-amber-600 dark:text-amber-400 mb-1">
                          ⭐ {selectedMarker.rating.toFixed(1)} rating
                        </div>
                      )}
                      {selectedMarker.category && (
                        <div className="text-sm text-slate-600 dark:text-slate-400 capitalize">
                          {selectedMarker.category}
                        </div>
                      )}
                    </>
                  )}

                  {selectedMarker.type === 'event' && (
                    <>
                      {selectedMarker.date && (
                        <div className="text-sm text-slate-600 dark:text-slate-400 mb-1">
                          📅 {new Date(selectedMarker.date).toLocaleDateString()}
                        </div>
                      )}
                      {selectedMarker.attendees > 0 && (
                        <div className="text-sm text-slate-600 dark:text-slate-400">
                          👥 {selectedMarker.attendees} attending
                        </div>
                      )}
                    </>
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

export default UniversalMapModal;
