const { Location } = require('../models');
const { geofencingService, privacyService } = require('../services');
const realTimeService = require('../services/realTimeService');
const logger = require('../utils/logger');

/**
 * Location WebSocket Handlers
 * Handles real-time location updates
 */

module.exports = (io, socket) => {
    const userId = socket.userId;

    /**
     * Update location
     */
    socket.on('location:update', async (data) => {
        try {
            const { latitude, longitude, accuracy } = data;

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

            // Check geofences
            const geofenceEvents = await geofencingService.checkGeofences(userId, { latitude, longitude });
            
            // Notify geofence events
            geofenceEvents.forEach(({ geofence, event }) => {
                realTimeService.notifyGeofenceEvent(userId, geofence, event);
            });

            // Broadcast location update to nearby users
            realTimeService.broadcastLocationUpdate(userId, location);

            logger.debug('Location updated', { userId, latitude, longitude });
        } catch (error) {
            logger.error('Error updating location', { error: error.message, userId });
            socket.emit('error', { message: 'Failed to update location' });
        }
    });

    /**
     * Join location room (for nearby updates)
     */
    socket.on('location:join_room', async (data) => {
        try {
            const { latitude, longitude, radius } = data;
            
            // Join geographic room
            const roomName = `location:${Math.floor(latitude)}_${Math.floor(longitude)}`;
            socket.join(roomName);

            logger.debug('User joined location room', { userId, roomName });
        } catch (error) {
            logger.error('Error joining location room', { error: error.message, userId });
        }
    });

    /**
     * Leave location room
     */
    socket.on('location:leave_room', () => {
        try {
            // Leave all location rooms
            const rooms = Array.from(socket.rooms).filter(room => room.startsWith('location:'));
            rooms.forEach(room => socket.leave(room));

            logger.debug('User left location rooms', { userId });
        } catch (error) {
            logger.error('Error leaving location room', { error: error.message, userId });
        }
    });
};
