/**
 * Unified Map Service
 * Fetches all map services data in one unified call
 */

const Group = require('../models/Group');
const VoiceChannel = require('../models/VoiceChannel');
const Event = require('../models/Event');
const Business = require('../models/Business');
const logger = require('../utils/logger');

/**
 * Get all map services data
 */
exports.getAllMapServices = async (lat, lng, radius, filters = {}, userId) => {
  try {
    const services = filters.services || ['dating', 'events', 'businesses', 'groups', 'voice', 'meetings', 'stories'];
    
    const results = {};
    
    // Fetch services in parallel
    const promises = [];
    
    if (services.includes('events')) {
      promises.push(
        fetchEvents(lat, lng, radius, filters)
          .then(data => { results.events = data; })
          .catch(err => { 
            logger.error('Error fetching events', { error: err.message });
            results.events = [];
          })
      );
    }
    
    if (services.includes('businesses')) {
      promises.push(
        fetchBusinesses(lat, lng, radius, filters)
          .then(data => { results.businesses = data; })
          .catch(err => {
            logger.error('Error fetching businesses', { error: err.message });
            results.businesses = [];
          })
      );
    }
    
    if (services.includes('groups')) {
      promises.push(
        fetchGroups(lat, lng, radius, userId)
          .then(data => { results.groups = data; })
          .catch(err => {
            logger.error('Error fetching groups', { error: err.message });
            results.groups = [];
          })
      );
    }
    
    if (services.includes('voice')) {
      promises.push(
        fetchVoiceChannels(lat, lng, radius, userId)
          .then(data => { results.voice = data; })
          .catch(err => {
            logger.error('Error fetching voice channels', { error: err.message });
            results.voice = [];
          })
      );
    }
    
    if (services.includes('dating')) {
      promises.push(
        fetchDatingProfiles(lat, lng, radius, userId)
          .then(data => { results.dating = data; })
          .catch(err => {
            logger.error('Error fetching dating profiles', { error: err.message });
            results.dating = [];
          })
      );
    }
    
    if (services.includes('meetings')) {
      promises.push(
        fetchMeetings(lat, lng, radius, userId)
          .then(data => { results.meetings = data; })
          .catch(err => {
            logger.error('Error fetching meetings', { error: err.message });
            results.meetings = [];
          })
      );
    }
    
    if (services.includes('stories')) {
      promises.push(
        fetchStories(lat, lng, radius, userId)
          .then(data => { results.stories = data; })
          .catch(err => {
            logger.error('Error fetching stories', { error: err.message });
            results.stories = [];
          })
      );
    }
    
    await Promise.all(promises);
    
    return results;
  } catch (error) {
    logger.error('Error in getAllMapServices', { error: error.message });
    throw error;
  }
};

/**
 * Fetch groups near location
 */
async function fetchGroups(lat, lng, radius, userId) {
  const groups = await Group.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    showOnMap: true,
    isActive: true
  })
  .limit(50)
  .select('name description category location address mapSettings memberCount maxMembers owner')
  .lean();
  
  // Filter by visibility
  return groups.filter(group => {
    if (group.mapVisibility === 'public') return true;
    if (group.mapVisibility === 'hidden') return false;
    // For members_only, would need to check membership - skip for now
    return group.mapVisibility === 'public';
  }).map(group => ({
    ...group,
    serviceType: 'group',
    icon: group.mapSettings?.icon || '👥',
    color: group.mapSettings?.color || '#9B59B6'
  }));
}

/**
 * Fetch voice channels near location
 */
async function fetchVoiceChannels(lat, lng, radius, userId) {
  const channels = await VoiceChannel.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    showOnMap: true,
    active: true,
    roomType: { $ne: 'meeting' },
    $or: [
      { mapVisibility: 'public' },
      { mapVisibility: 'private', creator: userId }
    ]
  })
  .limit(50)
  .select('name description category location address mapSettings memberCount maxParticipants creator')
  .lean();
  
  return channels.map(channel => ({
    ...channel,
    serviceType: 'voice',
    icon: channel.mapSettings?.icon || '🎙️',
    color: channel.mapSettings?.color || '#6C5CE7'
  }));
}

/**
 * Fetch events near location
 */
async function fetchEvents(lat, lng, radius, filters) {
  const query = {
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    isActive: true,
    isCancelled: { $ne: true },
    endDate: { $gte: new Date() }
  };

  if (filters.category) {
    query.category = filters.category;
  }

  const events = await Event.find(query)
    .limit(50)
    .select('title description category location address venue startDate endDate capacity attendeeCount organizer')
    .lean();

  return events.map(event => ({
    ...event,
    startTime: event.startDate,
    endTime: event.endDate,
    serviceType: 'event',
    icon: '🎉',
    color: '#FF6B35'
  }));
}

/**
 * Fetch businesses near location
 */
async function fetchBusinesses(lat, lng, radius, filters) {
  const query = {
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    isActive: true
  };
  
  if (filters.category) {
    query.category = filters.category;
  }
  
  const businesses = await Business.find(query)
    .limit(50)
    .select('name description category location address rating reviewCount photos logo')
    .lean();
  
  return businesses.map(business => ({
    ...business,
    serviceType: 'business',
    icon: '🏪',
    color: '#4A90E2'
  }));
}

/**
 * Fetch dating profiles near location
 */
async function fetchDatingProfiles(lat, lng, radius, userId) {
  try {
    const datingService = require('./datingLocationService');
    if (datingService && datingService.getNearbyDatingProfiles) {
      return await datingService.getNearbyDatingProfiles(userId, radius / 1000);
    }
  } catch (error) {
    logger.warn('Dating service not available', { error: error.message });
  }
  
  return [];
}

/**
 * Fetch meetings near location
 */
async function fetchMeetings(lat, lng, radius, userId) {
  const channels = await VoiceChannel.find({
    'location.coordinates': {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    showOnMap: true,
    active: true,
    roomType: 'meeting',
    $or: [
      { mapVisibility: 'public' },
      { mapVisibility: 'private', creator: userId }
    ]
  })
  .limit(50)
  .select('name description category location address mapSettings memberCount maxParticipants creator')
  .lean();
  
  return channels.map(channel => ({
    ...channel,
    serviceType: 'meeting',
    icon: channel.mapSettings?.icon || '📅',
    color: channel.mapSettings?.color || '#00B894'
  }));
}

/**
 * Fetch stories near location
 */
async function fetchStories(lat, lng, radius, userId) {
  try {
    const storyService = require('./storyService');
    if (storyService && storyService.getNearbyStories) {
      return await storyService.getNearbyStories(lat, lng, radius, userId);
    }
  } catch (error) {
    logger.warn('Story service not available', { error: error.message });
  }
  
  return [];
}

module.exports = exports;
