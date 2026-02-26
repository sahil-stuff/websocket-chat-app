/**
 * Real-Time Service
 * 
 * Handles WebSocket event management for location services
 * 
 * @module services/realTimeService
 */

const logger = require('../utils/logger');

class RealTimeService {
    constructor() {
        this.io = null;
    }

    setIO(io) {
        this.io = io;
    }

    broadcastLocationUpdate(userId, location) {
        try {
            if (!this.io) return;

            // Broadcast to users who can see this location
            this.io.emit('location:update', {
                userId,
                location: {
                    latitude: location.latitude,
                    longitude: location.longitude,
                    accuracy: location.accuracy,
                    lastUpdate: location.lastUpdate
                }
            });

            logger.debug('Location update broadcasted', { userId });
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
