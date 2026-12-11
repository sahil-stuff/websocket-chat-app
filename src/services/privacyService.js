/**
 * Privacy Service
 * 
 * Handles location privacy and visibility controls
 * 
 * @module services/privacyService
 */

const { Location, User } = require('../models');
const { NotFoundError } = require('../utils/errors');
const logger = require('../utils/logger');

class PrivacyService {
    async updatePrivacySettings(userId, settings) {
        try {
            const location = await Location.getUserLocation(userId);
            if (!location) throw new NotFoundError('Location not found');

            if (settings.discoveryEnabled !== undefined) {
                location.discoveryEnabled = settings.discoveryEnabled;
            }
            if (settings.discoveryRadius !== undefined) {
                location.discoveryRadius = settings.discoveryRadius;
            }
            if (settings.isApproximate !== undefined) {
                location.isApproximate = settings.isApproximate;
            }
            if (settings.blurRadius !== undefined) {
                location.blurRadius = settings.blurRadius;
            }
            if (settings.visibility !== undefined) {
                location.visibility = settings.visibility;
            }

            await location.save();

            logger.info('Privacy settings updated', { userId });
            return location;
        } catch (error) {
            logger.error('Error updating privacy settings', { error: error.message, userId });
            throw error;
        }
    }

    calculateApproximateLocation(exactLocation, blurRadius) {
        const { coarsenCoordinates } = require('./mapProjectionService');
        const radius = typeof blurRadius === 'number' && blurRadius > 0 ? blurRadius : 250;
        const snapped = coarsenCoordinates(exactLocation.latitude, exactLocation.longitude, radius);

        return {
            latitude: snapped.latitude,
            longitude: snapped.longitude,
            accuracy: radius,
            coarseRadiusMeters: radius,
            isApproximate: true
        };
    }

    /**
     * P1.03 — Central deny-first location access policy.
     * Evaluates Ghost Mode, visibility, blocks, and precision (exact vs coarse).
     */
    async evaluateLocationAccess(viewerId, targetUserId, targetLocationOverride = null, options = {}) {
        try {
            const targetLocation = targetLocationOverride || (await Location.getUserLocation(targetUserId));
            if (!targetLocation) {
                return { allowed: false, reason: 'NO_LOCATION', precision: 'none', policyRevision: 0 };
            }

            let userPrivacy = options.userLocationPrivacy;
            if (userPrivacy === undefined && targetUserId && typeof User?.findById === 'function') {
                try {
                    const userDoc = await User.findById(targetUserId).select('locationPrivacy').lean();
                    userPrivacy = userDoc?.locationPrivacy || null;
                } catch {}
            }

            if (targetLocation.ghostMode === true || userPrivacy?.ghostMode === true) {
                return { allowed: false, reason: 'GHOST_MODE', precision: 'none', policyRevision: targetLocation.policyRevision || 0 };
            }

            if (targetLocation.visibility === 'nobody' || userPrivacy?.visibility === 'nobody') {
                return { allowed: false, reason: 'VISIBILITY_NOBODY', precision: 'none', policyRevision: targetLocation.policyRevision || 0 };
            }

            let isBlocked = options.isBlocked;
            if (isBlocked === undefined && viewerId && targetUserId && String(viewerId) !== String(targetUserId)) {
                try {
                    const Friendship = require('../models/Friendship');
                    if (typeof Friendship.findOne === 'function') {
                        const blockedEdge = await Friendship.findOne({
                            $or: [
                                { requester: viewerId, recipient: targetUserId, status: 'blocked' },
                                { requester: targetUserId, recipient: viewerId, status: 'blocked' },
                            ],
                        }).select('_id').lean();
                        if (blockedEdge) {
                            isBlocked = true;
                        }
                    }
                } catch (blockErr) {
                    logger.warn('Block lookup failed in evaluateLocationAccess; failing closed', {
                        error: blockErr?.message || String(blockErr),
                        viewerId,
                        targetUserId,
                    });
                    return { allowed: false, reason: 'POLICY_ERROR', precision: 'none', policyRevision: targetLocation.policyRevision || 0 };
                }
            }

            if (isBlocked === true) {
                return { allowed: false, reason: 'BLOCKED', precision: 'none', policyRevision: targetLocation.policyRevision || 0 };
            }

            const isSelf = viewerId && String(viewerId) === String(targetUserId);
            if (!isSelf) {
                const vis = targetLocation.visibility;
                if (vis === 'everyone') {
                    // allowed
                } else if (vis === 'friends') {
                    const Friendship = require('../models/Friendship');
                    const areFriends = await Friendship.areFriends(viewerId, targetUserId);
                    if (!areFriends) {
                        return { allowed: false, reason: 'NOT_FRIENDS', precision: 'none', policyRevision: targetLocation.policyRevision || 0 };
                    }
                } else if (vis === 'custom') {
                    const isShared = (targetLocation.sharedWith || []).some(
                        (s) => s.user && (typeof s.user.equals === 'function' ? s.user.equals(viewerId) : String(s.user) === String(viewerId)) && (!s.expiresAt || s.expiresAt > new Date())
                    );
                    if (!isShared) {
                        return { allowed: false, reason: 'NOT_SHARED', precision: 'none', policyRevision: targetLocation.policyRevision || 0 };
                    }
                } else {
                    return { allowed: false, reason: 'UNKNOWN_VISIBILITY', precision: 'none', policyRevision: targetLocation.policyRevision || 0 };
                }
            }

            const coarseRequired = Boolean(targetLocation.isApproximate) || options.layer === 'dating';
            return {
                allowed: true,
                reason: 'ALLOWED',
                precision: coarseRequired ? 'coarse' : 'exact',
                coarseRadiusMeters: coarseRequired ? (targetLocation.blurRadius || 250) : null,
                layer: options.layer || 'friends',
                policyRevision: targetLocation.policyRevision || 0,
            };
        } catch (error) {
            logger.error('Error evaluating location access', { error: error.message, viewerId, targetUserId });
            return { allowed: false, reason: 'POLICY_ERROR', precision: 'none', policyRevision: 0 };
        }
    }

    async canUserSeeLocation(viewerId, targetUserId) {
        const decision = await this.evaluateLocationAccess(viewerId, targetUserId);
        return decision.allowed;
    }

    async getVisibleLocation(viewerId, targetUserId) {
        try {
            const canSee = await this.canUserSeeLocation(viewerId, targetUserId);
            if (!canSee) return null;

            const location = await Location.getUserLocation(targetUserId);
            if (!location) return null;

            if (location.isApproximate) {
                return this.calculateApproximateLocation(location, location.blurRadius);
            }

            return {
                latitude: location.latitude,
                longitude: location.longitude,
                accuracy: location.accuracy,
                lastUpdate: location.lastUpdate
            };
        } catch (error) {
            logger.error('Error getting visible location', { error: error.message, viewerId, targetUserId });
            return null;
        }
    }
}

module.exports = new PrivacyService();
