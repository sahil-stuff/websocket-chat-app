const { registerDisconnectHandler } = require('./disconnectRegistry');
const { Match, DiscoveryAction } = require('../models');
const logger = require('../utils/logger');

/**
 * Discovery WebSocket Handlers
 * Handles real-time discovery and matching events
 */

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Join discovery room
     */
    socket.on('discovery:join', async () => {
        try {
            // Join user's personal discovery room
            socket.join(`discovery:${userId}`);

            logger.debug('User joined discovery room', { userId });
        } catch (error) {
            logger.error('Error joining discovery room', { error: error.message, userId });
        }
    });

    /**
     * Leave discovery room
     */
    socket.on('discovery:leave', () => {
        try {
            socket.leave(`discovery:${userId}`);

            logger.debug('User left discovery room', { userId });
        } catch (error) {
            logger.error('Error leaving discovery room', { error: error.message, userId });
        }
    });

    /**
     * Notify user of new match
     * Called by service layer when mutual like occurs
     */
    socket.on('discovery:notify_match', async (data) => {
        try {
            const { matchId, otherUserId } = data;

            // Get match details
            const match = await Match.findById(matchId)
                .populate('users', 'name avatar bio age')
                .lean();

            if (!match) return;

            // Get the other user
            const otherUser = match.users.find(u => u._id.toString() !== userId);

            // Emit to user
            io.to(`discovery:${userId}`).emit('discovery:new_match', {
                matchId: match._id,
                user: otherUser,
                compatibilityScore: match.compatibilityScore,
                matchedAt: match.matchedAt
            });

            logger.info('Match notification sent', { userId, matchId, otherUserId });
        } catch (error) {
            logger.error('Error notifying match', { error: error.message, userId });
        }
    });

    /**
     * Notify user they received a like
     */
    socket.on('discovery:notify_like', async (data) => {
        try {
            const { fromUserId, actionId } = data;

            // Get action details
            const action = await DiscoveryAction.findById(actionId)
                .populate('fromUser', 'name avatar bio age')
                .lean();

            if (!action) return;

            // Emit to user
            io.to(`discovery:${userId}`).emit('discovery:like_received', {
                userId: fromUserId,
                user: action.fromUser,
                actionId: action._id,
                timestamp: action.createdAt
            });

            logger.info('Like notification sent', { userId, fromUserId });
        } catch (error) {
            logger.error('Error notifying like', { error: error.message, userId });
        }
    });

    /**
     * Notify user of unmatch
     */
    socket.on('discovery:notify_unmatch', async (data) => {
        try {
            const { matchId, unmatchedBy } = data;

            // Emit to user
            io.to(`discovery:${userId}`).emit('discovery:unmatched', {
                matchId,
                unmatchedBy,
                timestamp: new Date()
            });

            logger.info('Unmatch notification sent', { userId, matchId, unmatchedBy });
        } catch (error) {
            logger.error('Error notifying unmatch', { error: error.message, userId });
        }
    });

    /**
     * Handle disconnect
     */
    registerDisconnectHandler(socket, () => {
        logger.debug('User disconnected from discovery', { userId });
    });
};
