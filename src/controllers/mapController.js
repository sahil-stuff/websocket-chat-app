/**
 * Map Controller
 * Handles universal map data requests
 */

const mapDataService = require('../services/mapDataService');
const logger = require('../utils/logger');

/**
 * Get map data for all requested layers
 * @route GET /api/map/data
 * @access Private
 */
exports.getMapData = async (req, res, next) => {
  try {
    const {
      lat,
      lng,
      radius = 10,
      layers = '',
      minCompatibility,
      minAge,
      maxAge,
      businessCategories,
      minRating,
      eventCategories,
      onlineOnly,
      friendsOnly
    } = req.query;

    // Validate required params
    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const location = {
      latitude: parseFloat(lat),
      longitude: parseFloat(lng)
    };

    const requestedLayers = layers ? layers.split(',') : [];
    const searchRadius = parseFloat(radius);

    // Build filters object
    const filters = {
      minCompatibility: minCompatibility ? parseInt(minCompatibility) : undefined,
      minAge: minAge ? parseInt(minAge) : undefined,
      maxAge: maxAge ? parseInt(maxAge) : undefined,
      businessCategories: businessCategories ? businessCategories.split(',') : undefined,
      minRating: minRating ? parseFloat(minRating) : undefined,
      eventCategories: eventCategories ? eventCategories.split(',') : undefined,
      onlineOnly: onlineOnly === 'true',
      friendsOnly: friendsOnly === 'true'
    };

    const mapData = await mapDataService.getMapData(
      req.user.id,
      location,
      searchRadius,
      requestedLayers,
      filters
    );

    res.json({
      success: true,
      data: mapData
    });
  } catch (error) {
    logger.error('Error in getMapData:', error);
    next(error);
  }
};
