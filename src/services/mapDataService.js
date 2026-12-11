/**
 * Map Data Service
 * DRY service for fetching all map layer data
 */

const DatingProfile = require('../models/DatingProfile');
const Business = require('../models/Business');
const Event = require('../models/Event');
const User = require('../models/User');
const Group = require('../models/Group');
const Friendship = require('../models/Friendship');
const Location = require('../models/Location');
const MapService = require('../models/MapService');
const VoiceChannel = require('../models/VoiceChannel');
const logger = require('../utils/logger');

/**
 * Get map data for all requested layers
 * @param {ObjectId} userId - Current user ID
 * @param {Object} location - {latitude, longitude}
 * @param {Number} radius - Search radius in km
 * @param {Array} layers - Requested layer types
 * @param {Object} filters - Layer-specific filters
 * @returns {Object} Map data by layer type
 */
exports.getMapData = async (userId, location, radius, layers, filters = {}) => {
  const mapData = {};

  try {
    // If layers is empty or includes 'all', expand to all available layers
    let targetLayers = Array.isArray(layers) ? layers : [];
    if (targetLayers.length === 0 || targetLayers.includes('all') || targetLayers.includes('All')) {
      targetLayers = [
        'dating', 'business', 'businesses', 'event', 'events', 'user', 'friends',
        'groups', 'group', 'stories', 'story', 'crossedPath', 'activities',
        'meetings', 'voice', 'marketplace', 'workspaces', 'health', 'culture', 'transport'
      ];
    }

    // Fetch data for each requested layer in parallel
    const promises = [];

    if (targetLayers.includes('dating')) {
      promises.push(
        exports.getDatingProfiles(userId, location, radius, filters)
          .then(data => { mapData.dating = data; })
          .catch(err => {
            logger.error('Error fetching dating profiles:', err);
            mapData.dating = [];
          })
      );
    }

    if (targetLayers.includes('business') || targetLayers.includes('businesses')) {
      promises.push(
        exports.getBusinesses(location, radius, filters)
          .then(data => { mapData.businesses = data; })
          .catch(err => {
            logger.error('Error fetching businesses:', err);
            mapData.businesses = [];
          })
      );
    }

    if (targetLayers.includes('event') || targetLayers.includes('events')) {
      promises.push(
        exports.getEvents(location, radius, filters)
          .then(data => { mapData.events = data; })
          .catch(err => {
            logger.error('Error fetching events:', err);
            mapData.events = [];
          })
      );
    }

    if (targetLayers.includes('user') || targetLayers.includes('friends')) {
      promises.push(
        exports.getFriends(userId, location, radius, filters)
          .then(data => { mapData.users = data; })
          .catch(err => {
            logger.error('Error fetching friends:', err);
            mapData.users = [];
          })
      );
    }

    if (targetLayers.includes('groups') || targetLayers.includes('group')) {
      promises.push(
        exports.getGroups(userId, location, radius, filters)
          .then(data => { mapData.groups = data; })
          .catch(err => {
            logger.error('Error fetching groups:', err);
            mapData.groups = [];
          })
      );
    }

    if (targetLayers.includes('crossedPath')) {
      promises.push(
        exports.getCrossedPaths(userId, location, radius)
          .then(data => { mapData.crossedPaths = data; })
          .catch(err => {
            logger.error('Error fetching crossed paths:', err);
            mapData.crossedPaths = [];
          })
      );
    }
    
    if (targetLayers.includes('stories') || targetLayers.includes('story')) {
      promises.push(
        (async () => {
          try {
            const storyService = require('./storyService');
            if (storyService && storyService.getNearbyStories) {
              mapData.stories = await storyService.getNearbyStories(location.latitude, location.longitude, radius * 1000, userId);
            } else {
              mapData.stories = [];
            }
          } catch (err) {
            logger.error('Error fetching stories:', err);
            mapData.stories = [];
          }
        })()
      );
    }

    // --- New map service layers ---

    if (targetLayers.includes('activities')) {
      promises.push(
        exports.getMapServices('activities', location, radius, filters)
          .then(data => { mapData.activities = data; })
          .catch(err => { logger.error('Error fetching activities:', err); mapData.activities = []; })
      );
    }

    if (targetLayers.includes('meetings')) {
      promises.push(
        (async () => {
          try {
            const VoiceChannel = require('../models/VoiceChannel');
            // Query VoiceChannel with roomType filter for meetings
            const results = await VoiceChannel.find({
              roomType: 'meeting',
              location: { $near: { $geometry: { type: 'Point', coordinates: [location.longitude, location.latitude] }, $maxDistance: radius * 1000 } }
            }).limit(50).lean();
            mapData.meetings = results;
          } catch (err) {
            // Fall back to MapService
            mapData.meetings = await exports.getMapServices('meetings', location, radius, filters);
          }
        })()
      );
    }

    if (targetLayers.includes('voice')) {
      promises.push(
        (async () => {
          try {
            const VoiceChannel = require('../models/VoiceChannel');
            // Query VoiceChannel with roomType filter for voice
            const results = await VoiceChannel.find({
              roomType: 'voice',
              location: { $near: { $geometry: { type: 'Point', coordinates: [location.longitude, location.latitude] }, $maxDistance: radius * 1000 } }
            }).limit(50).lean();
            mapData.voice = results;
          } catch (err) {
            // Fall back to MapService
            mapData.voice = await exports.getMapServices('voice', location, radius, filters);
          }
        })()
      );
    }

    if (targetLayers.includes('marketplace')) {
      promises.push(
        exports.getMapServices('marketplace', location, radius, filters)
          .then(data => { mapData.marketplace = data; })
          .catch(err => { logger.error('Error fetching marketplace:', err); mapData.marketplace = []; })
      );
    }

    if (targetLayers.includes('workspaces')) {
      promises.push(
        exports.getMapServices('workspaces', location, radius, filters)
          .then(data => { mapData.workspaces = data; })
          .catch(err => { logger.error('Error fetching workspaces:', err); mapData.workspaces = []; })
      );
    }

    if (targetLayers.includes('health')) {
      promises.push(
        exports.getMapServices('health', location, radius, filters)
          .then(data => { mapData.health = data; })
          .catch(err => { logger.error('Error fetching health:', err); mapData.health = []; })
      );
    }

    if (targetLayers.includes('culture')) {
      promises.push(
        exports.getMapServices('culture', location, radius, filters)
          .then(data => { mapData.culture = data; })
          .catch(err => { logger.error('Error fetching culture:', err); mapData.culture = []; })
      );
    }

    if (targetLayers.includes('transport')) {
      promises.push(
        exports.getMapServices('transport', location, radius, filters)
          .then(data => { mapData.transport = data; })
          .catch(err => { logger.error('Error fetching transport:', err); mapData.transport = []; })
      );
    }

    if (targetLayers.includes('food')) {
      promises.push(
        exports.getMapServices('food', location, radius, filters)
          .then(data => { mapData.food = data; })
          .catch(err => { logger.error('Error fetching food:', err); mapData.food = []; })
      );
    }

    if (layers.includes('entertainment')) {
      promises.push(
        exports.getMapServices('entertainment', location, radius, filters)
          .then(data => { mapData.entertainment = data; })
          .catch(err => { logger.error('Error fetching entertainment:', err); mapData.entertainment = []; })
      );
    }

    if (layers.includes('userLocation')) {
      promises.push(
        (async () => {
          try {
            const locations = await Location.find({ userId: userId }).sort({ updatedAt: -1 }).limit(5).lean();
            mapData.userLocation = locations;
          } catch (err) {
            logger.error('Error fetching user locations:', err);
            mapData.userLocation = [];
          }
        })()
      );
    }

    await Promise.all(promises);

    return mapData;
  } catch (error) {
    logger.error('Error in getMapData:', error);
    throw error;
  }
};

/**
 * Get dating profiles for map
 */
exports.getDatingProfiles = async (userId, location, radius, filters = {}) => {
  try {
    const query = {
      mainProfile: { $ne: userId },
      isActive: true,
      'privacy.pauseProfile': false,
      'privacy.incognitoMode': { $ne: true },
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [location.longitude, location.latitude]
          },
          $maxDistance: radius * 1000
        }
      }
    };

    // Apply filters
    if (filters.minAge) {
      query.age = { ...query.age, $gte: filters.minAge };
    }
    if (filters.maxAge) {
      query.age = { ...query.age, $lte: filters.maxAge };
    }

    const profiles = await DatingProfile.find(query)
      .populate('mainProfile', 'username avatar isOnline') // Add isOnline
      .limit(100)
      .lean();

    // Calculate distance and compatibility for each profile
    return profiles.map(profile => {
      // Get primary photo or first photo
      const primaryPhoto = profile.photos?.find(p => p.isPrimary) || profile.photos?.[0];

      // Apply server-side location blur (~1km) to protect exact coordinates.
      // Uses stable hash per profile+day so repeated requests return the same blurred position
      // (prevents triangulation via averaging multiple responses).
      const realLat = profile.location.coordinates[1];
      const realLng = profile.location.coordinates[0];
      const blurred = applyStableBlur(profile._id.toString(), realLat, realLng);

      return {
        _id: profile._id,
        id: profile._id,
        latitude: blurred.lat,
        longitude: blurred.lng,
        displayName: profile.displayName,
        age: profile.age,
        gender: profile.gender,
        bio: profile.bio,
        interests: profile.interests || [],
        photos: profile.photos || [],
        avatar: primaryPhoto?.url || null,
        primaryPhoto: primaryPhoto?.url || null,
        mainProfile: profile.mainProfile,
        username: profile.mainProfile?.username || profile.displayName,
        isOnline: profile.mainProfile?.isOnline || false,
        distance: calculateDistance(
          location.latitude,
          location.longitude,
          realLat,
          realLng
        ),
        compatibilityScore: 0,
        location: {
          type: 'Point',
          coordinates: [blurred.lng, blurred.lat]
        }
      };
    });
  } catch (error) {
    logger.error('Error in getDatingProfiles:', error);
    return [];
  }
};

/**
 * Get businesses for map
 */
exports.getBusinesses = async (location, radius, filters = {}) => {
  try {
    // Check if Business model exists
    if (!Business) {
      logger.warn('Business model not found');
      return [];
    }

    const maxDistanceMeters = radius > 500 ? radius : radius * 1000;
    const query = {
      isActive: true,
      mapVisibility: true,
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [location.longitude, location.latitude]
          },
          $maxDistance: maxDistanceMeters
        }
      }
    };

    // Apply filters
    if (filters.businessCategories && filters.businessCategories.length > 0) {
      query.category = { $in: filters.businessCategories };
    }
    if (filters.minRating) {
      query.rating = { $gte: filters.minRating };
    }

    const businesses = await Business.find(query)
      .limit(100)
      .lean();

    return businesses.map(business => {
      // Get active promotions
      const now = new Date();
      const activePromotions = (business.promotions || []).filter(promo => 
        promo.isActive &&
        promo.startDate <= now &&
        promo.endDate >= now &&
        (!promo.maxRedemptions || promo.currentRedemptions < promo.maxRedemptions)
      );

      return {
        _id: business._id,
        id: business._id,
        latitude: business.location.coordinates[1],
        longitude: business.location.coordinates[0],
        name: business.name,
        description: business.description,
        category: business.category,
        subcategory: business.subcategory,
        rating: business.rating || 0,
        reviewCount: business.reviewCount || 0,
        address: business.address,
        phone: business.phone,
        email: business.email,
        website: business.website,
        photos: business.photos || [],
        logo: business.logo,
        coverImage: business.coverImage,
        isVerified: business.isVerified,
        isPremium: business.isPremium,
        activePromotions: activePromotions.map(promo => ({
          _id: promo._id,
          title: promo.title,
          description: promo.description,
          discountType: promo.discountType,
          discountValue: promo.discountValue,
          code: promo.code,
          endDate: promo.endDate
        })),
        hasActivePromotion: activePromotions.length > 0,
        distance: calculateDistance(
          location.latitude,
          location.longitude,
          business.location.coordinates[1],
          business.location.coordinates[0]
        ),
        location: {
          type: 'Point',
          coordinates: business.location.coordinates
        }
      };
    });
  } catch (error) {
    logger.error('Error in getBusinesses:', error);
    return [];
  }
};

/**
 * Get events for map
 */
exports.getEvents = async (location, radius, filters = {}) => {
  try {
    // Check if Event model exists
    if (!Event) {
      logger.warn('Event model not found');
      return [];
    }

    const maxDistanceMeters = radius > 500 ? radius : radius * 1000;
    const query = {
      isActive: true,
      isCancelled: false,
      endDate: { $gte: new Date() }, // Show events that haven't ended yet
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [location.longitude, location.latitude]
          },
          $maxDistance: maxDistanceMeters
        }
      }
    };

    // Apply filters
    if (filters.eventCategories && filters.eventCategories.length > 0) {
      query.category = { $in: filters.eventCategories };
    }

    const events = await Event.find(query)
      .populate('organizer', 'name handle avatar')
      .limit(100)
      .lean();

    return events.map(event => ({
      _id: event._id,
      id: event._id,
      latitude: event.location.coordinates[1],
      longitude: event.location.coordinates[0],
      title: event.title,
      description: event.description,
      category: event.category,
      startDate: event.startDate,
      endDate: event.endDate,
      date: event.startDate, // For backward compatibility
      venue: event.venue,
      address: event.address,
      coverImage: event.coverImage,
      isFree: event.isFree,
      ticketPrice: event.ticketPrice,
      capacity: event.capacity,
      attendeeCount: event.attendeeCount || 0,
      attendees: event.attendeeCount || 0, // For backward compatibility
      organizer: event.organizer,
      distance: calculateDistance(
        location.latitude,
        location.longitude,
        event.location.coordinates[1],
        event.location.coordinates[0]
      ),
      location: {
        type: 'Point',
        coordinates: event.location.coordinates
      }
    }));
  } catch (error) {
    logger.error('Error in getEvents:', error);
    return [];
  }
};

/**
 * Get friends for map (only shows friends with location data)
 */
exports.getFriends = async (userId, location, radius, filters = {}) => {
  try {
    // Get user's friend IDs from Friendship model
    const friendships = await Friendship.find({
      $or: [
        { user1: userId },
        { user2: userId }
      ]
    }).lean();

    // Extract friend IDs
    const friendIds = friendships.map(f => 
      f.user1.toString() === userId.toString() ? f.user2 : f.user1
    );

    if (friendIds.length === 0) {
      return [];
    }

    // Query friends from User model (no $near — User model has no 2dsphere index)
    const userQuery = { _id: { $in: friendIds } };
    if (filters.onlineOnly) {
      userQuery.isOnline = true;
    }

    const [friends, friendLocations] = await Promise.all([
      User.find(userQuery)
        .select('name handle avatar isOnline location lastSeen locationPrivacy')
        .limit(100)
        .lean(),
      Location.find({ user: { $in: friendIds }, ghostMode: { $ne: true } })
        .sort({ createdAt: -1 })
        .lean()
    ]);

    // Build a map of latest Location per user
    const locationMap = {};
    friendLocations.forEach(loc => {
      const uid = loc.user.toString();
      if (!locationMap[uid]) {
        locationMap[uid] = loc;
      }
    });

    const radiusKm = radius; // radius is already in km
    const results = [];

    for (const friend of friends) {
      if (friend.locationPrivacy?.ghostMode === true || friend.locationPrivacy?.visibility === 'nobody') {
        continue;
      }
      const fid = friend._id.toString();
      const locEntry = locationMap[fid];

      // Determine lat/lng: prefer Location model (GeoJSON), fallback to User.location.coordinates
      let lat, lng;
      if (locEntry?.coordinates?.coordinates?.length === 2) {
        lng = locEntry.coordinates.coordinates[0];
        lat = locEntry.coordinates.coordinates[1];
      } else if (locEntry?.latitude != null && locEntry?.longitude != null) {
        lat = locEntry.latitude;
        lng = locEntry.longitude;
      } else if (friend.location?.coordinates?.latitude != null) {
        lat = friend.location.coordinates.latitude;
        lng = friend.location.coordinates.longitude;
      } else {
        continue; // No location data for this friend
      }

      const dist = calculateDistance(location.latitude, location.longitude, lat, lng);
      if (dist > radiusKm) continue; // Outside radius

      results.push({
        _id: friend._id,
        id: friend._id,
        latitude: lat,
        longitude: lng,
        name: friend.name,
        handle: friend.handle,
        displayName: friend.name,
        username: friend.handle,
        avatar: friend.avatar,
        isOnline: friend.isOnline || false,
        lastSeen: friend.lastSeen,
        distance: dist,
        location: {
          type: 'Point',
          coordinates: [lng, lat]
        }
      });
    }

    // Sort by distance
    results.sort((a, b) => a.distance - b.distance);
    return results;
  } catch (error) {
    logger.error('Error in getFriends:', error);
    return [];
  }
};

/**
 * Get groups for map (public discoverable groups with location)
 */
exports.getGroups = async (userId, location, radius, filters = {}) => {
  try {
    const query = {
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [location.longitude, location.latitude]
          },
          $maxDistance: radius * 1000
        }
      },
      showOnMap: true,
      isActive: true,
      mapVisibility: 'public'
    };
    
    if (filters.category) {
      query.category = filters.category;
    }

    const groups = await Group.find(query)
      .limit(50)
      .select('name description category location address mapSettings memberCount maxMembers owner')
      .lean();
      
    return groups.map(group => ({
      _id: group._id,
      id: group._id,
      latitude: group.location.coordinates[1],
      longitude: group.location.coordinates[0],
      name: group.name,
      description: group.description,
      category: group.category,
      memberCount: group.memberCount,
      maxMembers: group.maxMembers,
      distance: calculateDistance(
        location.latitude,
        location.longitude,
        group.location.coordinates[1],
        group.location.coordinates[0]
      ),
      location: {
        type: 'Point',
        coordinates: group.location.coordinates
      },
      icon: group.mapSettings?.icon || '👥',
      color: group.mapSettings?.color || '#9B59B6'
    }));
  } catch (error) {
    logger.error('Error in getGroups:', error);
    return [];
  }
};

/**
 * Get crossed paths for map
 */
exports.getCrossedPaths = async (userId, location, radius) => {
  try {
    // TODO: Implement crossed paths logic
    // This requires tracking location history
    logger.info('Crossed paths feature not yet implemented');
    return [];
  } catch (error) {
    logger.error('Error in getCrossedPaths:', error);
    return [];
  }
};

/**
 * Calculate distance between two coordinates (Haversine formula)
 * @param {Number} lat1
 * @param {Number} lng1
 * @param {Number} lat2
 * @param {Number} lng2
 * @returns {Number} Distance in kilometers
 */
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Apply stable location blur for dating privacy.
 * Deterministic per profile+day — prevents triangulation via repeated requests
 * while allowing position updates when user actually moves (next day).
 * Blur radius: ~500m-1km
 */
function applyStableBlur(profileId, lat, lng) {
  const dayKey = new Date().toISOString().slice(0, 10);
  const seed = simpleHash(`${profileId}:${dayKey}`);
  const latOffset = ((seed % 1000) / 1000 - 0.5) * 2 * (1000 / 111000);
  const lngOffset = (((seed >> 10) % 1000) / 1000 - 0.5) * 2 * (1000 / (111000 * Math.cos(lat * Math.PI / 180)));
  return { lat: lat + latOffset, lng: lng + lngOffset };
}

function simpleHash(str) {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) & 0x7fffffff;
  }
  return hash;
}


/**
 * Get map services by type from the unified MapService collection
 * @param {String} serviceType - Service type (activities, marketplace, workspaces, health, culture, transport, food, entertainment)
 * @param {Object} location - {latitude, longitude}
 * @param {Number} radius - Search radius in km
 * @param {Object} filters - Optional filters (minRating, category)
 * @returns {Array} Array of map service items with distance
 */
exports.getMapServices = async (serviceType, location, radius, filters = {}) => {
  try {
    const query = {
      serviceType,
      'status.isActive': true,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [location.longitude, location.latitude]
          },
          $maxDistance: radius * 1000
        }
      }
    };

    if (filters.minRating) query.rating = { $gte: filters.minRating };
    if (filters.category) query.category = filters.category;

    // Privacy: Exclude markers owned by ghost-mode users
    if (filters.excludeGhostUsers && filters.excludeGhostUsers.length > 0) {
      query.owner = { $nin: filters.excludeGhostUsers };
    }

    const results = await MapService.find(query)
      .limit(50)
      .lean();

    return results.map(item => {
      const result = {
        ...item,
        distance: calculateDistance(location.latitude, location.longitude, item.location.coordinates[1], item.location.coordinates[0])
      };

      // Privacy: Apply location blur if configured for this service type
      if (filters.blurRadius && filters.blurRadius > 0) {
        const blurMeters = filters.blurRadius * 1000;
        const randomAngle = Math.random() * 2 * Math.PI;
        const randomDist = Math.random() * blurMeters;
        const earthRadius = 6371000;
        const latOffset = (randomDist * Math.cos(randomAngle)) / earthRadius * (180 / Math.PI);
        const lngOffset = (randomDist * Math.sin(randomAngle)) / (earthRadius * Math.cos(item.location.coordinates[1] * Math.PI / 180)) * (180 / Math.PI);
        result.location = {
          type: 'Point',
          coordinates: [
            item.location.coordinates[0] + lngOffset,
            item.location.coordinates[1] + latOffset
          ]
        };
      }

      return result;
    });
  } catch (error) {
    logger.error(`Error fetching ${serviceType} map services:`, error);
    return [];
  }
};

/**
 * Schema v2 Map Data Implementation (Astra P1.02)
 * Bounded bbox spatial querying with deterministic quota allocation,
 * antimeridian handling, count semantics, and verified fail-closed visibility.
 *
 * @param {Object} params
 * @param {Array<number>} params.bbox - [minLng, minLat, maxLng, maxLat]
 * @param {Array<string>|string} [params.layers] - Requested layers
 * @param {number} [params.limit=100] - Global result limit (1..500)
 * @param {string|ObjectId} [params.userId=null] - Authenticated user ID (optional)
 * @returns {Promise<Object>} Schema v2 response payload
 */
exports.getMapDataV2 = async ({ bbox, layers, limit = 100, userId = null }) => {
  const [minLng, minLat, maxLng, maxLat] = bbox;
  const isAntimeridian = minLng > maxLng;

  // 1. Canonical Layer Definitions & Aliases
  const CANONICAL_MAP = {
    business: 'businesses',
    businesses: 'businesses',
    group: 'groups',
    groups: 'groups',
    channel: 'channels',
    channels: 'channels',
    voice: 'channels',
    voices: 'channels',
    event: 'events',
    events: 'events',
    friend: 'friends',
    friends: 'friends',
    user: 'friends',
    users: 'friends',
    userlocation: 'userLocation',
    userLocation: 'userLocation',
    dating: 'dating',
    story: 'stories',
    stories: 'stories',
    map_service: 'map_services',
    map_services: 'map_services'
  };

  const ACTIVE_LAYERS = ['businesses', 'groups', 'channels'];
  const PRIORITY_ORDER = ['businesses', 'groups', 'channels'];

  // Normalize requested layers
  let requestedTokens = [];
  if (Array.isArray(layers)) {
    requestedTokens = layers;
  } else if (typeof layers === 'string' && layers.trim()) {
    requestedTokens = layers.split(',').map(s => s.trim());
  }

  // Canonicalize & deduplicate preserving order
  const seen = new Set();
  const canonicalRequested = [];
  for (const token of requestedTokens) {
    if (!token) continue;
    const lower = token.toLowerCase();
    const canon = CANONICAL_MAP[lower] || CANONICAL_MAP[token] || token;
    if (!seen.has(canon)) {
      seen.add(canon);
      canonicalRequested.push(canon);
    }
  }

  // If no layers requested or empty, default to all active public layers
  const finalRequested = canonicalRequested.length > 0 
    ? canonicalRequested 
    : ['businesses', 'groups', 'channels'];

  const layersActive = finalRequested.filter(l => ACTIVE_LAYERS.includes(l));
  const layersDeferred = finalRequested.filter(l => !ACTIVE_LAYERS.includes(l));

  // 2. Deterministic Quota Allocation
  const K = layersActive.length;
  const L = Math.max(1, Math.min(500, parseInt(limit, 10) || 100));

  const layerQuotas = {};

  if (K === 0) {
    // No active layers requested
  } else if (L < K) {
    // Waterfall Priority Selection (businesses > groups > channels)
    const sortedActive = [...layersActive].sort((a, b) => {
      return PRIORITY_ORDER.indexOf(a) - PRIORITY_ORDER.indexOf(b);
    });
    sortedActive.forEach((layer, idx) => {
      layerQuotas[layer] = idx < L ? 1 : 0;
    });
  } else {
    // Uniform floor allocation with driver cap
    const q_i = Math.floor(L / K);
    const d_i = Math.min(q_i, 100);
    layersActive.forEach(layer => {
      layerQuotas[layer] = d_i;
    });
  }

  // 3. Helper: Build Spatial Query for a given geometry path
  const buildSpatialPredicate = (geoPath) => {
    if (!isAntimeridian) {
      const polygon = [
        [
          [minLng, minLat],
          [maxLng, minLat],
          [maxLng, maxLat],
          [minLng, maxLat],
          [minLng, minLat]
        ]
      ];
      return {
        [geoPath]: {
          $geoWithin: {
            $geometry: {
              type: 'Polygon',
              coordinates: polygon
            }
          }
        }
      };
    } else {
      // Crosses antimeridian: split into East [minLng, 180] and West [-180, maxLng]
      const polyEast = [
        [
          [minLng, minLat],
          [180, minLat],
          [180, maxLat],
          [minLng, maxLat],
          [minLng, minLat]
        ]
      ];
      const polyWest = [
        [
          [-180, minLat],
          [maxLng, minLat],
          [maxLng, maxLat],
          [-180, maxLat],
          [-180, minLat]
        ]
      ];
      return {
        $or: [
          { [geoPath]: { $geoWithin: { $geometry: { type: 'Polygon', coordinates: polyEast } } } },
          { [geoPath]: { $geoWithin: { $geometry: { type: 'Polygon', coordinates: polyWest } } } }
        ]
      };
    }
  };

  // 4. Model Configurations for Active Layers
  const LAYER_CONFIGS = {
    businesses: {
      model: Business,
      geoPath: 'location',
      predicate: { isActive: true, mapVisibility: true },
      projection: 'name category subcategory location address phone website hours photos logo coverImage rating reviewCount isVerified isPremium promotions'
    },
    groups: {
      model: Group,
      geoPath: 'location.coordinates',
      predicate: { isActive: true, showOnMap: true, mapVisibility: 'public' },
      projection: 'name description category location address mapSettings memberCount maxMembers'
    },
    channels: {
      model: VoiceChannel,
      geoPath: 'location.coordinates',
      predicate: { active: true, showOnMap: true, mapVisibility: 'public', roomType: { $ne: 'meeting' } },
      projection: 'name uniqueCode category location address mapSettings memberCount maxSpeakers active'
    }
  };

  // 5. Execute Queries in Parallel
  const layerResults = {};

  // Initialize deferred layers
  layersDeferred.forEach(layer => {
    layerResults[layer] = {
      status: 'deferred',
      returnedCount: 0,
      matchedCount: null,
      entities: []
    };
  });

  const queryPromises = layersActive.map(async (layer) => {
    const d_i = layerQuotas[layer] || 0;

    if (d_i === 0) {
      layerResults[layer] = {
        status: 'skipped_allocation',
        returnedCount: 0,
        matchedCount: null,
        entities: []
      };
      return;
    }

    const config = LAYER_CONFIGS[layer];
    if (!config || !config.model) {
      layerResults[layer] = {
        status: 'query_error',
        returnedCount: 0,
        matchedCount: null,
        entities: []
      };
      return;
    }

    const spatialPart = buildSpatialPredicate(config.geoPath);
    let fullQuery;
    if (spatialPart.$or) {
      fullQuery = {
        $and: [
          config.predicate,
          { $or: spatialPart.$or }
        ]
      };
    } else {
      fullQuery = Object.assign({}, config.predicate, spatialPart);
    }

    let items = [];
    let queryError = null;

    try {
      items = await config.model.find(fullQuery)
        .select(config.projection)
        .limit(d_i)
        .lean();
    } catch (err) {
      queryError = err;
      logger.error(`[P1.02] Error executing entities query on layer ${layer}:`, err.message);
    }

    if (queryError) {
      layerResults[layer] = {
        status: 'query_error',
        returnedCount: 0,
        matchedCount: null,
        entities: []
      };
      return;
    }

    const r_i = items.length;

    // Execute count query with 2000ms maxTimeMS
    let matchedCount = null;
    let countTimedOut = false;

    try {
      matchedCount = await config.model.countDocuments(fullQuery).maxTimeMS(2000);
    } catch (countErr) {
      countTimedOut = true;
      logger.warn(`[P1.02] Count query timed out or failed on layer ${layer}:`, countErr.message);
    }

    // Determine Status
    let status;
    if (r_i === 0) {
      status = 'empty';
      matchedCount = countTimedOut ? null : 0;
    } else if (countTimedOut) {
      status = 'count_timeout';
      matchedCount = null;
    } else if (r_i === d_i && matchedCount > d_i) {
      status = 'truncated';
    } else {
      status = 'success';
    }

    layerResults[layer] = {
      status,
      returnedCount: r_i,
      matchedCount,
      entities: items
    };
  });

  await Promise.all(queryPromises);

  // 6. Aggregate Top-Level Metadata
  let totalReturned = 0;
  let allMatchedCountValid = true;
  let totalMatched = 0;
  let isTruncated = false;
  let hasCountTimeoutOnFull = false;

  for (const layer of layersActive) {
    const res = layerResults[layer];
    if (!res) continue;
    totalReturned += res.returnedCount;

    if (res.status === 'truncated' || res.status === 'skipped_allocation') {
      isTruncated = true;
    }

    if (res.status === 'count_timeout' && res.returnedCount === layerQuotas[layer]) {
      hasCountTimeoutOnFull = true;
    }

    if (res.matchedCount === null || typeof res.matchedCount !== 'number') {
      allMatchedCountValid = false;
    } else {
      totalMatched += res.matchedCount;
    }
  }

  let finalIsTruncated = false;
  if (isTruncated) {
    finalIsTruncated = true;
  } else if (hasCountTimeoutOnFull) {
    finalIsTruncated = null;
  } else {
    finalIsTruncated = false;
  }

  const finalTotalMatched = allMatchedCountValid && layersActive.length > 0 ? totalMatched : (layersActive.length === 0 ? 0 : null);

  const orderedLayers = {};
  for (const layer of finalRequested) {
    if (layerResults[layer]) {
      orderedLayers[layer] = layerResults[layer];
    }
  }

  return {
    success: true,
    schemaVersion: 2,
    meta: {
      totalReturned,
      totalMatched: finalTotalMatched,
      isTruncated: finalIsTruncated,
      globalLimit: L,
      bbox: [minLng, minLat, maxLng, maxLat],
      layersRequested: finalRequested,
      layersActive,
      layersDeferred
    },
    layers: orderedLayers
  };
};
