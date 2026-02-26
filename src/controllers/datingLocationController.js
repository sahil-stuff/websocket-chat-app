const datingLocationService = require('../services/datingLocationService');
const datingProfileService = require('../services/datingProfileService');
const logger = require('../utils/logger');

/**
 * Dating Location Controller
 * Handles HTTP requests for dating location operations
 */

// Update dating location
exports.updateLocation = async (req, res, next) => {
  try {
    const mainProfileId = req.user.id;
    const { latitude, longitude, accuracy, isApproximate } = req.body;
    
    // Validate coordinates
    if (!latitude || !longitude) {
      return res.status(400).json({
        success: false,
        error: 'Latitude and longitude are required',
        code: 'INVALID_COORDINATES'
      });
    }
    
    // Get dating profile ID from main profile
    const profile = await datingProfileService.getDatingProfile(mainProfileId);
    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Dating profile not found. Please create a dating profile first.',
        code: 'DATING_PROFILE_NOT_FOUND'
      });
    }
    
    // Update or create dating location
    const location = await datingLocationService.updateDatingLocation(
      profile._id,
      latitude,
      longitude,
      accuracy || 0
    );
    
    logger.info('Dating location updated', {
      mainProfileId,
      datingProfileId: profile._id,
      latitude,
      longitude
    });
    
    res.json({
      success: true,
      data: location,
      message: 'Location updated successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Get dating location
exports.getLocation = async (req, res, next) => {
  try {
    const mainProfileId = req.user.id;
    
    // Get dating profile ID from main profile
    const profile = await datingProfileService.getDatingProfile(mainProfileId);
    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Dating profile not found',
        code: 'DATING_PROFILE_NOT_FOUND'
      });
    }
    
    // Get dating location
    const location = await datingLocationService.getDatingLocation(profile._id);
    
    if (!location) {
      return res.status(404).json({
        success: false,
        error: 'Location not found',
        code: 'LOCATION_NOT_FOUND'
      });
    }
    
    res.json({
      success: true,
      data: location
    });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;
