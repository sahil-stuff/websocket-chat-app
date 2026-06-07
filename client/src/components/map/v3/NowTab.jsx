import React, { useMemo, memo } from 'react';
import { SERVICE_TYPES } from '../v2/constants';
import { classifyTier, TIERS } from './TierConfig';
import { haversineDistance } from '../../../utils/distanceUtils';
import { normalizeMarker } from '../../../utils/normalizeMarker';

function NowTab({ tabId, markers, userLocation, onMarkerSelect, locationConfidence }) {
  const happenings = useMemo(() => {
    if (!markers) return [];
    return markers
      .filter((m) => {
        const type = m.layer || m.type;
        return classifyTier(type) === TIERS.HAPPENINGS;
      })
      .map((m) => {
        const type = m.layer || m.type;
        const config = SERVICE_TYPES[type] || SERVICE_TYPES.events;
        const pos = m.position || m.data?.position;
        const distance = (userLocation && pos) ? haversineDistance(userLocation, pos) : null;
        const isLive = m.data?.status?.isLive || m.data?.isLive || false;
        return { marker: m, type, config, distance, isLive };
      })
      .sort((a, b) => {
        if (a.isLive !== b.isLive) return a.isLive ? -1 : 1;
        if (a.distance == null) return 1;
        if (b.distance == null) return -1;
        return a.distance - b.distance;
      });
  }, [markers, userLocation]);

  if (happenings.length === 0) {
    return (
      <div className="v3-tab-empty">
        <span className="v3-tab-empty-icon">⚡</span>
        <p className="v3-tab-empty-text">Nothing happening nearby right now</p>
      </div>
    );
  }

  const live = happenings.filter((h) => h.isLive);
  const upcoming = happenings.filter((h) => !h.isLive);

  return (
    <div className="v3-now-tab">
      {live.length > 0 && (
        <div className="v3-now-section">
          <h3 className="v3-now-section-title">
            <span className="v3-now-live-dot" />
            Live Now
          </h3>
          <div className="v3-now-cards">
            {live.slice(0, 6).map((h) => (
              <NowCard key={h.marker._id || h.marker.id} item={h} onSelect={onMarkerSelect} locationConfidence={locationConfidence} />
            ))}
          </div>
        </div>
      )}
      {upcoming.length > 0 && (
        <div className="v3-now-section">
          <h3 className="v3-now-section-title">Nearby</h3>
          <div className="v3-now-list">
            {upcoming.slice(0, 10).map((h) => (
              <NowRow key={h.marker._id || h.marker.id} item={h} onSelect={onMarkerSelect} locationConfidence={locationConfidence} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function NowCard({ item, onSelect, locationConfidence }) {
  const name = normalizeMarker(item.marker).label;
  const handleClick = () => onSelect?.(item.marker);
  const prefix = locationConfidence === 'low' ? '~' : '';

  return (
    <button type="button" className="v3-now-card" onClick={handleClick} aria-label={`${name}, ${item.config.label}`}>
      <div className="v3-now-card-icon" style={{ background: item.config.gradient }}>
        {item.config.emoji}
      </div>
      <span className="v3-now-card-name">{name}</span>
      {item.distance != null && (
        <span className="v3-now-card-distance">
          {item.distance < 1 ? `${prefix}${Math.round(item.distance * 1000)}m` : `${prefix}${item.distance.toFixed(1)}km`}
        </span>
      )}
    </button>
  );
}

function NowRow({ item, onSelect, locationConfidence }) {
  const name = normalizeMarker(item.marker).label;
  const handleClick = () => onSelect?.(item.marker);
  const prefix = locationConfidence === 'low' ? '~' : '';

  return (
    <button type="button" className="v3-now-row" onClick={handleClick} aria-label={`${name}, ${item.config.label}`}>
      <span className="v3-now-row-emoji">{item.config.emoji}</span>
      <span className="v3-now-row-info">
        <span className="v3-now-row-name">{name}</span>
        <span className="v3-now-row-type">{item.config.label}</span>
      </span>
      {item.distance != null && (
        <span className="v3-now-row-distance">
          {item.distance < 1 ? `${prefix}${Math.round(item.distance * 1000)}m` : `${prefix}${item.distance.toFixed(1)}km`}
        </span>
      )}
    </button>
  );
}

export default memo(NowTab);
