const { Location } = require('../models');
const { geofencingService, privacyService } = require('../services');
const realTimeService = require('../services/realTimeService');
const Event = require('../models/Event');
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
            // Accept both payload formats:
            // Client sends: { location: { lat, lng }, timestamp }
            // Legacy:       { latitude, longitude, accuracy }
            let latitude, longitude, accuracy;

            if (data.location && data.location.lat != null) {
                latitude = data.location.lat;
                longitude = data.location.lng;
                accuracy = data.accuracy;
            } else {
                latitude = data.latitude;
                longitude = data.longitude;
                accuracy = data.accuracy;
            }

            if (latitude == null || longitude == null) {
                logger.debug('Invalid location data received', { userId, data });
                return;
            }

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

            // Check for nearby events (within 1km) and notify
            try {
                const nearbyEvents = await Event.find({
                    'location.coordinates': {
                        $near: {
                            $geometry: { type: 'Point', coordinates: [longitude, latitude] },
                            $maxDistance: 1000 // 1km
                        }
                    },
                    isActive: true,
                    isCancelled: false,
                    startDate: {
                        $gte: new Date(),
                        $lte: new Date(Date.now() + 24 * 60 * 60 * 1000) // Starting within 24h
                    }
                }).select('title startDate location').limit(3).lean();

                if (nearbyEvents.length > 0) {
                    socket.emit('events:nearby', {
                        events: nearbyEvents.map(e => ({
                            id: e._id,
                            title: e.title,
                            startDate: e.startDate,
                            latitude: e.location?.coordinates?.[1],
                            longitude: e.location?.coordinates?.[0]
                        }))
                    });
                }
            } catch (eventError) {
                logger.debug('Nearby events check failed', { error: eventError.message });
            }

            // Broadcast location update to nearby users (skip if ghost mode)
            if (!location.ghostMode) {
                realTimeService.broadcastLocationUpdate(userId, location);
            }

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
