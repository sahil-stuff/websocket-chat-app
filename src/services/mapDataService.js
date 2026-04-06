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
    // Fetch data for each requested layer in parallel
    const promises = [];

    if (layers.includes('dating')) {
      promises.push(
        exports.getDatingProfiles(userId, location, radius, filters)
          .then(data => { mapData.dating = data; })
          .catch(err => {
            logger.error('Error fetching dating profiles:', err);
            mapData.dating = [];
          })
      );
    }

    if (layers.includes('business')) {
      promises.push(
        exports.getBusinesses(location, radius, filters)
          .then(data => { mapData.businesses = data; })
          .catch(err => {
            logger.error('Error fetching businesses:', err);
            mapData.businesses = [];
          })
      );
    }

    if (layers.includes('event')) {
      promises.push(
        exports.getEvents(location, radius, filters)
          .then(data => { mapData.events = data; })
          .catch(err => {
            logger.error('Error fetching events:', err);
            mapData.events = [];
          })
      );
    }

    if (layers.includes('user') || layers.includes('friends')) {
      promises.push(
        exports.getFriends(userId, location, radius, filters)
          .then(data => { mapData.users = data; })
          .catch(err => {
            logger.error('Error fetching friends:', err);
            mapData.users = [];
          })
      );
    }

    if (layers.includes('groups') || layers.includes('group')) {
      promises.push(
        exports.getGroups(userId, location, radius, filters)
          .then(data => { mapData.groups = data; })
          .catch(err => {
            logger.error('Error fetching groups:', err);
            mapData.groups = [];
          })
      );
    }

    if (layers.includes('crossedPath')) {
      promises.push(
        exports.getCrossedPaths(userId, location, radius)
          .then(data => { mapData.crossedPaths = data; })
          .catch(err => {
            logger.error('Error fetching crossed paths:', err);
            mapData.crossedPaths = [];
          })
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
      mainProfile: { $ne: userId }, // Use mainProfile instead of user
      isActive: true,
      'privacy.pauseProfile': false, // Use correct field path
      'location.coordinates': {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [location.longitude, location.latitude]
          },
          $maxDistance: radius * 1000 // Convert km to meters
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
      
      return {
        _id: profile._id,
        id: profile._id,
        latitude: profile.location.coordinates[1],
        longitude: profile.location.coordinates[0],
        displayName: profile.displayName,
        age: profile.age,
        gender: profile.gender,
        bio: profile.bio,
        interests: profile.interests || [],
        photos: profile.photos || [],
        primaryPhoto: primaryPhoto?.url || null,
        mainProfile: profile.mainProfile, // Include main profile data
        isOnline: profile.mainProfile?.isOnline || false,
        distance: calculateDistance(
          location.latitude,
          location.longitude,
          profile.location.coordinates[1],
          profile.location.coordinates[0]
        ),
        compatibilityScore: 0, // TODO: Calculate actual compatibility
        location: {
          type: 'Point',
          coordinates: profile.location.coordinates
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

    const query = {
      isActive: true,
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
    if (filters.businessCategories && filters.businessCategories.length > 0) {
      query.category = { $in: filters.businessCategories };
    }
    if (filters.minRating) {
      query.rating = { $gte: filters.minRating };
    }

    const businesses = await Business.find(query)
      .limit(100)
      .lean();

    return businesses.map(business => ({
      id: business._id,
      latitude: business.location.coordinates[1],
      longitude: business.location.coordinates[0],
      name: business.name,
      category: business.category,
      rating: business.rating || 0,
      address: business.address,
      phone: business.phone,
      distance: calculateDistance(
        location.latitude,
        location.longitude,
        business.location.coordinates[1],
        business.location.coordinates[0]
      )
    }));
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

    const query = {
      isActive: true,
      date: { $gte: new Date() }, // Only future events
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
    if (filters.eventCategories && filters.eventCategories.length > 0) {
      query.category = { $in: filters.eventCategories };
    }

    const events = await Event.find(query)
      .limit(100)
      .lean();

    return events.map(event => ({
      id: event._id,
      latitude: event.location.coordinates[1],
      longitude: event.location.coordinates[0],
      title: event.title,
      date: event.date,
      category: event.category,
      attendees: event.attendees?.length || 0,
      description: event.description,
      distance: calculateDistance(
        location.latitude,
        location.longitude,
        event.location.coordinates[1],
        event.location.coordinates[0]
      )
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
        .select('username displayName avatar isOnline location lastSeen')
        .limit(100)
        .lean(),
      // Also look up Location model entries (which have GeoJSON + 2dsphere index)
      Location.find({ user: { $in: friendIds } })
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
        username: friend.username,
        displayName: friend.displayName || friend.username,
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
    // For now, return empty array as Group model doesn't have location field
    // This would need to be added to the Group schema if we want groups on the map
    logger.info('Groups on map feature requires location field in Group model');
    return [];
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
