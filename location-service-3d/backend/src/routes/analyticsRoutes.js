const express = require('express');
const analyticsService = require('../services/analyticsService');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

/**
 * Get analytics summary
 */
router.get('/summary', optionalAuth, async (req, res, next) => {
  try {
    const summary = await analyticsService.getSummary();
    res.json({ success: true, data: summary });
  } catch (error) {
    next(error);
  }
});

/**
 * Get popular locations
 */
router.get('/popular', optionalAuth, async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const locations = await analyticsService.getPopularLocations(limit);
    res.json({ success: true, data: locations });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
