/**
 * User Service
 * 
 * Business logic for user-related operations
 * 
 * @module services/userService
 */

const User = require('../models/User');
const FriendRequest = require('../models/FriendRequest');
const logger = require('../utils/logger');

/**
 * Get comprehensive relationship status between two users
 * @param {string} currentUserId - Current user's ID
 * @param {string} targetUserId - Target user's ID
 * @returns {Promise<Object>} Relationship status object
 */
async function getRelationshipStatus(currentUserId, targetUserId) {
    try {
        // Can't have relationship with yourself
        if (currentUserId === targetUserId) {
            return {
                isSelf: true,
                isFriend: false,
                isFollowing: false,
                isFollower: false,
                hasSentFriendRequest: false,
                hasReceivedFriendRequest: false,
                friendRequestId: null
            };
        }

        // Get both users
        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId).select('friends following followers blockedUsers'),
            User.findById(targetUserId).select('friends following followers blockedUsers')
        ]);

        if (!currentUser || !targetUser) {
            throw new Error('User not found');
        }

        // Check if blocked
        const isBlocked = currentUser.blockedUsers.some(id => id.equals(targetUserId));
        const isBlockedBy = targetUser.blockedUsers.some(id => id.equals(currentUserId));

        if (isBlocked || isBlockedBy) {
            return {
                isSelf: false,
                isFriend: false,
                isFollowing: false,
                isFollower: false,
                hasSentFriendRequest: false,
                hasReceivedFriendRequest: false,
                friendRequestId: null,
                isBlocked: true
            };
        }

        // Check friend status (mutual)
        const isFriend = currentUser.friends.some(id => id.equals(targetUserId));

        // Check following status
        const isFollowing = currentUser.following.some(id => id.equals(targetUserId));
        const isFollower = currentUser.followers.some(id => id.equals(targetUserId));

        // Check friend requests
        const [sentRequest, receivedRequest] = await Promise.all([
            FriendRequest.findOne({
                from: currentUserId,
                to: targetUserId,
                status: 'pending'
            }),
            FriendRequest.findOne({
                from: targetUserId,
                to: currentUserId,
                status: 'pending'
            })
        ]);

        return {
            isSelf: false,
            isFriend,
            isFollowing,
            isFollower,
            hasSentFriendRequest: !!sentRequest,
            hasReceivedFriendRequest: !!receivedRequest,
            friendRequestId: receivedRequest?._id?.toString() || null,
            isBlocked: false
        };

    } catch (error) {
        logger.error('[UserService] Get relationship status error:', error);
        throw error;
    }
}

/**
 * Follow a user
 * @param {string} currentUserId - Current user's ID
 * @param {string} targetUserId - Target user's ID
 * @returns {Promise<Object>} Result object
 */
async function followUser(currentUserId, targetUserId) {
    try {
        if (currentUserId === targetUserId) {
            throw new Error('Cannot follow yourself');
        }

        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId),
            User.findById(targetUserId)
        ]);

        if (!targetUser) {
            throw new Error('User not found');
        }

        // Check if blocked
        if (currentUser.isBlocked(targetUserId) || targetUser.isBlocked(currentUserId)) {
            throw new Error('Cannot follow this user');
        }

        // Check if already following
        if (currentUser.following.some(id => id.equals(targetUserId))) {
            throw new Error('Already following this user');
        }

        // Add to following/followers
        await currentUser.follow(targetUserId);

        // Create notification for the followed user
        const notificationService = require('./notificationService');
        try {
            await notificationService.createNotification({
                recipient: targetUserId,
                sender: currentUserId,
                type: 'follow',
                title: 'New Follower',
                message: `@${currentUser.handle} started following you`,
                actionUrl: `/profile/${currentUser.handle}`,
                actionType: 'navigate',
                priority: 'normal',
                icon: 'user-plus',
                color: '#10b981'
            });
            logger.info(`[UserService] Follow notification created for user ${targetUserId}`);
        } catch (notifError) {
            logger.error('[UserService] Failed to create follow notification:', notifError);
            // Don't fail the follow operation if notification fails
        }

        // Emit WebSocket event
        if (global.io) {
            global.io.to(`user:${targetUserId}`).emit('user:followed', {
                followerId: currentUserId,
                followerHandle: currentUser.handle,
                followerName: currentUser.name,
                followerAvatar: currentUser.avatar,
                followedId: targetUserId,
                followersCount: targetUser.followersCount + 1,
                timestamp: new Date()
            });
        }

        logger.info(`[UserService] User ${currentUserId} followed user ${targetUserId}`);

        return {
            success: true,
            message: 'User followed successfully'
        };

    } catch (error) {
        logger.error('[UserService] Follow user error:', error);
        throw error;
    }
}

/**
 * Unfollow a user
 * @param {string} currentUserId - Current user's ID
 * @param {string} targetUserId - Target user's ID
 * @returns {Promise<Object>} Result object
 */
async function unfollowUser(currentUserId, targetUserId) {
    try {
        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId),
            User.findById(targetUserId)
        ]);

        if (!targetUser) {
            throw new Error('User not found');
        }

        // Check if following
        if (!currentUser.following.some(id => id.equals(targetUserId))) {
            throw new Error('Not following this user');
        }

        // Remove from following/followers
        await currentUser.unfollow(targetUserId);

        // Emit WebSocket event
        if (global.io) {
            global.io.to(`user:${targetUserId}`).emit('user:unfollowed', {
                followerId: currentUserId,
                followedId: targetUserId,
                followersCount: Math.max(0, targetUser.followersCount - 1),
                timestamp: new Date()
            });
        }

        logger.info(`[UserService] User ${currentUserId} unfollowed user ${targetUserId}`);

        return {
            success: true,
            message: 'User unfollowed successfully'
        };

    } catch (error) {
        logger.error('[UserService] Unfollow user error:', error);
        throw error;
    }
}

module.exports = {
    getRelationshipStatus,
    followUser,
    unfollowUser
};
