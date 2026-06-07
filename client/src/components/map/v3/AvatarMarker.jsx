import React, { useMemo, useCallback, useRef, useEffect } from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';
import { getAvatarUrl, getUserInitials } from '../../../utils/avatarUtils';
import { ACTIVITY_COLORS, ACTIVITY_LABELS, ACTIVITY_STATES } from './ActivityState';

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

function AvatarMarker({ data, isSelected, onClick, onHover, zIndexOffset, canAnimate, onAnimationStart, onAnimationEnd, proximityLabel, activityState }) {
  const markerRef = useRef(null);
  const isOnline = data?.data?.isOnline || data?.isOnline || false;
  const displayName = data?.data?.name || data?.data?.displayName || data?.data?.username || data?.data?.handle || data?.name || data?.displayName || 'Friend';
  const avatarField = data?.data?.avatar || data?.avatar;
  const markerId = data?._id || data?.id || data?.data?._id || data?.data?.id;

  const position = useMemo(() => getPosition(data), [
    data?.position?.lat, data?.position?.lng,
    data?.latitude, data?.longitude,
    data?.location?.coordinates,
    data?.lat, data?.lng,
    data?.data?.location?.coordinates,
  ]);

  const shouldPulse = isOnline && canAnimate;

  useEffect(() => {
    if (shouldPulse && onAnimationStart) {
      onAnimationStart(markerId);
    }
    return () => {
      if (shouldPulse && onAnimationEnd) {
        onAnimationEnd(markerId);
      }
    };
  }, [shouldPulse, markerId, onAnimationStart, onAnimationEnd]);

  const icon = useMemo(() => {
    const size = 72;
    const avatarUrl = getAvatarUrl(avatarField);
    const initials = getUserInitials(displayName);
    const selectedClass = isSelected ? ' v3-avatar-selected' : '';
    const pulseClass = shouldPulse ? ' v3-avatar-pulse' : '';
    const movingClass = activityState === ACTIVITY_STATES.MOVING ? ' v3-avatar-moving' : '';

    let ringColor = 'rgba(107, 114, 128, 0.6)';
    if (activityState === ACTIVITY_STATES.MOVING) ringColor = ACTIVITY_COLORS.moving;
    else if (isOnline) ringColor = 'rgba(34, 211, 154, 0.9)';

    const avatarContent = avatarUrl
      ? `<img src="${avatarUrl}" alt="" class="v3-avatar-img" />`
      : `<span class="v3-avatar-initials">${initials}</span>`;

    const labelHtml = proximityLabel
      ? `<div class="v3-proximity-label">${proximityLabel}</div>`
      : '';

    const activityHtml = activityState && activityState !== ACTIVITY_STATES.OFFLINE
      ? `<div class="v3-activity-badge" style="background:${ACTIVITY_COLORS[activityState]};">${ACTIVITY_LABELS[activityState]}</div>`
      : '';

    const html = `
      <div class="v3-avatar-marker${selectedClass}${pulseClass}${movingClass}" style="width:${size}px;height:${size}px;" role="button" aria-label="${displayName}, friend${isOnline ? ', online' : ''}${proximityLabel ? ', ' + proximityLabel : ''}">
        <div class="v3-status-ring" style="border-color:${ringColor};"></div>
        <div class="v3-avatar-inner">
          ${avatarContent}
        </div>
        ${isOnline ? '<div class="v3-online-dot"></div>' : ''}
        ${labelHtml}
        ${activityHtml}
      </div>
    `;

    return L.divIcon({
      html,
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  }, [avatarField, displayName, isSelected, isOnline, shouldPulse, proximityLabel, activityState]);

  const handleClick = useCallback(() => {
    if (onClick) {
      onClick({ serviceType: 'friends', data, config: { emoji: '🤝', label: 'Friends' } });
    }
  }, [onClick, data]);

  const handleMouseOver = useCallback(() => {
    if (onHover) {
      onHover({ serviceType: 'friends', data, config: { emoji: '🤝', label: 'Friends' } });
    }
  }, [onHover, data]);

  const handleMouseOut = useCallback(() => {
    if (onHover) onHover(null);
  }, [onHover]);

  if (!position) return null;

  const markerName = displayName;

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.options.serviceType = 'friends';
      markerRef.current.options.markerName = markerName;
      markerRef.current.options.markerId = markerId;
    }
  }, [markerName, markerId]);

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={icon}
      zIndexOffset={zIndexOffset + 200}
      eventHandlers={{
        click: handleClick,
        mouseover: handleMouseOver,
        mouseout: handleMouseOut,
      }}
    />
  );
}

function arePropsEqual(prev, next) {
  return (
    (prev.data?._id || prev.data?.id) === (next.data?._id || next.data?.id) &&
    prev.isSelected === next.isSelected &&
    prev.data?.data?.isOnline === next.data?.data?.isOnline &&
    prev.data?.isOnline === next.data?.isOnline &&
    prev.canAnimate === next.canAnimate &&
    prev.zIndexOffset === next.zIndexOffset &&
    prev.proximityLabel === next.proximityLabel &&
    prev.activityState === next.activityState
  );
}

export default React.memo(AvatarMarker, arePropsEqual);
