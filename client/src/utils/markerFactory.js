/**
 * Marker Factory - DRY marker creation system
 * Single factory for creating all marker types
 */

/**
 * Marker type configurations
 */
export const MARKER_TYPES = {
  dating: {
    color: '#ec4899', // pink
    icon: 'favorite',
    size: 0.8,
    label: 'Dating Profile'
  },
  business: {
    color: '#10b981', // green
    icon: 'store',
    size: 0.6,
    label: 'Business'
  },
  event: {
    color: '#f59e0b', // amber
    icon: 'event',
    size: 0.7,
    label: 'Event'
  },
  user: {
    color: '#3b82f6', // blue
    icon: 'person',
    size: 0.6,
    label: 'User'
  },
  crossedPath: {
    color: '#a855f7', // purple
    icon: 'footprint',
    size: 0.7,
    label: 'Crossed Path'
  }
};

/**
 * Create marker data object
 * @param {string} type - Marker type (dating, business, event, user)
 * @param {object} data - Raw data object
 * @returns {object} Formatted marker data
 */
export const createMarkerData = (type, data) => {
  const config = MARKER_TYPES[type];
  if (!config) {
    throw new Error(`Unknown marker type: ${type}`);
  }

  return {
    id: data.id || data._id,
    type,
    latitude: data.latitude,
    longitude: data.longitude,
    color: config.color,
    icon: config.icon,
    size: config.size,
    label: getMarkerLabel(type, data),
    data: data,
    ...getTypeSpecificData(type, data)
  };
};

/**
 * Get marker label based on type
 * @param {string} type
 * @param {object} data
 * @returns {string}
 */
const getMarkerLabel = (type, data) => {
  switch (type) {
    case 'dating':
      return data.displayName || 'User';
    case 'business':
      return data.name || 'Business';
    case 'event':
      return data.title || 'Event';
    case 'user':
      return data.name || data.username || 'User';
    case 'crossedPath':
      return `Crossed ${data.crossCount || 1}x`;
    default:
      return 'Unknown';
  }
};

/**
 * Get type-specific data
 * @param {string} type
 * @param {object} data
 * @returns {object}
 */
const getTypeSpecificData = (type, data) => {
  switch (type) {
    case 'dating':
      return {
        avatar: data.photos?.[0]?.url || null,
        compatibilityScore: data.compatibilityScore || 0,
        distance: data.distance || 0,
        age: data.age,
        bio: data.bio
      };
    case 'business':
      return {
        category: data.category,
        rating: data.rating || 0,
        distance: data.distance || 0,
        address: data.address,
        phone: data.phone
      };
    case 'event':
      return {
        date: data.date,
        attendees: data.attendees || 0,
        distance: data.distance || 0,
        category: data.category,
        description: data.description
      };
    case 'user':
      return {
        avatar: data.avatar || null,
        isOnline: data.isOnline || false,
        distance: data.distance || 0,
        isFriend: data.isFriend || false
      };
    case 'crossedPath':
      return {
        avatar: data.avatar || null,
        crossCount: data.crossCount || 1,
        lastCrossed: data.lastCrossed,
        distance: data.distance || 0
      };
    default:
      return {};
  }
};

/**
 * Batch create markers from array
 * @param {string} type
 * @param {Array} dataArray
 * @returns {Array}
 */
export const createMarkers = (type, dataArray) => {
  return dataArray.map(data => createMarkerData(type, data));
};

/**
 * Filter markers by criteria
 * @param {Array} markers
 * @param {object} filters
 * @returns {Array}
 */
export const filterMarkers = (markers, filters = {}) => {
  return markers.filter(marker => {
    // Distance filter
    if (filters.maxDistance && marker.distance > filters.maxDistance) {
      return false;
    }

    // Type-specific filters
    switch (marker.type) {
      case 'dating':
        if (filters.minCompatibility && marker.compatibilityScore < filters.minCompatibility) {
          return false;
        }
        if (filters.minAge && marker.age < filters.minAge) {
          return false;
        }
        if (filters.maxAge && marker.age > filters.maxAge) {
          return false;
        }
        break;

      case 'business':
        if (filters.businessCategories && !filters.businessCategories.includes(marker.category)) {
          return false;
        }
        if (filters.minRating && marker.rating < filters.minRating) {
          return false;
        }
        break;

      case 'event':
        if (filters.eventCategories && !filters.eventCategories.includes(marker.category)) {
          return false;
        }
        if (filters.dateRange) {
          const eventDate = new Date(marker.date);
          const [start, end] = filters.dateRange;
          if (eventDate < start || eventDate > end) {
            return false;
          }
        }
        break;

      case 'user':
        if (filters.onlineOnly && !marker.isOnline) {
          return false;
        }
        if (filters.friendsOnly && !marker.isFriend) {
          return false;
        }
        break;
    }

    return true;
  });
};

/**
 * Sort markers by criteria
 * @param {Array} markers
 * @param {string} sortBy - 'distance', 'compatibility', 'rating', 'date'
 * @returns {Array}
 */
export const sortMarkers = (markers, sortBy = 'distance') => {
  return [...markers].sort((a, b) => {
    switch (sortBy) {
      case 'distance':
        return (a.distance || 0) - (b.distance || 0);
      case 'compatibility':
        return (b.compatibilityScore || 0) - (a.compatibilityScore || 0);
      case 'rating':
        return (b.rating || 0) - (a.rating || 0);
      case 'date':
        return new Date(a.date) - new Date(b.date);
      default:
        return 0;
    }
  });
};
