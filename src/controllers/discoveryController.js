const datingProfileService = require('../services/datingProfileService');
const matchEngineService = require('../services/matchEngineService');
const swipeInteractionService = require('../services/swipeInteractionService');
const logger = require('../utils/logger');

/**
 * Discovery Controller
 * Handles HTTP requests for discovery feed and matching operations
 */

// Get discovery feed
exports.getDiscoveryFeed = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Auth middleware sets req.user.id
        const { page = 1, limit = 20, maxDistance, ageMin, ageMax, verifiedOnly } = req.query;
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found. Please create a dating profile first.',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        const pagination = {
            page: parseInt(page),
            limit: parseInt(limit)
        };
        
        const result = await matchEngineService.generateDiscoveryFeed(profile._id, pagination);

        // Apply optional discovery query filters when provided by client
        if (Array.isArray(result?.profiles)) {
            const minA = ageMin !== undefined ? Number(ageMin) : null;
            const maxA = ageMax !== undefined ? Number(ageMax) : null;
            const maxD = maxDistance !== undefined ? Number(maxDistance) : null;
            const onlyVerified = verifiedOnly === 'true' || verifiedOnly === true;

            result.profiles = result.profiles.filter((item) => {
                if (minA !== null && Number.isFinite(minA) && typeof item.age === 'number' && item.age < minA) return false;
                if (maxA !== null && Number.isFinite(maxA) && typeof item.age === 'number' && item.age > maxA) return false;
                if (maxD !== null && Number.isFinite(maxD) && typeof item.distance === 'number' && item.distance > maxD) return false;
                if (onlyVerified && !item.isVerified && !item.verified) return false;
                return true;
            });
        }
        
        logger.info('Discovery feed generated', { 
            mainProfileId, 
            datingProfileId: profile._id,
            profilesCount: result.profiles.length
        });
        
        res.json({
            success: true,
            data: {
                ...result,
                dailyLikes: {
                    used: profile.likesUsedToday,
                    limit: profile.dailyLikeLimit
                },
                superLikes: {
                    used: profile.superLikesUsedToday || 0,
                    limit: profile.dailySuperLikeLimit || 3,
                    remaining: Math.max(0, (profile.dailySuperLikeLimit || 3) - (profile.superLikesUsedToday || 0))
                }
            }
        });
    } catch (error) {
        next(error);
    }
};

// Like profile
exports.likeProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Auth middleware sets req.user.id
        const { profileId } = req.params;
        const { isSuperLike = false } = req.body;
        
        // Check if super like and user is not premium
        if (isSuperLike) {
            const User = require('../models/User');
            const user = await User.findById(mainProfileId);
            
            if (!user) {
                return res.status(404).json({
                    success: false,
                    error: 'User not found',
                    code: 'USER_NOT_FOUND'
                });
            }
            
            // Check if user has premium subscription
            const isPremium = user.subscriptionTier === 'premium' || 
                            user.subscriptionTier === 'pro';
            
            // Check if subscription is still valid
            const isSubscriptionValid = user.subscriptionExpiresAt && 
                                       new Date(user.subscriptionExpiresAt) > new Date();
            
            if (!isPremium || !isSubscriptionValid) {
                return res.status(403).json({
                    success: false,
                    error: 'Super Like is a premium feature. Upgrade to unlock unlimited Super Likes!',
                    code: 'PREMIUM_FEATURE_REQUIRED',
                    upgradeUrl: '/pricing'
                });
            }
        }
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        const result = await swipeInteractionService.likeProfile(profile._id, profileId, isSuperLike);
        
        logger.info('Profile liked', { 
            mainProfileId, 
            likerProfileId: profile._id,
            likedProfileId: profileId,
            isSuperLike,
            isMatch: result.isMatch
        });
        
        res.json({
            success: true,
            data: result,
            message: result.isMatch ? "It's a match!" : (isSuperLike ? 'Profile super liked successfully' : 'Profile liked successfully')
        });
    } catch (error) {
        next(error);
    }
};

// Pass profile
exports.passProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Auth middleware sets req.user.id
        const { profileId } = req.params;
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        const result = await swipeInteractionService.passProfile(profile._id, profileId);
        
        logger.info('Profile passed', { 
            mainProfileId, 
            passerProfileId: profile._id,
            passedProfileId: profileId
        });
        
        res.json({
            success: true,
            data: result,
            message: 'Profile passed'
        });
    } catch (error) {
        next(error);
    }
};

// Get matches
exports.getMatches = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Auth middleware sets req.user.id
        const { page = 1, limit = 20 } = req.query;
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        const pagination = {
            page: parseInt(page),
            limit: parseInt(limit)
        };
        
        const result = await matchEngineService.getMatches(profile._id, pagination);
        
        logger.info('Matches retrieved', { 
            mainProfileId, 
            datingProfileId: profile._id,
            matchesCount: result.matches.length
        });
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Unmatch
exports.unmatch = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Auth middleware sets req.user.id
        const { matchId } = req.params;
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        await matchEngineService.unmatch(matchId, profile._id);
        
        logger.info('Match removed', { 
            mainProfileId, 
            datingProfileId: profile._id,
            matchId
        });
        
        res.json({
            success: true,
            message: 'Match removed successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Create or get chat for a match
exports.createMatchChat = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id;
        const { matchId } = req.params;
        
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({ success: false, error: 'Dating profile not found' });
        }
        
        // Ensure user is part of the match
        const Match = require('../models/Match');
        const match = await Match.findById(matchId);
        if (!match || !match.datingProfiles.includes(profile._id)) {
            return res.status(403).json({ success: false, error: 'Not authorized for this match' });
        }
        
        const DatingChatService = require('../services/datingChatService');
        const datingChatService = new DatingChatService();
        const chat = await datingChatService.createDatingChat(matchId);
        
        res.json({
            success: true,
            data: { chatId: chat._id },
            message: 'Chat initialized'
        });
    } catch (error) {
        next(error);
    }
};
