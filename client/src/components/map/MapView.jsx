import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet';

/**
 * MapView - Core Leaflet map wrapper component
 * Handles map initialization, tiles, and events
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
      style={{ width: '100%', height: '100%' }}
      zoomControl={false}
      attributionControl={true}
      className="leaflet-container"
      scrollWheelZoom={true}
      doubleClickZoom={true}
      touchZoom={true}
      dragging={true}
      tap={true}
      zoomSnap={0.1}
      zoomDelta={0.25}
      wheelPxPerZoomLevel={30}
      wheelDebounceTime={40}
      inertia={true}
      inertiaDeceleration={1500}
      inertiaMaxSpeed={2500}
      worldCopyJump={true}
      minZoom={2}
      maxZoom={20}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
        minZoom={3}
      />
      
      <MapEventHandler onMove={onMove} onZoom={onZoom} onLoad={onLoad} />
      <MapController center={center} zoom={zoom} />
      
      {children}
    </MapContainer>
  );
}

/**
 * MapEventHandler - Handles map events
 */
function MapEventHandler({ onMove, onZoom, onLoad }) {
  const map = useMapEvents({
    moveend: () => {
      if (onMove) {
        const center = map.getCenter();
        const bounds = map.getBounds();
        onMove({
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
      if (onZoom) {
        onZoom(map.getZoom());
      }
    }
  });

  useEffect(() => {
    if (onLoad && map) {
      onLoad(map);
    }
  }, [map, onLoad]);

  return null;
}

/**
 * MapController - Controls map programmatically
 */
function MapController({ center, zoom }) {
  const map = useMap();
  const prevCenterRef = useRef({ lat: center.lat, lng: center.lng });
  const prevZoomRef = useRef(zoom);

  useEffect(() => {
    if (!center || !center.lat || !center.lng) return;

    const currentLat = center.lat;
    const currentLng = center.lng;
    const prevLat = prevCenterRef.current.lat;
    const prevLng = prevCenterRef.current.lng;

    // Only update if center or zoom actually changed (with threshold)
    const centerChanged = 
      Math.abs(prevLat - currentLat) > 0.001 ||
      Math.abs(prevLng - currentLng) > 0.001;
    
    const zoomChanged = prevZoomRef.current !== zoom;

    if (centerChanged || zoomChanged) {
      map.setView([currentLat, currentLng], zoom, {
        animate: true,
        duration: 0.5
      });
      
      // Update refs
      prevCenterRef.current = { lat: currentLat, lng: currentLng };
      prevZoomRef.current = zoom;
    }
  }, [center.lat, center.lng, zoom, map]);

  return null;
}

export default MapView;
