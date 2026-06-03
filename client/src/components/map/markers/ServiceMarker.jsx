/**
 * ServiceMarker - Generic map marker component for all 16 service types
 * Renders a Leaflet DivIcon with service-specific emoji, color, and interactions.
 *
 * @module components/map/markers/ServiceMarker
 */

import { useMemo } from 'react';
import { Marker } from 'react-leaflet';
import L from 'leaflet';

/**
 * Service type configuration - emoji, color, gradient, label for all 16 types
 */
export const SERVICE_TYPES = {
  dating:        { emoji: '💕', color: '#ec4899', gradient: 'linear-gradient(135deg, #831843, #ec4899)', label: 'Dating', group: 'Social' },
  friends:       { emoji: '🤝', color: '#3b82f6', gradient: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', label: 'Friends', group: 'Social' },
  groups:        { emoji: '👥', color: '#8b5cf6', gradient: 'linear-gradient(135deg, #581c87, #8b5cf6)', label: 'Groups', group: 'Social' },
  events:        { emoji: '🎉', color: '#f59e0b', gradient: 'linear-gradient(135deg, #92400e, #f59e0b)', label: 'Events', group: 'Events' },
  activities:    { emoji: '🏃', color: '#22c55e', gradient: 'linear-gradient(135deg, #166534, #22c55e)', label: 'Activities', group: 'Events' },
  meetings:      { emoji: '🎤', color: '#14b8a6', gradient: 'linear-gradient(135deg, #115e59, #14b8a6)', label: 'Meetings', group: 'Events' },
  businesses:    { emoji: '🏪', color: '#3b82f6', gradient: 'linear-gradient(135deg, #1e3a8a, #3b82f6)', label: 'Businesses', group: 'Business' },
  marketplace:   { emoji: '🛍️', color: '#eab308', gradient: 'linear-gradient(135deg, #a16207, #eab308)', label: 'Marketplace', group: 'Business' },
  workspaces:    { emoji: '💼', color: '#6b7280', gradient: 'linear-gradient(135deg, #374151, #6b7280)', label: 'Workspaces', group: 'Business' },
  food:          { emoji: '🍕', color: '#f97316', gradient: 'linear-gradient(135deg, #c2410c, #f97316)', label: 'Food', group: 'Lifestyle' },
  entertainment: { emoji: '🎭', color: '#a855f7', gradient: 'linear-gradient(135deg, #7e22ce, #a855f7)', label: 'Entertainment', group: 'Lifestyle' },
  culture:       { emoji: '🎨', color: '#d946ef', gradient: 'linear-gradient(135deg, #86198f, #d946ef)', label: 'Culture', group: 'Lifestyle' },
  transport:     { emoji: '🚗', color: '#64748b', gradient: 'linear-gradient(135deg, #1e293b, #64748b)', label: 'Transport', group: 'Utility' },
  health:        { emoji: '💊', color: '#10b981', gradient: 'linear-gradient(135deg, #065f46, #10b981)', label: 'Health', group: 'Utility' },
  voice:         { emoji: '🎙️', color: '#6366f1', gradient: 'linear-gradient(135deg, #4338ca, #6366f1)', label: 'Voice', group: 'Utility' },
  userLocation:  { emoji: '📍', color: '#22d3ee', gradient: 'linear-gradient(135deg, #0891b2, #22d3ee)', label: 'My Location', group: 'Utility' }
};

/**
 * ServiceMarker component
 * @param {Object} props
 * @param {string} props.serviceType - One of 16 service type keys
 * @param {Object} props.data - Service-specific marker data
 * @param {Function} props.onClick - Click handler
 * @param {boolean} props.isSelected - Whether this marker is currently selected
 * @param {Object|null} props.userLocation - User's current location {lat, lng}
 */
export default function ServiceMarker({ serviceType, data, onClick, isSelected, userLocation }) {
  const config = SERVICE_TYPES[serviceType] || SERVICE_TYPES.userLocation;
  const isLive = data?.status?.isLive || data?.live || data?.isOnline || false;

  const position = useMemo(() => {
    if (data?.latitude && data?.longitude) {
      return [data.latitude, data.longitude];
    }
    if (data?.location?.coordinates) {
      return [data.location.coordinates[1], data.location.coordinates[0]];
    }
    return [0, 0];
  }, [data]);

  const isSeedData = data?._seedData === true;

  const icon = useMemo(() => {
    const size = isSelected ? 52 : 44;
    const selectedClass = isSelected ? 'service-marker-selected' : '';
    const liveHtml = isLive ? '<div class="service-marker-live"></div>' : '';
    const testBadgeHtml = isSeedData ? `<div class="service-marker-test" title="Test data — not a real listing">ℹ️</div>` : '';

    const html = `
      <div class="service-marker ${selectedClass}" style="
        width: ${size}px;
        height: ${size}px;
        background: ${config.gradient};
        border-radius: 50%;
        border: 2.5px solid ${isSeedData ? 'rgba(251, 191, 36, 0.6)' : 'rgba(255, 255, 255, 0.3)'};
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${size > 48 ? 24 : 20}px;
        cursor: pointer;
        transition: transform 0.2s ease;
        position: relative;
      ">
        ${config.emoji}
        ${liveHtml}
        ${testBadgeHtml}
      </div>
    `;

    return L.divIcon({
      html,
      className: '',
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2]
    });
  }, [serviceType, isLive, isSelected, isSeedData, config]);

  const handleClick = () => {
    if (onClick) {
      onClick({ serviceType, data, config });
    }
  };

  if (!position || (position[0] === 0 && position[1] === 0)) {
    return null;
  }

  return (
    <Marker
      position={position}
      icon={icon}
      eventHandlers={{ click: handleClick }}
    />
  );
}
