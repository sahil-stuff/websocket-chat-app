/**
 * Usage Limits Middleware
 * 
 * Tier-based feature gating for Free, Pro, and Enterprise users.
 * Checks user subscription tier and enforces limits on API actions.
 * 
 * @module middleware/usageLimits
 */

const logger = require('../utils/logger');
const { Cache, CacheTTL } = require('../utils/cache');

/**
 * Tier definitions with feature limits
 */
const TIER_LIMITS = {
    free: {
        maxChats: 50,
        maxGroupSize: 25,
        maxFileUploadMB: 10,
        maxStoriesPerDay: 5,
        maxVoiceChannels: 3,
        maxMeetingDuration: 40, // minutes
        maxMeetingParticipants: 10,
        allowRecording: false,
        allowBreakoutRooms: false,
        allowScheduledMeetings: false,
        allowCustomBranding: false,
        maxGeofences: 3,
        maxLocationHistory: 100
    },
    pro: {
        maxChats: 500,
        maxGroupSize: 100,
        maxFileUploadMB: 50,
        maxStoriesPerDay: 50,
        maxVoiceChannels: 20,
        maxMeetingDuration: 300, // 5 hours
        maxMeetingParticipants: 50,
        allowRecording: true,
        allowBreakoutRooms: true,
        allowScheduledMeetings: true,
        allowCustomBranding: false,
        maxGeofences: 25,
        maxLocationHistory: 10000
    },
    enterprise: {
        maxChats: Infinity,
        maxGroupSize: 500,
        maxFileUploadMB: 200,
        maxStoriesPerDay: Infinity,
        maxVoiceChannels: Infinity,
        maxMeetingDuration: Infinity,
        maxMeetingParticipants: 500,
        allowRecording: true,
        allowBreakoutRooms: true,
        allowScheduledMeetings: true,
        allowCustomBranding: true,
        maxGeofences: Infinity,
        maxLocationHistory: Infinity
    }
};

/**
 * Get user's subscription tier
 * @param {string} userId - User ID
 * @returns {Promise<string>} Tier name
 */
async function getUserTier(userId) {
    const cacheKey = `tier:${userId}`;
    
    return Cache.getOrSet(cacheKey, async () => {
        try {
            const Subscription = require('../models/Subscription');
            const sub = await Subscription.findOne({
                user: userId,
                status: 'active',
                endDate: { $gt: new Date() }
            }).lean();
            return sub ? sub.tier : 'free';
        } catch {
            // Subscription model may not exist yet
            return 'free';
        }
    }, CacheTTL.MEDIUM);
}

/**
 * Middleware factory: check if user has permission for a feature
 * @param {string} feature - Feature name from TIER_LIMITS (e.g., 'allowRecording')
 * @returns {Function} Express middleware
 */
function requireFeature(feature) {
    return async (req, res, next) => {
        try {
            const userId = req.user?.id;
            if (!userId) return next();

            const tier = await getUserTier(userId);
            const limits = TIER_LIMITS[tier] || TIER_LIMITS.free;

            if (limits[feature] === false || limits[feature] === 0) {
                return res.status(403).json({
                    success: false,
                    message: `This feature requires a ${feature.startsWith('allow') ? 'Pro' : 'higher'} subscription`,
                    requiredTier: 'pro',
                    currentTier: tier
                });
            }

            req.tierLimits = limits;
            req.userTier = tier;
            next();
        } catch (error) {
            logger.error('Usage limits check error', { error: error.message });
            next(); // Fail open — don't block users on limit check errors
        }
    };
}

/**
 * Middleware factory: check numeric limit
 * @param {string} limitName - Limit name from TIER_LIMITS (e.g., 'maxGroupSize')
 * @param {Function} getCurrentCount - Async function(req) that returns current count
 * @returns {Function} Express middleware
 */
function checkLimit(limitName, getCurrentCount) {
    return async (req, res, next) => {
        try {
            const userId = req.user?.id;
            if (!userId) return next();

            const tier = await getUserTier(userId);
            const limits = TIER_LIMITS[tier] || TIER_LIMITS.free;
            const maxAllowed = limits[limitName];

            if (maxAllowed === Infinity) {
                req.tierLimits = limits;
                req.userTier = tier;
                return next();
            }

            const currentCount = await getCurrentCount(req);
            if (currentCount >= maxAllowed) {
                return res.status(429).json({
                    success: false,
                    message: `Limit reached: ${limitName} (${currentCount}/${maxAllowed}). Upgrade your plan.`,
                    currentTier: tier,
                    limit: maxAllowed,
                    current: currentCount
                });
            }

            req.tierLimits = limits;
            req.userTier = tier;
            next();
        } catch (error) {
            logger.error('Usage limit check error', { error: error.message, limitName });
            next(); // Fail open
        }
    };
}

module.exports = {
    TIER_LIMITS,
    getUserTier,
    requireFeature,
    checkLimit
};
