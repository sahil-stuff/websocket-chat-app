/**
 * Privacy Service
 * 
 * Handles location privacy and visibility controls
 * 
 * @module services/privacyService
 */

const { Location, User } = require('../models');
const { NotFoundError } = require('../utils/errors');
const logger = require('../utils/logger');

class PrivacyService {
    async updatePrivacySettings(userId, settings) {
        try {
            const location = await Location.getUserLocation(userId);
            if (!location) throw new NotFoundError('Location not found');

            if (settings.discoveryEnabled !== undefined) {
                location.discoveryEnabled = settings.discoveryEnabled;
            }
            if (settings.discoveryRadius !== undefined) {
                location.discoveryRadius = settings.discoveryRadius;
            }
            if (settings.isApproximate !== undefined) {
                location.isApproximate = settings.isApproximate;
            }
            if (settings.blurRadius !== undefined) {
                location.blurRadius = settings.blurRadius;
            }
            if (settings.visibility !== undefined) {
                location.visibility = settings.visibility;
            }

            await location.save();

            logger.info('Privacy settings updated', { userId });
            return location;
        } catch (error) {
            logger.error('Error updating privacy settings', { error: error.message, userId });
            throw error;
        }
    }

    calculateApproximateLocation(exactLocation, blurRadius) {
        const angle = Math.random() * 2 * Math.PI;
        const distance = Math.random() * blurRadius;

        const deltaLat = (distance / 111000) * Math.cos(angle);
        const deltaLng = (distance / (111000 * Math.cos(exactLocation.latitude * Math.PI / 180))) * Math.sin(angle);

        return {
            latitude: exactLocation.latitude + deltaLat,
            longitude: exactLocation.longitude + deltaLng,
            accuracy: blurRadius,
            isApproximate: true
        };
    }

    async canUserSeeLocation(viewerId, targetUserId) {
        try {
            const targetLocation = await Location.getUserLocation(targetUserId);
            if (!targetLocation) return false;

            // Check visibility settings
            if (targetLocation.visibility === 'nobody') return false;
            if (targetLocation.visibility === 'everyone') return true;

            // Check if friends
            const Friendship = require('../models/Friendship');
            const areFriends = await Friendship.areFriends(viewerId, targetUserId);
            
            if (targetLocation.visibility === 'friends') return areFriends;

            // Check specific sharing
            const isShared = targetLocation.sharedWith.some(s => 
                s.user && s.user.equals(viewerId) && 
                (!s.expiresAt || s.expiresAt > new Date())
            );

            return isShared;
        } catch (error) {
            logger.error('Error checking location visibility', { error: error.message, viewerId, targetUserId });
            return false;
        }
    }

    async getVisibleLocation(viewerId, targetUserId) {
        try {
            const canSee = await this.canUserSeeLocation(viewerId, targetUserId);
            if (!canSee) return null;

            const location = await Location.getUserLocation(targetUserId);
            if (!location) return null;

            if (location.isApproximate && location.blurRadius > 0) {
                return this.calculateApproximateLocation(location, location.blurRadius);
            }

            return {
                latitude: location.latitude,
                longitude: location.longitude,
                accuracy: location.accuracy,
                lastUpdate: location.lastUpdate
            };
        } catch (error) {
            logger.error('Error getting visible location', { error: error.message, viewerId, targetUserId });
            return null;
        }
    }
}

module.exports = new PrivacyService();
