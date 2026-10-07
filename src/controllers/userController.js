/**
 * User Controller
 * 
 * Handles user profile management, social features, and user discovery
 * 
 * @module controllers/userController
 */

const User = require('../models/User');
const userService = require('../services/userService');
const logger = require('../utils/logger');

/**
 * Get relationship status with another user
 * GET /api/users/:userId/relationship
 */
exports.getRelationshipStatus = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user.id;

        const relationship = await userService.getRelationshipStatus(currentUserId, userId);

        res.json({
            success: true,
            data: { relationship }
        });

    } catch (error) {
        logger.error('[UserController] Get relationship status error:', error);
        next(error);
    }
};

/**
 * Follow user
 * POST /api/users/:userId/follow
 */
exports.followUser = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user.id;

        const result = await userService.followUser(currentUserId, userId);

        res.json({
            success: true,
            message: result.message
        });

    } catch (error) {
        logger.error('[UserController] Follow user error:', error);
        
        if (error.message === 'Cannot follow yourself' || 
            error.message === 'Already following this user' ||
            error.message === 'Cannot follow this user') {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        if (error.message === 'User not found') {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
};

/**
 * Unfollow user
 * DELETE /api/users/:userId/follow
 */
exports.unfollowUser = async (req, res, next) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user.id;

        const result = await userService.unfollowUser(currentUserId, userId);

        res.json({
            success: true,
            message: result.message
        });

    } catch (error) {
        logger.error('[UserController] Unfollow user error:', error);
        
        if (error.message === 'Not following this user') {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        if (error.message === 'User not found') {
            return res.status(404).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
};

/**
 * Get user profile by handle or ID
 * GET /api/users/:identifier
 */
exports.getUserProfile = async (req, res) => {
    try {
        const { identifier } = req.params;
        const currentUserId = req.user?.id;
        
        console.log('Getting profile for:', identifier, 'by user:', currentUserId);
        
        // Find by handle or ID
        let user;
        if (identifier.match(/^[0-9a-fA-F]{24}$/)) {
            user = await User.findById(identifier);
        } else {
            user = await User.findByHandle(identifier);
        }
        
        console.log('User found:', !!user, 'accountStatus:', user?.accountStatus);
        
        if (!user || user.accountStatus === 'deleted') {
            console.log('User not found or deleted');
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Check privacy & relationship status
        const mongoose = require('mongoose');
        const viewerObjectId = currentUserId && mongoose.Types.ObjectId.isValid(currentUserId) ? new mongoose.Types.ObjectId(currentUserId) : null;
        const isSelf = !!(currentUserId && currentUserId === user._id.toString());
        
        let isFriend = false;
        if (viewerObjectId && !isSelf) {
            const Friendship = require('../models/Friendship');
            const FriendRequest = require('../models/FriendRequest');
            
            const [friendship, acceptedRequest] = await Promise.all([
                Friendship.findOne({
                    $or: [
                        { user1: viewerObjectId, user2: user._id },
                        { user1: user._id, user2: viewerObjectId }
                    ]
                }),
                FriendRequest.findOne({
                    $or: [
                        { sender: viewerObjectId, receiver: user._id, status: 'accepted' },
                        { sender: user._id, receiver: viewerObjectId, status: 'accepted' }
                    ]
                })
            ]);
            
            const isFriendInArray = Array.isArray(user.friends) && user.friends.some(fId => fId && fId.toString() === currentUserId);
            isFriend = !!friendship || !!acceptedRequest || isFriendInArray;
        }

        const { toPublicUserDTO } = require('../dtos/PublicUserDTO');
        const userResponse = toPublicUserDTO(user, { isSelf, isFriend });

        // Increment profile views
        if (currentUserId && !isSelf) {
            user.stats = user.stats || {};
            user.stats.profileViews = (user.stats.profileViews || 0) + 1;
            await user.save();
        }
        
        res.json({
            success: true,
            data: { user: userResponse }
        });
        
    } catch (error) {
        console.error('Get user profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching user profile',
            error: error.message
        });
    }
};

/**
 * Update user profile
 * PATCH /api/users/profile
 */
exports.updateProfile = async (req, res) => {
    try {
        const userId = req.user.id;
        const updates = req.body;
        
        // Fields that cannot be updated
        const restrictedFields = ['email', 'handle', 'password', 'role', 'accountStatus'];
        restrictedFields.forEach(field => delete updates[field]);
        
        const user = await User.findByIdAndUpdate(
            userId,
            { $set: updates },
            { new: true, runValidators: true }
        ).select('-password -refreshToken');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: { user }
        });
        
    } catch (error) {
        console.error('Update profile error:', error);
        
        if (error.name === 'ValidationError') {
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: Object.values(error.errors).map(err => err.message)
            });
        }
        
        res.status(500).json({
            success: false,
            message: 'Error updating profile',
            error: error.message
        });
    }
};

/**
 * Search users
 * GET /api/users/search?q=query&limit=20
 */
exports.searchUsers = async (req, res) => {
    try {
        const { q, limit = 20 } = req.query;
        
        if (!q || q.trim().length < 2) {
            return res.status(400).json({
                success: false,
                message: 'Search query must be at least 2 characters'
            });
        }
        
        const users = await User.searchUsers(q, parseInt(limit));
        
        const viewerId = req.user ? req.user._id : null;
        let finalUsers = users;
        
        const { toPublicUserDTO } = require('../dtos/PublicUserDTO');

        if (viewerId && users.length > 0) {
            const Friendship = require('../models/Friendship');
            const FriendRequest = require('../models/FriendRequest');
            
            const candidateIds = users.map(u => u._id);
            
            // Get all accepted friend requests involving the viewer and any of the candidates
            const friendships = await FriendRequest.find({
                status: 'accepted',
                $or: [
                    { sender: viewerId, receiver: { $in: candidateIds } },
                    { sender: { $in: candidateIds }, receiver: viewerId }
                ]
            }).lean();
            
            // For older schema compatibility (Friendship collection)
            const legacyFriendships = await Friendship.find({
                $or: [
                    { user1: viewerId, user2: { $in: candidateIds } },
                    { user1: { $in: candidateIds }, user2: viewerId }
                ]
            }).lean();
            
            const friendSet = new Set();
            friendships.forEach(f => {
                friendSet.add(f.sender.toString());
                friendSet.add(f.receiver.toString());
            });
            legacyFriendships.forEach(f => {
                friendSet.add(f.user1.toString());
                friendSet.add(f.user2.toString());
            });
            
            finalUsers = users.map(u => {
                const isSelf = u._id.toString() === viewerId.toString();
                const isFriend = friendSet.has(u._id.toString());
                return toPublicUserDTO(u, { isSelf, isFriend });
            });
        } else {
            // Unauthenticated or empty results
            finalUsers = users.map(u => toPublicUserDTO(u, { isSelf: false, isFriend: false }));
        }
        
        res.json({
            success: true,
            data: { 
                users: finalUsers,
                count: finalUsers.length
            }
        });
        
    } catch (error) {
        console.error('Search users error:', error);
        res.status(500).json({
            success: false,
            message: 'Error searching users',
            error: error.message
        });
    }
};



/**
 * Get user followers
 * GET /api/users/:userId/followers
 */
exports.getFollowers = async (req, res) => {
    try {
        const { userId } = req.params;
        const { limit = 50, skip = 0 } = req.query;
        
        const user = await User.findById(userId)
            .populate('followers', 'handle name avatar bio')
            .select('followers');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const followers = user.followers.slice(parseInt(skip), parseInt(skip) + parseInt(limit));
        
        res.json({
            success: true,
            data: {
                followers,
                total: user.followers.length
            }
        });
        
    } catch (error) {
        console.error('Get followers error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching followers',
            error: error.message
        });
    }
};

/**
 * Get user following
 * GET /api/users/:userId/following
 */
exports.getFollowing = async (req, res) => {
    try {
        const { userId } = req.params;
        const { limit = 50, skip = 0 } = req.query;
        
        const user = await User.findById(userId)
            .populate('following', 'handle name avatar bio')
            .select('following');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const following = user.following.slice(parseInt(skip), parseInt(skip) + parseInt(limit));
        
        res.json({
            success: true,
            data: {
                following,
                total: user.following.length
            }
        });
        
    } catch (error) {
        console.error('Get following error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching following',
            error: error.message
        });
    }
};

/**
 * Block user
 * POST /api/users/:userId/block
 */
exports.blockUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user?.id || req.user?._id;
        
        const mongoose = require('mongoose');
        const isObjectId = mongoose.Types.ObjectId.isValid(userId);
        
        const targetUser = await User.findOne({
            $or: [
                { handle: userId },
                ...(isObjectId ? [{ _id: userId }] : [])
            ]
        });

        if (!targetUser) {
            return res.status(404).json({
                success: false,
                message: 'User to block not found'
            });
        }

        const targetId = targetUser._id.toString();

        if (targetId === currentUserId?.toString()) {
            return res.status(400).json({
                success: false,
                message: 'Cannot block yourself'
            });
        }
        
        const currentUser = await User.findById(currentUserId);
        
        if (currentUser.blockedUsers.some(bId => bId.toString() === targetId)) {
            return res.status(400).json({
                success: false,
                message: 'User already blocked'
            });
        }
        
        await currentUser.blockUser(targetUser._id);
        
        // Remove any friendship documents between these users
        const Friendship = require('../models/Friendship');
        await Friendship.deleteMany({
            $or: [
                { user1: currentUserId, user2: targetUser._id },
                { user1: targetUser._id, user2: currentUserId }
            ]
        });
        
        return res.json({
            success: true,
            message: 'User blocked successfully',
            data: { userId: targetId }
        });
        
    } catch (error) {
        console.error('Block user error:', error);
        return res.status(500).json({
            success: false,
            message: 'Error blocking user',
            error: error.message
        });
    }
};

/**
 * Unblock user
 * DELETE /api/users/:userId/block
 */
exports.unblockUser = async (req, res) => {
    try {
        const { userId } = req.params;
        const currentUserId = req.user?.id || req.user?._id;
        
        const mongoose = require('mongoose');
        const isObjectId = mongoose.Types.ObjectId.isValid(userId);
        
        const targetUser = await User.findOne({
            $or: [
                { handle: userId },
                ...(isObjectId ? [{ _id: userId }] : [])
            ]
        });

        if (!targetUser) {
            return res.status(404).json({
                success: false,
                message: 'User to unblock not found'
            });
        }

        const targetId = targetUser._id.toString();
        const currentUser = await User.findById(currentUserId);
        
        if (!currentUser.isBlocked(targetUser._id)) {
            return res.status(400).json({
                success: false,
                message: 'User is not blocked'
            });
        }
        
        await currentUser.unblockUser(targetUser._id);
        
        return res.json({
            success: true,
            message: 'User unblocked successfully',
            data: { userId: targetId }
        });
        
    } catch (error) {
        console.error('Unblock user error:', error);
        return res.status(500).json({
            success: false,
            message: 'Error unblocking user',
            error: error.message
        });
    }
};

/**
 * Get user statistics
 * GET /api/users/:userId/stats
 */
exports.getUserStats = async (req, res) => {
    try {
        const { userId } = req.params;
        
        // Find user by ID or handle
        const user = await User.findOne({
            $or: [
                { _id: userId.match(/^[0-9a-fA-F]{24}$/) ? userId : null },
                { handle: userId }
            ]
        });
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const stats = await User.getUserStats(user._id);
        
        res.json({
            success: true,
            data: { stats }
        });
        
    } catch (error) {
        console.error('Get user stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching user statistics',
            error: error.message
        });
    }
};

/**
 * GET /api/users/settings
 */
exports.getSettings = async (req, res) => {
    try {
        const userId = req.user.id;
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        res.json({
            success: true,
            data: {
                privacySettings: user.privacySettings || {},
                notificationSettings: user.notificationSettings || {},
                preferences: user.preferences || {},
                theme: user.theme || 'auto'
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching settings',
            error: error.message
        });
    }
};

/**
 * Update user settings
 * PATCH /api/users/settings
 */
exports.updateSettings = async (req, res) => {
    try {
        const userId = req.user.id;
        const settings = req.body;
        
        const updateFields = {};
        
        if (settings.privacy) {
            for (const [k, v] of Object.entries(settings.privacy)) {
                updateFields[`privacySettings.${k}`] = v;
            }
        }
        if (settings.privacySettings) {
            for (const [k, v] of Object.entries(settings.privacySettings)) {
                updateFields[`privacySettings.${k}`] = v;
            }
        }
        if (settings.notifications) {
            for (const [k, v] of Object.entries(settings.notifications)) {
                updateFields[`notificationSettings.${k}`] = v;
            }
        }
        if (settings.notificationSettings) {
            for (const [k, v] of Object.entries(settings.notificationSettings)) {
                updateFields[`notificationSettings.${k}`] = v;
            }
        }
        if (settings.preferences) {
            for (const [k, v] of Object.entries(settings.preferences)) {
                updateFields[`preferences.${k}`] = v;
            }
        }
        if (settings.theme) {
            updateFields.theme = settings.theme;
        }

        const user = await User.findByIdAndUpdate(
            userId,
            { $set: updateFields },
            { new: true, runValidators: true }
        ).select('-password -refreshToken');
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        res.json({
            success: true,
            message: 'Settings updated successfully',
            data: {
                user: user,
                privacySettings: user.privacySettings,
                notificationSettings: user.notificationSettings,
                preferences: user.preferences
            }
        });
        
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({
            success: false,
            message: 'Error updating settings',
            error: error.message
        });
    }
};

/**
 * Save push token
 * POST /api/users/push-token
 */
exports.savePushToken = async (req, res) => {
    try {
        const userId = req.user.id;
        const { token } = req.body;
        
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        user.pushToken = token;
        await user.save();
        
        res.json({
            success: true,
            message: 'Push token saved successfully'
        });
        
    } catch (error) {
        console.error('Save push token error:', error);
        res.status(500).json({
            success: false,
            message: 'Error saving push token',
            error: error.message
        });
    }
};

/**
 * Deactivate account
 * POST /api/users/deactivate
 */
exports.deactivateAccount = async (req, res) => {
    try {
        const userId = req.user.id;
        const { password } = req.body;
        
        if (!password) {
            return res.status(400).json({
                success: false,
                message: 'Password required for account deactivation'
            });
        }
        
        const user = await User.findById(userId).select('+password');
        
        const isValid = await user.comparePassword(password);
        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid password'
            });
        }
        
        user.accountStatus = 'deactivated';
        user.status.isOnline = false;
        await user.save();
        
        res.json({
            success: true,
            message: 'Account deactivated successfully'
        });
        
    } catch (error) {
        console.error('Deactivate account error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deactivating account',
            error: error.message
        });
    }
};

/**
 * Delete account (permanent)
 * DELETE /api/users/account
 */
exports.deleteAccount = async (req, res) => {
    try {
        const userId = req.user.id;
        const { password, confirmation } = req.body;
        
        if (!password || confirmation !== 'DELETE') {
            return res.status(400).json({
                success: false,
                message: 'Password and confirmation ("DELETE") required'
            });
        }
        
        const user = await User.findById(userId).select('+password');
        
        const isValid = await user.comparePassword(password);
        if (!isValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid password'
            });
        }
        
        // Soft delete
        user.accountStatus = 'deleted';
        user.deletedAt = new Date();
        user.status.isOnline = false;
        await user.save();
        
        // TODO: Schedule permanent deletion after 30 days
        // TODO: Cleanup user data (messages, stories, etc.)
        
        res.json({
            success: true,
            message: 'Account deleted. You have 30 days to recover it.'
        });
        
    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({
            success: false,
            message: 'Error deleting account',
            error: error.message
        });
    }
};

/**
 * Update user email
 * PATCH /api/users/email
 */
exports.updateEmail = async (req, res) => {
    try {
        const { newEmail } = req.body;
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        
        user.email = newEmail;
        await user.save();
        
        return res.status(200).json({ success: true, message: 'Email updated successfully', data: { email: newEmail } });
    } catch (error) {
        console.error(`Update email error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

/**
 * Get current user's blocked users
 * GET /api/users/me/blocked
 */
exports.getBlockedUsers = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).populate('blockedUsers', 'handle name avatar bio');
        if (!user) return res.status(404).json({ success: false, message: 'User not found' });
        
        return res.status(200).json({
            success: true,
            count: user.blockedUsers.length,
            data: user.blockedUsers
        });
    } catch (error) {
        console.error(`Get blocked users error: ${error.message}`);
        return res.status(500).json({ success: false, message: 'Server error' });
    }
};

/**
 * Get user's room history
 * GET /api/users/:userId/room-history
 */
exports.getRoomHistory = async (req, res) => {
    try {
        const { userId } = req.params;
        
        const user = await User.findById(userId).populate({
            path: 'roomHistory',
            select: 'name description type status createdAt'
        });
        
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        res.json({
            success: true,
            data: {
                roomHistory: user.roomHistory
            }
        });
        
    } catch (error) {
        console.error('Get room history error:', error);
        res.status(500).json({
            success: false,
            message: 'Error fetching room history',
            error: error.message
        });
    }
};

/**
 * Update / Register Expo Push Token
 * POST /api/users/push-token
 */
exports.updatePushToken = async (req, res, next) => {
    try {
        const { pushToken } = req.body;
        if (!pushToken) {
            return res.status(400).json({ success: false, message: 'pushToken is required' });
        }

        const pushService = require('../services/pushService');
        const user = await pushService.registerPushToken(req.user.id, pushToken);

        res.json({
            success: true,
            message: 'Push token registered successfully',
            data: { pushToken: user?.pushToken }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
