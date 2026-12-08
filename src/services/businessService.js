/**
 * Business Service
 * Contains all business logic for business operations
 */

const Business = require('../models/Business');
const Review = require('../models/Review');
const logger = require('../utils/logger');

/**
 * List businesses with filters and pagination
 */
exports.listBusinesses = async (filters, options, user) => {
  const query = { isActive: true };

  // Apply filters
  if (filters.search) {
    query.$text = { $search: filters.search };
  }

  if (filters.category) {
    query.category = filters.category;
  }

  if (filters.subcategory) {
    query.subcategory = filters.subcategory;
  }

  if (filters.minRating) {
    query.rating = { $gte: filters.minRating };
  }

  if (filters.hasPromotions) {
    query['promotions.0'] = { $exists: true };
    query['promotions.isActive'] = true;
    query['promotions.startDate'] = { $lte: new Date() };
    query['promotions.endDate'] = { $gte: new Date() };
  }

  // Sort options
  let sort = {};
  switch (options.sort) {
    case 'rating':
      sort = { rating: -1, reviewCount: -1 };
      break;
    case 'newest':
      sort = { createdAt: -1 };
      break;
    case 'name':
    default:
      sort = { name: 1 };
  }

  // Pagination
  const page = options.page || 1;
  const limit = options.limit || 20;
  const skip = (page - 1) * limit;

  const [businesses, total] = await Promise.all([
    Business.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name handle avatar')
      .lean(),
    Business.countDocuments(query)
  ]);

  return {
    businesses,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit)
  };
};

/**
 * Get nearby businesses
 */
exports.getNearbyBusinesses = async (lat, lng, radius, filters = {}) => {
  const query = {
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [lng, lat]
        },
        $maxDistance: radius
      }
    },
    isActive: true,
    mapVisibility: { $ne: false }
  };

  if (filters.category) {
    query.category = filters.category;
  }

  try {
    await Business.createIndexes();
  } catch (_) {}

  const businesses = await Business.find(query)
    .limit(filters.limit || 50)
    .populate('owner', 'name handle avatar')
    .lean();

  // Add distance to each business
  businesses.forEach(business => {
    if (business.location && business.location.coordinates) {
      const [busLng, busLat] = business.location.coordinates;
      business.distance = calculateDistance(lat, lng, busLat, busLng);
    }
  });

  return businesses;
};

/**
 * Get business by ID
 */
exports.getBusinessById = async (id, user) => {
  const business = await Business.findOne({ _id: id, isActive: true })
    .populate('owner', 'name handle avatar')
    .lean();

  if (!business) {
    return null;
  }

  // Add active promotions
  business.activePromotions = business.promotions ? business.promotions.filter(promo => {
    const now = new Date();
    return promo.isActive &&
           promo.startDate <= now &&
           promo.endDate >= now &&
           (!promo.maxRedemptions || promo.currentRedemptions < promo.maxRedemptions);
  }) : [];

  // Check if open now
  business.isOpenNow = isBusinessOpen(business);

  return business;
};

const PROTECTED_BUSINESS_FIELDS = [
  'isVerified',
  'isPremium',
  'rating',
  'reviewCount',
  'viewCount',
  'checkInCount',
  'isActive',
  '__v',
  'promotions',
];

function stripProtectedFields(payload, extraFields = []) {
  const sanitized = { ...payload };
  for (const field of [...PROTECTED_BUSINESS_FIELDS, ...extraFields]) {
    delete sanitized[field];
  }
  return sanitized;
}

/**
 * Create business
 */
exports.createBusiness = async (businessData) => {
  const sanitizedData = stripProtectedFields(businessData);

  // Validate required fields
  if (!sanitizedData.name || !sanitizedData.category) {
    throw new Error('Name and category are required');
  }

  if (!sanitizedData.owner) {
    throw new Error('Owner user ID is required');
  }

  if (!sanitizedData.location || !sanitizedData.location.coordinates || sanitizedData.location.coordinates.length !== 2) {
    throw new Error('Valid location coordinates [longitude, latitude] are required');
  }

  // Default mapVisibility to true so new listings appear on the map engine
  if (sanitizedData.mapVisibility === undefined) {
    sanitizedData.mapVisibility = true;
  }

  // Prevent duplicate active listing for same owner + name + coordinates
  const [lng, lat] = sanitizedData.location.coordinates;
  const duplicate = await Business.findOne({
    owner: sanitizedData.owner,
    name: sanitizedData.name.trim(),
    isActive: true,
    'location.coordinates.0': { $gte: lng - 0.0001, $lte: lng + 0.0001 },
    'location.coordinates.1': { $gte: lat - 0.0001, $lte: lat + 0.0001 },
  }).lean();
  if (duplicate) {
    const err = new Error('A matching active business already exists at this location');
    err.statusCode = 409;
    throw err;
  }

  const business = new Business(sanitizedData);
  await business.save();

  return business;
};

/**
 * Update business
 */
exports.updateBusiness = async (id, updates, userId) => {
  const business = await Business.findById(id);

  if (!business || !business.isActive) {
    return null;
  }

  if (String(business.owner) !== String(userId)) {
    const err = new Error('Forbidden: not authorized to update this business');
    err.statusCode = 403;
    throw err;
  }

  if (updates.__v !== undefined && Number(updates.__v) !== business.__v) {
    const err = new Error('Conflict: business has been modified concurrently');
    err.statusCode = 409;
    throw err;
  }

  // Don't allow updating privileged or immutable fields
  const safeUpdates = stripProtectedFields(updates, ['owner']);

  Object.assign(business, safeUpdates);
  try {
    await business.save();
  } catch (saveErr) {
    if (saveErr.name === 'VersionError') {
      const err = new Error('Conflict: business has been modified concurrently');
      err.statusCode = 409;
      throw err;
    }
    throw saveErr;
  }

  return business;
};

/**
 * Delete business (soft delete)
 */
exports.deleteBusiness = async (id, userId) => {
  const business = await Business.findById(id);

  if (!business || !business.isActive) {
    return false;
  }

  if (String(business.owner) !== String(userId)) {
    const err = new Error('Forbidden: not authorized to delete this business');
    err.statusCode = 403;
    throw err;
  }

  business.isActive = false;
  await business.save();

  return true;
};

/**
 * Add promotion
 */
exports.addPromotion = async (businessId, promotionData, userId) => {
  const business = await Business.findById(businessId);

  if (!business || !business.isActive) {
    return null;
  }

  if (String(business.owner) !== String(userId)) {
    const err = new Error('Forbidden: not authorized to add promotions to this business');
    err.statusCode = 403;
    throw err;
  }

  // Validate promotion data
  if (!promotionData.title || !promotionData.startDate || !promotionData.endDate) {
    throw new Error('Title, start date, and end date are required');
  }

  const promotion = await business.addPromotion(promotionData);

  return promotion;
};

/**
 * Redeem promotion
 */
exports.redeemPromotion = async (businessId, promoId, userId) => {
  const business = await Business.findById(businessId);

  if (!business) {
    return { success: false, message: 'Business not found' };
  }

  try {
    const promotion = await business.redeemPromotion(promoId);

    logger.info('Promotion redeemed', { businessId, promoId, userId });

    return {
      success: true,
      data: promotion,
      message: 'Promotion redeemed successfully'
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
};

/**
 * Add review
 */
exports.addReview = async (businessId, reviewData) => {
  const business = await Business.findById(businessId);

  if (!business) {
    throw new Error('Business not found');
  }

  // Check if user already reviewed
  const existingReview = await Review.findOne({
    business: businessId,
    user: reviewData.userId
  });

  if (existingReview) {
    throw new Error('You have already reviewed this business');
  }

  // Create review
  const review = new Review({
    business: businessId,
    user: reviewData.userId,
    rating: reviewData.rating,
    comment: reviewData.comment
  });

  await review.save();

  // Update business rating
  await business.updateRating(reviewData.rating);

  return review;
};

/**
 * Get reviews
 */
exports.getReviews = async (businessId, options) => {
  const page = options.page || 1;
  const limit = options.limit || 10;
  const skip = (page - 1) * limit;

  const [reviews, total] = await Promise.all([
    Review.find({ business: businessId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name handle avatar')
      .lean(),
    Review.countDocuments({ business: businessId })
  ]);

  return {
    reviews,
    page,
    limit,
    total,
    pages: Math.ceil(total / limit)
  };
};

/**
 * Check in to business
 */
exports.checkIn = async (businessId, userId) => {
  const business = await Business.findById(businessId);

  if (!business) {
    throw new Error('Business not found');
  }

  business.checkInCount += 1;
  await business.save();

  return {
    businessId,
    userId,
    checkInCount: business.checkInCount,
    timestamp: new Date()
  };
};

/**
 * Increment view count
 */
exports.incrementView = async (businessId) => {
  await Business.findByIdAndUpdate(businessId, {
    $inc: { viewCount: 1 }
  });
};

/**
 * Helper: Calculate distance between two points (Haversine formula)
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c); // Distance in meters
}

/**
 * Helper: Check if business is open now
 */
function isBusinessOpen(business) {
  if (!business.hours || business.hours.length === 0) {
    return false;
  }

  const now = new Date();
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const currentDay = dayNames[now.getDay()];

  const todayHours = business.hours.find(h => h.day === currentDay);
  if (!todayHours || todayHours.closed) {
    return false;
  }

  const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
  return currentTime >= todayHours.open && currentTime <= todayHours.close;
}
