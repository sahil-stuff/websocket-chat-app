const { Location } = require('../models');
const { geofencingService, privacyService } = require('../services');
const realTimeService = require('../services/realTimeService');
const locationIngestionService = require('../services/locationIngestionService');
const locationPersistenceWorker = require('../services/locationPersistenceWorker');
const Event = require('../models/Event');
const logger = require('../utils/logger');
const { handleLocationRoomJoin, handleLocationRoomLeave } = require('./roomConvention');

/**
 * Location WebSocket Handlers
 * Handles real-time location updates
 */

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Update location (P1.04 unified ingestion + P1.05 coalesced persistence)
     */
    socket.on('location:update', async (data) => {
        try {
            const ingested = locationIngestionService.ingest(userId, data);
            if (!ingested.accepted) {
                logger.debug('Location sample rejected by ingestion gate', { userId, reason: ingested.reason });
                return;
            }
            const { latitude, longitude, accuracy } = ingested.sample;

            // Update location
            let location = await Location.getUserLocation(userId);
            
            if (!location) {
                location = await Location.create({
                    user: userId,
                    latitude,
                    longitude,
                    coordinates: {
                        type: 'Point',
                        coordinates: [longitude, latitude]
                    },
                    accuracy
                });
            } else {
                await location.updateCoordinates(latitude, longitude, accuracy);
            }

            await locationPersistenceWorker.publishCurrentState(userId, ingested.sample, {
                ghostMode: Boolean(location.ghostMode),
                visibility: location.visibility || 'friends',
                policyRevision: location.policyRevision || 0,
            });

            // Check geofences
            const geofenceEvents = await geofencingService.checkGeofences(userId, { latitude, longitude });
            
            // Notify geofence events
            geofenceEvents.forEach(({ geofence, event }) => {
                realTimeService.notifyGeofenceEvent(userId, geofence, event);
            });

            // Broadcast location update to authorized friends (privacyService + coarse projection enforced in realTimeService)
            if (!location.ghostMode) {
                realTimeService.broadcastLocationUpdate(userId, location);
            }

            logger.debug('Location updated', { userId });
        } catch (error) {
            logger.error('Error updating location', { error: error.message, userId });
            socket.emit('error', { message: 'Failed to update location' });
        }
    });

    /**
     * Join location room (for nearby updates) — validated via P1.01 convention
     */
    socket.on('location:join_room', async (data, callback) => {
        try {
            handleLocationRoomJoin(socket, data, callback);
        } catch (error) {
            logger.error('Error joining location room', { error: error.message, userId });
            if (typeof callback === 'function') {
                callback({ success: false, error: 'SERVER_ERROR' });
            }
        }
    });

    /**
     * Leave location room — handled via P1.01 convention
     */
    socket.on('location:leave_room', (callback) => {
        try {
            handleLocationRoomLeave(socket, callback);
        } catch (error) {
            logger.error('Error leaving location room', { error: error.message, userId });
            if (typeof callback === 'function') {
                callback({ success: false, error: 'SERVER_ERROR' });
            }
        }
    });
};
