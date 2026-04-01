import L from 'leaflet';
import { getAvatarUrl } from '../../../utils/avatarUtils'; // Reusing existing utility

/**
 * Create custom icon for dating profile marker
 * Reuses existing avatarUtils for consistency
 * Enhanced with selection highlighting (pulsing animation)
 */
export function createProfileIcon(profile, isSelected = false) {
  const avatarUrl = getAvatarUrl(profile.avatar || profile.photos?.[0]); // DRY: Reuse existing utility
  const isOnline = profile.isOnline || profile.mainProfile?.isOnline || false;
  const hasStory = profile.hasStory || false;

  const iconHtml = `
    <div class="profile-marker ${isSelected ? 'selected' : ''}">
      <div class="profile-ring ${isOnline ? 'online' : ''} ${hasStory ? 'has-story' : ''}">
        <img 
          src="${avatarUrl}" 
          alt="${profile.displayName}"
          class="profile-image"
          onerror="this.src='/default-avatar.png'"
        />
      </div>
    </div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [50, 50],
    iconAnchor: [25, 50],
    popupAnchor: [0, -50]
  });
}

/**
 * Create custom icon for event marker
 * Enhanced with selection highlighting
 */
export function createEventIcon(event, isSelected = false) {
  const iconHtml = `
    <div class="event-marker ${isSelected ? 'selected' : ''}">
      <div class="event-icon">
        📅
      </div>
    </div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
  });
}

/**
 * Create custom icon for business marker
 * Enhanced with selection highlighting
 */
export function createBusinessIcon(business, isSelected = false) {
  const iconHtml = `
    <div class="business-marker ${isSelected ? 'selected' : ''}">
      <div class="business-icon">
        🏪
      </div>
    </div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
  });
}

/**
 * Create custom icon for friend marker
 * Green person icon with online status indicator
 */
export function createFriendIcon(friend, isSelected = false, isOnline = false) {
  const iconHtml = `
    <div class="friend-marker ${isSelected ? 'selected' : ''} ${isOnline ? 'online' : ''}">
      <div class="friend-icon">
        👤
      </div>
      ${isOnline ? '<div class="online-indicator"></div>' : ''}
    </div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
  });
}

/**
 * Create custom icon for group marker
 * Purple group icon with member count display
 */
export function createGroupIcon(group, isSelected = false) {
  const iconHtml = `
    <div class="group-marker ${isSelected ? 'selected' : ''}">
      <div class="group-icon">
        👥
      </div>
    </div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40]
  });
}

/**
 * Create custom icon for user location
 * Blue pulsing circle, distinct from other markers
 */
export function createUserLocationIcon() {
  const iconHtml = `
    <div class="user-location-marker"></div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
}

/**
 * Create custom cluster icon
 */
export function createClusterIcon(cluster) {
  const count = cluster.getChildCount();
  const size = count < 10 ? 40 : count < 100 ? 50 : 60;

  return L.divIcon({
    html: `<div class="marker-cluster"><span>${count}</span></div>`,
    className: 'custom-cluster',
    iconSize: [size, size]
  });
}

/**
 * Calculate distance between two points (Haversine formula)
 */
export function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return distance;
}

/**
 * Format distance for display
 */
export function formatDistance(distance) {
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m`;
  } else if (distance < 10) {
    return `${distance.toFixed(1)}km`;
  } else {
    return `${Math.round(distance)}km`;
  }
}

/**
 * Check if two bounds overlap significantly
 */
export function boundsOverlap(bounds1, bounds2, threshold = 0.5) {
  if (!bounds1 || !bounds2) return false;

  const lat1Range = bounds1.north - bounds1.south;
  const lng1Range = bounds1.east - bounds1.west;
  const lat2Range = bounds2.north - bounds2.south;
  const lng2Range = bounds2.east - bounds2.west;

  const latOverlap = Math.max(0, Math.min(bounds1.north, bounds2.north) - Math.max(bounds1.south, bounds2.south));
  const lngOverlap = Math.max(0, Math.min(bounds1.east, bounds2.east) - Math.max(bounds1.west, bounds2.west));

  const overlapArea = latOverlap * lngOverlap;
  const bounds1Area = lat1Range * lng1Range;

  return (overlapArea / bounds1Area) >= threshold;
}
