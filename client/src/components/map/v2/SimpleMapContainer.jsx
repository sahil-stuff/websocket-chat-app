import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, useMap, Marker, Popup, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './advancedMapV2.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

function MapController({ center, zoom, showUserLocation, onMapClick, markers }) {
  const map = useMap();

  useEffect(() => {
    if (center) {
      map.setView([center.lat, center.lng], zoom);
    }
  }, [center, zoom, map]);

  useEffect(() => {
    if (onMapClick) {
      const handler = (e) => onMapClick({ lat: e.latlng.lat, lng: e.latlng.lng });
      map.on('click', handler);
      return () => map.off('click', handler);
    }
  }, [map, onMapClick]);

  useEffect(() => {
    if (showUserLocation && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const pos = [position.coords.latitude, position.coords.longitude];
          L.circleMarker(pos, {
            radius: 8,
            fillColor: '#a78bfa',
            fillOpacity: 1,
            color: '#ffffff',
            weight: 2,
          }).addTo(map).bindPopup('Your Location');
          if (!center) map.setView(pos, zoom);
        },
        () => {}
      );
    }
  }, [map, showUserLocation, center, zoom]);

  useEffect(() => {
    if (markers && markers.length > 1) {
      const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng]));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [map, markers]);

  return null;
}

function SimpleMapContainer({
  center,
  zoom = 13,
  markers = [],
  onMapClick,
  onMarkerClick,
  children,
  className = '',
  showUserLocation = true,
  height = '100%',
}) {
  const mapCenter = useMemo(() => (center ? [center.lat, center.lng] : [37.7749, -122.4194]), [center]);

  return (
    <div className={`map-v2 relative w-full rounded-xl overflow-hidden ${className}`} style={{ height }}>
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={true}
        className="w-full h-full"
        preferCanvas={true}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains="abcd"
          maxZoom={20}
        />
        <MapController
          center={center}
          zoom={zoom}
          showUserLocation={showUserLocation}
          onMapClick={onMapClick}
          markers={markers}
        />
        {markers.map((markerData, idx) => {
          const icon = markerData.icon?.html
            ? L.divIcon({ html: markerData.icon.html, className: markerData.icon.className || '', iconSize: markerData.icon.size || [32, 32] })
            : undefined;
          return (
            <Marker
              key={markerData.id || `marker-${idx}`}
              position={[markerData.lat, markerData.lng]}
              icon={icon}
              eventHandlers={onMarkerClick ? { click: () => onMarkerClick(markerData) } : undefined}
            >
              {markerData.popup && <Popup>{markerData.popup}</Popup>}
            </Marker>
          );
        })}
        {children}
      </MapContainer>
    </div>
  );
}

export default SimpleMapContainer;
