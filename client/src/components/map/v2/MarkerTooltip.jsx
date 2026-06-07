/**
 * MarkerTooltip — Glassmorphism hover tooltip for map markers
 *
 * Displays marker name, distance from user (haversine), and a brief descriptor.
 * Positioned above the marker with a 200ms CSS transition for appearance.
 *
 * @module components/map/v2/MarkerTooltip
 * @requires ./constants
 */

import React from 'react';
import { SERVICE_TYPES } from './constants';
import { haversineDistance, formatDistance } from '../../../utils/distanceUtils';
import { resolveMarkerName } from '../../../utils/markerLabelUtils';

function computeDistance(point1, point2) {
  const km = haversineDistance(point1, point2);
  if (km === null) return null;
  return formatDistance(km * 1000);
}

/**
 * Extract marker position as {lat, lng}
 */
function getMarkerPosition(marker) {
  if (marker?.latitude && marker?.longitude) {
    return { lat: marker.latitude, lng: marker.longitude };
  }
  if (marker?.location?.coordinates) {
    return { lat: marker.location.coordinates[1], lng: marker.location.coordinates[0] };
  }
  if (marker?.lat && marker?.lng) {
    return { lat: marker.lat, lng: marker.lng };
  }
  return null;
}

/**
 * MarkerTooltip component
 * @param {Object} props
 * @param {Object} props.marker - Marker data object (includes serviceType, data, config)
 * @param {{ lat: number, lng: number }|null} props.userLocation - User's current location
 */
function MarkerTooltip({ marker, userLocation }) {
  if (!marker) return null;

  const { serviceType, data, config } = marker;
  const typeConfig = config || SERVICE_TYPES[serviceType] || SERVICE_TYPES.userLocation;
  const name = resolveMarkerName({ data });
  const markerPos = getMarkerPosition(data);
  const distance = computeDistance(userLocation, markerPos);
  const descriptor = typeConfig.label || serviceType;

  return (
    <div
      className="v2-glass"
      role="tooltip"
      aria-label={`${name} tooltip`}
      style={{
        position: 'absolute',
        bottom: '64px',
        left: '50%',
        transform: 'translateX(-50%)',
        padding: '8px 14px',
        borderRadius: '10px',
        zIndex: 2000,
        pointerEvents: 'none',
        opacity: 1,
        transition: 'opacity 200ms ease, transform 200ms ease',
        minWidth: '140px',
        maxWidth: '240px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          fontSize: '13px',
          fontWeight: 600,
          color: 'var(--mm-text-primary)',
          marginBottom: '2px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {typeConfig.emoji} {name}
      </div>
      <div
        style={{
          fontSize: '11px',
          color: 'var(--mm-text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '6px',
        }}
      >
        <span>{descriptor}</span>
        {distance && (
          <>
            <span style={{ opacity: 0.5 }}>•</span>
            <span>{distance}</span>
          </>
        )}
      </div>
    </div>
  );
}

export default React.memo(MarkerTooltip);
