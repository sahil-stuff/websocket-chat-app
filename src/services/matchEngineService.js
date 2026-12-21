/**
 * Match Engine Service
 * 
 * Generates discovery feeds, calculates compatibility, and manages matches
 * Part of Dual-Profile Dating System architecture
 * 
 * @module services/matchEngineService
 */

const { DatingProfile, Match, DiscoveryAction } = require('../models');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');
const datingLocationService = require('./datingLocationService');

class MatchEngineService {
  /**
   * Generate discovery feed for a dating profile
   */
  async generateDiscoveryFeed(datingProfileId, pagination = {}, filterOverrides = {}) {
    try {
      const parsedPage = Number(pagination.page);
      const parsedLimit = Number(pagination.limit);
      const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? Math.floor(parsedPage) : 1;
      const limit = Number.isFinite(parsedLimit) && parsedLimit >= 1 ? Math.floor(parsedLimit) : 20;
      const skip = (page - 1) * limit;

      // Get and validate dating profile
      const userProfile = await DatingProfile.findById(datingProfileId);
      if (!userProfile) {
        throw new NotFoundError('Dating profile not found');
      }

      if (!userProfile.isActive) {
        throw new ValidationError('Dating profile is not active');
      }

      // Resolve effective pre-pagination filter values (query overrides > profile preferences)
      const parsedMaxDistance =
        filterOverrides.maxDistance !== undefined && filterOverrides.maxDistance !== null && filterOverrides.maxDistance !== ''
          ? Number(filterOverrides.maxDistance)
          : NaN;
      const effectiveSearchRadius =
        Number.isFinite(parsedMaxDistance) && parsedMaxDistance > 0
          ? parsedMaxDistance
          : userProfile.preferences.searchRadius;

      const parsedAgeMin =
        filterOverrides.ageMin !== undefined && filterOverrides.ageMin !== null && filterOverrides.ageMin !== ''
          ? Number(filterOverrides.ageMin)
          : NaN;
      const parsedAgeMax =
        filterOverrides.ageMax !== undefined && filterOverrides.ageMax !== null && filterOverrides.ageMax !== ''
          ? Number(filterOverrides.ageMax)
          : NaN;

      let effectiveAgeMin =
        Number.isFinite(parsedAgeMin) && parsedAgeMin > 0
          ? parsedAgeMin
          : (userProfile.preferences?.ageRange?.min ?? 18);
      let effectiveAgeMax =
        Number.isFinite(parsedAgeMax) && parsedAgeMax > 0
          ? parsedAgeMax
          : (userProfile.preferences?.ageRange?.max ?? 100);

      if (effectiveAgeMin > effectiveAgeMax) {
        [effectiveAgeMin, effectiveAgeMax] = [effectiveAgeMax, effectiveAgeMin];
      }

      const effectiveVerifiedOnly =
        filterOverrides.verifiedOnly === true ? true : Boolean(userProfile.preferences?.verifiedOnly);

      // Get nearby profiles
      const nearbyLocations = await datingLocationService.getNearbyDatingProfiles(
        datingProfileId,
        effectiveSearchRadius
      );

      // Get excluded profile IDs (already actioned)
      const excludedIds = await DiscoveryAction.getExcludedProfileIds(datingProfileId);

      // Get blocked profile IDs (both directions)
      const blockedByUser = userProfile.blockedProfiles;
      const profilesBlockingUser = await DatingProfile.find({
        blockedProfiles: datingProfileId
      }).select('_id');
      const blockingUserIds = profilesBlockingUser.map(p => p._id);

      // Combine all exclusions
      const allExcludedIds = [
        datingProfileId, // Exclude self
        ...excludedIds,
        ...blockedByUser,
        ...blockingUserIds
      ];

      // Get nearby profile IDs
      const nearbyProfileIds = nearbyLocations
        .map(loc => loc.datingProfile)
        .filter(id => !allExcludedIds.some(excludedId => excludedId.equals(id)));

      // Load profiles with preference filtering
      const candidateProfiles = await DatingProfile.find({
        _id: { $in: nearbyProfileIds },
        isActive: true,
        'privacy.pauseProfile': false,
        'privacy.incognitoMode': false,
        age: {
          $gte: effectiveAgeMin,
          $lte: effectiveAgeMax
        }
      });

      // Apply gender preference filter
      let filteredProfiles = candidateProfiles;
      if (userProfile.preferences.genderPreference && 
          !userProfile.preferences.genderPreference.includes('any')) {
        filteredProfiles = candidateProfiles.filter(profile =>
          userProfile.preferences.genderPreference.includes(profile.gender)
        );
      }

      // Apply verified-only filter before compatibility scoring & pagination
      if (effectiveVerifiedOnly) {
        filteredProfiles = filteredProfiles.filter(profile => profile.isVerified);
      }

      // Calculate compatibility for each profile
      const profilesWithScores = await Promise.all(
        filteredProfiles.map(async (profile) => {
          const compatibilityScore = await this.calculateCompatibility(
            datingProfileId,
            profile._id
          );

          // Get distance from nearby locations
          const locationData = nearbyLocations.find(loc =>
            loc.datingProfile.equals(profile._id)
          );

          // Apply privacy settings
          const profileData = profile.toObject();
          
          if (!profile.privacy.showAge) {
            delete profileData.age;
          }
          
          if (!profile.privacy.showLastActive) {
            delete profileData.lastActiveAt;
          }

          return {
            ...profileData,
            compatibilityScore,
            distance: profile.privacy.showDistance ? locationData?.distance : undefined
          };
        })
      );

      // Sort by compatibility score descending
      profilesWithScores.sort((a, b) => b.compatibilityScore - a.compatibilityScore);

      // Paginate results
      const paginatedProfiles = profilesWithScores.slice(skip, skip + limit);

      logger.info('Discovery feed generated', {
        datingProfileId,
        totalCandidates: profilesWithScores.length,
        returned: paginatedProfiles.length
      });

      return {
        profiles: paginatedProfiles,
        pagination: {
          page,
          limit,
          total: profilesWithScores.length,
          pages: Math.ceil(profilesWithScores.length / limit)
        }
      };
    } catch (error) {
      logger.error('Error generating discovery feed', {
        error: error.message,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Calculate compatibility score between two dating profiles
   * Returns integer score 0-100
   */
  async calculateCompatibility(profile1Id, profile2Id) {
    try {
      const [profile1, profile2] = await Promise.all([
        DatingProfile.findById(profile1Id),
        DatingProfile.findById(profile2Id)
      ]);

      if (!profile1 || !profile2) {
        throw new NotFoundError('One or both dating profiles not found');
      }

      let score = 0;

      // Shared interests (30% weight)
      if (profile1.interests && profile1.interests.length > 0) {
        const sharedInterests = profile1.interests.filter(interest =>
          profile2.interests.includes(interest)
        );
        const interestsScore = (sharedInterests.length / profile1.interests.length) * 30;
        score += interestsScore;
      }

      // Shared activities (20% weight)
      if (profile1.activities && profile1.activities.length > 0) {
        const sharedActivities = profile1.activities.filter(activity =>
          profile2.activities.includes(activity)
        );
        const activitiesScore = (sharedActivities.length / profile1.activities.length) * 20;
        score += activitiesScore;
      }

      // Age compatibility (15% weight)
      if (profile2.age >= profile1.preferences.ageRange.min &&
          profile2.age <= profile1.preferences.ageRange.max) {
        score += 15;
      }

      // Profession synergy (15% weight)
      // For now, simple match - can be enhanced with profession compatibility matrix
      if (profile1.profession && profile2.profession) {
        if (profile1.profession === profile2.profession) {
          score += 15;
        }
      }

      // Relationship goals alignment (20% weight)
      if (profile1.preferences.relationshipGoals && 
          profile1.preferences.relationshipGoals.length > 0) {
        const sharedGoals = profile1.preferences.relationshipGoals.filter(goal =>
          profile2.preferences.relationshipGoals.includes(goal)
        );
        const goalsScore = (sharedGoals.length / profile1.preferences.relationshipGoals.length) * 20;
        score += goalsScore;
      }

      // Return rounded integer score, capped at 100
      return Math.min(Math.round(score), 100);
    } catch (error) {
      logger.error('Error calculating compatibility', {
        error: error.message,
        profile1Id,
        profile2Id
      });
      throw error;
    }
  }

  /**
   * Check if mutual like exists between two profiles
   */
  async checkForMatch(likerProfileId, likedProfileId) {
    try {
      const mutualLike = await DiscoveryAction.checkMutualLike(
        likerProfileId,
        likedProfileId
      );
      return mutualLike;
    } catch (error) {
      logger.error('Error checking for match', {
        error: error.message,
        likerProfileId,
        likedProfileId
      });
      throw error;
    }
  }

  /**
   * Create a match between two dating profiles
   */
  async createMatch(profile1Id, profile2Id, compatibilityScore) {
    try {
      // Check if match already exists
      const existingMatch = await Match.findBetweenProfiles(profile1Id, profile2Id);
      if (existingMatch) {
        return existingMatch;
      }

      // Load both profiles
      const [profile1, profile2] = await Promise.all([
        DatingProfile.findById(profile1Id),
        DatingProfile.findById(profile2Id)
      ]);

      if (!profile1 || !profile2) {
        throw new NotFoundError('One or both dating profiles not found');
      }

      // Calculate shared interests and activities
      const sharedInterests = profile1.interests.filter(interest =>
        profile2.interests.includes(interest)
      );
      const sharedActivities = profile1.activities.filter(activity =>
        profile2.activities.includes(activity)
      );

      // Get distance between profiles
      let distanceAtMatch = null;
      try {
        distanceAtMatch = await datingLocationService.calculateDistance(
          profile1Id,
          profile2Id
        );
      } catch (err) {
        logger.warn('Could not calculate distance for match', {
          error: err.message
        });
      }

      // Create match
      const match = await Match.create({
        datingProfiles: [profile1Id, profile2Id],
        compatibilityScore,
        distanceAtMatch,
        sharedInterests,
        sharedActivities,
        status: 'active',
        matchedAt: new Date()
      });

      // Populate profiles for WebSocket event
      await match.populate('datingProfiles', 'displayName age photos bio');

      logger.info('Match created', {
        matchId: match._id,
        profile1Id,
        profile2Id,
        compatibilityScore
      });

      // Emit WebSocket event to both profiles
      if (global.io) {
        const datingHandlers = require('../websocket/datingHandlers');
        datingHandlers.emitMatch(global.io, profile1Id, profile2Id, match);
      }

      return match;
    } catch (error) {
      logger.error('Error creating match', {
        error: error.message,
        profile1Id,
        profile2Id
      });
      throw error;
    }
  }

  /**
   * Get matches for a dating profile
   */
  async getMatches(datingProfileId, pagination = {}) {
    try {
      const { page = 1, limit = 20 } = pagination;
      const skip = (page - 1) * limit;

      logger.info('Fetching matches', { datingProfileId, page, limit });

      // Convert to string for comparison
      const datingProfileIdStr = datingProfileId.toString();

      const matches = await Match.find({
        datingProfiles: datingProfileId,
        status: 'active'
      })
        .populate({
          path: 'datingProfiles',
          select: 'displayName age photos bio interests activities isVerified mainProfile',
          populate: {
            path: 'mainProfile',
            select: 'name handle avatar'
          }
        })
        .sort({ matchedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean()
        .maxTimeMS(10000); // 10 second timeout

      logger.info('Matches found', { count: matches.length });

      const total = await Match.countDocuments({
        datingProfiles: datingProfileId,
        status: 'active'
      });

      // Format matches to show the other profile
      const formattedMatches = matches.map(match => {
        // With .lean(), datingProfiles is an array of plain objects
        // Find the other profile by comparing _id strings
        const otherProfile = match.datingProfiles.find(p => {
          const profileIdStr = p._id.toString();
          return profileIdStr !== datingProfileIdStr;
        });

        if (!otherProfile) {
          logger.warn('Match missing other profile', { 
            matchId: match._id,
            datingProfileId: datingProfileIdStr,
            profilesInMatch: match.datingProfiles.map(p => p._id.toString())
          });
        }

        return {
          _id: match._id,
          matchId: match._id,
          otherProfile: otherProfile, // Frontend expects this field
          user: otherProfile, // Backward compatibility
          profile: otherProfile, // Additional compatibility
          compatibilityScore: match.compatibilityScore,
          matchedAt: match.matchedAt,
          distanceAtMatch: match.distanceAtMatch,
          sharedInterests: match.sharedInterests,
          sharedActivities: match.sharedActivities,
          firstMessageSent: match.firstMessageSent
        };
      });

      logger.info('Matches formatted', {
        datingProfileId: datingProfileIdStr,
        count: formattedMatches.length,
        firstMatch: formattedMatches[0] ? {
          matchId: formattedMatches[0]._id,
          hasOtherProfile: !!formattedMatches[0].otherProfile,
          otherProfileId: formattedMatches[0].otherProfile?._id
        } : null
      });

      return {
        matches: formattedMatches,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      logger.error('Error getting matches', {
        error: error.message,
        stack: error.stack,
        datingProfileId
      });
      throw error;
    }
  }

  /**
   * Unmatch two dating profiles
   */
  async unmatch(matchId, unmatchedByProfileId) {
    try {
      const match = await Match.findById(matchId);
      if (!match) {
        throw new NotFoundError('Match not found');
      }

      // Validate that unmatchedByProfileId is in the match
      if (!match.hasProfile(unmatchedByProfileId)) {
        throw new ValidationError('Profile is not part of this match');
      }

      // Update match status
      match.status = 'unmatched';
      match.unmatchedBy = unmatchedByProfileId;
      match.unmatchedAt = new Date();
      await match.save();

      // Populate profiles for WebSocket event
      await match.populate('datingProfiles', 'displayName age photos bio');

      logger.info('Match unmatched', {
        matchId,
        unmatchedByProfileId
      });

      // Note: No WebSocket event for unmatch - users just stop seeing each other

      return match;
    } catch (error) {
      logger.error('Error unmatching', {
        error: error.message,
        matchId,
        unmatchedByProfileId
      });
      throw error;
    }
  }
}

module.exports = new MatchEngineService();
