const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const routingService = require('../services/routingService');
const logger = require('../utils/logger');

/**
 * @route   POST /api/routing/route
 * @desc    Calculate route between two points
 * @access  Private
 */
router.post('/route', authenticate, async (req, res) => {
  try {
    const { start, end, profile = 'foot-walking' } = req.body;

    if (!start || !end || !start.lat || !start.lng || !end.lat || !end.lng) {
      return res.status(400).json({
        success: false,
        message: 'Start and end coordinates are required'
      });
    }

    const route = await routingService.getRoute(start, end, profile);

    res.json({
      success: true,
      data: route
    });
  } catch (error) {
    logger.error('Route calculation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate route',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/routing/eta
 * @desc    Calculate ETA between two points
 * @access  Private
 */
router.post('/eta', authenticate, async (req, res) => {
  try {
    const { start, end, profile = 'foot-walking' } = req.body;

    if (!start || !end || !start.lat || !start.lng || !end.lat || !end.lng) {
      return res.status(400).json({
        success: false,
        message: 'Start and end coordinates are required'
      });
    }

    const eta = await routingService.calculateETA(start, end, profile);

    res.json({
      success: true,
      data: { eta, profile }
    });
  } catch (error) {
    logger.error('ETA calculation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate ETA',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/routing/matrix
 * @desc    Calculate distance matrix for multiple locations
 * @access  Private
 */
router.post('/matrix', authenticate, async (req, res) => {
  try {
    const { locations, profile = 'foot-walking' } = req.body;

    if (!locations || !Array.isArray(locations) || locations.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'At least 2 locations are required'
      });
    }

    const matrix = await routingService.getDistanceMatrix(locations, profile);

    if (!matrix) {
      return res.status(503).json({
        success: false,
        message: 'Routing service unavailable'
      });
    }

    res.json({
      success: true,
      data: matrix
    });
  } catch (error) {
    logger.error('Distance matrix error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate distance matrix',
      error: error.message
    });
  }
});

/**
 * @route   POST /api/routing/isochrones
 * @desc    Get reachable areas within time/distance
 * @access  Private
 */
router.post('/isochrones', authenticate, async (req, res) => {
  try {
    const { location, ranges = [300, 600, 900], profile = 'foot-walking', rangeType = 'time' } = req.body;

    if (!location || !location.lat || !location.lng) {
      return res.status(400).json({
        success: false,
        message: 'Location coordinates are required'
      });
    }

    const isochrones = await routingService.getIsochrones(location, ranges, profile, rangeType);

    if (!isochrones) {
      return res.status(503).json({
        success: false,
        message: 'Routing service unavailable'
      });
    }

    res.json({
      success: true,
      data: isochrones
    });
  } catch (error) {
    logger.error('Isochrones error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate isochrones',
      error: error.message
    });
  }
});

module.exports = router;
