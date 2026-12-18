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
const locationCacheService = require('../services/locationCacheService')
const logger = require('../utils/logger')
const { Cache, CacheTTL } = require('../utils/cache')

/**
 * Get user's current location
 * @route GET /api/location/current
 */
exports.getCurrentLocation = async (req, res, next) => {
  try {
    const userId = req.user.id

    // Try cache first
    const location = await locationCacheService.getOrSet(userId, async () => {
      return await Location.findOne({ 
        user: userId, 
        type: 'static',
        isActive: true,
        isDeleted: false
      }).sort({ lastUpdate: -1 });
    });

    if (!location) {
      return res.json({
        success: true,
        location: null,
        message: 'No location data available'
      })
    }

    res.json({
      success: true,
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        lastUpdate: location.lastUpdate,
        discoveryEnabled: location.discoveryEnabled,
        visibility: location.visibility
      }
    })
  } catch (error) {
    logger.error('Error getting current location:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Update user's current location
 * @route POST /api/location/update
 */
exports.updateLocation = async (req, res, next) => {
  try {
    const userId = req.user.id
    let lat = req.body.coordinates?.latitude ?? req.body.latitude ?? req.body.lat
    let lng = req.body.coordinates?.longitude ?? req.body.longitude ?? req.body.lng
    const accuracy = req.body.accuracy ?? req.body.coordinates?.accuracy

    if (lat === undefined || lng === undefined) {
      return res.status(400).json({ 
        success: false, 
        message: 'Coordinates are required' 
      })
    }

    lat = parseFloat(lat)
    lng = parseFloat(lng)
    
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({
        success: false,
        message: 'Invalid coordinates. Latitude must be between -90 and 90, longitude between -180 and 180'
      })
    }

    // Validate accuracy if provided
    const validatedAccuracy = accuracy ? Math.max(0, parseFloat(accuracy)) : 0

    // Get existing location to check if update is needed
    const existingLocation = await Location.findOne({ 
      user: userId, 
      type: 'static',
      isActive: true,
      isDeleted: false
    }).sort({ lastUpdate: -1 })

    // Check if location is locked
    if (existingLocation && existingLocation.isLocked) {
      logger.debug('Location update blocked - location is locked', { userId })
      
      // Update lastSeenAt even if location is locked
      existingLocation.lastSeenAt = new Date()
      await existingLocation.save()
      
      // Update cache
      await locationCacheService.set(userId, existingLocation)
      
      return res.json({
        success: true,
        message: 'Location is locked. Unlock to update.',
        location: existingLocation,
        isLocked: true
      })
    }

    // Calculate distance from last location (if exists)
    let shouldUpdate = true
    let distanceMoved = 0

    if (existingLocation && existingLocation.latitude && existingLocation.longitude) {
      distanceMoved = calculateDistance(
        existingLocation.latitude,
        existingLocation.longitude,
        lat,
        lng
      ) * 1000 // Convert to meters

      // Only update if moved more than 10 meters OR accuracy improved significantly
      const MOVEMENT_THRESHOLD = 10 // meters (reduced for better precision)
      const ACCURACY_IMPROVEMENT_THRESHOLD = 50 // meters
      
      shouldUpdate = distanceMoved > MOVEMENT_THRESHOLD || 
                     (validatedAccuracy > 0 && existingLocation.accuracy > 0 && 
                      existingLocation.accuracy - validatedAccuracy > ACCURACY_IMPROVEMENT_THRESHOLD)

      if (!shouldUpdate) {
        logger.debug('Location update skipped - insufficient movement', { 
          userId, 
          distanceMoved: distanceMoved.toFixed(2),
          threshold: MOVEMENT_THRESHOLD
        })

        // Update lastSeenAt even if location didn't change
        existingLocation.lastSeenAt = new Date()
        await existingLocation.save()

        // Update cache with existing location
        await locationCacheService.set(userId, existingLocation)

        return res.json({
          success: true,
          message: 'Location unchanged',
          location: existingLocation,
          distanceMoved: distanceMoved.toFixed(2)
        })
      }
    }

    const existingUser = await User.findById(userId).select('locationPrivacy').lean()
    const savedPrivacy = existingUser?.locationPrivacy || {}

    // Create or update location with proper upsert
    let location = await Location.findOneAndUpdate(
      { 
        user: userId, 
        type: 'static',
        isActive: true,
        isDeleted: false
      },
      {
        $set: {
          coordinates: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          latitude: lat,
          longitude: lng,
          accuracy: validatedAccuracy,
          lastUpdate: new Date(),
          lastSeenAt: new Date(),
          isActive: true,
          isDeleted: false,
          ...(req.body.visibility ? {
            visibility: (() => {
              const map = {
                'everyone': 'everyone',
                'everyone': 'everyone',
                'public radar': 'everyone',
                'public': 'everyone',
                'all': 'everyone',
                'friends only': 'friends',
                'friends': 'friends',
                'nobody': 'nobody',
                'stealth mode': 'nobody',
                'ghost': 'nobody',
                'specific': 'specific'
              };
              const key = String(req.body.visibility).toLowerCase().trim();
              return map[key] || 'everyone';
            })()
          } : {})
        },
        $setOnInsert: {
          user: userId,
          type: 'static',
          visibility: savedPrivacy.visibility || 'friends',
          discoveryEnabled: typeof savedPrivacy.discoveryEnabled === 'boolean' ? savedPrivacy.discoveryEnabled : false,
          discoveryRadius: savedPrivacy.discoveryRadius || 10000,
          ghostMode: typeof savedPrivacy.ghostMode === 'boolean' ? savedPrivacy.ghostMode : false,
          showDistance: typeof savedPrivacy.showDistance === 'boolean' ? savedPrivacy.showDistance : true,
          trackHistory: typeof savedPrivacy.trackHistory === 'boolean' ? savedPrivacy.trackHistory : false
        }
      },
      { 
        upsert: true, 
        new: true, 
        runValidators: true,
        setDefaultsOnInsert: true
      }
    )

    // Reconcile against any concurrent updatePrivacySettings write during first-location insert
    const latestUser = await User.findById(userId).select('locationPrivacy').lean()
    const latestPrivacy = latestUser?.locationPrivacy
    if (latestPrivacy) {
      const reconcile = {}
      if (typeof latestPrivacy.ghostMode === 'boolean' && latestPrivacy.ghostMode !== Boolean(location.ghostMode)) {
        reconcile.ghostMode = latestPrivacy.ghostMode
      }
      if (!req.body.visibility && latestPrivacy.visibility && latestPrivacy.visibility !== location.visibility) {
        reconcile.visibility = latestPrivacy.visibility
      }
      if (typeof latestPrivacy.discoveryEnabled === 'boolean' && latestPrivacy.discoveryEnabled !== Boolean(location.discoveryEnabled)) {
        reconcile.discoveryEnabled = latestPrivacy.discoveryEnabled
      }
      if (typeof latestPrivacy.discoveryRadius === 'number' && latestPrivacy.discoveryRadius !== location.discoveryRadius) {
        reconcile.discoveryRadius = latestPrivacy.discoveryRadius
      }
      if (typeof latestPrivacy.showDistance === 'boolean' && latestPrivacy.showDistance !== (location.showDistance !== false)) {
        reconcile.showDistance = latestPrivacy.showDistance
      }
      if (typeof latestPrivacy.trackHistory === 'boolean' && latestPrivacy.trackHistory !== (location.trackHistory === true)) {
        reconcile.trackHistory = latestPrivacy.trackHistory
      }
      if (Object.keys(reconcile).length > 0) {
        location = await Location.findByIdAndUpdate(location._id, { $set: reconcile }, { new: true })
      }
    }

    // Save location to history if tracking is enabled
    if (location.trackHistory) {
      try {
        await Location.create({
          user: userId,
          coordinates: {
            type: 'Point',
            coordinates: [lng, lat]
          },
          latitude: lat,
          longitude: lng,
          accuracy: validatedAccuracy,
          type: 'history',
          trackHistory: true,
          isActive: true,
          isDeleted: false,
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000) // 90 days
        })
      } catch (historyError) {
        logger.warn('Failed to save location history', { 
          error: historyError.message, 
          userId 
        })
      }
    }

    logger.info('Location updated successfully', { 
      userId, 
      latitude: lat, 
      longitude: lng,
      distanceMoved: distanceMoved > 0 ? distanceMoved.toFixed(2) : 'N/A',
      accuracy: validatedAccuracy
    })

    // Update cache
    await locationCacheService.set(userId, location)

    res.json({
      success: true,
      message: 'Location updated successfully',
      location,
      distanceMoved: distanceMoved > 0 ? distanceMoved.toFixed(2) : undefined
    })
  } catch (error) {
    logger.error('Error updating location:', { error: error.message, stack: error.stack, userId: req.user?.id })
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
    .populate('user', 'username profilePicture isOnline lastActive locationPrivacy')
    .limit(50)

    // Calculate distances (deny-first against authoritative User.locationPrivacy)
    const users = nearbyLocations
      .filter(location => (
        location.user &&
        location.user.locationPrivacy?.ghostMode !== true &&
        location.user.locationPrivacy?.visibility !== 'nobody'
      ))
      .map(location => {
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
      discoveryRadius,
      fuzzyLocation,
      fuzzyRadius
    } = req.body

    const updateData = {}
    if (visibility) {
      const visMap = {
        'everyone': 'everyone',
        'public radar': 'everyone',
        'public': 'everyone',
        'all': 'everyone',
        'friends only': 'friends',
        'friends': 'friends',
        'nobody': 'nobody',
        'private': 'nobody',
        'stealth mode': 'nobody',
        'ghost': 'nobody',
        'specific': 'specific'
      };
      const key = String(visibility).toLowerCase().trim();
      updateData.visibility = visMap[key] || 'everyone';
    }
    if (typeof ghostMode === 'boolean') updateData.ghostMode = ghostMode
    if (typeof showDistance === 'boolean') updateData.showDistance = showDistance
    if (typeof trackHistory === 'boolean') updateData.trackHistory = trackHistory
    if (typeof discoveryEnabled === 'boolean') {
      updateData.discoveryEnabled = discoveryEnabled
      updateData.lastSeenAt = new Date() // Update last seen when enabling discovery
    }
    if (discoveryRadius) updateData.discoveryRadius = discoveryRadius
    if (typeof fuzzyLocation === 'boolean') updateData.fuzzyLocation = fuzzyLocation
    if (typeof fuzzyRadius === 'number' && Number.isFinite(fuzzyRadius)) {
      updateData.fuzzyRadius = Math.max(50, Math.min(10000, Math.round(fuzzyRadius)))
    }

    const userPrivacySet = {}
    if (updateData.visibility !== undefined) userPrivacySet['locationPrivacy.visibility'] = updateData.visibility
    if (updateData.ghostMode !== undefined) userPrivacySet['locationPrivacy.ghostMode'] = updateData.ghostMode
    if (updateData.showDistance !== undefined) userPrivacySet['locationPrivacy.showDistance'] = updateData.showDistance
    if (updateData.trackHistory !== undefined) userPrivacySet['locationPrivacy.trackHistory'] = updateData.trackHistory
    if (updateData.discoveryEnabled !== undefined) userPrivacySet['locationPrivacy.discoveryEnabled'] = updateData.discoveryEnabled
    if (updateData.discoveryRadius !== undefined) userPrivacySet['locationPrivacy.discoveryRadius'] = updateData.discoveryRadius
    if (updateData.fuzzyLocation !== undefined) userPrivacySet['locationPrivacy.fuzzyLocation'] = updateData.fuzzyLocation
    if (updateData.fuzzyRadius !== undefined) userPrivacySet['locationPrivacy.fuzzyRadius'] = updateData.fuzzyRadius

    // Persist User.locationPrivacy BEFORE updating Location so concurrent first-location
    // ingestion either sees the updated User doc or commits before Location.findOneAndUpdate runs.
    const updatedUser = Object.keys(userPrivacySet).length > 0
      ? await User.findByIdAndUpdate(
          userId,
          { $set: userPrivacySet },
          { new: true }
        ).select('locationPrivacy').lean()
      : await User.findById(userId).select('locationPrivacy').lean()

    const location = Object.keys(updateData).length > 0
      ? await Location.findOneAndUpdate(
          { user: userId, type: 'static', isActive: true, isDeleted: false },
          { $set: updateData },
          { new: true }
        )
      : await Location.findOne({ user: userId, type: 'static', isActive: true, isDeleted: false })

    const source = location || updatedUser?.locationPrivacy || {}

    res.json({
      success: true,
      message: 'Privacy settings updated successfully',
      settings: {
        visibility: source.visibility || 'friends',
        ghostMode: typeof source.ghostMode === 'boolean' ? source.ghostMode : false,
        showDistance: source.showDistance !== false,
        trackHistory: source.trackHistory === true,
        discoveryEnabled: source.discoveryEnabled === true,
        discoveryRadius: source.discoveryRadius || 10000,
        fuzzyLocation: source.fuzzyLocation === true,
        fuzzyRadius: typeof source.fuzzyRadius === 'number' ? source.fuzzyRadius : 500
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
      isDeleted: { $ne: true }
    })
    .sort({ createdAt: -1, lastUpdate: -1 })
    .limit(limit)
    .select('latitude longitude timestamp createdAt lastUpdate address placeName trackHistory')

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

    const [location, user] = await Promise.all([
      Location.findOne({
        user: userId,
        type: 'static'
      }),
      User.findById(userId).select('locationPrivacy').lean()
    ])

    const fallback = user?.locationPrivacy || {}
    const effectiveVisibility =
      (fallback.visibility === 'nobody' || location?.visibility === 'nobody')
        ? 'nobody'
        : (location?.visibility || fallback.visibility || 'friends')
    const settings = {
      shareLocation: !!location,
      visibility: effectiveVisibility,
      ghostMode: Boolean(location?.ghostMode) || Boolean(fallback.ghostMode),
      showDistance: location ? location.showDistance !== false : fallback.showDistance !== false,
      trackHistory: location ? location.trackHistory === true : fallback.trackHistory === true,
      discoveryEnabled: location ? Boolean(location.discoveryEnabled) : Boolean(fallback.discoveryEnabled),
      discoveryRadius: location?.discoveryRadius || fallback.discoveryRadius || 10000,
      fuzzyLocation: location ? location.fuzzyLocation === true : fallback.fuzzyLocation === true,
      fuzzyRadius: typeof location?.fuzzyRadius === 'number'
        ? location.fuzzyRadius
        : (typeof fallback.fuzzyRadius === 'number' ? fallback.fuzzyRadius : 500)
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


/**
 * Lock user's location (prevent updates)
 * @route POST /api/location/lock
 */
exports.lockLocation = async (req, res, next) => {
  try {
    const userId = req.user.id
    const { reason } = req.body

    const location = await Location.findOneAndUpdate(
      { user: userId, type: 'static', isActive: true, isDeleted: false },
      {
        $set: {
          isLocked: true,
          lockedAt: new Date(),
          lockedReason: reason || 'User locked location'
        }
      },
      { new: true }
    )

    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'No location found to lock'
      })
    }

    // Update cache
    await locationCacheService.set(userId, location)

    logger.info('Location locked', { userId, reason })

    res.json({
      success: true,
      message: 'Location locked successfully',
      location
    })
  } catch (error) {
    logger.error('Error locking location:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Unlock user's location (allow updates)
 * @route POST /api/location/unlock
 */
exports.unlockLocation = async (req, res, next) => {
  try {
    const userId = req.user.id

    const location = await Location.findOneAndUpdate(
      { user: userId, type: 'static', isActive: true, isDeleted: false },
      {
        $set: {
          isLocked: false,
          lockedAt: null,
          lockedReason: null
        }
      },
      { new: true }
    )

    if (!location) {
      return res.status(404).json({
        success: false,
        message: 'No location found to unlock'
      })
    }

    // Update cache
    await locationCacheService.set(userId, location)

    logger.info('Location unlocked', { userId })

    res.json({
      success: true,
      message: 'Location unlocked successfully',
      location
    })
  } catch (error) {
    logger.error('Error unlocking location:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}

/**
 * Get location lock status
 * @route GET /api/location/status
 */
exports.getLocationStatus = async (req, res, next) => {
  try {
    const userId = req.user.id

    const location = await Location.findOne({ 
      user: userId, 
      type: 'static',
      isActive: true,
      isDeleted: false
    }).sort({ lastUpdate: -1 })

    if (!location) {
      return res.json({
        success: true,
        isLocked: false,
        hasLocation: false
      })
    }

    res.json({
      success: true,
      isLocked: location.isLocked || false,
      hasLocation: true,
      lockedAt: location.lockedAt,
      lockedReason: location.lockedReason,
      lastUpdate: location.lastUpdate
    })
  } catch (error) {
    logger.error('Error getting location status:', { error: error.message, userId: req.user?.id })
    next(error)
  }
}
