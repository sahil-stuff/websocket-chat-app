import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMapEvents } from 'react-leaflet';

/**
 * MapView - Core Leaflet map wrapper component
 * Handles map initialization, tiles, and events.
 * NOTE: No MapController — the map is driven by user interaction only.
 * Programmatic moves use the map instance directly (flyTo/setView).
 */
function MapView({ 
  center, 
  zoom = 13, 
  onMove = null, 
  onZoom = null, 
  onLoad = null, 
  children = null 
}) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      style={{ width: '100%', height: '100%', position: 'relative', zIndex: 1 }}
      zoomControl={false}
      attributionControl={true}
      className="leaflet-container"
      scrollWheelZoom={true}
      doubleClickZoom={true}
      touchZoom={true}
      dragging={true}
      tap={true}
      zoomSnap={0.1}
      zoomDelta={0.5}
      wheelPxPerZoomLevel={120}
      inertia={true}
      inertiaDeceleration={2000}
      inertiaMaxSpeed={2000}
      easeLinearity={0.2}
      worldCopyJump={true}
      minZoom={2}
      maxZoom={20}
      zoomAnimation={true}
      zoomAnimationThreshold={4}
      fadeAnimation={true}
      markerZoomAnimation={true}
    >
      {/* OpenStreetMap tiles - free, no API key required */}
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
        minZoom={3}
      />
      
      <MapEventHandler onMove={onMove} onZoom={onZoom} onLoad={onLoad} />
      
      {children}
    </MapContainer>
  );
}

/**
 * MapEventHandler - Handles map events and exposes map instance
 */
function MapEventHandler({ onMove, onZoom, onLoad }) {
  const onMoveRef = useRef(onMove);
  const onZoomRef = useRef(onZoom);
  const onLoadRef = useRef(onLoad);
  const loadedRef = useRef(false);

  onMoveRef.current = onMove;
  onZoomRef.current = onZoom;
  onLoadRef.current = onLoad;

  const map = useMapEvents({
    moveend: () => {
      if (onMoveRef.current) {
        const center = map.getCenter();
        const bounds = map.getBounds();
        onMoveRef.current({
          center: { lat: center.lat, lng: center.lng },
          bounds: {
            north: bounds.getNorth(),
            south: bounds.getSouth(),
            east: bounds.getEast(),
            west: bounds.getWest()
          },
          zoom: map.getZoom()
        });
      }
    },
    zoomend: () => {
      if (onZoomRef.current) {
        onZoomRef.current(map.getZoom());
      }
    }
  });

  useEffect(() => {
    if (!loadedRef.current && map && onLoadRef.current) {
      loadedRef.current = true;
      onLoadRef.current(map);
    }
  }, [map]);

  return null;
}

export default MapView;
