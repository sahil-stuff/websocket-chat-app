import React, { useMemo, useState, useEffect, useRef } from 'react';
import { getDetailActions, SERVICE_TYPES } from './constants';
import { haversineDistance } from '../../../utils/distanceUtils';

function formatDistance(km) {
  if (km === null || km === undefined) return '';
  if (km < 1) return `${Math.round(km * 1000)}m away`;
  return `${km.toFixed(1)}km away`;
}

function markerLabel(marker) {
  return marker?.name || marker?.displayName || marker?.data?.name || marker?.data?.displayName || 'Unknown';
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

function markerRating(marker) {
  return marker?.rating || marker?.data?.rating || null;
}

function markerDistance(marker, userLocation) {
  return haversineDistance(userLocation, markerPosition(marker));
}

function renderActions(marker, onNavigate) {
  const type = markerType(marker);
  const actions = getDetailActions(type);

  return (
    <div className="v2-bottom-sheet-actions">
      {actions.map((action) => {
        const isPrimary = action.style === 'primary';
        return (
          <button
            type="button"
            key={action.id}
            className={`v2-bottom-sheet-action-btn${isPrimary ? ' primary' : ''}`}
            onClick={() => {
              if (action.id === 'navigate') {
                onNavigate(marker);
              }
            }}
            aria-label={action.label}
          >
            <span aria-hidden="true">{action.emoji}</span>
            <span>{action.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function ImmersiveBottomSheet({
  isMobile,
  selectedMarker,
  markers,
  userLocation,
  onClose,
  onNavigate,
  onSelectMarker,
}) {
  const [mobileState, setMobileState] = useState('peek');
  const swipeStartY = useRef(0);

  useEffect(() => {
    if (!isMobile) return;

    if (selectedMarker) {
      setMobileState('expanded');
    }
  }, [isMobile, selectedMarker]);

  const nearbyMarkers = useMemo(() => {
    return markers
      .filter((marker) => marker.layer !== 'userLocation')
      .map((marker) => ({
        marker,
        distance: markerDistance(marker, userLocation),
      }))
      .sort((a, b) => (a.distance ?? Number.MAX_SAFE_INTEGER) - (b.distance ?? Number.MAX_SAFE_INTEGER))
      .slice(0, 8);
  }, [markers, userLocation]);

  const activeMarker = selectedMarker || nearbyMarkers[0]?.marker || null;

  const handleTouchStart = (event) => {
    swipeStartY.current = event.touches[0]?.clientY || 0;
  };

  const handleTouchEnd = (event) => {
    const endY = event.changedTouches[0]?.clientY || 0;
    const deltaY = endY - swipeStartY.current;

    if (deltaY > 40) {
      if (mobileState === 'expanded') {
        setMobileState('peek');
        return;
      }
      setMobileState('hidden');
      return;
    }

    if (deltaY < -40) {
      if (mobileState === 'hidden') {
        setMobileState('peek');
        return;
      }
      setMobileState('expanded');
    }
  };

  const mobileClass = selectedMarker
    ? `v2-mobile-bottom-sheet ${mobileState} has-selection`
    : `v2-mobile-bottom-sheet ${mobileState}`;

  const summaryTitle = selectedMarker ? markerLabel(selectedMarker) : `${nearbyMarkers.length} Nearby Places`;

  const detailsCard = activeMarker && (
    <>
      <div className="v2-bottom-sheet-card-header">
        <div
          className="v2-bottom-sheet-avatar"
          style={{
            background: (SERVICE_TYPES[markerType(activeMarker)] || SERVICE_TYPES.userLocation).gradient,
          }}
          aria-hidden="true"
        >
          {(SERVICE_TYPES[markerType(activeMarker)] || SERVICE_TYPES.userLocation).emoji}
        </div>
        <div>
          <div className="v2-bottom-sheet-title">{markerLabel(activeMarker)}</div>
          <div className="v2-bottom-sheet-subtitle">
            {formatDistance(markerDistance(activeMarker, userLocation))}
            {markerRating(activeMarker) ? ` · ★ ${Number(markerRating(activeMarker)).toFixed(1)}` : ''}
          </div>
        </div>
      </div>
      {renderActions(activeMarker, onNavigate)}
    </>
  );

  const nearbyList = (
    <div className="v2-nearby-list">
      {nearbyMarkers.map(({ marker, distance }) => {
        const type = markerType(marker);
        const config = SERVICE_TYPES[type] || SERVICE_TYPES.userLocation;
        const itemId = marker.id || marker._id || marker.data?._id || markerLabel(marker);

        return (
          <button
            key={itemId}
            type="button"
            className="v2-nearby-card"
            onClick={() => onSelectMarker(marker)}
            aria-label={`Open details for ${markerLabel(marker)}`}
          >
            <div className="v2-nearby-card-icon" style={{ background: config.gradient }} aria-hidden="true">
              {config.emoji}
            </div>
            <div className="v2-nearby-card-main">
              <div className="v2-nearby-card-title">{markerLabel(marker)}</div>
              <div className="v2-nearby-card-meta">
                <span>{config.label}</span>
                <span>{formatDistance(distance)}</span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );

  if (!isMobile) {
    return (
      <section className="v2-desktop-bottom-card" aria-label="Map details panel">
        {selectedMarker ? detailsCard : (
          <>
            <div className="v2-bottom-sheet-title">Nearby Places</div>
            <div className="v2-bottom-sheet-subtitle">{nearbyMarkers.length} places around you</div>
            {nearbyList}
          </>
        )}
      </section>
    );
  }

  return (
    <section className={mobileClass} aria-label="Map bottom sheet">
      <div
        className="v2-mobile-sheet-handle-zone"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          className="v2-mobile-sheet-handle"
          onClick={() => {
            if (mobileState === 'hidden') {
              setMobileState('peek');
            } else if (mobileState === 'peek') {
              setMobileState('expanded');
            } else {
              setMobileState('hidden');
              if (selectedMarker && onClose) {
                onClose();
              }
            }
          }}
          aria-label="Toggle bottom sheet"
        />
      </div>

      <div className="v2-mobile-sheet-header">
        <div className="v2-bottom-sheet-title">{summaryTitle}</div>
      </div>

      <div className="v2-mobile-sheet-content">
        {selectedMarker ? detailsCard : nearbyList}
      </div>
    </section>
  );
}

export default React.memo(ImmersiveBottomSheet);
