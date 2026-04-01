/**
 * Input validation middleware
 */

/**
 * Validate coordinates
 */
const validateCoordinates = (req, res, next) => {
  const { lng, lat } = req.query.lng ? req.query : req.body.coordinates || {};

  if (lng !== undefined && (isNaN(lng) || lng < -180 || lng > 180)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid longitude. Must be between -180 and 180'
    });
  }

  if (lat !== undefined && (isNaN(lat) || lat < -90 || lat > 90)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid latitude. Must be between -90 and 90'
    });
  }

  next();
};

/**
 * Validate pagination
 */
const validatePagination = (req, res, next) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 50;

  if (page < 1) {
    return res.status(400).json({
      success: false,
      error: 'Page must be >= 1'
    });
  }

  if (limit < 1 || limit > 1000) {
    return res.status(400).json({
      success: false,
      error: 'Limit must be between 1 and 1000'
    });
  }

  req.pagination = { page, limit };
  next();
};

/**
 * Validate location data
 */
const validateLocation = (req, res, next) => {
  const { name, type, coordinates } = req.body;

  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: 'Name is required and must be a non-empty string'
    });
  }

  if (!type || typeof type !== 'string') {
    return res.status(400).json({
      success: false,
      error: 'Type is required'
    });
  }

  if (!coordinates || !Array.isArray(coordinates) || coordinates.length !== 2) {
    return res.status(400).json({
      success: false,
      error: 'Coordinates must be an array of [longitude, latitude]'
    });
  }

  next();
};

module.exports = {
  validateCoordinates,
  validatePagination,
  validateLocation
};
