/**
 * Analytics Service
 * 
 * Handles analytics aggregation and insights
 * 
 * @module services/analyticsService
 */

const { LocationAnalytics, Business, Event } = require('../models');
const { NotFoundError } = require('../utils/errors');
const logger = require('../utils/logger');

class AnalyticsService {
    async getUserAnalytics(userId, startDate, endDate) {
        try {
            const analytics = await LocationAnalytics.getUserAnalytics(userId, startDate, endDate);

            const summary = {
                discovery: {
                    views: 0,
                    likes: 0,
                    matches: 0
                },
                location: {
                    locationsVisited: 0,
                    distanceTraveled: 0
                },
                business: {
                    businessesViewed: 0,
                    promotionsViewed: 0,
                    promotionsRedeemed: 0
                },
                events: {
                    eventsViewed: 0,
                    eventsAttended: 0
                },
                geofences: {
                    entered: 0,
                    exited: 0
                }
            };

            analytics.forEach(day => {
                summary.discovery.views += day.discoveryViews;
                summary.discovery.likes += day.discoveryLikes;
                summary.discovery.matches += day.discoveryMatches;
                summary.location.locationsVisited += day.locationsVisited;
                summary.location.distanceTraveled += day.distanceTraveled;
                summary.business.businessesViewed += day.businessesViewed;
                summary.business.promotionsViewed += day.promotionsViewed;
                summary.business.promotionsRedeemed += day.promotionsRedeemed;
                summary.events.eventsViewed += day.eventsViewed;
                summary.events.eventsAttended += day.eventsAttended;
                summary.geofences.entered += day.geofencesEntered;
                summary.geofences.exited += day.geofencesExited;
            });

            return {
                summary,
                daily: analytics
            };
        } catch (error) {
            logger.error('Error getting user analytics', { error: error.message, userId });
            throw error;
        }
    }

    async getBusinessAnalytics(businessId, userId, startDate, endDate) {
        try {
            const business = await Business.findById(businessId);
            if (!business) throw new NotFoundError('Business not found');
            if (!business.owner.equals(userId)) throw new ForbiddenError('Not your business');

            // This would be expanded with more detailed analytics
            return {
                views: business.viewCount,
                checkIns: business.checkInCount,
                rating: business.rating,
                reviewCount: business.reviewCount
            };
        } catch (error) {
            logger.error('Error getting business analytics', { error: error.message, businessId });
            throw error;
        }
    }

    async getPlatformAnalytics(startDate, endDate) {
        try {
            const analytics = await LocationAnalytics.aggregate([
                {
                    $match: {
                        date: { $gte: startDate, $lte: endDate }
                    }
                },
                {
                    $group: {
                        _id: null,
                        totalDiscoveryViews: { $sum: '$discoveryViews' },
                        totalMatches: { $sum: '$discoveryMatches' },
                        totalBusinessViews: { $sum: '$businessesViewed' },
                        totalEventViews: { $sum: '$eventsViewed' },
                        totalPromotionRedemptions: { $sum: '$promotionsRedeemed' }
                    }
                }
            ]);

            return analytics[0] || {};
        } catch (error) {
            logger.error('Error getting platform analytics', { error: error.message });
            throw error;
        }
    }
}

module.exports = new AnalyticsService();
