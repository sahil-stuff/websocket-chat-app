const { businessService } = require('../services');

/**
 * Business Controller
 * Handles HTTP requests for business operations
 */

exports.createBusiness = async (req, res, next) => {
    try {
        const business = await businessService.createBusiness(req.user.id, req.body);
        res.status(201).json({ success: true, data: business });
    } catch (error) {
        next(error);
    }
};

exports.getBusiness = async (req, res, next) => {
    try {
        const business = await businessService.getBusiness(req.params.businessId, req.user.id);
        res.json({ success: true, data: business });
    } catch (error) {
        next(error);
    }
};

exports.getNearbyBusinesses = async (req, res, next) => {
    try {
        const { lat, lng, radius, category, rating, page, limit } = req.query;
        const result = await businessService.getNearbyBusinesses(
            parseFloat(lat),
            parseFloat(lng),
            { radius: radius ? parseInt(radius) : undefined, category, rating: rating ? parseFloat(rating) : undefined },
            { page: parseInt(page) || 1, limit: parseInt(limit) || 20 }
        );
        res.json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

exports.updateBusiness = async (req, res, next) => {
    try {
        const business = await businessService.updateBusiness(req.params.businessId, req.user.id, req.body);
        res.json({ success: true, data: business });
    } catch (error) {
        next(error);
    }
};

exports.deleteBusiness = async (req, res, next) => {
    try {
        await businessService.deleteBusiness(req.params.businessId, req.user.id);
        res.json({ success: true, message: 'Business deleted successfully' });
    } catch (error) {
        next(error);
    }
};

exports.createPromotion = async (req, res, next) => {
    try {
        const promotion = await businessService.createPromotion(req.params.businessId, req.user.id, req.body);
        res.status(201).json({ success: true, data: promotion });
    } catch (error) {
        next(error);
    }
};

exports.getNearbyPromotions = async (req, res, next) => {
    try {
        const { lat, lng } = req.query;
        const promotions = await businessService.getNearbyPromotions(parseFloat(lat), parseFloat(lng), req.user.id);
        res.json({ success: true, data: promotions });
    } catch (error) {
        next(error);
    }
};

exports.addReview = async (req, res, next) => {
    try {
        const review = await businessService.addReview(req.params.businessId, req.user.id, req.body);
        res.status(201).json({ success: true, data: review });
    } catch (error) {
        next(error);
    }
};

exports.getBusinessAnalytics = async (req, res, next) => {
    try {
        const { startDate, endDate } = req.query;
        const analytics = await businessService.getBusinessAnalytics(
            req.params.businessId,
            req.user.id,
            { startDate: startDate ? new Date(startDate) : undefined, endDate: endDate ? new Date(endDate) : undefined }
        );
        res.json({ success: true, data: analytics });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
