/**
 * Location Controller
 * 
 * Handles location-based features including:
 * - Location updates and tracking
 * - Nearby user discovery
 * - Location privacy settings
 * - Map data retrieval
 * 
 * @module controllers/locationController
 */

const Location = require('../models/Location')
const User = require('../models/User')
const Event = require('../models/Event')
const Group = require('../models/Group')
const mapDataService = require('../services/mapDataService')
const logger = require('../utils/logger')
const { Cache, CacheTTL } = require('../utils/cache')

/**
 * Update user's current location
 * @route POST /api/location/update
 */
exports.updateLocation = async (req, res, next) => {
  try {
    const { coordinates, accuracy } = req.body
    const userId = req.user.id

    if (!coordinates || !coordinates.latitude || !coordinates.longitude) {
      return res.status(400).json({ 
        success: false, 
        message: 'Coordinates are required' 
      })
    }

    // Create or update location
    const location = await Location.findOneAndUpdate(
      { user: userId, type: 'static' },
      {
        user: userId,
        coordinates: {
          type: 'Point',
          coordinates: [coordinates.longitude, coordinates.latitude]
        },
        latitude: coordinates.latitude,
        longitude: coordinates.longitude,
        accuracy: accuracy || 0,
        timestamp: new Date(),
        type: 'static'
      },
      { upsert: true, new: true }
    )

    res.json({
      success: true,
      message: 'Location updated successfully',
      location
    })
  } catch (error) {
    logger.error('Error updating location:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Get nearby users within a specified radius
 * @route GET /api/location/nearby-users?radius=10
 */
exports.getNearbyUsers = async (req, res, next) => {
  try {
    const userId = req.user.id
    const radius = parseFloat(req.query.radius) || 10 // Default 10km

    // Get current user's location
    const userLocation = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 })

    if (!userLocation) {
      return res.json({
        success: true,
        users: [],
        message: 'No location data available. Please enable location sharing.'
      })
    }

    // Get current user's friends
    const currentUser = await User.findById(userId).select('friends')
    const friendIds = currentUser?.friends || []

    // Find nearby locations
    const nearbyLocations = await Location.find({
      user: { $ne: userId },
      type: 'static',
      ghostMode: { $ne: true },
      timestamp: { $gte: new Date(Date.now() - 60 * 60 * 1000) }, // Last hour
      $or: [
        { visibility: 'everyone' },
        { visibility: 'friends', user: { $in: friendIds } }
      ],
      coordinates: {
        $near: {
          $geometry: userLocation.coordinates,
          $maxDistance: radius * 1000 // Convert km to meters
        }
      }
    })
    .populate('user', 'username profilePicture isOnline lastActive')
    .limit(50)

    // Calculate distances
    const users = nearbyLocations.map(location => {
      const distance = calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        location.latitude,
        location.longitude
      )

      return {
        _id: location.user._id,
        username: location.user.username,
        profilePicture: location.user.profilePicture,
        isOnline: location.user.isOnline,
        lastActive: location.user.lastActive,
        distance,
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          coordinates: location.coordinates
        }
      }
    })

    res.json({
      success: true,
      users,
      count: users.length
    })
  } catch (error) {
    logger.error('Error getting nearby users:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Get map data (users, communities, events)
 * @route GET /api/location/map-data
 */
exports.getMapData = async (req, res, next) => {
  try {
    const userId = req.user.id
    const { radius = 25, layers = 'friends,event,business,dating' } = req.query

    // Get current user's location
    const userLocation = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 })

    if (!userLocation) {
      return res.json({
        success: true,
        users: [],
        events: [],
        businesses: [],
        dating: []
      })
    }

    const location = {
      latitude: userLocation.latitude,
      longitude: userLocation.longitude
    }
    const requestedLayers = layers.split(',')
    const searchRadius = parseFloat(radius)

    // Use unified mapDataService for all layers
    const mapData = await mapDataService.getMapData(
      userId,
      location,
      searchRadius,
      requestedLayers,
      {}
    )

    res.json({
      success: true,
      data: mapData
    })
  } catch (error) {
    logger.error('Error getting map data:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Get nearby communities
 * @route GET /api/location/nearby-communities?radius=10
 */
exports.getNearbyCommunities = async (req, res, next) => {
  try {
    const userId = req.user.id
    const radius = parseFloat(req.query.radius) || 10 // km

    // Get current user's location
    const userLocation = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 })

    if (!userLocation) {
      return res.json({
        success: true,
        communities: [],
        count: 0
      })
    }

    // Query groups with location data (public/discoverable)
    const groups = await Group.find({
      'location.coordinates': {
        $near: {
          $geometry: userLocation.coordinates,
          $maxDistance: radius * 1000
        }
      },
      privacy: { $in: ['public', 'open'] },
      isActive: { $ne: false }
    })
    .select('name description avatar memberCount location privacy category')
    .limit(50)
    .lean()

    const communities = groups.map(g => ({
      _id: g._id,
      name: g.name,
      description: g.description,
      avatar: g.avatar,
      memberCount: g.memberCount || 0,
      category: g.category,
      privacy: g.privacy,
      location: g.location,
      distance: calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        g.location?.coordinates?.[1],
        g.location?.coordinates?.[0]
      )
    }))

    res.json({
      success: true,
      communities,
      count: communities.length
    })
  } catch (error) {
    logger.error('Error getting nearby communities:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Get nearby events
 * @route GET /api/location/nearby-events?radius=10
 */
exports.getNearbyEvents = async (req, res, next) => {
  try {
    const userId = req.user.id
    const radius = parseFloat(req.query.radius) || 10 // km
    const { category } = req.query

    // Get current user's location
    const userLocation = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 })

    if (!userLocation) {
      return res.json({
        success: true,
        events: [],
        count: 0
      })
    }

    // Build query for nearby future events
    const query = {
      'location.coordinates': {
        $near: {
          $geometry: userLocation.coordinates,
          $maxDistance: radius * 1000
        }
      },
      isActive: true,
      isCancelled: false,
      startDate: { $gte: new Date() }
    }

    if (category) {
      query.category = category
    }

    const events = await Event.find(query)
      .populate('organizer', 'username profilePicture')
      .select('title description category location address venue startDate endDate capacity attendeeCount isFree ticketPrice coverImage organizer')
      .sort({ startDate: 1 })
      .limit(50)
      .lean()

    const enrichedEvents = events.map(event => ({
      ...event,
      distance: calculateDistance(
        userLocation.latitude,
        userLocation.longitude,
        event.location?.coordinates?.[1],
        event.location?.coordinates?.[0]
      ),
      hasCapacity: !event.capacity || event.attendeeCount < event.capacity
    }))

    res.json({
      success: true,
      events: enrichedEvents,
      count: enrichedEvents.length
    })
  } catch (error) {
    logger.error('Error getting nearby events:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Update location privacy settings
 * @route PUT /api/location/privacy
 */
exports.updatePrivacySettings = async (req, res, next) => {
  try {
    const userId = req.user.id
    const { 
      shareLocation, 
      visibility, 
      ghostMode, 
      showDistance, 
      trackHistory,
      discoveryEnabled,
      discoveryRadius
    } = req.body

    const updateData = {}
    if (visibility) updateData.visibility = visibility
    if (typeof ghostMode === 'boolean') updateData.ghostMode = ghostMode
    if (typeof showDistance === 'boolean') updateData.showDistance = showDistance
    if (typeof trackHistory === 'boolean') updateData.trackHistory = trackHistory
    if (typeof discoveryEnabled === 'boolean') {
      updateData.discoveryEnabled = discoveryEnabled
      updateData.lastSeenAt = new Date() // Update last seen when enabling discovery
    }
    if (discoveryRadius) updateData.discoveryRadius = discoveryRadius

    const location = await Location.findOneAndUpdate(
      { user: userId, type: 'static' },
      updateData,
      { new: true, upsert: true }
    )

    res.json({
      success: true,
      message: 'Privacy settings updated successfully',
      settings: {
        visibility: location.visibility,
        ghostMode: location.ghostMode,
        showDistance: location.showDistance,
        trackHistory: location.trackHistory,
        discoveryEnabled: location.discoveryEnabled,
        discoveryRadius: location.discoveryRadius
      }
    })
  } catch (error) {
    logger.error('Error updating privacy settings:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Get location history
 * @route GET /api/location/history
 */
exports.getLocationHistory = async (req, res, next) => {
  try {
    const userId = req.user.id
    const limit = parseInt(req.query.limit) || 50

    const history = await Location.find({
      user: userId,
      type: 'history',
      trackHistory: true
    })
    .sort({ timestamp: -1 })
    .limit(limit)
    .select('latitude longitude timestamp address placeName')

    res.json({
      success: true,
      history,
      count: history.length
    })
  } catch (error) {
    logger.error('Error getting location history:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Clear location history
 * @route DELETE /api/location/history
 */
exports.clearLocationHistory = async (req, res, next) => {
  try {
    const userId = req.user.id

    await Location.deleteMany({
      user: userId,
      type: 'history'
    })

    res.json({
      success: true,
      message: 'Location history cleared successfully'
    })
  } catch (error) {
    logger.error('Error clearing location history:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Get current location settings
 * @route GET /api/location/settings
 */
exports.getLocationSettings = async (req, res, next) => {
  try {
    const userId = req.user.id

    const location = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    })

    const settings = {
      shareLocation: !!location,
      visibility: location?.visibility || 'friends',
      ghostMode: location?.ghostMode || false,
      showDistance: location?.showDistance !== false,
      trackHistory: location?.trackHistory !== false,
      discoveryEnabled: location?.discoveryEnabled || false,
      discoveryRadius: location?.discoveryRadius || 10000
    }

    res.json({
      success: true,
      settings
    })
  } catch (error) {
    logger.error('Error getting location settings:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Reverse geocoding - Convert coordinates to address
 * @route GET /api/location/reverse?lat=40.7128&lon=-74.0060
 */
exports.reverseGeocode = async (req, res, next) => {
  try {
    const { lat, lon } = req.query

    if (!lat || !lon) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      })
    }

    // Round to 4 decimal places (~11m precision) for cache deduplication
    const roundedLat = parseFloat(lat).toFixed(4)
    const roundedLon = parseFloat(lon).toFixed(4)
    const cacheKey = `geo:reverse:${roundedLat}:${roundedLon}`

    const data = await Cache.getOrSet(cacheKey, async () => {
      const axios = require('axios')
      const response = await axios.get(
        'https://nominatim.openstreetmap.org/reverse',
        {
          params: {
            format: 'json',
            lat: roundedLat,
            lon: roundedLon,
            zoom: 18,
            addressdetails: 1
          },
          headers: {
            'User-Agent': 'StoryApp/1.0'
          },
          timeout: 5000
        }
      )

      return {
        latitude: parseFloat(lat),
        longitude: parseFloat(lon),
        name: response.data.display_name || `${lat}, ${lon}`,
        address: response.data.address || {}
      }
    }, CacheTTL.VERY_LONG)

    res.json({
      success: true,
      data
    })
  } catch (error) {
    logger.error('Reverse geocoding error:', { error: error.message })
    next(error)
  }
}

/**
 * Location search - Search for locations by name
 * @route GET /api/location/search?q=New+York
 */
exports.searchLocations = async (req, res, next) => {
  try {
    const { q } = req.query

    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      })
    }

    const cacheKey = `geo:search:${q.toLowerCase().trim()}`

    const data = await Cache.getOrSet(cacheKey, async () => {
      const axios = require('axios')
      const response = await axios.get(
        'https://nominatim.openstreetmap.org/search',
        {
          params: {
            format: 'json',
            q,
            limit: 10
          },
          headers: {
            'User-Agent': 'StoryApp/1.0'
          },
          timeout: 5000
        }
      )

      return response.data.map(item => ({
        latitude: parseFloat(item.lat),
        longitude: parseFloat(item.lon),
        name: item.display_name,
        address: item.address || {}
      }))
    }, CacheTTL.VERY_LONG)

    res.json({
      success: true,
      data
    })
  } catch (error) {
    logger.error('Location search error:', { error: error.message, query: req.query?.q })
    next(error)
  }
}

/**
 * Calculate distance between two coordinates (Haversine formula)
 * @param {Number} lat1
 * @param {Number} lon1
 * @param {Number} lat2
 * @param {Number} lon2
 * @returns {Number} Distance in kilometers
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371 // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
  return R * c
}
