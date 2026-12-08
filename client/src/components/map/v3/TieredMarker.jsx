import React, { useMemo, useCallback, useRef, useEffect } from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import { SERVICE_TYPES } from '../v2/constants';
import { classifyTier, TIER_SIZES } from './TierConfig';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getPosition(data) {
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
}

function TieredMarker({ serviceType, data, isSelected, onClick, onHover, zIndexOffset }) {
  const markerRef = useRef(null);
  const config = SERVICE_TYPES[serviceType] || SERVICE_TYPES.userLocation;
  const tier = classifyTier(serviceType);
  const { size, opacity } = TIER_SIZES[tier];
  const isLive = data?.status?.isLive || false;

  const position = useMemo(() => getPosition(data), [
    data?.position?.lat, data?.position?.lng,
    data?.latitude, data?.longitude,
    data?.location?.coordinates,
    data?.lat, data?.lng,
    data?.data?.location?.coordinates,
  ]);

  const icon = useMemo(() => {
    const selectedClass = isSelected ? ' selected glow-pulse' : '';
    const liveBadgeHtml = isLive
      ? '<div class="live-badge v2-live-badge" aria-label="Live"></div>'
      : '';
    const fontSize = Math.max(12, Math.round(size * 0.45));

    const html = `
      <div class="map-marker v2-marker-enter v3-tiered v3-marker-tier-${tier}${selectedClass}" style="
        width: ${size}px;
        height: ${size}px;
        background: ${config.gradient};
        border-radius: 50%;
        border: ${size > 30 ? '2.5' : '2'}px solid rgba(255, 255, 255, ${opacity});
        box-shadow: 0 2px 8px rgba(0, 0, 0, ${0.2 + (1 - opacity) * 0.1});
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${fontSize}px;
        cursor: pointer;
        opacity: ${opacity};
        position: relative;
        transition: transform 0.2s ease, opacity 0.3s ease;
      " role="button" aria-label="${escapeHtml(config.label)} marker: ${escapeHtml(data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || 'Unknown')}">
        ${config.emoji}
        ${liveBadgeHtml}
      </div>
    `;

    return L.divIcon({
      html,
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  }, [serviceType, isSelected, isLive, config, size, opacity, data?.data?.name, data?.data?.displayName, data?.data?.title, data?.name]);

  const handleClick = useCallback(() => {
    if (onClick) onClick({ serviceType, data, config });
  }, [onClick, serviceType, data, config]);

  const handleMouseOver = useCallback(() => {
    if (onHover) onHover({ serviceType, data, config });
  }, [onHover, serviceType, data, config]);

  const handleMouseOut = useCallback(() => {
    if (onHover) onHover(null);
  }, [onHover]);

  const markerName = data?.data?.name || data?.data?.displayName || data?.data?.title || data?.name || 'Unknown';
  const markerId = data?._id || data?.id;

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.options.serviceType = serviceType;
      markerRef.current.options.markerName = markerName;
      markerRef.current.options.markerId = markerId;
    }
  }, [serviceType, markerName, markerId, position]);

  if (!position) return null;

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

function arePropsEqual(prev, next) {
  const prevPos = getPosition(prev.data);
  const nextPos = getPosition(next.data);
  const posEqual =
    (prevPos === null && nextPos === null) ||
    (prevPos !== null && nextPos !== null && prevPos[0] === nextPos[0] && prevPos[1] === nextPos[1]);

  return (
    posEqual &&
    (prev.data?._id || prev.data?.id) === (next.data?._id || next.data?.id) &&
    prev.isSelected === next.isSelected &&
    prev.serviceType === next.serviceType &&
    prev.data?.status?.isLive === next.data?.status?.isLive &&
    prev.zIndexOffset === next.zIndexOffset
  );
}

export default React.memo(TieredMarker, arePropsEqual);
