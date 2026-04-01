import { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import ZoomControls from './ZoomControls';
import LocationButton from './LocationButton';
import DistanceRadiusSlider from './DistanceRadiusSlider';
import SearchInput from './SearchInput';
import PrivacyToggle from './PrivacyToggle';
import MapFilters from './MapFilters';

/**
 * MapControls - Container for all map control UI elements
 * Positioned responsively (bottom on mobile, side on desktop)
 */
function MapControls({
  // Zoom
  onZoomIn,
  onZoomOut,
  currentZoom,
  minZoom = 1,
  maxZoom = 18,
  
  // Location
  onLocationFound,
  isLocationActive,
  
  // Distance
  distanceRadius,
  onDistanceChange,
  
  // Search
  searchQuery,
  onSearchChange,
  onSearchClear,
  searchResultCount,
  
  // Privacy
  privacyMode,
  onPrivacyChange,
  
  // Layers
  layers,
  activeLayers,
  onLayerToggle,
  markerCounts,
  
  // UI
  isMobile = false
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div
      className={`absolute z-[1000] ${
        isMobile
          ? 'bottom-4 left-4 right-4'
          : 'top-4 right-4 max-w-sm'
      }`}
    >
      {/* Collapse Toggle */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute -left-3 top-1/2 transform -translate-y-1/2 bg-white/10 backdrop-blur-md rounded-full p-2 shadow-lg hover:bg-white/20 transition"
        aria-label={isCollapsed ? 'Expand controls' : 'Collapse controls'}
      >
        {isCollapsed ? (
          <ChevronLeftIcon className="h-4 w-4 text-white" />
        ) : (
          <ChevronRightIcon className="h-4 w-4 text-white" />
        )}
      </button>

      {/* Controls Panel */}
      <div
        className={`space-y-3 transition-all duration-300 ${
          isCollapsed ? 'opacity-0 pointer-events-none scale-95' : 'opacity-100 scale-100'
        }`}
      >
        {/* Search */}
        <SearchInput
          value={searchQuery}
          onChange={onSearchChange}
          onClear={onSearchClear}
          resultCount={searchResultCount}
        />

        {/* Layer Filters */}
        <MapFilters
          layers={layers}
          activeLayers={activeLayers}
          onLayerToggle={onLayerToggle}
          markerCounts={markerCounts}
        />

        {/* Distance Radius Slider */}
        <DistanceRadiusSlider
          value={distanceRadius}
          onChange={onDistanceChange}
        />

        {/* Privacy Toggle */}
        <PrivacyToggle
          mode={privacyMode}
          onChange={onPrivacyChange}
        />

        {/* Zoom and Location Controls */}
        <div className="flex gap-2">
          <div className="flex-1">
            <ZoomControls
              onZoomIn={onZoomIn}
              onZoomOut={onZoomOut}
              currentZoom={currentZoom}
              minZoom={minZoom}
              maxZoom={maxZoom}
            />
          </div>
          <LocationButton
            onLocationFound={onLocationFound}
            isActive={isLocationActive}
          />
        </div>
      </div>
    </div>
  );
}

export default MapControls;
