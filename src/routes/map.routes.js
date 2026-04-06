/**
 * Map Routes
 * Universal map data endpoints for all services
 */

const express = require('express');
const router = express.Router();
const mapController = require('../controllers/mapController');
const { authenticate } = require('../middleware/auth');

/**
 * @route   GET /api/map/data
 * @desc    Get map data for requested layers
 * @access  Private
 * @query   lat, lng, radius, layers, filters
 */
router.get('/data', authenticate, mapController.getMapData);

/**
 * @route   GET /api/map/route
 * @desc    Get route preview between two points (OSRM)
 * @access  Private
 * @query   from=lat,lng&to=lat,lng&profile=driving|walking|cycling
 */
router.get('/route', authenticate, mapController.getRoutePreview);

module.exports = router;
