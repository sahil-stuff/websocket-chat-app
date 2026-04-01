import { useState } from 'react';
import GlassModal from '../ui/GlassModal';
import InteractiveMap from './InteractiveMap';

/**
 * LeafletMapModal - 2D Leaflet map modal (Snapchat-style)
 * Replaces the old 3D globe with flat 2D map
 */
function LeafletMapModal({
  isOpen,
  onClose,
  context = 'all',
  initialLayers = [],
  centerOn = null,
  initialFilters = {},
  onMarkerClick = null
}) {
  const [selectedMarker, setSelectedMarker] = useState(null);

  // Determine layers based on context
  const getLayersForContext = () => {
    switch (context) {
      case 'dating':
        return ['dating'];
      case 'business':
        return ['businesses'];
      case 'events':
        return ['events'];
      case 'users':
        return ['friends'];
      case 'all':
        return ['dating', 'events', 'businesses'];
      default:
        return initialLayers.length > 0 ? initialLayers : ['dating', 'events', 'businesses'];
    }
  };

  const layers = getLayersForContext();

  const handleMarkerClick = (marker) => {
    setSelectedMarker(marker);
    if (onMarkerClick) {
      onMarkerClick(marker);
    }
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
        return '🗺️ Explore Map';
      default:
        return '🗺️ Map View';
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title={getTitle()}
      size="full"
    >
      <div className="h-[calc(100vh-120px)]">
        <InteractiveMap
          context={context}
          initialCenter={centerOn}
          initialZoom={13}
          onMarkerClick={handleMarkerClick}
          showControls={true}
          fullScreen={false}
        />
      </div>
    </GlassModal>
  );
}

export default LeafletMapModal;
