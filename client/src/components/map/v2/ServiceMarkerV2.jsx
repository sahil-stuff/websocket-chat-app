/**
 * ServiceMarkerV2 — Enhanced map marker with hover/tooltip support
 *
 * Renders a Leaflet DivIcon using SERVICE_TYPES config with emoji, gradient,
 * 44px circle, 2.5px border. Supports LIVE badge, online dot, hover/click events.
 * Wrapped in React.memo with custom comparator for performance.
 *
 * @module components/map/v2/ServiceMarkerV2
 * @requires react-leaflet
 */

import React, { useMemo, useCallback, useRef, useEffect } from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import { SERVICE_TYPES } from './constants';
import { resolveMarkerName } from '../../../utils/markerLabelUtils';

/**
 * ServiceMarkerV2 component
 * @param {Object} props
 * @param {string} props.serviceType - One of 16 service type keys
 * @param {Object} props.data - Marker data object
 * @param {boolean} props.isSelected - Whether this marker is currently selected
 * @param {Function} props.onClick - Click handler, receives full marker object
 * @param {Function} props.onHover - Hover handler, receives marker data on enter, null on leave
 * @param {number} props.zIndexOffset - Z-index offset for layering
 */
function ServiceMarkerV2({ serviceType, data, isSelected, onClick, onHover, zIndexOffset }) {
  const config = SERVICE_TYPES[serviceType] || SERVICE_TYPES.userLocation;
  const isLive = data?.status?.isLive || false;
  const isOnline = data?.isOnline || false;

  // Compute position from marker data (supports multiple formats)
  const position = useMemo(() => {
    if (data?.position?.lat != null && data?.position?.lng != null) {
      return [data.position.lat, data.position.lng];
    }
    if (data?.latitude != null && data?.longitude != null) {
      return [data.latitude, data.longitude];
    }
    if (data?.location?.coordinates) {
      return [data.location.coordinates[1], data.location.coordinates[0]];
    }
    if (data?.lat != null && data?.lng != null) {
      return [data.lat, data.lng];
    }
    if (data?.data?.location?.coordinates) {
      return [data.data.location.coordinates[1], data.data.location.coordinates[0]];
    }
    return null;
  }, [data?.position?.lat, data?.position?.lng, data?.latitude, data?.longitude, data?.location?.coordinates, data?.lat, data?.lng, data?.data?.location?.coordinates]);

  // Build DivIcon with HTML template
  const icon = useMemo(() => {
    const size = 44;
    const selectedClass = isSelected ? ' selected glow-pulse' : '';
    const liveBadgeHtml = isLive
      ? '<div class="live-badge v2-live-badge" aria-label="Live"></div>'
      : '';
    const onlineDotHtml = isOnline
      ? '<div class="v2-online-dot v2-sonar" aria-label="Online"></div>'
      : '';

    const html = `
      <div class="map-marker v2-marker-enter${selectedClass}" style="
        width: ${size}px;
        height: ${size}px;
        background: ${config.gradient};
        border-radius: 50%;
        border: 3px solid rgba(255, 255, 255, 0.92);
        box-shadow: inset 0 0 0 1.5px rgba(8, 12, 28, 0.55), 0 4px 16px rgba(0, 0, 0, 0.35);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        cursor: pointer;
        position: relative;
      " role="button" aria-label="${config.label} marker: ${resolveMarkerName(data)}">
        ${config.emoji}
        ${liveBadgeHtml}
        ${onlineDotHtml}
      </div>
    `;

    return L.divIcon({
      html,
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  }, [serviceType, isSelected, isLive, isOnline, config, data?.data?.name, data?.data?.displayName, data?.name, data?.displayName]);

  // Event handlers
  const handleClick = useCallback(() => {
    if (onClick) {
      onClick({ serviceType, data, config });
    }
  }, [onClick, serviceType, data, config]);

  const handleMouseOver = useCallback(() => {
    if (onHover) {
      onHover({ serviceType, data, config });
    }
  }, [onHover, serviceType, data, config]);

  const handleMouseOut = useCallback(() => {
    if (onHover) {
      onHover(null);
    }
  }, [onHover]);

  // Skip markers with invalid positions
  if (!position) {
    return null;
  }

  const markerRef = useRef(null);
  const markerName = resolveMarkerName(data);
  const markerId = data?._id || data?.id;

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.options.serviceType = serviceType;
      markerRef.current.options.markerName = markerName;
      markerRef.current.options.markerId = markerId;
    }
  }, [serviceType, markerName, markerId]);

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={icon}
      zIndexOffset={zIndexOffset}
      eventHandlers={{
        click: handleClick,
        mouseover: handleMouseOver,
        mouseout: handleMouseOut,
      }}
    />
  );
}

/**
 * Custom comparator for React.memo — only re-render when meaningful props change
 */
function arePropsEqual(prevProps, nextProps) {
  return (
    prevProps.data?._id === nextProps.data?._id &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.data?.status?.isLive === nextProps.data?.status?.isLive &&
    prevProps.data?.isOnline === nextProps.data?.isOnline &&
    prevProps.zIndexOffset === nextProps.zIndexOffset
  );
}

export default React.memo(ServiceMarkerV2, arePropsEqual);
