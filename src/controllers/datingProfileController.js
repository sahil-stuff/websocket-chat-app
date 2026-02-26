const datingProfileService = require('../services/datingProfileService');
const logger = require('../utils/logger');

/**
 * Dating Profile Controller
 * Handles HTTP requests for dating profile operations
 */

// Create dating profile
exports.createProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Fixed: use req.user.id not req.user._id
        const profile = await datingProfileService.createDatingProfile(mainProfileId, req.body);
        
        logger.info('Dating profile created', { mainProfileId, datingProfileId: profile._id });
        
        res.status(201).json({
            success: true,
            data: profile,
            message: 'Dating profile created successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Get dating profile
exports.getProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Fixed: use req.user.id
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        res.json({
            success: true,
            data: profile
        });
    } catch (error) {
        next(error);
    }
};

// Update dating profile
exports.updateProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Fixed: use req.user.id
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        const updatedProfile = await datingProfileService.updateDatingProfile(profile._id, req.body);
        
        logger.info('Dating profile updated', { mainProfileId, datingProfileId: profile._id });
        
        res.json({
            success: true,
            data: updatedProfile,
            message: 'Dating profile updated successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Delete dating profile
exports.deleteProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Fixed: use req.user.id
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        await datingProfileService.deleteDatingProfile(profile._id);
        
        logger.info('Dating profile deleted', { mainProfileId, datingProfileId: profile._id });
        
        res.json({
            success: true,
            message: 'Dating profile deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Pause dating profile
exports.pauseProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Fixed: use req.user.id
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        const pausedProfile = await datingProfileService.pauseDatingProfile(profile._id);
        
        logger.info('Dating profile paused', { mainProfileId, datingProfileId: profile._id });
        
        res.json({
            success: true,
            data: pausedProfile,
            message: 'Dating profile paused successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Resume dating profile
exports.resumeProfile = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id; // Fixed: use req.user.id
        
        // Get dating profile ID from main profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        const resumedProfile = await datingProfileService.resumeDatingProfile(profile._id);
        
        logger.info('Dating profile resumed', { mainProfileId, datingProfileId: profile._id });
        
        res.json({
            success: true,
            data: resumedProfile,
            message: 'Dating profile resumed successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Get dating profile by ID (for viewing other users' profiles)
exports.getProfileById = async (req, res, next) => {
    try {
        const { profileId } = req.params;
        const viewerMainProfileId = req.user.id;
        
        // Get viewer's dating profile
        const viewerProfile = await datingProfileService.getDatingProfile(viewerMainProfileId);
        if (!viewerProfile) {
            return res.status(404).json({
                success: false,
                error: 'You must have a dating profile to view others',
                code: 'VIEWER_PROFILE_NOT_FOUND'
            });
        }
        
        // Get the profile being viewed
        const profile = await datingProfileService.getDatingProfileById(profileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Profile not found',
                code: 'PROFILE_NOT_FOUND'
            });
        }
        
        // Check if profile is active and not paused
        if (!profile.isActive || profile.privacy?.pauseProfile) {
            return res.status(404).json({
                success: false,
                error: 'Profile not available',
                code: 'PROFILE_NOT_AVAILABLE'
            });
        }
        
        // Get locations to calculate distance
        const DatingLocation = require('../models/DatingLocation');
        const viewerLocation = await DatingLocation.findOne({ datingProfile: viewerProfile._id });
        const profileLocation = await DatingLocation.findOne({ datingProfile: profile._id });
        
        let distance = null;
        if (viewerLocation && profileLocation) {
            distance = viewerLocation.calculateDistance(profileLocation);
        }
        
        // Calculate compatibility score (simplified version)
        const matchEngineService = require('../services/matchEngineService');
        const compatibilityScore = await matchEngineService.calculateCompatibility(
            viewerProfile._id,
            profile._id
        );
        
        // Prepare response data
        const profileData = {
            _id: profile._id,
            displayName: profile.displayName,
            age: profile.age,
            gender: profile.gender,
            bio: profile.bio,
            photos: profile.photos,
            interests: profile.interests,
            activities: profile.activities,
            profession: profile.profession,
            relationshipGoals: profile.relationshipGoals,
            distance: distance,
            compatibilityScore: compatibilityScore,
            isVerified: profile.isVerified
        };
        
        // Track profile view (async, don't wait)
        setImmediate(async () => {
            try {
                // Emit profile view event
                if (global.io) {
                    const datingHandlers = require('../websocket/datingHandlers');
                    datingHandlers.emitProfileView(global.io, profile._id, viewerProfile);
                }
                
                logger.info('Profile viewed', {
                    viewerId: viewerProfile._id,
                    profileId: profile._id
                });
            } catch (error) {
                logger.error('Failed to track profile view', { error: error.message });
            }
        });
        
        logger.info('Profile retrieved', { 
            viewerId: viewerProfile._id,
            profileId: profile._id
        });
        
        res.json({
            success: true,
            data: profileData
        });
    } catch (error) {
        next(error);
    }
};

// Get likes received (who liked you)
exports.getLikesReceived = async (req, res, next) => {
    try {
        const mainProfileId = req.user.id;
        const { page = 1, limit = 20 } = req.query;
        
        // Get dating profile
        const profile = await datingProfileService.getDatingProfile(mainProfileId);
        if (!profile) {
            return res.status(404).json({
                success: false,
                error: 'Dating profile not found',
                code: 'DATING_PROFILE_NOT_FOUND'
            });
        }
        
        // Get user's subscription status (for now, assume free)
        const User = require('../models/User');
        const user = await User.findById(mainProfileId);
        const isPremium = user?.subscriptionTier === 'premium' || user?.subscriptionTier === 'gold';
        
        // Get likes received
        const DiscoveryAction = require('../models/DiscoveryAction');
        const likesQuery = {
            targetProfile: profile._id,
            action: 'like',
            createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
        };
        
        const totalLikes = await DiscoveryAction.countDocuments(likesQuery);
        
        let likes = [];
        if (isPremium) {
            // Premium users can see who liked them
            likes = await DiscoveryAction.find(likesQuery)
                .populate({
                    path: 'sourceProfile',
                    select: 'displayName age gender photos profession isVerified'
                })
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(limit);
            
            // Add distance and compatibility for each profile
            const DatingLocation = require('../models/DatingLocation');
            const viewerLocation = await DatingLocation.findOne({ datingProfile: profile._id });
            
            const likesWithDetails = await Promise.all(likes.map(async (like) => {
                const likerProfile = like.sourceProfile;
                if (!likerProfile) return null;
                
                let distance = null;
                if (viewerLocation) {
                    const likerLocation = await DatingLocation.findOne({ datingProfile: likerProfile._id });
                    if (likerLocation) {
                        distance = viewerLocation.calculateDistance(likerLocation);
                    }
                }
                
                const matchEngineService = require('../services/matchEngineService');
                const compatibilityScore = await matchEngineService.calculateCompatibility(
                    profile._id,
                    likerProfile._id
                );
                
                return {
                    _id: likerProfile._id,
                    displayName: likerProfile.displayName,
                    age: likerProfile.age,
                    gender: likerProfile.gender,
                    photos: likerProfile.photos,
                    profession: likerProfile.profession,
                    isVerified: likerProfile.isVerified,
                    distance: distance,
                    compatibilityScore: compatibilityScore,
                    likedAt: like.createdAt,
                    isSuperLike: like.isSuperLike || false
                };
            }));
            
            likes = likesWithDetails.filter(like => like !== null);
        } else {
            // Free users only see blurred count
            likes = Array(Math.min(totalLikes, limit)).fill({
                isBlurred: true
            });
        }
        
        logger.info('Likes received retrieved', {
            profileId: profile._id,
            isPremium,
            totalLikes,
            returnedCount: likes.length
        });
        
        res.json({
            success: true,
            data: {
                likes,
                isPremium,
                totalCount: totalLikes,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: totalLikes,
                    pages: Math.ceil(totalLikes / limit)
                }
            }
        });
    } catch (error) {
        next(error);
    }
};
