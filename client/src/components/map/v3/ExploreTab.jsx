import React, { useMemo, memo } from 'react';
import { SERVICE_TYPES } from '../v2/constants';
import { classifyTier, TIERS } from './TierConfig';
import { haversineDistance } from '../../../utils/distanceUtils';
import { normalizeMarker } from '../../../utils/normalizeMarker';

function ExploreTab({ tabId, markers, userLocation, onMarkerSelect, locationConfidence }) {
  const places = useMemo(() => {
    if (!markers) return [];
    return markers
      .filter((m) => {
        const type = m.layer || m.type;
        return classifyTier(type) === TIERS.PLACES || classifyTier(type) === TIERS.CONTEXT;
      })
      .map((m) => {
        const type = m.layer || m.type;
        const config = SERVICE_TYPES[type] || SERVICE_TYPES.businesses;
        const pos = m.position || m.data?.position;
        const distance = (userLocation && pos) ? haversineDistance(userLocation, pos) : null;
        const rating = m.data?.rating;
        return { marker: m, type, config, distance, rating };
      })
      .sort((a, b) => {
        if (a.distance == null) return 1;
        if (b.distance == null) return -1;
        return a.distance - b.distance;
      });
  }, [markers, userLocation]);

  const grouped = useMemo(() => {
    const groups = {};
    for (const place of places) {
      const category = place.config.label || 'Other';
      if (!groups[category]) groups[category] = [];
      groups[category].push(place);
    }
    return groups;
  }, [places]);

  if (places.length === 0) {
    return (
      <div className="v3-tab-empty">
        <span className="v3-tab-empty-icon">🧭</span>
        <p className="v3-tab-empty-text">No places nearby — try zooming out</p>
      </div>
    );
  }

  const nearest = places.slice(0, 5);
  const categories = Object.entries(grouped).slice(0, 6);

  return (
    <div className="v3-explore-tab">
      {/* Nearest section */}
      <div className="v3-explore-section">
        <h3 className="v3-explore-section-title">Nearest to you</h3>
        <div className="v3-explore-list">
          {nearest.map((p) => (
            <ExploreRow key={p.marker._id || p.marker.id} item={p} onSelect={onMarkerSelect} locationConfidence={locationConfidence} />
          ))}
        </div>
      </div>

      {/* By category */}
      {categories.map(([category, items]) => (
        <div key={category} className="v3-explore-section">
          <h3 className="v3-explore-section-title">{category}</h3>
          <div className="v3-explore-cards">
            {items.slice(0, 4).map((p) => (
              <ExploreCard key={p.marker._id || p.marker.id} item={p} onSelect={onMarkerSelect} locationConfidence={locationConfidence} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ExploreRow({ item, onSelect, locationConfidence }) {
  const name = normalizeMarker(item.marker).label;
  const handleClick = () => onSelect?.(item.marker);
  const prefix = locationConfidence === 'low' ? '~' : '';

  return (
    <button type="button" className="v3-explore-row" onClick={handleClick} aria-label={`${name}`}>
      <span className="v3-explore-row-emoji">{item.config.emoji}</span>
      <span className="v3-explore-row-info">
        <span className="v3-explore-row-name">{name}</span>
        <span className="v3-explore-row-meta">
          {item.config.label}
          {item.rating ? ` · ${item.rating}★` : ''}
        </span>
      </span>
      {item.distance != null && (
        <span className="v3-explore-row-distance">
          {item.distance < 1 ? `${prefix}${Math.round(item.distance * 1000)}m` : `${prefix}${item.distance.toFixed(1)}km`}
        </span>
      )}
    </button>
  );
}

function ExploreCard({ item, onSelect, locationConfidence }) {
  const name = normalizeMarker(item.marker).label;
  const handleClick = () => onSelect?.(item.marker);
  const prefix = locationConfidence === 'low' ? '~' : '';

  return (
    <button type="button" className="v3-explore-card" onClick={handleClick} aria-label={`${name}`}>
      <div className="v3-explore-card-icon" style={{ background: item.config.gradient }}>
        {item.config.emoji}
      </div>
      <span className="v3-explore-card-name">{name}</span>
      {item.distance != null && (
        <span className="v3-explore-card-distance">
          {item.distance < 1 ? `${prefix}${Math.round(item.distance * 1000)}m` : `${prefix}${item.distance.toFixed(1)}km`}
        </span>
      )}
    </button>
  );
}

export default memo(ExploreTab);
