/**
 * MapCore — Core Leaflet map container for Advanced Map V2
 *
 * Renders MapContainer with CartoDB dark_all tiles, debounced moveend events,
 * keyboard navigation (arrow panning, +/- zoom), and hidden default controls.
 *
 * @module components/map/v2/MapCore
 * @requires react-leaflet
 */

import React, { useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, useMapEvents, useMap } from 'react-leaflet';
import { DEBOUNCE_MAP_MOVE_MS } from './constants';
import './advancedMapV2.css';

/**
 * Internal component that handles map events with debouncing
 */
function MapEventHandler({ onMoveEnd }) {
  const timerRef = useRef(null);
  const onMoveEndRef = useRef(onMoveEnd);
  onMoveEndRef.current = onMoveEnd;

  const map = useMapEvents({
    moveend: () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        if (onMoveEndRef.current) {
          const center = map.getCenter();
          onMoveEndRef.current(
            { lat: center.lat, lng: center.lng },
            map.getZoom()
          );
        }
      }, DEBOUNCE_MAP_MOVE_MS);
    },
  });

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  return null;
}

/**
 * Internal component that handles keyboard navigation
 */
function KeyboardHandler() {
  const map = useMap();

  useEffect(() => {
    const PAN_DELTA = 100; // pixels

    const handleKeyDown = (e) => {
      // Don't handle if user is typing in an input
      if (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.isContentEditable
      ) {
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          map.panBy([0, -PAN_DELTA]);
          break;
        case 'ArrowDown':
          e.preventDefault();
          map.panBy([0, PAN_DELTA]);
          break;
        case 'ArrowLeft':
          e.preventDefault();
          map.panBy([-PAN_DELTA, 0]);
          break;
        case 'ArrowRight':
          e.preventDefault();
          map.panBy([PAN_DELTA, 0]);
          break;
        case '+':
        case '=':
          e.preventDefault();
          map.zoomIn();
          break;
        case '-':
          e.preventDefault();
          map.zoomOut();
          break;
        default:
          break;
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [map]);

  return null;
}

/**
 * MapCore component
 * @param {Object} props
 * @param {{ lat: number, lng: number }} props.center - Map center coordinates
 * @param {number} props.zoom - Zoom level
 * @param {Function} props.onMoveEnd - Callback fired on debounced moveend (center, zoom)
 * @param {React.ReactNode} props.children - Child components (markers, overlays)
 */
const MapCore = React.memo(function MapCore({ center, zoom = 13, onMoveEnd, children }) {
  return (
    <MapContainer
      center={[center.lat, center.lng]}
      zoom={zoom}
      style={{ position: 'absolute', inset: 0, zIndex: 1 }}
      zoomControl={false}
      attributionControl={true}
      preferCanvas={true}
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
      fadeAnimation={true}
      markerZoomAnimation={true}
    >
      <TileLayer
        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
        subdomains="abcd"
        maxZoom={20}
        minZoom={2}
      />

      <MapEventHandler onMoveEnd={onMoveEnd} />
      <KeyboardHandler />

      {children}
    </MapContainer>
  );
});

export default MapCore;
