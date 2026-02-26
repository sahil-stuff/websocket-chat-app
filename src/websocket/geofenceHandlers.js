const { Geofence, GeofenceEvent } = require('../models');
const logger = require('../utils/logger');

/**
 * Geofence WebSocket Handlers
 * Handles real-time geofence enter/exit events
 */

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Notify user of geofence enter
     * Called by geofencing service when user enters a geofence
     */
    socket.on('geofence:notify_enter', async (data) => {
        try {
            const { geofenceId, location, promotion } = data;

            // Get geofence details
            const geofence = await Geofence.findById(geofenceId).lean();
            if (!geofence || !geofence.isActive) return;

            // Create geofence event
            await GeofenceEvent.create({
                geofence: geofenceId,
                user: userId,
                eventType: 'enter',
                location: {
                    type: 'Point',
                    coordinates: [location.longitude, location.latitude]
                }
            });

            // Emit to user
            io.to(`user:${userId}`).emit('geofence:enter', {
                geofenceId: geofence._id,
                geofence: {
                    name: geofence.name,
                    description: geofence.description,
                    enterMessage: geofence.enterMessage
                },
                message: geofence.enterMessage || `You entered ${geofence.name}`,
                promotion: promotion || null,
                timestamp: new Date()
            });

            logger.info('Geofence enter notification sent', { userId, geofenceId });
        } catch (error) {
            logger.error('Error notifying geofence enter', { error: error.message, userId });
        }
    });

    /**
     * Notify user of geofence exit
     * Called by geofencing service when user exits a geofence
     */
    socket.on('geofence:notify_exit', async (data) => {
        try {
            const { geofenceId, location } = data;

            // Get geofence details
            const geofence = await Geofence.findById(geofenceId).lean();
            if (!geofence || !geofence.isActive) return;

            // Create geofence event
            await GeofenceEvent.create({
                geofence: geofenceId,
                user: userId,
                eventType: 'exit',
                location: {
                    type: 'Point',
                    coordinates: [location.longitude, location.latitude]
                }
            });

            // Emit to user
            io.to(`user:${userId}`).emit('geofence:exit', {
                geofenceId: geofence._id,
                geofence: {
                    name: geofence.name,
                    description: geofence.description,
                    exitMessage: geofence.exitMessage
                },
                message: geofence.exitMessage || `You left ${geofence.name}`,
                timestamp: new Date()
            });

            logger.info('Geofence exit notification sent', { userId, geofenceId });
        } catch (error) {
            logger.error('Error notifying geofence exit', { error: error.message, userId });
        }
    });

    /**
     * Notify user of geofence dwell
     * Called when user stays in geofence for specified duration
     */
    socket.on('geofence:notify_dwell', async (data) => {
        try {
            const { geofenceId, duration } = data;

            // Get geofence details
            const geofence = await Geofence.findById(geofenceId).lean();
            if (!geofence || !geofence.isActive) return;

            // Emit to user
            io.to(`user:${userId}`).emit('geofence:dwell', {
                geofenceId: geofence._id,
                geofence: {
                    name: geofence.name,
                    description: geofence.description
                },
                duration,
                message: `You've been at ${geofence.name} for ${duration} minutes`,
                timestamp: new Date()
            });

            logger.info('Geofence dwell notification sent', { userId, geofenceId, duration });
        } catch (error) {
            logger.error('Error notifying geofence dwell', { error: error.message, userId });
        }
    });

    /**
     * Handle disconnect
     */
    socket.on('disconnect', () => {
        logger.debug('User disconnected from geofence', { userId });
    });
};
