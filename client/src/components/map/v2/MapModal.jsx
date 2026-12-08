import React, { useMemo, useCallback, useState } from 'react';
import MapCore from './MapCore';
import MarkerLayer from './MarkerLayer';
import useMapData from '../../../hooks/useMapData';
import useMapLayers from '../../../hooks/useMapLayers';
import AliveMapOverlay from '../v3/AliveMapOverlay';
import './advancedMapV2.css';

function MapModal({
  context = 'all',
  initialCenter = null,
  initialZoom = 13,
  onMarkerClick = null,
  showAliveOverlay = true,
}) {
  const center = initialCenter || { lat: 40.7128, lng: -74.006 };
  const [selectedEntity, setSelectedEntity] = useState(null);

  const defaultLayers = useMemo(() => {
    switch (context) {
      case 'dating': return ['dating'];
      case 'business': return ['businesses'];
      case 'events': return ['events'];
      case 'users': return ['friends'];
      default: return ['dating', 'events', 'businesses', 'friends'];
    }
  }, [context]);

  const { activeLayers } = useMapLayers(defaultLayers);
  const { markers } = useMapData(center, 50000, activeLayers);

  const handleMarkerClick = useCallback((marker) => {
    const entity = marker?.data || marker;
    setSelectedEntity(entity);
    if (onMarkerClick) {
      onMarkerClick(entity);
    }
  }, [onMarkerClick]);

  const handleMoveEnd = useCallback((newCenter, zoom) => {
    // viewportBounds not directly available from MapCore's onMoveEnd,
    // MarkerLayer handles its own filtering via markerPipeline
  }, []);

  const counts = useMemo(() => ({
    people: Array.isArray(markers?.friends) ? markers.friends.length : 0,
    events: Array.isArray(markers?.events) ? markers.events.length : 0,
    deals: Array.isArray(markers?.businesses) ? markers.businesses.length : 0,
  }), [markers]);

  return (
    <div className="map-v2" style={{ width: '100%', height: '100%', position: 'relative' }}>
      <MapCore
        center={center}
        zoom={initialZoom}
        onMoveEnd={handleMoveEnd}
      >
        <MarkerLayer
          markers={markers}
          activeLayers={activeLayers}
          viewportBounds={null}
          onMarkerClick={handleMarkerClick}
        />
      </MapCore>
      {showAliveOverlay && (
        <AliveMapOverlay
          counts={counts}
          selectedEntity={selectedEntity}
          onClearSelection={() => setSelectedEntity(null)}
        />
      )}
    </div>
  );
}

export default React.memo(MapModal);
