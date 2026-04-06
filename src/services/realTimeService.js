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
     * Broadcast location update only to user's accepted friends (not all users)
     */
    async broadcastLocationUpdate(userId, location) {
        try {
            if (!this.io) return;

            const payload = {
                userId,
                location: {
                    latitude: location.latitude,
                    longitude: location.longitude,
                    accuracy: location.accuracy,
                    lastUpdate: location.lastUpdate
                }
            };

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

            friendIds.forEach(friendId => {
                this.io.to(`user:${friendId}`).emit('location:update', payload);
            });

            logger.debug('Location update broadcasted to friends', { userId, friendCount: friendIds.length });
        } catch (error) {
            logger.error('Error broadcasting location update', { error: error.message, userId });
        }
    }

    notifyMatch(user1Id, user2Id, match) {
        try {
            if (!this.io) return;

            // Notify both users
            this.io.to(user1Id.toString()).emit('discovery:new_match', {
                matchId: match._id,
                user: user2Id,
                compatibilityScore: match.compatibilityScore
            });

            this.io.to(user2Id.toString()).emit('discovery:new_match', {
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

            this.io.to(likedId.toString()).emit('discovery:like_received', {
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
            this.io.to(userId.toString()).emit(eventName, {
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

            this.io.to(userId.toString()).emit('promotion:nearby', {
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

            this.io.to(userId.toString()).emit('event:reminder', {
                eventId: event._id,
                eventName: event.title,
                startsIn
            });

            logger.debug('Event reminder sent', { userId, eventId: event._id });
        } catch (error) {
            logger.error('Error sending event reminder', { error: error.message });
        }
    }

    notifyEventUpdate(eventId, update) {
        try {
            if (!this.io) return;

            this.io.emit('event:updated', {
                eventId,
                updates: update
            });

            logger.debug('Event update broadcasted', { eventId });
        } catch (error) {
            logger.error('Error broadcasting event update', { error: error.message });
        }
    }
}

module.exports = new RealTimeService();
