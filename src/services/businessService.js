/**
 * Business Service
 * 
 * Handles business listings, promotions, and reviews
 * 
 * @module services/businessService
 */

const { Business, Promotion, Review, User, LocationAnalytics } = require('../models');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

class BusinessService {
    /**
     * Create a new business
     */
    async createBusiness(ownerId, data) {
        try {
            const owner = await User.findById(ownerId);
            if (!owner) {
                throw new NotFoundError('User not found');
            }

            const business = await Business.create({
                owner: ownerId,
                name: data.name,
                description: data.description,
                category: data.category,
                subcategory: data.subcategory,
                location: {
                    type: 'Point',
                    coordinates: [data.location.longitude, data.location.latitude]
                },
                address: data.address,
                phone: data.phone,
                email: data.email,
                website: data.website,
                socialLinks: data.socialLinks,
                hours: data.hours,
                photos: data.photos || [],
                logo: data.logo,
                coverImage: data.coverImage
            });

            logger.info('Business created', { businessId: business._id, ownerId });

            return business;
        } catch (error) {
            logger.error('Error creating business', { error: error.message, ownerId });
            throw error;
        }
    }

    /**
     * Get business by ID
     */
    async getBusiness(businessId, userId = null) {
        try {
            const business = await Business.findById(businessId)
                .populate('owner', 'name handle avatar')
                .lean();

            if (!business) {
                throw new NotFoundError('Business not found');
            }

            // Increment view count
            if (userId) {
                await Business.findByIdAndUpdate(businessId, { $inc: { viewCount: 1 } });
                await LocationAnalytics.incrementMetric(userId, 'businessesViewed');
            }

            return business;
        } catch (error) {
            logger.error('Error getting business', { error: error.message, businessId });
            throw error;
        }
    }

    /**
     * Get nearby businesses
     */
    async getNearbyBusinesses(lat, lng, filters = {}, pagination = {}) {
        try {
            const { page = 1, limit = 20 } = pagination;
            const skip = (page - 1) * limit;
            const radius = filters.radius || 5000; // Default 5km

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
                isActive: true
            };

            // Apply filters
            if (filters.category) query.category = filters.category;
            if (filters.rating) query.rating = { $gte: filters.rating };
            if (filters.isPremium !== undefined) query.isPremium = filters.isPremium;

            const businesses = await Business.find(query)
                .skip(skip)
                .limit(limit)
                .lean();

            const total = await Business.countDocuments(query);

            return {
                businesses,
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit)
                }
            };
        } catch (error) {
            logger.error('Error getting nearby businesses', { error: error.message, lat, lng });
            throw error;
        }
    }

    /**
     * Update business
     */
    async updateBusiness(businessId, userId, updates) {
        try {
            const business = await Business.findById(businessId);
            if (!business) {
                throw new NotFoundError('Business not found');
            }

            if (!business.owner.equals(userId)) {
                throw new ForbiddenError('You do not own this business');
            }

            const allowedUpdates = ['name', 'description', 'category', 'subcategory', 'address', 
                                   'phone', 'email', 'website', 'socialLinks', 'hours', 'photos', 
                                   'logo', 'coverImage'];
            
            allowedUpdates.forEach(field => {
                if (updates[field] !== undefined) {
                    business[field] = updates[field];
                }
            });

            await business.save();

            logger.info('Business updated', { businessId, userId });

            return business;
        } catch (error) {
            logger.error('Error updating business', { error: error.message, businessId, userId });
            throw error;
        }
    }

    /**
     * Delete business
     */
    async deleteBusiness(businessId, userId) {
        try {
            const business = await Business.findById(businessId);
            if (!business) {
                throw new NotFoundError('Business not found');
            }

            if (!business.owner.equals(userId)) {
                throw new ForbiddenError('You do not own this business');
            }

            business.isActive = false;
            await business.save();

            logger.info('Business deleted', { businessId, userId });

            return business;
        } catch (error) {
            logger.error('Error deleting business', { error: error.message, businessId, userId });
            throw error;
        }
    }

    /**
     * Create promotion
     */
    async createPromotion(businessId, userId, data) {
        try {
            const business = await Business.findById(businessId);
            if (!business) {
                throw new NotFoundError('Business not found');
            }

            if (!business.owner.equals(userId)) {
                throw new ForbiddenError('You do not own this business');
            }

            const promotion = await Promotion.create({
                business: businessId,
                title: data.title,
                description: data.description,
                discountType: data.discountType,
                discountValue: data.discountValue,
                geofence: data.geofence,
                startDate: data.startDate,
                endDate: data.endDate,
                maxRedemptions: data.maxRedemptions,
                maxRedemptionsPerUser: data.maxRedemptionsPerUser,
                targetAudience: data.targetAudience,
                image: data.image
            });

            logger.info('Promotion created', { promotionId: promotion._id, businessId });

            return promotion;
        } catch (error) {
            logger.error('Error creating promotion', { error: error.message, businessId });
            throw error;
        }
    }

    /**
     * Get nearby promotions
     */
    async getNearbyPromotions(lat, lng, userId = null) {
        try {
            const now = new Date();
            
            // Find active promotions
            const promotions = await Promotion.find({
                isActive: true,
                startDate: { $lte: now },
                endDate: { $gte: now }
            }).populate('business', 'name logo location');

            // Filter by geofence distance
            const nearbyPromotions = promotions.filter(promo => {
                const distance = this.calculateDistance(
                    lat,
                    lng,
                    promo.geofence.center.latitude,
                    promo.geofence.center.longitude
                );
                return distance <= promo.geofence.radius;
            });

            // Track analytics
            if (userId && nearbyPromotions.length > 0) {
                await LocationAnalytics.incrementMetric(userId, 'promotionsViewed', nearbyPromotions.length);
            }

            return nearbyPromotions;
        } catch (error) {
            logger.error('Error getting nearby promotions', { error: error.message, lat, lng });
            throw error;
        }
    }

    /**
     * Add review
     */
    async addReview(businessId, userId, data) {
        try {
            const business = await Business.findById(businessId);
            if (!business) {
                throw new NotFoundError('Business not found');
            }

            // Check if user already reviewed
            const existing = await Review.findOne({ business: businessId, user: userId });
            if (existing) {
                throw new ValidationError('You have already reviewed this business');
            }

            const review = await Review.create({
                business: businessId,
                user: userId,
                rating: data.rating,
                title: data.title,
                comment: data.comment,
                photos: data.photos || [],
                visitDate: data.visitDate
            });

            logger.info('Review added', { reviewId: review._id, businessId, userId });

            return review;
        } catch (error) {
            logger.error('Error adding review', { error: error.message, businessId, userId });
            throw error;
        }
    }

    /**
     * Get business analytics
     */
    async getBusinessAnalytics(businessId, userId, dateRange = {}) {
        try {
            const business = await Business.findById(businessId);
            if (!business) {
                throw new NotFoundError('Business not found');
            }

            if (!business.owner.equals(userId)) {
                throw new ForbiddenError('You do not own this business');
            }

            const analytics = {
                views: business.viewCount,
                checkIns: business.checkInCount,
                rating: business.rating,
                reviewCount: business.reviewCount
            };

            // Get promotion stats
            const promotions = await Promotion.find({ business: businessId });
            analytics.promotions = {
                total: promotions.length,
                active: promotions.filter(p => p.isActive).length,
                totalImpressions: promotions.reduce((sum, p) => sum + p.impressions, 0),
                totalClicks: promotions.reduce((sum, p) => sum + p.clicks, 0),
                totalRedemptions: promotions.reduce((sum, p) => sum + p.redemptionsUsed, 0)
            };

            return analytics;
        } catch (error) {
            logger.error('Error getting business analytics', { error: error.message, businessId });
            throw error;
        }
    }

    /**
     * Helper: Calculate distance
     */
    calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371000;
        const φ1 = lat1 * Math.PI / 180;
        const φ2 = lat2 * Math.PI / 180;
        const Δφ = (lat2 - lat1) * Math.PI / 180;
        const Δλ = (lon2 - lon1) * Math.PI / 180;

        const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ/2) * Math.sin(Δλ/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        return R * c;
    }
}

module.exports = new BusinessService();
