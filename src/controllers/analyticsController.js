const { analyticsService } = require('../services');

/**
 * Analytics Controller
 * Handles HTTP requests for analytics operations
 */

exports.getUserAnalytics = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const analytics = await analyticsService.getUserAnalytics(
            req.user.id,
            startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            endDate ? new Date(endDate) : new Date()
        );
        res.json({ success: true, data: analytics });
    } catch (error) {
        next(error);
    }
};

exports.getBusinessAnalytics = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const analytics = await analyticsService.getBusinessAnalytics(
            req.params.businessId,
            req.user.id,
            startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            endDate ? new Date(endDate) : new Date()
        );
        res.json({ success: true, data: analytics });
    } catch (error) {
        next(error);
    }
};

exports.getPlatformAnalytics = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const analytics = await analyticsService.getPlatformAnalytics(
            startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            endDate ? new Date(endDate) : new Date()
        );
        res.json({ success: true, data: analytics });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
