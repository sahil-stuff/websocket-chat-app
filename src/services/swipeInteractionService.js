/**
 * Swipe Interaction Service
 * 
 * Handles like/pass actions, daily limits, and action history
 * Part of Dual-Profile Dating System architecture
 * 
 * @module services/swipeInteractionService
 */

const { DatingProfile, DiscoveryAction } = require('../models');
const { NotFoundError, ValidationError, BusinessLogicError } = require('../utils/errors');
const logger = require('../utils/logger');
const datingLocationService = require('./datingLocationService');
const matchEngineService = require('./matchEngineService');

class SwipeInteractionService {
  /**
   * Like a dating profile
   */
  async likeProfile(likerProfileId, likedProfileId, isSuperLike = false) {
    try {
      // Check if action already exists
      const existingAction = await DiscoveryAction.actionExists(
        likerProfileId,
        likedProfileId
      );
      if (existingAction) {
        throw new ValidationError('You have already actioned this profile');
      }

      // Check daily limit
      const canLike = await this.checkDailyLimit(likerProfileId, isSuperLike);
      if (!canLike) {
        throw new BusinessLogicError(
          isSuperLike ? 'Daily super like limit reached' : 'Daily like limit reached',
          isSuperLike ? 'DAILY_SUPER_LIKE_LIMIT_REACHED' : 'DAILY_LIMIT_REACHED'
        );
      }

      // Get both locations
      const [likerLocation, likedLocation] = await Promise.all([
        datingLocationService.getDatingLocation(likerProfileId),
        datingLocationService.getDatingLocation(likedProfileId)
      ]);

      // Calculate distance
      let distance = null;
      if (likerLocation && likedLocation) {
        distance = likerLocation.calculateDistance(likedLocation);
      }

      // Calculate compatibility
      const compatibilityScore = await matchEngineService.calculateCompatibility(
        likerProfileId,
        likedProfileId
      );

      // Create discovery action
      const action = await DiscoveryAction.create({
        actorProfile: likerProfileId,
        targetProfile: likedProfileId,
        action: isSuperLike ? 'super_like' : 'like',
        isSuperLike: isSuperLike,
        actorLocation: likerLocation ? {
          latitude: likerLocation.latitude,
          longitude: likerLocation.longitude
        } : undefined,
        targetLocation: likedLocation ? {
          latitude: likedLocation.latitude,
          longitude: likedLocation.longitude
        } : undefined,
        distance,
        compatibilityScore
      });

      // Increment like count
      const updatedProfile = await this.incrementLikeCount(likerProfileId, isSuperLike);

      // Check for mutual like
      const isMatch = await matchEngineService.checkForMatch(
        likerProfileId,
        likedProfileId
      );

      let match = null;
      if (isMatch) {
        // Create match (this will emit the match event)
        match = await matchEngineService.createMatch(
          likerProfileId,
          likedProfileId,
          compatibilityScore
        );
      } else {
        // Not a match yet - emit like received event to target profile
        if (global.io) {
          const datingHandlers = require('../websocket/datingHandlers');
          const likerProfile = await DatingProfile.findById(likerProfileId);
          if (likerProfile) {
            datingHandlers.emitLikeReceived(
              global.io,
              likedProfileId,
              likerProfile,
              isSuperLike
            );
          }
        }
      }

      logger.info('Profile liked', {
        likerProfileId,
        likedProfileId,
        isMatch
      });

      return {
        action,
        isMatch,
        match,
        superLikesRemaining: updatedProfile ? (updatedProfile.dailySuperLikeLimit - updatedProfile.superLikesUsedToday) : 0
      };
    } catch (error) {
      logger.error('Error liking profile', {
        error: error.message,
        likerProfileId,
        likedProfileId
      });
      throw error;
    }
  }

  /**
   * Pass on a dating profile
   */
  async passProfile(passerProfileId, passedProfileId) {
    try {
      // Check if action already exists
      const existingAction = await DiscoveryAction.actionExists(
        passerProfileId,
        passedProfileId
      );
      if (existingAction) {
        throw new ValidationError('You have already actioned this profile');
      }

      // Get both locations
      const [passerLocation, passedLocation] = await Promise.all([
        datingLocationService.getDatingLocation(passerProfileId),
        datingLocationService.getDatingLocation(passedProfileId)
      ]);

      // Calculate distance
      let distance = null;
      if (passerLocation && passedLocation) {
        distance = passerLocation.calculateDistance(passedLocation);
      }

      // Create discovery action
      const action = await DiscoveryAction.create({
        actorProfile: passerProfileId,
        targetProfile: passedProfileId,
        action: 'pass',
        actorLocation: passerLocation ? {
          latitude: passerLocation.latitude,
          longitude: passerLocation.longitude
        } : undefined,
        targetLocation: passedLocation ? {
          latitude: passedLocation.latitude,
          longitude: passedLocation.longitude
        } : undefined,
        distance
      });

      logger.info('Profile passed', {
        passerProfileId,
        passedProfileId
      });

      return action;
    } catch (error) {
      logger.error('Error passing profile', {
        error: error.message,
        passerProfileId,
        passedProfileId
      });
      throw error;
    }
  }

  /**
   * Super like a dating profile
   */
  async superLikeProfile(likerProfileId, likedProfileId) {
    try {
      // Check if action already exists
      const existingAction = await DiscoveryAction.actionExists(
        likerProfileId,
        likedProfileId
      );
      if (existingAction) {
        throw new ValidationError('You have already actioned this profile');
      }

      // Get both locations
      const [likerLocation, likedLocation] = await Promise.all([
        datingLocationService.getDatingLocation(likerProfileId),
        datingLocationService.getDatingLocation(likedProfileId)
      ]);

      // Calculate distance
      let distance = null;
      if (likerLocation && likedLocation) {
        distance = likerLocation.calculateDistance(likedLocation);
      }

      // Calculate compatibility
      const compatibilityScore = await matchEngineService.calculateCompatibility(
        likerProfileId,
        likedProfileId
      );

      // Create discovery action
      const action = await DiscoveryAction.create({
        actorProfile: likerProfileId,
        targetProfile: likedProfileId,
        action: 'super_like',
        actorLocation: likerLocation ? {
          latitude: likerLocation.latitude,
          longitude: likerLocation.longitude
        } : undefined,
        targetLocation: likedLocation ? {
          latitude: likedLocation.latitude,
          longitude: likedLocation.longitude
        } : undefined,
        distance,
        compatibilityScore
      });

      // Check for mutual like (super like counts as like)
      const isMatch = await matchEngineService.checkForMatch(
        likerProfileId,
        likedProfileId
      );

      let match = null;
      if (isMatch) {
        // Create match
        match = await matchEngineService.createMatch(
          likerProfileId,
          likedProfileId,
          compatibilityScore
        );
      }

      logger.info('Profile super liked', {
        likerProfileId,
        likedProfileId,
        isMatch
      });

      return {
        action,
        isMatch,
        match
      };
    } catch (error) {
      logger.error('Error super liking profile', {
        error: error.message,
        likerProfileId,
        likedProfileId
      });
      throw error;
    }
  }

  /**
   * Check if profile is within daily like limit
   */
  async checkDailyLimit(datingProfileId, isSuperLike = false) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      return isSuperLike ? await profile.canSuperLike() : await profile.canLike();
    } catch (error) {
      logger.error('Error checking daily limit', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Increment like count for profile
   */
  async incrementLikeCount(datingProfileId, isSuperLike = false) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      await profile.incrementLikes(isSuperLike);

      logger.info('Like count incremented', {
        datingProfileId,
        likesUsedToday: profile.likesUsedToday,
        superLikesUsedToday: profile.superLikesUsedToday
      });

      return profile;
    } catch (error) {
      logger.error('Error incrementing like count', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Reset daily likes for profile
   */
  async resetDailyLikes(datingProfileId) {
    try {
      const profile = await DatingProfile.findById(datingProfileId);
      if (!profile) {
        throw new NotFoundError('Dating profile not found');
      }

      profile.likesUsedToday = 0;
      profile.lastLikeReset = new Date();
      await profile.save();

      logger.info('Daily likes reset', { datingProfileId });

      return profile;
    } catch (error) {
      logger.error('Error resetting daily likes', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Get swipe history for a dating profile
   */
  async getSwipeHistory(datingProfileId, pagination = {}) {
    try {
      const { page = 1, limit = 50 } = pagination;
      const skip = (page - 1) * limit;

      const actions = await DiscoveryAction.find({
        actorProfile: datingProfileId
      })
        .populate('targetProfile', 'displayName age photos bio')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await DiscoveryAction.countDocuments({
        actorProfile: datingProfileId
      });

      logger.info('Swipe history retrieved', {
        datingProfileId,
        count: actions.length
      });

      return {
        actions,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error getting swipe history', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Get excluded profile IDs (already actioned)
   */
  async getExcludedProfileIds(datingProfileId) {
    try {
      const excludedIds = await DiscoveryAction.getExcludedProfileIds(datingProfileId);
      return excludedIds;
    } catch (error) {
      logger.error('Error getting excluded profile IDs', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }
}

module.exports = new SwipeInteractionService();
