const { registerDisconnectHandler } = require('./disconnectRegistry');
const { Business, Promotion } = require('../models');
const logger = require('../utils/logger');

/**
 * Business WebSocket Handlers
 * Handles real-time business and promotion events
 */

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Join business room (for updates)
     */
    socket.on('business:join', async (data) => {
        try {
            const { businessId } = data;

            // Join business room
            socket.join(`business:${businessId}`);

            logger.debug('User joined business room', { userId, businessId });
        } catch (error) {
            logger.error('Error joining business room', { error: error.message, userId });
        }
    });

    /**
     * Leave business room
     */
    socket.on('business:leave', async (data) => {
        try {
            const { businessId } = data;

            socket.leave(`business:${businessId}`);

            logger.debug('User left business room', { userId, businessId });
        } catch (error) {
            logger.error('Error leaving business room', { error: error.message, userId });
        }
    });

    /**
     * Notify user of nearby promotion
     * Called by geofencing service when user enters promotion geofence
     */
    socket.on('business:notify_promotion', async (data) => {
        try {
            const { promotionId, distance } = data;

            // Get promotion details
            const promotion = await Promotion.findById(promotionId)
                .populate('business', 'name logo category location')
                .lean();

            if (!promotion || !promotion.isActive) return;

            // Emit to user
            io.to(`user:${userId}`).emit('promotion:nearby', {
                promotionId: promotion._id,
                business: promotion.business,
                promotion: {
                    title: promotion.title,
                    description: promotion.description,
                    discountType: promotion.discountType,
                    discountValue: promotion.discountValue,
                    endDate: promotion.endDate
                },
                distance
            });

            logger.info('Promotion notification sent', { userId, promotionId, distance });
        } catch (error) {
            logger.error('Error notifying promotion', { error: error.message, userId });
        }
    });

    /**
     * Notify business followers of update (owner-only)
     */
    socket.on('business:notify_update', async (data) => {
        try {
            const { businessId, updates } = data || {};
            if (!businessId || !userId) {
                socket.emit('business:error', { message: 'Invalid business update request' });
                return;
            }

            const business = await Business.findById(businessId).select('owner isActive').lean();
            if (!business || business.isActive === false) {
                socket.emit('business:error', { message: 'Business not found', businessId });
                return;
            }

            if (String(business.owner) !== String(userId)) {
                logger.warn('Unauthorized business:notify_update attempt', { userId, businessId });
                socket.emit('business:error', { message: 'Forbidden: only the business owner can notify updates', businessId });
                return;
            }

            // Broadcast to all users following this business
            io.to(`business:${businessId}`).emit('business:updated', {
                businessId,
                updates,
                timestamp: new Date()
            });

            logger.info('Business update notification sent', { businessId, updates });
        } catch (error) {
            logger.error('Error notifying business update', { error: error.message, userId });
        }
    });

    /**
     * Notify business owner of new review
     */
    socket.on('business:notify_review', async (data) => {
        try {
            const { businessId, reviewId, rating } = data;

            // Get business owner
            const business = await Business.findById(businessId).select('owner').lean();
            if (!business) return;

            // Emit to business owner
            io.to(`user:${business.owner}`).emit('business:new_review', {
                businessId,
                reviewId,
                rating,
                timestamp: new Date()
            });

            logger.info('Review notification sent to business owner', { businessId, reviewId });
        } catch (error) {
            logger.error('Error notifying review', { error: error.message, userId });
        }
    });

    /**
     * Handle disconnect
     */
    registerDisconnectHandler(socket, () => {
        logger.debug('User disconnected from business', { userId });
    });
};
