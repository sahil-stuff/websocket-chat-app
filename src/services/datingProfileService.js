/**
 * Dating Profile Service
 * 
 * Handles dating profile lifecycle, verification, and blocking
 * Part of Dual-Profile Dating System architecture
 * 
 * @module services/datingProfileService
 */

const { DatingProfile, DatingLocation } = require('../models');
const { NotFoundError, ValidationError, DuplicateError } = require('../utils/errors');
const logger = require('../utils/logger');

class DatingProfileService {
  /**
   * Create a new dating profile
   */
  async createDatingProfile(mainProfileId, profileData) {
    try {
      // Debug logging
      logger.info('Creating dating profile', { 
        mainProfileId, 
        mainProfileIdType: typeof mainProfileId,
        profileDataKeys: Object.keys(profileData)
      });
      
      // Check if dating profile already exists for this main profile
      const existing = await DatingProfile.findByMainProfile(mainProfileId);
      if (existing) {
        throw new DuplicateError('Dating profile already exists for this user');
      }

      // Validate required fields
      if (!profileData.displayName) {
        throw new ValidationError('Display name is required');
      }
      if (!profileData.age) {
        throw new ValidationError('Age is required');
      }
      if (!profileData.gender) {
        throw new ValidationError('Gender is required');
      }

      // Create dating profile
      const datingProfile = await DatingProfile.create({
        mainProfile: mainProfileId,
        displayName: profileData.displayName,
        bio: profileData.bio || '',
        photos: profileData.photos || [],
        age: profileData.age,
        gender: profileData.gender,
        interests: profileData.interests || [],
        activities: profileData.activities || [],
        profession: profileData.profession,
        preferences: {
          ageRange: profileData.preferences?.ageRange || { min: 18, max: 99 },
          genderPreference: profileData.preferences?.genderPreference || ['any'],
          searchRadius: profileData.preferences?.searchRadius || 10,
          relationshipGoals: profileData.preferences?.relationshipGoals || ['friendship'],
          dealBreakers: profileData.preferences?.dealBreakers || [],
          verifiedOnly: profileData.preferences?.verifiedOnly || false
        },
        privacy: {
          showAge: profileData.privacy?.showAge !== false,
          showDistance: profileData.privacy?.showDistance !== false,
          showLastActive: profileData.privacy?.showLastActive !== false,
          incognitoMode: profileData.privacy?.incognitoMode || false,
          pauseProfile: profileData.privacy?.pauseProfile || false
        }
      });

      // Create associated dating location if coordinates provided
      if (profileData.location) {
        await DatingLocation.create({
          datingProfile: datingProfile._id,
          latitude: profileData.location.latitude,
          longitude: profileData.location.longitude,
          accuracy: profileData.location.accuracy || 0,
          isApproximate: profileData.location.isApproximate || false,
          blurRadius: profileData.location.blurRadius || 1000
        });
      }

      logger.info('Dating profile created', { 
        datingProfileId: datingProfile._id, 
        mainProfileId 
      });

      return datingProfile;
    } catch (error) {
      logger.error('Error creating dating profile', { 
        error: error.message, 
        mainProfileId 
      });
      throw error;
    }
  }

  /**
   * Get dating profile by main profile ID
   */
  async getDatingProfile(mainProfileId) {
    try {
      const profile = await DatingProfile.findByMainProfile(mainProfileId);
      return profile;
    } catch (error) {
      logger.error('Error getting dating profile', { 
        error: error.message, 
        mainProfileId 
      });
      throw error;
    }
  }

  /**
   * Get dating profile by dating profile ID
   */
  async getDatingProfileById(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }
      return profile;
    } catch (error) {
      logger.error('Error getting dating profile by ID', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Update dating profile
   */
  async updateDatingProfile(datingProfileId, updates) {
    try {
      const profile = await this.getDatingProfileById(datingProfileId);

      // Update allowed fields
      const allowedFields = [
        'displayName', 'bio', 'photos', 'age', 'gender',
        'interests', 'activities', 'profession', 'preferences', 'privacy'
      ];

      Object.keys(updates).forEach(key => {
        if (allowedFields.includes(key)) {
          if (key === 'preferences' || key === 'privacy') {
            // Merge nested objects
            profile[key] = { ...profile[key], ...updates[key] };
          } else {
            profile[key] = updates[key];
          }
        }
      });

      await profile.save();

      logger.info('Dating profile updated', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error updating dating profile', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Delete dating profile (soft delete)
   */
  async deleteDatingProfile(datingProfileId, reason = null) {
    try {
      const profile = await this.getDatingProfileById(datingProfileId);

      // Soft delete profile
      await profile.softDelete(reason);

      // Delete associated dating location
      await DatingLocation.deleteOne({ datingProfile: datingProfileId });

      // Archive matches (set to unmatched)
      const { Match } = require('../models');
      await Match.updateMany(
        { datingProfiles: datingProfileId, status: 'active' },
        { 
          status: 'unmatched',
          unmatchedBy: datingProfileId,
          unmatchedAt: new Date()
        }
      );

      logger.info('Dating profile deleted', { datingProfileId, reason });

      return { success: true, message: 'Dating profile deleted successfully' };
    } catch (error) {
      logger.error('Error deleting dating profile', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Pause dating profile
   */
  async pauseDatingProfile(datingProfileId) {
    try {
      const profile = await this.getDatingProfileById(datingProfileId);
      await profile.pause();

      logger.info('Dating profile paused', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error pausing dating profile', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Resume dating profile
   */
  async resumeDatingProfile(datingProfileId) {
    try {
      const profile = await this.getDatingProfileById(datingProfileId);
      await profile.resume();

      logger.info('Dating profile resumed', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error resuming dating profile', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Import data from main profile (returns data for user review, doesn't auto-import)
   */
  async importFromMainProfile(mainProfileId, fields = []) {
    try {
      const { User } = require('../models');
      const mainProfile = await User.findById(mainProfileId).select(fields.join(' '));
      
      if (!mainProfile) {
        throw new NotFoundError('Main profile not found');
      }

      // Return data for user to review before importing
      const importData = {};
      fields.forEach(field => {
        if (mainProfile[field]) {
          importData[field] = mainProfile[field];
        }
      });

      return importData;
    } catch (error) {
      logger.error('Error importing from main profile', { 
        error: error.message, 
        mainProfileId 
      });
      throw error;
    }
  }

  /**
   * Verify dating profile
   */
  async verifyDatingProfile(datingProfileId) {
    try {
      const profile = await this.getDatingProfileById(datingProfileId);

      profile.isVerified = true;
      profile.verifiedAt = new Date();
      await profile.save();

      logger.info('Dating profile verified', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error verifying dating profile', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }

  /**
   * Block another dating profile
   */
  async blockProfile(blockerProfileId, blockedProfileId) {
    try {
      const blockerProfile = await this.getDatingProfileById(blockerProfileId);

      // Check if already blocked
      if (blockerProfile.hasBlocked(blockedProfileId)) {
        throw new ValidationError('Profile is already blocked');
      }

      await blockerProfile.blockProfile(blockedProfileId);

      // Unmatch if they have a match
      const { Match } = require('../models');
      const match = await Match.findBetweenProfiles(blockerProfileId, blockedProfileId);
      if (match && match.status === 'active') {
        match.status = 'blocked';
        match.unmatchedBy = blockerProfileId;
        match.unmatchedAt = new Date();
        await match.save();
      }

      logger.info('Profile blocked', { blockerProfileId, blockedProfileId });

      return blockerProfile;
    } catch (error) {
      logger.error('Error blocking profile', { 
        error: error.message, 
        blockerProfileId, 
        blockedProfileId 
      });
      throw error;
    }
  }

  /**
   * Unblock a dating profile
   */
  async unblockProfile(blockerProfileId, blockedProfileId) {
    try {
      const blockerProfile = await this.getDatingProfileById(blockerProfileId);

      // Check if actually blocked
      if (!blockerProfile.hasBlocked(blockedProfileId)) {
        throw new ValidationError('Profile is not blocked');
      }

      await blockerProfile.unblockProfile(blockedProfileId);

      logger.info('Profile unblocked', { blockerProfileId, blockedProfileId });

      return blockerProfile;
    } catch (error) {
      logger.error('Error unblocking profile', { 
        error: error.message, 
        blockerProfileId, 
        blockedProfileId 
      });
      throw error;
    }
  }

  /**
   * Get blocked profiles
   */
  async getBlockedProfiles(datingProfileId) {
    try {
      const profile = await this.getDatingProfileById(datingProfileId);
      
      // Populate blocked profiles with basic info
      await profile.populate('blockedProfiles', 'displayName age photos');

      return profile.blockedProfiles;
    } catch (error) {
      logger.error('Error getting blocked profiles', { 
        error: error.message, 
        datingProfileId 
      });
      throw error;
    }
  }
}

module.exports = new DatingProfileService();
