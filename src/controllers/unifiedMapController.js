/**
 * Unified Map Controller
 * Handles requests for all map services
 */

const unifiedMapService = require('../services/unifiedMapService');
const logger = require('../utils/logger');

/**
 * Get all map data
 */
exports.getMapData = async (req, res, next) => {
  try {
    const {
      lat,
      lng,
      radius = 5000,
      services = 'all',
      category
    } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }
    
    const filters = {
      category,
      services: services === 'all' 
        ? ['dating', 'events', 'businesses', 'groups', 'voice']
        : services.split(',')
    };
    
    const data = await unifiedMapService.getAllMapServices(
      parseFloat(lat),
      parseFloat(lng),
      parseInt(radius),
      filters,
      req.user?.userId
    );
    
    // Calculate totals
    const totalResults = Object.values(data).reduce((sum, arr) => sum + arr.length, 0);
    
    res.json({
      success: true,
      data,
      meta: {
        center: { lat: parseFloat(lat), lng: parseFloat(lng) },
        radius: parseInt(radius),
        totalResults,
        resultsByService: {
          dating: data.dating?.length || 0,
          events: data.events?.length || 0,
          businesses: data.businesses?.length || 0,
          groups: data.groups?.length || 0,
          voice: data.voice?.length || 0
        },
        timestamp: new Date()
      }
    });
  } catch (error) {
    logger.error('Error in getMapData', { error: error.message });
    next(error);
  }
};

module.exports = exports;
