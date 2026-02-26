/**
 * Dating Privacy Service
 * 
 * Manages privacy settings and visibility controls for dating profiles
 * Part of Dual-Profile Dating System architecture
 * 
 * @module services/datingPrivacyService
 */

const { DatingProfile } = require('../models');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

class DatingPrivacyService {
  /**
   * Update privacy settings for a dating profile
   */
  async updatePrivacySettings(datingProfileId, settings) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      // Validate settings object
      const allowedSettings = [
        'showAge',
        'showDistance',
        'showLastActive',
        'incognitoMode',
        'pauseProfile'
      ];

      const invalidSettings = Object.keys(settings).filter(
        key => !allowedSettings.includes(key)
      );

      if (invalidSettings.length > 0) {
        throw new ValidationError(
          `Invalid privacy settings: ${invalidSettings.join(', ')}`
        );
      }

      // Update privacy settings
      profile.privacy = {
        ...profile.privacy,
        ...settings
      };

      await profile.save();

      logger.info('Privacy settings updated', {
        datingProfileId,
        settings
      });

      return profile;
    } catch (error) {
      logger.error('Error updating privacy settings', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Get privacy settings for a dating profile
   */
  async getPrivacySettings(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      return profile.privacy;
    } catch (error) {
      logger.error('Error getting privacy settings', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Enable incognito mode
   */
  async enableIncognitoMode(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      profile.privacy.incognitoMode = true;
      await profile.save();

      logger.info('Incognito mode enabled', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error enabling incognito mode', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Disable incognito mode
   */
  async disableIncognitoMode(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      profile.privacy.incognitoMode = false;
      await profile.save();

      logger.info('Incognito mode disabled', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error disabling incognito mode', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Check if profile can be discovered
   */
  async canProfileBeDiscovered(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        return false;
      }

      return profile.canBeDiscovered();
    } catch (error) {
      logger.error('Error checking if profile can be discovered', {
        error: error.message,
        datingProfileId
      });
      return false;
    }
  }

  /**
   * Hide profile from discovery
   */
  async hideFromDiscovery(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      profile.privacy.pauseProfile = true;
      await profile.save();

      logger.info('Profile hidden from discovery', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error hiding profile from discovery', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Show profile in discovery
   */
  async showInDiscovery(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      profile.privacy.pauseProfile = false;
      await profile.save();

      logger.info('Profile shown in discovery', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error showing profile in discovery', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Apply privacy filters to profile data for viewing by another user
   */
  applyPrivacyFilters(profile, viewerProfileId = null) {
    try {
      const profileData = profile.toObject ? profile.toObject() : profile;

      // Don't filter if viewing own profile
      if (viewerProfileId && profileData._id.equals(viewerProfileId)) {
        return profileData;
      }

      // Apply privacy settings
      if (!profileData.privacy.showAge) {
        delete profileData.age;
      }

      if (!profileData.privacy.showLastActive) {
        delete profileData.lastActiveAt;
      }

      // Remove sensitive fields
      delete profileData.mainProfile;
      delete profileData.blockedProfiles;
      delete profileData.dailyLikeLimit;
      delete profileData.likesUsedToday;
      delete profileData.lastLikeReset;
      delete profileData.deactivatedAt;
      delete profileData.deactivationReason;

      return profileData;
    } catch (error) {
      logger.error('Error applying privacy filters', {
        error: error.message
      });
      throw error;
    }
  }

  /**
   * Check if viewer can see target profile's location
   */
  async canViewLocation(viewerProfileId, targetProfileId) {
    try {
      const targetProfile = await DatingProfile.findById(targetProfileId);
      if (!targetProfile) {
        return false;
      }

      // Check if viewer is blocked
      if (targetProfile.hasBlocked(viewerProfileId)) {
        return false;
      }

      // Check privacy settings
      if (!targetProfile.privacy.showDistance) {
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
}

module.exports = new DatingPrivacyService();
