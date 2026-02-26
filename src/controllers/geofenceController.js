const { geofencingService } = require('../services');

/**
 * Geofence Controller
 * Handles HTTP requests for geofence operations
 */

exports.createGeofence = async (req, res, next) => {
    try {
        const geofence = await geofencingService.createGeofence(req.user.id, req.body);
        res.status(201).json({ success: true, data: geofence });
    } catch (error) {
        next(error);
    }
};

exports.getUserGeofences = async (req, res, next) => {
    try {
        const geofences = await geofencingService.getUserGeofences(req.user.id);
        res.json({ success: true, data: geofences });
    } catch (error) {
        next(error);
    }
};

exports.updateGeofence = async (req, res, next) => {
    try {
        const geofence = await geofencingService.updateGeofence(req.params.geofenceId, req.user.id, req.body);
        res.json({ success: true, data: geofence });
    } catch (error) {
        next(error);
    }
};

exports.deleteGeofence = async (req, res, next) => {
    try {
        await geofencingService.deleteGeofence(req.params.geofenceId, req.user.id);
        res.json({ success: true, message: 'Geofence deleted successfully' });
    } catch (error) {
        next(error);
    }
};

exports.getGeofenceEvents = async (req, res, next) => {
    try {
        const { page, limit } = req.query;
        const result = await geofencingService.getGeofenceEvents(
            req.params.geofenceId,
            req.user.id,
            { page: parseInt(page) || 1, limit: parseInt(limit) || 50 }
        );
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
