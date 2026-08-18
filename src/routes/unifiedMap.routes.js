/**
 * Unified Map Routes
 * Single endpoint for all map services
 */

const express = require('express');
const router = express.Router();
const unifiedMapController = require('../controllers/unifiedMapController');

module.exports = (app) => {
  const { optionalAuth } = require('../middleware');
  
  // Get all map services data
  router.get('/services', optionalAuth, unifiedMapController.getMapData);
  
  return router;
};
