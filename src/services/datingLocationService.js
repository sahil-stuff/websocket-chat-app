/**
 * Dating Location Service
 * 
 * Handles dating location management, privacy, and proximity queries
 * Part of Dual-Profile Dating System architecture
 * 
 * @module services/datingLocationService
 */

const { DatingLocation, DatingProfile } = require('../models');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

class DatingLocationService {
  /**
   * Update dating location
   */
  async updateDatingLocation(datingProfileId, latitude, longitude, accuracy = null) {
    try {
      // Validate coordinates
      if (latitude < -90 || latitude > 90) {
        throw new ValidationError('Latitude must be between -90 and 90');
      }
      if (longitude < -180 || longitude > 180) {
        throw new ValidationError('Longitude must be between -180 and 180');
      }

      // Find or create dating location
      let location = await DatingLocation.findByDatingProfile(datingProfileId);

      if (location) {
        // Update existing location
        await location.updateLocation(latitude, longitude, accuracy);
      } else {
        // Create new location
        location = await DatingLocation.create({
          datingProfile: datingProfileId,
          latitude,
          longitude,
          accuracy: accuracy || 0,
          coordinates: {
            type: 'Point',
            coordinates: [longitude, latitude]
          }
        });
      }

      logger.info('Dating location updated', { datingProfileId });

      return location;
    } catch (error) {
      logger.error('Error updating dating location', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Get dating location
   */
  async getDatingLocation(datingProfileId) {
    try {
      const location = await DatingLocation.findByDatingProfile(datingProfileId);
      return location;
    } catch (error) {
      logger.error('Error getting dating location', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Calculate approximate location (apply privacy blur)
   */
  calculateApproximateLocation(location, blurRadius = null) {
    try {
      return location.applyBlur(blurRadius);
    } catch (error) {
      logger.error('Error calculating approximate location', { 
        error: error.message 
      });
      throw error;
    }
  }

  /**
   * Get nearby dating profiles
   */
  async getNearbyDatingProfiles(datingProfileId, radiusKm, filters = {}) {
    try {
      // Get user's location
      const userLocation = await this.getDatingLocation(datingProfileId);
      if (!userLocation) {
        throw new NotFoundError('Dating location not found');
      }

      // Convert radius from km to meters
      const radiusMeters = radiusKm * 1000;

      // Get excluded profile IDs (blocked profiles)
      const userProfile = await DatingProfile.findById(datingProfileId);
      const excludedIds = [datingProfileId, ...userProfile.blockedProfiles];

      // Find nearby locations
      const nearbyLocations = await DatingLocation.findNearby(
        userLocation.latitude,
        userLocation.longitude,
        radiusMeters,
        excludedIds
      );

      // Apply additional filters if provided
      let results = nearbyLocations;

      if (filters.maxDistance) {
        results = results.filter(loc => loc.distance <= filters.maxDistance);
      }

      logger.info('Nearby dating profiles found', { 
        datingProfileId, 
        count: results.length 
      });

      return results;
    } catch (error) {
      logger.error('Error getting nearby dating profiles', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Check if viewer can see target's location
   */
  async canProfileSeeLocation(viewerProfileId, targetProfileId) {
    try {
      // Check if viewer is blocked by target
      const targetProfile = await DatingProfile.findById(targetProfileId);
      if (!targetProfile) {
        return false;
      }

      if (targetProfile.hasBlocked(viewerProfileId)) {
        return false;
      }

      // Check target's privacy settings
      if (targetProfile.privacy.incognitoMode || targetProfile.privacy.pauseProfile) {
        return false;
      }

      return true;
    } catch (error) {
      logger.error('Error checking location visibility', { 
        error: error.message, 
        viewerProfileId, 
        targetProfileId 
      });
      return false;
    }
  }

  /**
   * Calculate distance between two dating profiles
   */
  async calculateDistance(profile1Id, profile2Id) {
    try {
      const [location1, location2] = await Promise.all([
        this.getDatingLocation(profile1Id),
        this.getDatingLocation(profile2Id)
      ]);

      if (!location1 || !location2) {
        throw new NotFoundError('One or both locations not found');
      }

      const distance = location1.calculateDistance(location2);
      return Math.round(distance); // Return distance in meters
    } catch (error) {
      logger.error('Error calculating distance', { 
        error: error.message, 
        profile1Id, 
        profile2Id 
      });
      throw error;
    }
  }
}

module.exports = new DatingLocationService();
