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
 * Enhanced with pulsing animation for "happening soon" events
 */
export function createEventIcon(event, isSelected = false, isSoon = false) {
  const iconHtml = `
    <div class="event-marker ${isSelected ? 'selected' : ''} ${isSoon ? 'happening-soon' : ''}">
      <div class="event-icon">
        📅
      </div>
      ${isSoon ? '<div class="event-pulse-ring"></div>' : ''}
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

const BUSINESS_CATEGORY_ICONS = {
  cafe: '☕', coffee: '☕', restaurant: '🍕', food: '🍕',
  gym: '💪', fitness: '💪', bar: '🍸', nightlife: '🍸',
  shopping: '🛍️', retail: '🛍️', hotel: '🏨', health: '🏥',
  beauty: '💇', gas: '⛽', parking: '🅿️', default: '🏪'
};

/**
 * Create custom icon for business marker
 * Shows category-specific icon and optional promo badge
 */
export function createBusinessIcon(business, isSelected = false) {
  const emoji = BUSINESS_CATEGORY_ICONS[business.category?.toLowerCase()] || BUSINESS_CATEGORY_ICONS.default;
  const promo = business.activePromotion;
  
  const iconHtml = `
    <div class="business-marker ${isSelected ? 'selected' : ''}">
      <div class="business-icon">
        ${emoji}
      </div>
      ${promo ? `<div class="promo-badge">🎁 ${promo.length > 12 ? promo.slice(0, 12) + '…' : promo}</div>` : ''}
      ${business.isOpen === false ? '<div class="closed-badge">Closed</div>' : ''}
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
 * Shows avatar image with green border, online glow, and ETA chip
 */
export function createFriendIcon(friend, isSelected = false, isOnline = false) {
  const avatarUrl = getAvatarUrl(friend.avatar);
  const displayName = friend.displayName || friend.username || '';
  const initial = displayName.charAt(0).toUpperCase();

  // Calculate rough walking ETA
  let etaLabel = '';
  if (friend.distance && friend.distance > 0) {
    const walkMin = Math.round((friend.distance / 5) * 60);
    etaLabel = walkMin < 60 ? `${walkMin} min` : `${Math.floor(walkMin / 60)}h`;
  }

  const iconHtml = `
    <div class="friend-marker ${isSelected ? 'selected' : ''} ${isOnline ? 'online live-sharing' : ''}">
      <div class="friend-avatar-ring">
        <img
          src="${avatarUrl}"
          alt="${displayName}"
          class="friend-avatar-img"
          onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
        />
        <div class="friend-avatar-fallback" style="display:none">${initial}</div>
      </div>
      ${isOnline ? '<div class="online-indicator"></div>' : ''}
      ${etaLabel ? `<div class="eta-chip">${etaLabel}</div>` : ''}
    </div>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [48, 56],
    iconAnchor: [24, 56],
    popupAnchor: [0, -56]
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
 * Create custom icon for user location — mockup style
 * Indigo dot with white border and pulsing ring
 */
export function createUserLocationIcon() {
  const iconHtml = `
    <div style="
      width: 22px; height: 22px; border-radius: 50%;
      background: #6366f1;
      border: 3px solid #fff;
      box-shadow: 0 0 0 8px rgba(99,102,241,0.25), 0 4px 12px rgba(99,102,241,0.5);
      animation: myloc-pulse 3s infinite;
    "></div>
    <style>
      @keyframes myloc-pulse {
        0%,100% { box-shadow: 0 0 0 8px rgba(99,102,241,0.25), 0 4px 12px rgba(99,102,241,0.5); }
        50% { box-shadow: 0 0 0 16px rgba(99,102,241,0.08), 0 4px 12px rgba(99,102,241,0.5); }
      }
    </style>
  `;

  return L.divIcon({
    html: iconHtml,
    className: 'custom-marker',
    iconSize: [22, 22],
    iconAnchor: [11, 11]
  });
}

/**
 * Create custom cluster icon — mockup style
 * Gradient circle with ring and count
 */
export function createClusterIcon(cluster) {
  const count = cluster.getChildCount();
  const size = count < 10 ? 48 : count < 100 ? 56 : 64;

  return L.divIcon({
    html: `
      <div style="
        width: ${size}px; height: ${size}px; border-radius: 50%;
        background: linear-gradient(135deg, #1e3a5f, #1e5a3a);
        display: flex; align-items: center; justify-content: center;
        font-size: ${count < 10 ? 14 : 13}px; font-weight: 700; color: #fff;
        box-shadow: 0 4px 16px rgba(0,0,0,0.4);
        position: relative; cursor: pointer;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      ">
        <div style="position:absolute;inset:-3px;border-radius:50%;border:2px solid rgba(255,255,255,0.2);"></div>
        <div style="text-align:center;position:relative;z-index:1;">
          <span>${count}</span>
          <span style="font-size:9px;opacity:0.8;display:block;">nearby</span>
        </div>
      </div>
    `,
    className: 'custom-cluster',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2]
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
