/**
 * Geofencing Service
 * 
 * Handles geofence management and event detection
 * 
 * @module services/geofencingService
 */

const { Geofence, GeofenceEvent, Location, LocationAnalytics } = require('../models');
const { NotFoundError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');
const { haversineDistanceMeters } = require('./locationFilterService');
const mapOutboxWorker = require('./mapOutboxWorker');

const HYSTERESIS_EXIT_BUFFER_M = 15;

class GeofencingService {
    async createGeofence(userId, data) {
        try {
            let center = data.center;
            if (!center && (data.latitude !== undefined || data.lat !== undefined)) {
                const lat = parseFloat(data.latitude ?? data.lat);
                const lng = parseFloat(data.longitude ?? data.lng);
                center = {
                    type: 'Point',
                    coordinates: [lng, lat]
                };
            }

            const geofence = await Geofence.create({
                owner: userId,
                ownerType: data.ownerType || 'user',
                name: data.name,
                description: data.description,
                center: center,
                radius: Number(data.radius) || 500,
                notifyOnEnter: data.notifyOnEnter !== false,
                notifyOnExit: data.notifyOnExit !== false,
                enterMessage: data.enterMessage,
                exitMessage: data.exitMessage,
                vibrateOnTrigger: data.vibrateOnTrigger !== false,
                promotion: data.promotion,
                activeHours: data.activeHours || []
            });

            logger.info('Geofence created', { geofenceId: geofence._id, userId });
            return geofence;
        } catch (error) {
            logger.error('Error creating geofence', { error: error.message, userId });
            throw error;
        }
    }

    async getUserGeofences(userId) {
        try {
            return await Geofence.find({ owner: userId, isActive: true }).lean();
        } catch (error) {
            logger.error('Error getting geofences', { error: error.message, userId });
            throw error;
        }
    }

    async updateGeofence(geofenceId, userId, updates) {
        try {
            const geofence = await Geofence.findById(geofenceId);
            if (!geofence) throw new NotFoundError('Geofence not found');
            if (!geofence.owner.equals(userId)) throw new ForbiddenError('Not your geofence');

            Object.assign(geofence, updates);
            await geofence.save();

            logger.info('Geofence updated', { geofenceId, userId });
            return geofence;
        } catch (error) {
            logger.error('Error updating geofence', { error: error.message, geofenceId });
            throw error;
        }
    }

    async deleteGeofence(geofenceId, userId) {
        try {
            const geofence = await Geofence.findById(geofenceId);
            if (!geofence) throw new NotFoundError('Geofence not found');
            if (!geofence.owner.equals(userId)) throw new ForbiddenError('Not your geofence');

            geofence.isActive = false;
            await geofence.save();

            logger.info('Geofence deleted', { geofenceId, userId });
            return geofence;
        } catch (error) {
            logger.error('Error deleting geofence', { error: error.message, geofenceId });
            throw error;
        }
    }

    async checkGeofences(userId, location) {
        try {
            const nearbyGeofences = await Geofence.findNear(location.latitude, location.longitude);
            const events = [];

            for (const geofence of nearbyGeofences) {
                if (!geofence.isActiveNow()) continue;

                const isInside = geofence.containsPoint(location.latitude, location.longitude);
                const wasInside = await GeofenceEvent.isUserInside(userId, geofence._id);

                // P1.07: Edge-hysteresis — suppress exit oscillation within +15m buffer beyond fence radius
                let confirmedExit = !isInside && wasInside;
                if (confirmedExit && Array.isArray(geofence.center?.coordinates) && geofence.center.coordinates.length === 2 && geofence.radius) {
                    const distM = haversineDistanceMeters(
                        location.latitude,
                        location.longitude,
                        geofence.center.coordinates[1],
                        geofence.center.coordinates[0]
                    );
                    if (distM <= geofence.radius + HYSTERESIS_EXIT_BUFFER_M) {
                        confirmedExit = false;
                    }
                }

                if (isInside && !wasInside && geofence.notifyOnEnter) {
                    const event = await GeofenceEvent.create({
                        geofence: geofence._id,
                        user: userId,
                        eventType: 'enter',
                        location: { latitude: location.latitude, longitude: location.longitude }
                    });
                    await mapOutboxWorker.enqueueEvent({
                        dedupeKey: `geofence:enter:${userId}:${geofence._id}:${Math.floor(Date.now() / 10000)}`,
                        eventType: 'geofence:enter',
                        userId,
                        entityId: String(geofence._id),
                        payload: { geofenceId: geofence._id, name: geofence.name, eventType: 'enter' },
                    }).catch(() => {});
                    events.push({ geofence, event: 'enter', data: event });
                    await LocationAnalytics.incrementMetric(userId, 'geofencesEntered');

                    // Create In-App Feed Notification
                    try {
                        const notificationService = require('./notificationService');
                        await notificationService.createNotification({
                            recipient: userId,
                            sender: userId,
                            type: 'geofence',
                            title: `📥 Entered Zone: ${geofence.name}`,
                            message: geofence.enterMessage || `You entered the ${geofence.name} boundary zone.`,
                            data: {
                                geofenceId: geofence._id,
                                eventType: 'enter',
                                name: geofence.name
                            }
                        });
                    } catch (notifErr) {
                        logger.warn('Failed to create in-app enter notification:', notifErr.message);
                    }
                } else if (confirmedExit && geofence.notifyOnExit) {
                    const event = await GeofenceEvent.create({
                        geofence: geofence._id,
                        user: userId,
                        eventType: 'exit',
                        location: { latitude: location.latitude, longitude: location.longitude }
                    });
                    await mapOutboxWorker.enqueueEvent({
                        dedupeKey: `geofence:exit:${userId}:${geofence._id}:${Math.floor(Date.now() / 10000)}`,
                        eventType: 'geofence:exit',
                        userId,
                        entityId: String(geofence._id),
                        payload: { geofenceId: geofence._id, name: geofence.name, eventType: 'exit' },
                    }).catch(() => {});
                    events.push({ geofence, event: 'exit', data: event });
                    await LocationAnalytics.incrementMetric(userId, 'geofencesExited');

                    // Create In-App Feed Notification
                    try {
                        const notificationService = require('./notificationService');
                        await notificationService.createNotification({
                            recipient: userId,
                            sender: userId,
                            type: 'geofence',
                            title: `📤 Exited Zone: ${geofence.name}`,
                            message: geofence.exitMessage || `You exited the ${geofence.name} boundary zone.`,
                            data: {
                                geofenceId: geofence._id,
                                eventType: 'exit',
                                name: geofence.name
                            }
                        });
                    } catch (notifErr) {
                        logger.warn('Failed to create in-app exit notification:', notifErr.message);
                    }
                }
            }

            return events;
        } catch (error) {
            logger.error('Error checking geofences', { error: error.message, userId });
            throw error;
        }
    }

    async getGeofenceEvents(geofenceId, userId, pagination = {}) {
        try {
            const geofence = await Geofence.findById(geofenceId);
            if (!geofence) throw new NotFoundError('Geofence not found');
            if (!geofence.owner.equals(userId)) throw new ForbiddenError('Not your geofence');

            const { page = 1, limit = 50 } = pagination;
            const skip = (page - 1) * limit;

            const events = await GeofenceEvent.find({ geofence: geofenceId })
                .sort({ timestamp: -1 })
                .skip(skip)
                .limit(limit)
                .lean();

            const total = await GeofenceEvent.countDocuments({ geofence: geofenceId });

            return {
                events,
                pagination: { page, limit, total, pages: Math.ceil(total / limit) }
            };
        } catch (error) {
            logger.error('Error getting geofence events', { error: error.message, geofenceId });
            throw error;
        }
    }
}

module.exports = new GeofencingService();
