/**
 * Discovery Service
 * 
 * Handles social discovery, matching, and compatibility scoring
 * 
 * @module services/discoveryService
 */

const { User, Location, UserPreference, Match, DiscoveryAction, LocationAnalytics, Chat } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

class DiscoveryService {
    /**
     * Get discovery feed for user
     */
    async getDiscoveryFeed(userId, filters = {}, pagination = {}) {
        try {
            const { page = 1, limit = 20 } = pagination;
            const skip = (page - 1) * limit;

            // Get user's location
            const userLocation = await Location.getUserLocation(userId);
            if (!userLocation || !userLocation.discoveryEnabled) {
                throw new ValidationError('Discovery is not enabled for your location');
            }

            // Get user's preferences
            const preferences = await UserPreference.findOne({ user: userId });
            if (!preferences || !preferences.discoveryEnabled) {
                throw new ValidationError('Discovery preferences not set');
            }

            // Get excluded user IDs (already liked/passed)
            const excludedIds = await DiscoveryAction.getExcludedUserIds(userId);
            excludedIds.push(userId); // Exclude self

            // Find nearby users
            const radius = filters.radius || preferences.searchRadius * 1000; // Convert km to meters
            const nearbyLocations = await Location.find({
                _id: { $ne: userLocation._id },
                user: { $nin: excludedIds },
                discoveryEnabled: true,
                ghostMode: { $ne: true },
                visibility: { $ne: 'nobody' },
                coordinates: {
                    $near: {
                        $geometry: {
                            type: 'Point',
                            coordinates: [userLocation.longitude, userLocation.latitude]
                        },
                        $maxDistance: radius
                    }
                }
            }).limit(limit * 2); // Get more to filter

            // Get user details and apply filters
            const userIds = nearbyLocations.map(loc => loc.user);
            let users = await User.find({
                _id: { $in: userIds },
                isActive: true
            }).select('name handle avatar bio age gender interests activities profession locationPrivacy').lean();

            // Apply preference & deny-first privacy filters
            users = users.filter(user => {
                if (user.locationPrivacy?.ghostMode === true || user.locationPrivacy?.visibility === 'nobody') {
                    return false;
                }
                // Age filter
                if (user.age && (user.age < preferences.ageRange.min || user.age > preferences.ageRange.max)) {
                    return false;
                }

                // Gender filter
                if (preferences.genderPreference.length > 0 && 
                    !preferences.genderPreference.includes('any') &&
                    !preferences.genderPreference.includes(user.gender)) {
                    return false;
                }

                // Verified only filter
                if (preferences.verifiedOnly && !user.isVerified) {
                    return false;
                }

                return true;
            });

            // Calculate compatibility scores
            const scoredUsers = await Promise.all(users.map(async (user) => {
                const userLoc = nearbyLocations.find(loc => loc.user.equals(user._id));
                const distance = this.calculateDistance(
                    userLocation.latitude,
                    userLocation.longitude,
                    userLoc.latitude,
                    userLoc.longitude
                );

                const compatibilityScore = await this.calculateCompatibility(userId, user._id);

                return {
                    ...user,
                    distance: Math.round(distance),
                    compatibilityScore,
                    location: userLoc.isApproximate ? null : {
                        latitude: userLoc.latitude,
                        longitude: userLoc.longitude
                    }
                };
            }));

            // Sort by compatibility score
            scoredUsers.sort((a, b) => b.compatibilityScore - a.compatibilityScore);

            // Paginate
            const paginatedUsers = scoredUsers.slice(skip, skip + limit);

            // Track analytics
            await LocationAnalytics.incrementMetric(userId, 'discoveryViews', paginatedUsers.length);

            return {
                users: paginatedUsers,
                pagination: {
                    page,
                    limit,
                    total: scoredUsers.length,
                    hasMore: scoredUsers.length > skip + limit
                }
            };
        } catch (error) {
            logger.error('Error getting discovery feed', { error: error.message, userId });
            throw error;
        }
    }

    /**
     * Calculate compatibility score between two users
     */
    async calculateCompatibility(user1Id, user2Id) {
        try {
            const [user1, user2, pref1, pref2] = await Promise.all([
                User.findById(user1Id).select('interests activities profession age').lean(),
                User.findById(user2Id).select('interests activities profession age').lean(),
                UserPreference.findOne({ user: user1Id }).lean(),
                UserPreference.findOne({ user: user2Id }).lean()
            ]);

            if (!user1 || !user2 || !pref1 || !pref2) return 0;

            let score = 0;

            // Shared interests (30%)
            const sharedInterests = this.getIntersection(
                pref1.interests || [],
                user2.interests || []
            );
            const interestScore = (sharedInterests.length / Math.max(pref1.interests?.length || 1, 1)) * 30;
            score += interestScore;

            // Shared activities (20%)
            const sharedActivities = this.getIntersection(
                pref1.activities || [],
                user2.activities || []
            );
            const activityScore = (sharedActivities.length / Math.max(pref1.activities?.length || 1, 1)) * 20;
            score += activityScore;

            // Age compatibility (15%)
            if (user2.age && user2.age >= pref1.ageRange.min && user2.age <= pref1.ageRange.max) {
                score += 15;
            }

            // Profession synergy (15%)
            if (pref1.professions?.includes(user2.profession)) {
                score += 15;
            }

            // Relationship goals alignment (20%)
            const sharedGoals = this.getIntersection(
                pref1.relationshipGoals || [],
                pref2.relationshipGoals || []
            );
            const goalsScore = (sharedGoals.length / Math.max(pref1.relationshipGoals?.length || 1, 1)) * 20;
            score += goalsScore;

            return Math.min(Math.round(score), 100);
        } catch (error) {
            logger.error('Error calculating compatibility', { error: error.message, user1Id, user2Id });
            return 0;
        }
    }

    async _getSwipeContext(actorId, targetId) {
        const [actorLoc, targetLoc, targetUserDoc] = await Promise.all([
            Location.getUserLocation(actorId),
            Location.getUserLocation(targetId),
            User.findById(targetId).select('locationPrivacy').lean()
        ]);

        const isTargetPrivate = Boolean(
            targetLoc?.ghostMode ||
            targetLoc?.visibility === 'nobody' ||
            targetUserDoc?.locationPrivacy?.ghostMode === true ||
            targetUserDoc?.locationPrivacy?.visibility === 'nobody'
        );

        const distance = (actorLoc && targetLoc)
            ? this.calculateDistance(
                actorLoc.latitude,
                actorLoc.longitude,
                targetLoc.latitude,
                targetLoc.longitude
            )
            : null;

        return { actorLoc, targetLoc, isTargetPrivate: isTargetPrivate || distance === null, distance: distance ?? 0 };
    }

    _sanitizeSwipeAction(action, isTargetPrivate) {
        const sanitized = typeof action?.toObject === 'function' ? action.toObject() : { ...action };
        if (isTargetPrivate) {
            delete sanitized.targetLocation;
            delete sanitized.distance;
        }
        return sanitized;
    }

    /**
     * Like a user
     */
    async likeUser(likerId, likedId) {
        try {
            // Check if already actioned
            const existing = await DiscoveryAction.actionExists(likerId, likedId);
            if (existing) {
                throw new ValidationError('You have already actioned this user');
            }

            // Check daily limit
            const preferences = await UserPreference.findOne({ user: likerId });
            if (!await preferences.canLike()) {
                throw new ValidationError('Daily like limit reached');
            }

            const { actorLoc: likerLoc, targetLoc: likedLoc, isTargetPrivate, distance } =
                await this._getSwipeContext(likerId, likedId);

            const compatibilityScore = await this.calculateCompatibility(likerId, likedId);

            // Create action (omit targetLocation & distance when target privacy denies visibility)
            const action = await DiscoveryAction.create({
                actor: likerId,
                target: likedId,
                action: 'like',
                actorLocation: {
                    latitude: likerLoc.latitude,
                    longitude: likerLoc.longitude
                },
                ...(isTargetPrivate ? {} : {
                    targetLocation: {
                        latitude: likedLoc.latitude,
                        longitude: likedLoc.longitude
                    },
                    distance: Math.round(distance)
                }),
                compatibilityScore
            });

            // Increment like count
            await preferences.incrementLikes();

            // Check for mutual like (match)
            const isMutual = await DiscoveryAction.checkMutualLike(likerId, likedId);
            let match = null;

            if (isMutual) {
                // Create match
                const [user1, user2] = await Promise.all([
                    User.findById(likerId).select('interests activities').lean(),
                    User.findById(likedId).select('interests activities').lean()
                ]);

                const sharedInterests = this.getIntersection(
                    user1.interests || [],
                    user2.interests || []
                );

                const sharedActivities = this.getIntersection(
                    user1.activities || [],
                    user2.activities || []
                );

                match = await Match.create({
                    users: [likerId, likedId],
                    compatibilityScore,
                    ...(isTargetPrivate ? {} : { distanceAtMatch: Math.round(distance) }),
                    sharedInterests,
                    sharedActivities
                });

                // Auto-create chat for matched users
                try {
                    const existingChat = await Chat.findOne({
                        participants: { $all: [likerId, likedId], $size: 2 },
                        isGroup: false
                    });

                    if (!existingChat) {
                        await Chat.create({
                            participants: [likerId, likedId],
                            isGroup: false,
                            context: 'dating',
                            lastMessage: null,
                            lastMessageAt: new Date()
                        });
                        logger.info('Dating chat created for match', { matchId: match._id, users: [likerId, likedId] });
                    }
                } catch (chatError) {
                    logger.error('Failed to create dating chat', { error: chatError.message, matchId: match._id });
                    // Don't fail the match if chat creation fails
                }

                // Track analytics
                await Promise.all([
                    LocationAnalytics.incrementMetric(likerId, 'discoveryMatches'),
                    LocationAnalytics.incrementMetric(likedId, 'discoveryMatches')
                ]);

                logger.info('Match created', { matchId: match._id, users: [likerId, likedId] });
            }

            // Track analytics
            await LocationAnalytics.incrementMetric(likerId, 'discoveryLikes');

            return {
                action: this._sanitizeSwipeAction(action, isTargetPrivate),
                isMatch: !!match,
                match
            };
        } catch (error) {
            logger.error('Error liking user', { error: error.message, likerId, likedId });
            throw error;
        }
    }

    /**
     * Pass on a user
     */
    async passUser(passerId, passedId) {
        try {
            // Check if already actioned
            const existing = await DiscoveryAction.actionExists(passerId, passedId);
            if (existing) {
                throw new ValidationError('You have already actioned this user');
            }

            const { actorLoc: passerLoc, targetLoc: passedLoc, isTargetPrivate, distance } =
                await this._getSwipeContext(passerId, passedId);

            // Create action (omit targetLocation & distance when target privacy denies visibility)
            const action = await DiscoveryAction.create({
                actor: passerId,
                target: passedId,
                action: 'pass',
                actorLocation: {
                    latitude: passerLoc.latitude,
                    longitude: passerLoc.longitude
                },
                ...(isTargetPrivate ? {} : {
                    targetLocation: {
                        latitude: passedLoc.latitude,
                        longitude: passedLoc.longitude
                    },
                    distance: Math.round(distance)
                })
            });

            return this._sanitizeSwipeAction(action, isTargetPrivate);
        } catch (error) {
            logger.error('Error passing user', { error: error.message, passerId, passedId });
            throw error;
        }
    }

    /**
     * Get user's matches
     */
    async getMatches(userId, pagination = {}) {
        try {
            const { page = 1, limit = 20 } = pagination;
            const skip = (page - 1) * limit;

            const matches = await Match.find({
                users: userId,
                status: 'active'
            })
            .populate('users', 'name handle avatar bio')
            .sort({ matchedAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

            const total = await Match.countDocuments({
                users: userId,
                status: 'active'
            });

            // Format matches to show the other user
            const formattedMatches = matches.map(match => {
                const otherUser = match.users.find(u => !u._id.equals(userId));
                return {
                    ...match,
                    user: otherUser
                };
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
            logger.error('Error getting matches', { error: error.message, userId });
            throw error;
        }
    }

    /**
     * Unmatch with a user
     */
    async unmatch(userId, matchId) {
        try {
            const match = await Match.findById(matchId);
            if (!match) {
                throw new NotFoundError('Match not found');
            }

            if (!match.hasUser(userId)) {
                throw new ForbiddenError('You are not part of this match');
            }

            match.status = 'unmatched';
            match.unmatchedBy = userId;
            match.unmatchedAt = new Date();
            await match.save();

            logger.info('Match removed', { matchId, userId });

            return match;
        } catch (error) {
            logger.error('Error unmatching', { error: error.message, userId, matchId });
            throw error;
        }
    }

    /**
     * Helper: Calculate distance between two points (Haversine formula)
     */
    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371000; // Earth's radius in meters
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ/2) * Math.sin(Δλ/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        return R * c; // Distance in meters
    }

    /**
     * Helper: Get intersection of two arrays
     */
    getIntersection(arr1, arr2) {
        return arr1.filter(item => arr2.includes(item));
    }
}

module.exports = new DiscoveryService();
