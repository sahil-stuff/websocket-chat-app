const { mapService, privacyService } = require('../services');

/**
 * Map Controller
 * Handles HTTP requests for map operations
 */

exports.clusterMarkers = async (req, res, next) => {
    try {
        const { markers, zoom } = req.body;
        const clusters = mapService.clusterMarkers(markers, zoom);
        res.json({ success: true, data: clusters });
    } catch (error) {
        next(error);
    }
};

exports.generateHeatMap = async (req, res, next) => {
    try {
        const { points, options } = req.body;
        const heatMap = mapService.generateHeatMap(points, options);
        res.json({ success: true, data: heatMap });
    } catch (error) {
        next(error);
    }
};

exports.updatePrivacySettings = async (req, res, next) => {
    try {
        const location = await privacyService.updatePrivacySettings(req.user.id, req.body);
        res.json({ success: true, data: location });
    } catch (error) {
        next(error);
    }
};

exports.getVisibleLocation = async (req, res, next) => {
    try {
        const location = await privacyService.getVisibleLocation(req.user.id, req.params.userId);
        res.json({ success: true, data: location });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
