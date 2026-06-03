/**
 * Location Routes
 * 
 * Defines API endpoints for location-based features
 * 
 * @module routes/location
 */

const express = require('express')
const router = express.Router()
const locationController = require('../controllers/locationController')
const { authenticate } = require('../middleware/auth')

// All routes require authentication
router.use(authenticate)

/**
 * @route   GET /api/location/current
 * @desc    Get user's current location
 * @access  Private
 */
router.get('/current', locationController.getCurrentLocation)

/**
 * @route   POST /api/location/update
 * @desc    Update user's current location
 * @access  Private
 */
router.post('/update', locationController.updateLocation)

/**
 * @route   GET /api/location/nearby-users
 * @desc    Get nearby users within radius
 * @access  Private
 */
router.get('/nearby-users', locationController.getNearbyUsers)

/**
 * @route   GET /api/location/map-data
 * @desc    Get map data (users, communities, events)
 * @access  Private
 */
router.get('/map-data', locationController.getMapData)

/**
 * @route   GET /api/location/nearby-communities
 * @desc    Get nearby communities
 * @access  Private
 */
router.get('/nearby-communities', locationController.getNearbyCommunities)

/**
 * @route   GET /api/location/nearby-events
 * @desc    Get nearby events
 * @access  Private
 */
router.get('/nearby-events', locationController.getNearbyEvents)

/**
 * @route   PUT /api/location/privacy
 * @desc    Update location privacy settings
 * @access  Private
 */
router.put('/privacy', locationController.updatePrivacySettings)

/**
 * @route   GET /api/location/history
 * @desc    Get location history
 * @access  Private
 */
router.get('/history', locationController.getLocationHistory)

/**
 * @route   DELETE /api/location/history
 * @desc    Clear location history
 * @access  Private
 */
router.delete('/history', locationController.clearLocationHistory)

/**
 * @route   GET /api/location/settings
 * @desc    Get current location settings
 * @access  Private
 */
router.get('/settings', locationController.getLocationSettings)

/**
 * @route   GET /api/location/status
 * @desc    Get location lock status
 * @access  Private
 */
router.get('/status', locationController.getLocationStatus)

/**
 * @route   GET /api/location/reverse
 * @desc    Reverse geocoding - Convert coordinates to address
 * @access  Private
 */
router.get('/reverse', locationController.reverseGeocode)

/**
 * @route   GET /api/location/search
 * @desc    Search for locations by name
 * @access  Private
 */
router.get('/search', locationController.searchLocations)

/**
 * @route   POST /api/location/lock
 * @desc    Lock user's location (prevent updates)
 * @access  Private
 */
router.post('/lock', locationController.lockLocation)

/**
 * @route   POST /api/location/unlock
 * @desc    Unlock user's location (allow updates)
 * @access  Private
 */
router.post('/unlock', locationController.unlockLocation)

module.exports = router
