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
            const { User } = require('../models');
            const initialUserDoc = !location
                ? await User.findById(userId).select('locationPrivacy').lean()
                : null;

            if (!location) {
                const savedPrivacy = initialUserDoc?.locationPrivacy || {};
                location = await Location.create({
                    user: userId,
                    latitude,
                    longitude,
                    coordinates: {
                        type: 'Point',
                        coordinates: [longitude, latitude]
                    },
                    accuracy,
                    visibility: savedPrivacy.visibility || 'friends',
                    ghostMode: Boolean(savedPrivacy.ghostMode),
                    showDistance: savedPrivacy.showDistance !== false,
                    trackHistory: savedPrivacy.trackHistory === true,
                    discoveryEnabled: Boolean(savedPrivacy.discoveryEnabled),
                    discoveryRadius: savedPrivacy.discoveryRadius || 10000,
                });
            } else {
                await location.updateCoordinates(latitude, longitude, accuracy);
            }

            // Reconcile against authoritative User.locationPrivacy for BOTH new and existing Location docs
            const latestUser = await User.findById(userId).select('locationPrivacy').lean();
            const latestPrivacy = latestUser?.locationPrivacy;
            if (latestPrivacy) {
                const reconcile = {};
                if (typeof latestPrivacy.ghostMode === 'boolean' && latestPrivacy.ghostMode !== Boolean(location.ghostMode)) {
                    reconcile.ghostMode = latestPrivacy.ghostMode;
                }
                if (latestPrivacy.visibility && latestPrivacy.visibility !== location.visibility) {
                    reconcile.visibility = latestPrivacy.visibility;
                }
                if (typeof latestPrivacy.showDistance === 'boolean' && latestPrivacy.showDistance !== (location.showDistance !== false)) {
                    reconcile.showDistance = latestPrivacy.showDistance;
                }
                if (typeof latestPrivacy.trackHistory === 'boolean' && latestPrivacy.trackHistory !== (location.trackHistory === true)) {
                    reconcile.trackHistory = latestPrivacy.trackHistory;
                }
                if (typeof latestPrivacy.discoveryEnabled === 'boolean' && latestPrivacy.discoveryEnabled !== Boolean(location.discoveryEnabled)) {
                    reconcile.discoveryEnabled = latestPrivacy.discoveryEnabled;
                }
                if (typeof latestPrivacy.discoveryRadius === 'number' && latestPrivacy.discoveryRadius !== location.discoveryRadius) {
                    reconcile.discoveryRadius = latestPrivacy.discoveryRadius;
                }
                if (Object.keys(reconcile).length > 0) {
                    try {
                        location = await Location.findByIdAndUpdate(location._id, { $set: reconcile }, { new: true });
                    } catch (reconcileErr) {
                        logger.warn('Location privacy reconcile failed; enforcing User.locationPrivacy in-memory', { userId, error: reconcileErr.message });
                    }
                }
            }

            const effectiveGhostMode = Boolean(location?.ghostMode) || Boolean(latestPrivacy?.ghostMode);
            const effectiveVisibility =
                (latestPrivacy?.visibility === 'nobody' || location?.visibility === 'nobody')
                    ? 'nobody'
                    : (location?.visibility || latestPrivacy?.visibility || 'friends');

            await locationPersistenceWorker.publishCurrentState(userId, ingested.sample, {
                ghostMode: effectiveGhostMode,
                visibility: effectiveVisibility,
                policyRevision: location?.policyRevision || 0,
            });

            // Check geofences
            const geofenceEvents = await geofencingService.checkGeofences(userId, { latitude, longitude });
            
            // Notify geofence events
            geofenceEvents.forEach(({ geofence, event }) => {
                realTimeService.notifyGeofenceEvent(userId, geofence, event);
            });

            // Broadcast location update to authorized friends (privacyService + coarse projection enforced in realTimeService)
            if (!effectiveGhostMode && effectiveVisibility !== 'nobody') {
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
