/**
 * Map Marker WebSocket Handlers
 * 
 * Handles real-time marker events for the map service.
 * Emits marker:created and marker:updated events to users
 * within the marker's visibility radius.
 * 
 * @module websocket/mapMarkerHandlers
 */

const logger = require('../utils/logger');
const { handleMapSubscription, handleMapUnsubscribe } = require('./roomConvention');

/**
 * Register map marker WebSocket handlers
 * @param {Object} io - Socket.IO server instance
 * @param {Object} socket - Socket.IO socket instance
 */
function mapMarkerHandlers(io, socket) {
  /**
   * Handle marker creation broadcast
   * Emits to all users in the 'map:updates' room
   */
  socket.on('map:marker:create', (data) => {
    try {
      const ALLOWED_MARKER_TYPES = new Set([
        'event', 'events',
        'business', 'businesses',
        'group', 'groups',
        'channel', 'channels',
        'geofence', 'geofences',
      ]);
      if (!socket.userId || !data || !ALLOWED_MARKER_TYPES.has(data.serviceType) || !data.marker || data.marker.ghostMode) {
        return;
      }
      if (data.marker.location?.coordinates) {
        const [lng, lat] = data.marker.location.coordinates;
        if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng)) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          return;
        }
      }

      const event = {
        serviceType: data.serviceType,
        marker: {
          _id: data.marker._id,
          name: data.marker.name,
          location: data.marker.location,
          category: data.marker.category,
          status: data.marker.status,
          rating: data.marker.rating
        },
        createdBy: socket.userId,
        timestamp: new Date().toISOString()
      };

      // P1.06a: Scope to subscribed map:updates room instead of global socket.broadcast.emit
      socket.to('map:updates').emit('marker:created', event);

      logger.info('Map marker created event broadcast', {
        userId: socket.userId,
        serviceType: data.serviceType,
        markerId: data.marker._id
      });
    } catch (error) {
      logger.error('Error in map:marker:create handler:', error);
    }
  });

  /**
   * Handle marker update broadcast
   * Emits to all users in the 'map:updates' room
   */
  socket.on('map:marker:update', (data) => {
    try {
      const ALLOWED_MARKER_TYPES = new Set([
        'event', 'events',
        'business', 'businesses',
        'group', 'groups',
        'channel', 'channels',
        'geofence', 'geofences',
      ]);
      if (!socket.userId || !data || !ALLOWED_MARKER_TYPES.has(data.serviceType) || !data.markerId) {
        return;
      }

      const rawChanges = data.changes && typeof data.changes === 'object' ? data.changes : {};
      if (rawChanges.location?.coordinates) {
        const [lng, lat] = rawChanges.location.coordinates;
        if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng)) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          return;
        }
      }
      const safeChanges = {};
      for (const key of ['name', 'category', 'status', 'rating', 'location']) {
        if (Object.prototype.hasOwnProperty.call(rawChanges, key)) {
          safeChanges[key] = rawChanges[key];
        }
      }

      const event = {
        serviceType: data.serviceType,
        markerId: data.markerId,
        changes: safeChanges,
        updatedBy: socket.userId,
        timestamp: new Date().toISOString()
      };

      // P1.06a: Scope to subscribed map:updates room instead of global socket.broadcast.emit
      socket.to('map:updates').emit('marker:updated', event);

      logger.info('Map marker updated event broadcast', {
        userId: socket.userId,
        serviceType: data.serviceType,
        markerId: data.markerId
      });
    } catch (error) {
      logger.error('Error in map:marker:update handler:', error);
    }
  });

  /**
   * Join map updates room (for scoped broadcasts) — handled via P1.01 convention
   */
  socket.on('map:subscribe', (data, callback) => {
    handleMapSubscription(socket, data, callback);
  });

  /**
   * Leave map updates room — handled via P1.01 convention
   */
  socket.on('map:unsubscribe', (callback) => {
    handleMapUnsubscribe(socket, callback);
  });
}

/**
 * Emit marker:created event from server-side (for use in controllers/services)
 * Call this when a MapService document is created via API
 * 
 * @param {Object} io - Socket.IO server instance (global.io)
 * @param {String} serviceType - Service type of the created marker
 * @param {Object} marker - The created marker document
 */
function emitMarkerCreated(serviceType, marker) {
  try {
    if (!global.io) return;
    if (serviceType === 'userLocation' || serviceType === 'dating' || marker?.ghostMode) return;

    global.io.to('map:updates').emit('marker:created', {
      serviceType,
      marker: {
        _id: marker._id,
        name: marker.name,
        location: marker.location,
        category: marker.category,
        status: marker.status,
        rating: marker.rating
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error emitting marker:created:', error);
  }
}

/**
 * Emit marker:updated event from server-side
 * Call this when a MapService document is updated via API
 * 
 * @param {String} serviceType - Service type of the updated marker
 * @param {String} markerId - ID of the updated marker
 * @param {Object} changes - Changed fields
 */
function emitMarkerUpdated(serviceType, markerId, changes) {
  try {
    if (!global.io) return;
    if (serviceType === 'userLocation' || serviceType === 'dating') return;

    global.io.to('map:updates').emit('marker:updated', {
      serviceType,
      markerId,
      changes,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error emitting marker:updated:', error);
  }
}

module.exports = mapMarkerHandlers;
module.exports.emitMarkerCreated = emitMarkerCreated;
module.exports.emitMarkerUpdated = emitMarkerUpdated;
