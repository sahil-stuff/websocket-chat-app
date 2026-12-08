const { registerDisconnectHandler } = require('./disconnectRegistry');
const crypto = require('crypto');
const { Geofence, GeofenceEvent } = require('../models');
const logger = require('../utils/logger');

function isAuthorizedInternalWorker(socket, data) {
    if (!socket || socket.isInternalWorker !== true) return false;
    const expectedSecret = process.env.INTERNAL_WORKER_SECRET;
    if (!expectedSecret) {
        return process.env.NODE_ENV !== 'production';
    }
    const provided = typeof data?.workerSecret === 'string' ? data.workerSecret : '';
    const a = Buffer.from(provided);
    const b = Buffer.from(expectedSecret);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function isValidCoordPair(loc) {
    if (!loc || typeof loc !== 'object') return false;
    const lat = Number(loc.latitude);
    const lng = Number(loc.longitude);
    return Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}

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
            if (!isAuthorizedInternalWorker(socket, data)) {
                logger.warn('P1.06a: Rejected client-forged geofence:notify_enter', { userId });
                return;
            }
            const { geofenceId, location, promotion } = data;
            if (!isValidCoordPair(location)) {
                logger.warn('Invalid coordinates in geofence:notify_enter', { userId, geofenceId });
                return;
            }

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
            if (!isAuthorizedInternalWorker(socket, data)) {
                logger.warn('P1.06a: Rejected client-forged geofence:notify_exit', { userId });
                return;
            }
            const { geofenceId, location } = data;
            if (!isValidCoordPair(location)) {
                logger.warn('Invalid coordinates in geofence:notify_exit', { userId, geofenceId });
                return;
            }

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
            if (!isAuthorizedInternalWorker(socket, data)) {
                logger.warn('P1.06a: Rejected client-forged geofence:notify_dwell', { userId });
                return;
            }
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
    registerDisconnectHandler(socket, () => {
        logger.debug('User disconnected from geofence', { userId });
    });
};
