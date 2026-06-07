/**
 * DetailContent — Renders marker detail information
 *
 * Shows marker name, type badge (emoji + label from SERVICE_TYPES),
 * distance, rating stars, and photo/icon.
 *
 * @module components/map/v2/DetailContent
 */

import React from 'react';
import { SERVICE_TYPES } from './constants';
import { haversineDistance } from '../../../utils/distanceUtils';
import { normalizeMarker } from '../../../utils/normalizeMarker';

/**
 * Format distance for display.
 * @param {number|null} km
 * @returns {string}
 */
function formatDistance(km) {
  if (km === null || km === undefined) return '';
  if (km < 1) return `${Math.round(km * 1000)}m away`;
  return `${km.toFixed(1)}km away`;
}

/**
 * Render rating stars.
 * @param {number} rating - Rating value (0-5)
 * @returns {string}
 */
function renderStars(rating) {
  if (!rating) return '';
  const full = Math.floor(rating);
  const half = rating - full >= 0.5 ? 1 : 0;
  const empty = 5 - full - half;
  return '★'.repeat(full) + (half ? '½' : '') + '☆'.repeat(empty);
}

/**
 * @param {object} props
 * @param {object} props.marker - The marker data object
 * @param {object|null} props.userLocation - User's current location {lat, lng}
 */
function DetailContent({ marker, userLocation }) {
  if (!marker) return null;

  const serviceType = marker.layer || marker.type || 'userLocation';
  const config = SERVICE_TYPES[serviceType] || { emoji: '📍', label: serviceType, color: '#7c3aed', gradient: 'linear-gradient(135deg, #7c3aed, #a855f7)' };

  const markerLoc = marker.position || marker.location;
  const markerLatLng = markerLoc
    ? { lat: markerLoc.lat || markerLoc[0], lng: markerLoc.lng || markerLoc[1] }
    : null;
  const distance = haversineDistance(userLocation, markerLatLng);

  const normalized = normalizeMarker(marker);
  const name = marker?.label || normalized.label;
  const rating = marker?.rating ?? normalized.rating;
  const photo = marker.photo || marker.image || marker.data?.photo || normalized.avatar;

  return (
    <div style={{ padding: '20px 16px' }}>
      {/* Photo or Icon */}
      <div
        style={{
          width: '100%',
          height: '140px',
          borderRadius: '12px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: config.gradient,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {photo ? (
          <img
            src={photo}
            alt={name}
            loading="lazy"
            onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextSibling.style.display = 'flex'; }}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : null}
        <span style={{ fontSize: '48px', display: photo ? 'none' : 'flex', position: 'absolute', alignItems: 'center', justifyContent: 'center' }}>{config.emoji}</span>
      </div>

      {/* Name */}
      <h2
        style={{
          margin: '0 0 8px',
          fontSize: '20px',
          fontWeight: '700',
          color: 'var(--mm-text-primary, #eee8ff)',
        }}
      >
        {name}
      </h2>

      {/* Type badge */}
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '4px 10px',
          borderRadius: '20px',
          background: `${config.color}22`,
          border: `1px solid ${config.color}44`,
          marginBottom: '12px',
        }}
      >
        <span style={{ fontSize: '14px' }}>{config.emoji}</span>
        <span
          style={{
            fontSize: '12px',
            fontWeight: '600',
            color: config.color,
          }}
        >
          {config.label}
        </span>
      </div>

      {/* Distance */}
      {distance !== null && (
        <div
          style={{
            fontSize: '13px',
            color: 'var(--mm-text-secondary, #a09abc)',
            marginBottom: '8px',
            fontFamily: 'var(--mm-font-mono, monospace)',
          }}
        >
          📍 {formatDistance(distance)}
        </div>
      )}

      {/* Rating */}
      {rating && (
        <div
          style={{
            fontSize: '14px',
            color: '#f59e0b',
            marginBottom: '8px',
          }}
        >
          {renderStars(rating)}{' '}
          <span
            style={{
              fontSize: '12px',
              color: 'var(--mm-text-tertiary, #6b6580)',
            }}
          >
            ({rating.toFixed(1)})
          </span>
        </div>
      )}

      {/* Description if available */}
      {(marker.description || marker.data?.description) && (
        <p
          style={{
            fontSize: '13px',
            color: 'var(--mm-text-secondary, #a09abc)',
            lineHeight: '1.5',
            margin: '12px 0 0',
          }}
        >
          {marker.description || marker.data?.description}
        </p>
      )}
    </div>
  );
}

export default DetailContent;
