import React, { useState, useEffect, useRef } from 'react';
import { getDetailActions, SERVICE_TYPES } from './constants';
import { haversineDistance } from '../../../utils/distanceUtils';
import { normalizeMarker } from '../../../utils/normalizeMarker';

function formatDistance(km, confidence) {
  if (km === null || km === undefined) return '';
  const prefix = confidence === 'low' ? '~' : '';
  if (km < 1) return `${prefix}${Math.round(km * 1000)}m away`;
  return `${prefix}${km.toFixed(1)}km away`;
}

function formatETA(km) {
  if (km === null || km === undefined) return '';
  const walkingSpeed = 5;
  const minutes = Math.round((km / walkingSpeed) * 60);
  if (minutes < 1) return '< 1 min';
  return `~${minutes} min`;
}

function markerLabel(marker) {
  return marker?.label || marker?.name || marker?.displayName || marker?.data?.name || marker?.data?.displayName || marker?.data?.title || marker?.title || normalizeMarker(marker)?.label || 'Unknown';
}

function markerType(marker) {
  return marker?.layer || marker?.type || marker?.data?.category || 'userLocation';
}

function markerPosition(marker) {
  if (marker?.position?.lat && marker?.position?.lng) {
    return marker.position;
  }
  if (marker?.data?.position?.lat && marker?.data?.position?.lng) {
    return marker.data.position;
  }
  return null;
}

function markerDistance(marker, userLocation) {
  return haversineDistance(userLocation, markerPosition(marker));
}

const VIEW_ROUTES = {
  dating: (id) => `/dating/profile/${id}`,
  events: (id) => `/events/${id}`,
  businesses: (id) => `/business/${id}`,
  food: (id) => `/business/${id}`,
  entertainment: (id) => `/business/${id}`,
  culture: (id) => `/business/${id}`,
  health: (id) => `/business/${id}`,
  transport: (id) => `/business/${id}`,
  workspaces: (id) => `/business/${id}`,
  groups: (id) => `/groups/${id}`,
  voice: (id) => `/voice-channels/${id}`,
  activities: (id) => `/voice-channels/${id}`,
  meetings: (id) => `/meetings/${id}`,
  marketplace: (id) => `/marketplace/${id}`,
  friends: (id, handle) => `/profile/${handle || id}`,
  userLocation: (id, handle) => `/profile/${handle || id}`,
};

function getViewRoute(marker) {
  const type = markerType(marker);
  const id = marker?.id || marker?._id || marker?.data?._id || marker?.data?.id;
  const handle = marker?.data?.handle || marker?.data?.username || marker?.handle || marker?.username;
  const routeFn = VIEW_ROUTES[type];
  if (!routeFn || !id) return null;
  return routeFn(id, handle);
}

function ImmersiveBottomSheet({
  isMobile,
  selectedMarker,
  markers,
  userLocation,
  onClose,
  onNavigate,
  onSelectMarker,
  locationConfidence,
}) {
  const [mobileState, setMobileState] = useState('expanded');
  const swipeStartY = useRef(0);

  useEffect(() => {
    if (isMobile && selectedMarker) {
      setMobileState('expanded');
    }
  }, [isMobile, selectedMarker]);

  if (!selectedMarker) return null;

  const type = markerType(selectedMarker);
  const config = SERVICE_TYPES[type] || SERVICE_TYPES.userLocation;
  const name = markerLabel(selectedMarker);
  const distance = markerDistance(selectedMarker, userLocation);
  const actions = getDetailActions(type);
  const viewRoute = getViewRoute(selectedMarker);

  const handleTouchStart = (event) => {
    swipeStartY.current = event.touches[0]?.clientY || 0;
  };

  const handleTouchEnd = (event) => {
    const endY = event.changedTouches[0]?.clientY || 0;
    const deltaY = endY - swipeStartY.current;
    if (deltaY > 60) {
      if (onClose) onClose();
    }
  };

  const handleAction = (action) => {
    if (action.id === 'navigate') {
      onNavigate(selectedMarker);
    } else if (action.id === 'view') {
      if (viewRoute) window.location.href = viewRoute;
    }
  };

  const cardContent = (
    <>
      {/* Header: icon + name + close */}
      <div className="v2-detail-header">
        <div className="v2-detail-icon" style={{ background: config.gradient }}>
          {config.emoji}
        </div>
        <div className="v2-detail-name">{name}</div>
        <button type="button" className="v2-detail-close" onClick={onClose} aria-label="Close">
          &times;
        </button>
      </div>

      {/* Meta row: distance + ETA */}
      <div className="v2-detail-meta">
        {distance != null && (
          <span>{formatDistance(distance, locationConfidence)}</span>
        )}
        {distance != null && (
          <>
            <span className="v2-detail-meta-sep">&middot;</span>
            <span>{formatETA(distance)}</span>
          </>
        )}
      </div>

      {/* Actions row */}
      <div className="v2-detail-actions">
        {actions.filter(a => a.id !== 'view').map((action) => (
          <button
            type="button"
            key={action.id}
            className={`v2-detail-action${action.style === 'primary' ? ' v2-detail-action-primary' : ''}`}
            onClick={() => handleAction(action)}
            aria-label={action.label}
          >
            <span className="v2-detail-action-icon">{action.emoji}</span>
            <span className="v2-detail-action-label">{action.label}</span>
          </button>
        ))}
      </div>

      {/* Footer: View details link */}
      {viewRoute && (
        <a href={viewRoute} className="v2-detail-footer">
          <span>View details</span>
          <span className="v2-detail-footer-arrow">&rsaquo;</span>
        </a>
      )}
    </>
  );

  if (!isMobile) {
    return (
      <section className="v2-desktop-bottom-card" aria-label="Place details">
        {cardContent}
      </section>
    );
  }

  return (
    <section
      className={`v2-mobile-bottom-sheet expanded`}
      aria-label="Place details"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="v2-mobile-sheet-handle-zone">
        <div className="v2-mobile-sheet-handle" />
      </div>
      <div className="v2-mobile-sheet-content">
        {cardContent}
      </div>
    </section>
  );
}

export default React.memo(ImmersiveBottomSheet);
