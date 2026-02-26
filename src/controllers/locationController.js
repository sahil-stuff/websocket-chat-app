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
const Community = require('../models/Community')

/**
 * Update user's current location
 * @route POST /api/location/update
 */
exports.updateLocation = async (req, res) => {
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
    console.error('Error updating location:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update location',
      error: error.message 
    })
  }
}

/**
 * Get nearby users within a specified radius
 * @route GET /api/location/nearby-users?radius=10
 */
exports.getNearbyUsers = async (req, res) => {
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
      const distance = Location.schema.statics.calculateDistance(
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
    console.error('Error getting nearby users:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get nearby users',
      error: error.message 
    })
  }
}

/**
 * Get map data (users, communities, events)
 * @route GET /api/location/map-data
 */
exports.getMapData = async (req, res) => {
  try {
    const userId = req.user.id

    // Get current user's location
    const userLocation = await Location.findOne({ 
      user: userId, 
      type: 'static' 
    }).sort({ timestamp: -1 })

    if (!userLocation) {
      return res.json({
        success: true,
        users: [],
        communities: [],
        events: [],
        stories: []
      })
    }

    // Get current user's friends
    const currentUser = await User.findById(userId).select('friends')
    const friendIds = currentUser?.friends || []

    // Get nearby users (within 25km for map view)
    const nearbyLocations = await Location.find({
      user: { $ne: userId },
      type: 'static',
      ghostMode: { $ne: true },
      timestamp: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
      $or: [
        { visibility: 'everyone' },
        { visibility: 'friends', user: { $in: friendIds } }
      ],
      coordinates: {
        $near: {
          $geometry: userLocation.coordinates,
          $maxDistance: 25000 // 25km in meters
        }
      }
    })
    .populate('user', 'username profilePicture')
    .limit(100)

    const users = nearbyLocations.map(location => ({
      _id: location.user._id,
      username: location.user.username,
      profilePicture: location.user.profilePicture,
      location: {
        coordinates: {
          latitude: location.latitude,
          longitude: location.longitude
        }
      }
    }))

    res.json({
      success: true,
      users,
      communities: [], // TODO: Implement communities with locations
      events: [], // TODO: Implement events with locations
      stories: [] // TODO: Implement location-tagged stories
    })
  } catch (error) {
    console.error('Error getting map data:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get map data',
      error: error.message 
    })
  }
}

/**
 * Get nearby communities
 * @route GET /api/location/nearby-communities?radius=10
 */
exports.getNearbyCommunities = async (req, res) => {
  try {
    const userId = req.user.id
    const radius = parseFloat(req.query.radius) || 10

    // TODO: Implement when communities have location data
    res.json({
      success: true,
      communities: [],
      count: 0,
      message: 'Community location features coming soon'
    })
  } catch (error) {
    console.error('Error getting nearby communities:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get nearby communities',
      error: error.message 
    })
  }
}

/**
 * Get nearby events
 * @route GET /api/location/nearby-events?radius=10
 */
exports.getNearbyEvents = async (req, res) => {
  try {
    const userId = req.user.id
    const radius = parseFloat(req.query.radius) || 10

    // TODO: Implement when events feature is added
    res.json({
      success: true,
      events: [],
      count: 0,
      message: 'Events feature coming soon'
    })
  } catch (error) {
    console.error('Error getting nearby events:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get nearby events',
      error: error.message 
    })
  }
}

/**
 * Update location privacy settings
 * @route PUT /api/location/privacy
 */
exports.updatePrivacySettings = async (req, res) => {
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
    console.error('Error updating privacy settings:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update privacy settings',
      error: error.message 
    })
  }
}

/**
 * Get location history
 * @route GET /api/location/history
 */
exports.getLocationHistory = async (req, res) => {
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
    console.error('Error getting location history:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get location history',
      error: error.message 
    })
  }
}

/**
 * Clear location history
 * @route DELETE /api/location/history
 */
exports.clearLocationHistory = async (req, res) => {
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
    console.error('Error clearing location history:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to clear location history',
      error: error.message 
    })
  }
}

/**
 * Get current location settings
 * @route GET /api/location/settings
 */
exports.getLocationSettings = async (req, res) => {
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
    console.error('Error getting location settings:', error)
    res.status(500).json({ 
      success: false, 
      message: 'Failed to get location settings',
      error: error.message 
    })
  }
}

/**
 * Reverse geocoding - Convert coordinates to address
 * @route GET /api/location/reverse?lat=40.7128&lon=-74.0060
 */
exports.reverseGeocode = async (req, res) => {
  try {
    const { lat, lon } = req.query

    if (!lat || !lon) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      })
    }

    const axios = require('axios')

    // Call Nominatim API
    const response = await axios.get(
      'https://nominatim.openstreetmap.org/reverse',
      {
        params: {
          format: 'json',
          lat,
          lon,
          zoom: 18,
          addressdetails: 1
        },
        headers: {
          'User-Agent': 'StoryApp/1.0'
        }
      }
    )

    const data = {
      latitude: parseFloat(lat),
      longitude: parseFloat(lon),
      name: response.data.display_name || `${lat}, ${lon}`,
      address: response.data.address || {}
    }

    res.json({
      success: true,
      data
    })
  } catch (error) {
    console.error('Reverse geocoding error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to reverse geocode location'
    })
  }
}

/**
 * Location search - Search for locations by name
 * @route GET /api/location/search?q=New+York
 */
exports.searchLocations = async (req, res) => {
  try {
    const { q } = req.query

    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      })
    }

    const axios = require('axios')

    // Call Nominatim API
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
        }
      }
    )

    const data = response.data.map(item => ({
      latitude: parseFloat(item.lat),
      longitude: parseFloat(item.lon),
      name: item.display_name,
      address: item.address || {}
    }))

    res.json({
      success: true,
      data
    })
  } catch (error) {
    console.error('Location search error:', error)
    res.status(500).json({
      success: false,
      message: 'Failed to search locations'
    })
  }
}

// Helper function to calculate distance (already in Location model)
Location.schema.statics.calculateDistance = function(lat1, lon1, lat2, lon2) {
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
