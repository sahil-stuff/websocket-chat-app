import L from 'leaflet';

/**
 * Custom Marker Icons matching mockup design
 * Emoji-based markers with glow effects and proper styling
 */

// Helper to get avatar URL (matches backend structure)
const getAvatarUrl = (avatar) => {
  if (!avatar) return null;
  
  // Handle object with url property (from photos array)
  if (typeof avatar === 'object' && avatar.url) {
    avatar = avatar.url;
  }
  
  // Handle string URLs
  if (typeof avatar === 'string') {
    if (avatar.startsWith('http')) return avatar;
    if (avatar.startsWith('/uploads')) return avatar;
    return `/uploads/avatars/${avatar}`;
  }
  
  return null;
};

// Helper to create HTML for markers with profile photos
const createMarkerHTML = (content, type, options = {}) => {
  const { isOnline, isLive, eta, promo, size = 44, avatarUrl } = options;
  
  const colors = {
    friend: { border: '#22c55e', bg: '#1a3a2a', tail: '#22c55e' },
    dating: { border: '#ec4899', bg: '#3a1a2a', tail: '#ec4899' },
    event: { border: '#f97316', bg: '#3a2210', tail: '#f97316' },
    business: { border: '#3b82f6', bg: '#1a2a3a', tail: '#3b82f6' },
    group: { border: '#8b5cf6', bg: '#2a1a3a', tail: '#8b5cf6' }
  };

  const color = colors[type] || colors.friend;

  // If avatarUrl provided, show photo; otherwise show emoji/content
  const innerContent = avatarUrl 
    ? `<img src="${avatarUrl}" alt="Profile" style="
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      " onerror="this.style.display='none'; this.parentElement.innerHTML='${content}';" />`
    : content;

  return `
    <div class="custom-marker ${type}-marker ${isLive ? 'marker-live' : ''}" style="position: relative;">
      <div class="marker-avatar" style="
        width: ${size}px;
        height: ${size}px;
        border-radius: 50%;
        border: 3px solid ${color.border};
        background: ${color.bg};
        overflow: hidden;
        position: relative;
        box-shadow: 0 4px 12px rgba(0,0,0,0.4);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${size * 0.45}px;
      ">
        ${innerContent}
        ${isOnline ? `
          <div style="
            position: absolute;
            bottom: 1px;
            right: 1px;
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: #22c55e;
            border: 2px solid #fff;
            box-shadow: 0 0 4px rgba(0,0,0,0.3);
            z-index: 10;
          "></div>
        ` : ''}
      </div>
      <div style="
        width: 0;
        height: 0;
        border-left: 6px solid transparent;
        border-right: 6px solid transparent;
        border-top: 8px solid ${color.tail};
        margin: 0 auto;
      "></div>
      ${eta ? `
        <div style="
          position: absolute;
          bottom: -20px;
          left: 50%;
          transform: translateX(-50%);
          background: rgba(30,30,50,0.95);
          border-radius: 8px;
          padding: 2px 6px;
          font-size: 9px;
          font-weight: 700;
          white-space: nowrap;
          color: #22c55e;
          border: 1px solid rgba(34,197,94,0.3);
        ">${eta}</div>
      ` : ''}
      ${promo ? `
        <div style="
          position: absolute;
          top: -8px;
          right: -8px;
          background: #f59e0b;
          color: #000;
          border-radius: 8px;
          padding: 2px 5px;
          font-size: 8px;
          font-weight: 800;
          border: 1px solid #fbbf24;
        ">${promo}</div>
      ` : ''}
      ${isLive ? `
        <style>
          @keyframes pulse-ring {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.4; transform: scale(1.3); }
          }
        </style>
        <div style="
          position: absolute;
          inset: -4px;
          border-radius: 50%;
          border: 2px solid ${color.border};
          animation: pulse-ring 1.5s infinite;
          pointer-events: none;
        "></div>
      ` : ''}
    </div>
  `;
};

// Friend marker (avatar with green border)
export const createFriendIcon = (friend, options = {}) => {
  const emoji = '👤';
  const avatarUrl = getAvatarUrl(friend.avatar);
  const isOnline = friend.isOnline || false;
  const isLive = friend.isLiveSharing || false;
  const eta = options.eta || null;

  return L.divIcon({
    html: createMarkerHTML(emoji, 'friend', { isOnline, isLive, eta, avatarUrl }),
    className: 'custom-marker-icon',
    iconSize: [44, 60],
    iconAnchor: [22, 60],
    popupAnchor: [0, -60]
  });
};

// Dating profile marker (avatar with pink border)
export const createDatingIcon = (profile) => {
  const emoji = '💁';
  
  // Try multiple sources for avatar in priority order
  let avatarUrl = null;
  
  // 1. Try primary photo from photos array
  if (profile.photos && profile.photos.length > 0) {
    const primaryPhoto = profile.photos.find(p => p.isPrimary) || profile.photos[0];
    avatarUrl = getAvatarUrl(primaryPhoto);
  }
  
  // 2. Try primaryPhoto field
  if (!avatarUrl && profile.primaryPhoto) {
    avatarUrl = getAvatarUrl(profile.primaryPhoto);
  }
  
  // 3. Try avatar field
  if (!avatarUrl && profile.avatar) {
    avatarUrl = getAvatarUrl(profile.avatar);
  }
  
  // 4. Try mainProfile avatar
  if (!avatarUrl && profile.mainProfile?.avatar) {
    avatarUrl = getAvatarUrl(profile.mainProfile.avatar);
  }
  
  const isOnline = profile.isOnline || profile.mainProfile?.isOnline || false;
  
  return L.divIcon({
    html: createMarkerHTML(emoji, 'dating', { avatarUrl, isOnline }),
    className: 'custom-marker-icon',
    iconSize: [44, 60],
    iconAnchor: [22, 60],
    popupAnchor: [0, -60]
  });
};

// Event marker (pin shape with emoji)
export const createEventIcon = (event) => {
  const emoji = event.icon || '🎉';
  
  const html = `
    <div style="position: relative;">
      <div style="
        position: absolute;
        inset: -4px;
        border-radius: 50%;
        background: rgba(249,115,22,0.3);
        animation: event-pulse 2s infinite;
      "></div>
      <div style="
        background: #f97316;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        width: 36px;
        height: 36px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(249,115,22,0.4);
      ">
        <div style="transform: rotate(45deg); font-size: 16px;">${emoji}</div>
      </div>
      <style>
        @keyframes event-pulse {
          0%, 100% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.5); opacity: 0; }
        }
      </style>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-marker-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36]
  });
};

// Business marker (square with emoji)
export const createBusinessIcon = (business) => {
  const emoji = business.icon || '🏪';
  const promo = business.promo || null;
  
  const categoryColors = {
    coffee: { bg: '#92400e', border: '#b45309' },
    food: { bg: '#1e40af', border: '#3b82f6' },
    gym: { bg: '#6d28d9', border: '#8b5cf6' },
    default: { bg: '#1e3a5f', border: '#3b82f6' }
  };

  const colors = categoryColors[business.category] || categoryColors.default;

  const html = `
    <div style="position: relative;">
      <div style="
        width: 36px;
        height: 36px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        background: ${colors.bg};
        border: 2px solid ${colors.border};
      ">${emoji}</div>
      ${promo ? `
        <div style="
          position: absolute;
          top: -8px;
          right: -8px;
          background: #f59e0b;
          color: #000;
          border-radius: 8px;
          padding: 2px 5px;
          font-size: 8px;
          font-weight: 800;
          border: 1px solid #fbbf24;
        ">${promo}</div>
      ` : ''}
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-marker-icon',
    iconSize: [36, 36],
    iconAnchor: [18, 36],
    popupAnchor: [0, -36]
  });
};

// Group marker (avatar with purple border)
export const createGroupIcon = (group) => {
  const emoji = '👥';
  const avatarUrl = getAvatarUrl(group.coverImage || group.icon);
  
  return L.divIcon({
    html: createMarkerHTML(emoji, 'group', { avatarUrl }),
    className: 'custom-marker-icon',
    iconSize: [44, 60],
    iconAnchor: [22, 60],
    popupAnchor: [0, -60]
  });
};

// User location marker (blue pulsing circle)
export const createUserLocationIcon = () => {
  const html = `
    <div style="
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #6366f1;
      border: 3px solid #fff;
      box-shadow: 0 0 0 6px rgba(99,102,241,0.25), 0 4px 12px rgba(99,102,241,0.5);
      animation: user-location-pulse 3s infinite;
    "></div>
    <style>
      @keyframes user-location-pulse {
        0%, 100% {
          box-shadow: 0 0 0 6px rgba(99,102,241,0.25), 0 4px 12px rgba(99,102,241,0.5);
        }
        50% {
          box-shadow: 0 0 0 12px rgba(99,102,241,0.1), 0 4px 12px rgba(99,102,241,0.5);
        }
      }
    </style>
  `;

  return L.divIcon({
    html,
    className: 'custom-marker-icon user-location',
    iconSize: [26, 26],
    iconAnchor: [13, 13]
  });
};

// Cluster icon
export const createClusterIcon = (cluster) => {
  const count = cluster.getChildCount();
  let gradient = 'linear-gradient(135deg, #1e3a5f, #1e5a3a)';
  
  if (count > 50) {
    gradient = 'linear-gradient(135deg, #7f1d1d, #991b1b)';
  } else if (count > 10) {
    gradient = 'linear-gradient(135deg, #854d0e, #a16207)';
  }

  const html = `
    <div style="
      width: 48px;
      height: 48px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 700;
      box-shadow: 0 4px 16px rgba(0,0,0,0.4);
      position: relative;
      background: ${gradient};
      color: #fff;
    ">
      <div style="
        position: absolute;
        inset: -3px;
        border-radius: 50%;
        border: 2px solid rgba(255,255,255,0.2);
      "></div>
      <div style="position: relative; z-index: 1; text-align: center;">
        <div>${count}</div>
        <div style="font-size: 9px; opacity: 0.8;">nearby</div>
      </div>
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-cluster-icon',
    iconSize: [48, 48],
    iconAnchor: [24, 24]
  });
};
