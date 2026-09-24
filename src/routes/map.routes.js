/**
 * Map Routes
 * Universal map data endpoints for all services
 */

const express = require('express');
const router = express.Router();
const mapController = require('../controllers/mapController');
const { optionalAuth } = require('../middleware/auth');

/**
 * @route   GET /api/map/data
 * @desc    Get map data for requested layers
 * @access  Public / Optional Auth
 * @query   lat, lng, radius, layers, filters
 */
router.get('/data', optionalAuth, mapController.getMapData);

/**
 * @route   GET /api/map/route
 * @desc    Get route preview between two points (OSRM)
 * @access  Public / Optional Auth
 * @query   from=lat,lng&to=lat,lng&profile=driving|walking|cycling
 */
router.get('/route', optionalAuth, mapController.getRoutePreview);

module.exports = router;
