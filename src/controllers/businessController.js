/**
 * Business Controller
 * Handles HTTP requests for business operations
 */

const businessService = require('../services/businessService');
const logger = require('../utils/logger');

/**
 * List businesses with filters
 */
exports.listBusinesses = async (req, res, next) => {
  try {
    const {
      search,
      category,
      subcategory,
      minRating,
      hasPromotions,
      isOpen,
      sort = 'name',
      page = 1,
      limit = 20
    } = req.query;

    const filters = {
      search,
      category,
      subcategory,
      minRating: minRating ? parseFloat(minRating) : undefined,
      hasPromotions: hasPromotions === 'true',
      isOpen: isOpen === 'true',
      isActive: true
    };

    const options = {
      sort,
      page: parseInt(page),
      limit: parseInt(limit)
    };

    const result = await businessService.listBusinesses(filters, options, req.user);

    res.json({
      success: true,
      data: result.businesses,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        pages: result.pages
      }
    });
  } catch (error) {
    logger.error('Error listing businesses', { error: error.message });
    next(error);
  }
};

/**
 * Get nearby businesses
 */
exports.getNearbyBusinesses = async (req, res, next) => {
  try {
    const { lat, lng, radius = 5000, category, limit = 50 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({
        success: false,
        message: 'Latitude and longitude are required'
      });
    }

    const businesses = await businessService.getNearbyBusinesses(
      parseFloat(lat),
      parseFloat(lng),
      parseInt(radius),
      { category, limit: parseInt(limit) }
    );

    res.json({
      success: true,
      data: businesses
    });
  } catch (error) {
    logger.error('Error getting nearby businesses', { error: error.message });
    next(error);
  }
};

/**
 * Get business by ID
 */
exports.getBusinessById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const business = await businessService.getBusinessById(id, req.user);

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business not found'
      });
    }

    res.json({
      success: true,
      data: business
    });
  } catch (error) {
    logger.error('Error getting business', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Create business
 */
exports.createBusiness = async (req, res, next) => {
  try {
    const User = require('../models/User');
    let userId = req.user?.id || req.user?._id || req.user?.userId;
    if (!userId && req.user?.handle) {
      const u = await User.findOne({ handle: req.user.handle });
      if (u) userId = u._id;
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Owner is required. Please authenticate.'
      });
    }

    const businessData = {
      ...req.body,
      owner: userId
    };

    const business = await businessService.createBusiness(businessData);

    logger.info('Business created', { businessId: business._id, owner: userId });

    const io = req.app.get('io');
    const serialized = business.toObject ? business.toObject() : business;
    io?.emit('business:created', business);
    io?.emit('map:marker-created', {
        type: 'business',
        ...serialized
    });
    io?.emit('marker:created', {
        type: 'business',
        ...serialized
    });

    res.status(201).json({
      success: true,
      data: business,
      message: 'Business created successfully'
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }
    logger.error('Error creating business', { error: error.message, userId: req.user?.id });
    next(error);
  }
};

/**
 * Update business
 */
exports.updateBusiness = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    const business = await businessService.updateBusiness(id, updates, userId);

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business not found'
      });
    }

    const io = req.app.get('io');
    io?.to(`business:${id}`).emit('business:updated', {
      businessId: id,
      updates: business,
      timestamp: new Date()
    });
    if (business.mapVisibility === false || business.isActive === false) {
      io?.emit('entity:revoked', { id: String(id), type: 'business' });
    } else {
      const serialized = business.toObject ? business.toObject() : business;
      io?.emit('marker:created', { type: 'business', ...serialized });
    }

    logger.info('Business updated', { businessId: id, userId });

    res.json({
      success: true,
      data: business,
      message: 'Business updated successfully'
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }
    logger.error('Error updating business', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Delete business
 */
exports.deleteBusiness = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id || req.user?._id || req.user?.userId;

    const deleted = await businessService.deleteBusiness(id, userId);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Business not found'
      });
    }

    const io = req.app.get('io');
    io?.emit('entity:revoked', { id: String(id), type: 'business' });
    io?.to(`business:${id}`).emit('business:deleted', { businessId: id });

    logger.info('Business deleted', { businessId: id, userId });

    res.json({
      success: true,
      message: 'Business deleted successfully'
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message
      });
    }
    logger.error('Error deleting business', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Get active promotions for a business
 */
exports.getPromotions = async (req, res, next) => {
  try {
    const { id } = req.params;
    const Business = require('../models/Business');
    const business = await Business.findById(id);

    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business not found'
      });
    }

    const promotions = typeof business.getActivePromotions === 'function'
      ? business.getActivePromotions()
      : (business.promotions || []).filter(p => p.isActive);

    res.json({
      success: true,
      data: promotions,
      count: promotions.length
    });
  } catch (error) {
    logger.error('Error getting promotions', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Toggle favorite status for a business
 */
exports.toggleFavorite = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id || req.user?._id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const Business = require('../models/Business');
    const business = await Business.findById(id);
    if (!business) {
      return res.status(404).json({
        success: false,
        message: 'Business not found'
      });
    }

    const list = Array.isArray(business.favoritedBy) ? business.favoritedBy : [];
    const idx = list.findIndex(uid => String(uid) === String(userId));
    let isFavorited;

    if (idx >= 0) {
      list.splice(idx, 1);
      isFavorited = false;
    } else {
      list.push(userId);
      isFavorited = true;
    }

    business.favoritedBy = list;
    await business.save();

    res.json({
      success: true,
      isFavorited,
      favoritesCount: list.length
    });
  } catch (error) {
    logger.error('Error toggling business favorite', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Add promotion
 */
exports.addPromotion = async (req, res, next) => {
  try {
    const { id } = req.params;
    const promotionData = req.body;

    const promotion = await businessService.addPromotion(id, promotionData, (req.user?.id || req.user?._id || req.user?.userId));

    if (!promotion) {
      return res.status(404).json({
        success: false,
        message: 'Business not found or unauthorized'
      });
    }

    logger.info('Promotion added', { businessId: id, promotionId: promotion._id });

    res.status(201).json({
      success: true,
      data: promotion,
      message: 'Promotion added successfully'
    });
  } catch (error) {
    logger.error('Error adding promotion', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Redeem promotion
 */
exports.redeemPromotion = async (req, res, next) => {
  try {
    const { id, promoId } = req.params;

    const result = await businessService.redeemPromotion(id, promoId, (req.user?.id || req.user?._id || req.user?.userId));

    if (!result.success) {
      return res.status(400).json(result);
    }

    logger.info('Promotion redeemed', { businessId: id, promotionId: promoId, userId: (req.user?.id || req.user?._id || req.user?.userId) });

    res.json(result);
  } catch (error) {
    logger.error('Error redeeming promotion', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Add review
 */
exports.addReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rating, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5'
      });
    }

    const review = await businessService.addReview(id, {
      userId: (req.user?.id || req.user?._id || req.user?.userId),
      rating,
      comment
    });

    logger.info('Review added', { businessId: id, userId: (req.user?.id || req.user?._id || req.user?.userId), rating });

    res.status(201).json({
      success: true,
      data: review,
      message: 'Review added successfully'
    });
  } catch (error) {
    logger.error('Error adding review', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Get reviews
 */
exports.getReviews = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const result = await businessService.getReviews(id, {
      page: parseInt(page),
      limit: parseInt(limit)
    });

    res.json({
      success: true,
      data: result.reviews,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        pages: result.pages
      }
    });
  } catch (error) {
    logger.error('Error getting reviews', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Check in to business
 */
exports.checkIn = async (req, res, next) => {
  try {
    const { id } = req.params;

    const result = await businessService.checkIn(id, (req.user?.id || req.user?._id || req.user?.userId));

    logger.info('User checked in', { businessId: id, userId: (req.user?.id || req.user?._id || req.user?.userId) });

    res.json({
      success: true,
      data: result,
      message: 'Checked in successfully'
    });
  } catch (error) {
    logger.error('Error checking in', { error: error.message, businessId: req.params.id });
    next(error);
  }
};

/**
 * Increment view count
 */
exports.incrementView = async (req, res, next) => {
  try {
    const { id } = req.params;

    await businessService.incrementView(id);

    res.json({
      success: true,
      message: 'View recorded'
    });
  } catch (error) {
    logger.error('Error incrementing view', { error: error.message, businessId: req.params.id });
    next(error);
  }
};
