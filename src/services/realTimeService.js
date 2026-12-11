/**
 * Real-Time Service
 * 
 * Handles WebSocket event management for location services
 * 
 * @module services/realTimeService
 */

const logger = require('../utils/logger');

let Friendship;
try {
    Friendship = require('../models/Friendship');
} catch (e) {
    // Model may not exist yet
}

class RealTimeService {
    constructor() {
        this.io = null;
    }

    setIO(io) {
        this.io = io;
    }

    /**
     * Broadcast location update only to authorized accepted friends,
     * respecting privacyService.evaluateLocationAccess and coarse projection.
     */
    async broadcastLocationUpdate(userId, location) {
        try {
            if (!this.io || !location) return;
            if (location.ghostMode || location.visibility === 'nobody') return;

            let userLocationPrivacy = null;
            try {
                const { User } = require('../models');
                if (typeof User?.findById === 'function') {
                    const userDoc = await User.findById(userId).select('locationPrivacy').lean();
                    userLocationPrivacy = userDoc?.locationPrivacy || null;
                }
            } catch (privacyErr) {
                if (privacyErr?.name !== 'CastError') {
                    logger.warn('Failed to load User.locationPrivacy for broadcast; failing closed', { userId, error: privacyErr.message });
                    return;
                }
            }
            if (userLocationPrivacy?.ghostMode === true || userLocationPrivacy?.visibility === 'nobody') return;

            const privacyService = require('./privacyService');
            const { projectUserEntity } = require('./mapProjectionService');

            // Only send to friends, never broadcast to all users
            let friendIds = [];
            if (Friendship) {
                try {
                    const friendships = await Friendship.find({
                        $or: [
                            { requester: userId, status: 'accepted' },
                            { recipient: userId, status: 'accepted' }
                        ]
                    }).select('requester recipient').lean();

                    friendIds = friendships.map(f =>
                        f.requester.toString() === userId.toString()
                            ? f.recipient.toString()
                            : f.requester.toString()
                    );
                } catch (err) {
                    logger.debug('Friendship query failed, skipping broadcast', { error: err.message });
                }
            }

            let emittedCount = 0;
            for (const friendId of friendIds) {
                const decision = await privacyService.evaluateLocationAccess(
                    friendId,
                    userId,
                    location,
                    { layer: 'friends', userLocationPrivacy }
                );
                if (!decision || !decision.allowed) continue;

                const projected = projectUserEntity(friendId, location, decision);
                if (!projected) continue;

                this.io.to(`user:${friendId}`).emit('location:update', {
                    userId,
                    location: {
                        latitude: projected.latitude,
                        longitude: projected.longitude,
                        accuracy: projected.precision === 'coarse' ? projected.coarseRadiusMeters : location.accuracy,
                        isApproximate: projected.precision === 'coarse',
                        coarseRadiusMeters: projected.coarseRadiusMeters ?? null,
                        lastUpdate: location.lastUpdate
                    }
                });
                emittedCount++;
            }

            logger.debug('Location update broadcasted to authorized friends', { userId, friendCount: emittedCount });
        } catch (error) {
            logger.error('Error broadcasting location update', { error: error.message, userId });
        }
    }

    notifyMatch(user1Id, user2Id, match) {
        try {
            if (!this.io) return;

            // Notify both users via scoped user:<id> room
            this.io.to(`user:${user1Id}`).emit('discovery:new_match', {
                matchId: match._id,
                user: user2Id,
                compatibilityScore: match.compatibilityScore
            });

            this.io.to(`user:${user2Id}`).emit('discovery:new_match', {
                matchId: match._id,
                user: user1Id,
                compatibilityScore: match.compatibilityScore
            });

            logger.info('Match notification sent', { matchId: match._id });
        } catch (error) {
            logger.error('Error notifying match', { error: error.message });
        }
    }

    notifyLikeReceived(likerId, likedId, compatibilityScore) {
        try {
            if (!this.io) return;

            this.io.to(`user:${likedId}`).emit('discovery:like_received', {
                userId: likerId,
                compatibilityScore
            });

            logger.debug('Like notification sent', { likerId, likedId });
        } catch (error) {
            logger.error('Error notifying like', { error: error.message });
        }
    }

    notifyGeofenceEvent(userId, geofence, eventType) {
        try {
            if (!this.io) return;

            const eventName = `geofence:${eventType}`;
            this.io.to(`user:${userId}`).emit(eventName, {
                geofenceId: geofence._id,
                geofenceName: geofence.name,
                message: eventType === 'enter' ? geofence.enterMessage : geofence.exitMessage,
                promotion: geofence.promotion
            });

            logger.debug('Geofence event notification sent', { userId, geofenceId: geofence._id, eventType });
        } catch (error) {
            logger.error('Error notifying geofence event', { error: error.message });
        }
    }

    notifyPromotionNearby(userId, promotion, business, distance) {
        try {
            if (!this.io) return;

            this.io.to(`user:${userId}`).emit('promotion:nearby', {
                promotionId: promotion._id,
                business: {
                    id: business._id,
                    name: business.name,
                    logo: business.logo
                },
                promotion: {
                    title: promotion.title,
                    description: promotion.description,
                    discountType: promotion.discountType,
                    discountValue: promotion.discountValue
                },
                distance
            });

            logger.debug('Promotion notification sent', { userId, promotionId: promotion._id });
        } catch (error) {
            logger.error('Error notifying promotion', { error: error.message });
        }
    }

    notifyEventReminder(userId, event, startsIn) {
        try {
            if (!this.io) return;

            this.io.to(`user:${userId}`).emit('event:reminder', {
                eventId: event._id,
                eventName: event.title,
                startsIn
            });

            logger.debug('Event reminder sent', { userId, eventId: event._id });
        } catch (error) {
            logger.error('Error sending event reminder', { error: error.message });
        }
    }

    notifyEventUpdate(eventId, update, options = {}) {
        try {
            if (!this.io || !eventId) return;

            const safeUpdates = update && typeof update === 'object' ? {
                title: update.title,
                status: update.status,
                startDate: update.startDate,
                endDate: update.endDate,
                location: update.location,
                category: update.category,
            } : {};
            const payload = { eventId: String(eventId), updates: safeUpdates };

            if (Array.isArray(options.subscriberIds) && options.subscriberIds.length > 0) {
                for (const uid of options.subscriberIds) {
                    if (uid) {
                        this.io.to(`user:${uid}`).emit('event:updated', payload);
                    }
                }
            } else if (options.isPublicEvent === true) {
                this.io.to('map:updates').emit('event:updated', payload);
            } else {
                this.io.to(`event:${eventId}`).emit('event:updated', payload);
            }

            logger.debug('Event update broadcasted (scoped)', { eventId });
        } catch (error) {
            logger.error('Error broadcasting event update', { error: error.message });
        }
    }
}

module.exports = new RealTimeService();
