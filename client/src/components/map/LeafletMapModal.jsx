import { useState } from 'react';
import GlassModal from '../ui/GlassModal';
import MapModal from './v2/MapModal';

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

  const handleMarkerClick = (marker) => {
    setSelectedMarker(marker);
    if (onMarkerClick) {
      onMarkerClick(marker);
    }
  };

  const getTitle = () => {
    switch (context) {
      case 'dating': return '💕 Dating Map';
      case 'business': return '🏪 Business Map';
      case 'events': return '🎉 Events Map';
      case 'users': return '👥 Users Map';
      case 'all': return '🗺️ Explore Map';
      default: return '🗺️ Map View';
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
        <MapModal
          context={context}
          initialCenter={centerOn}
          initialZoom={13}
          onMarkerClick={handleMarkerClick}
        />
      </div>
    </GlassModal>
  );
}

export default LeafletMapModal;
