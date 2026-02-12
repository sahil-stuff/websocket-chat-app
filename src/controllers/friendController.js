/**
 * Friend Controller
 * 
 * Handles HTTP requests for friend operations
 * Delegates business logic to friendService
 * 
 * @module controllers/friendController
 */

const friendService = require('../services/friendService');

/**
 * Get friends list
 * GET /api/friends
 */
exports.getFriends = async (req, res, next) => {
    try {
        const handle = req.user.handle;
        
        const result = await friendService.getFriends(handle);
        
        res.json({ 
            success: true, 
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Get friend requests
 * GET /api/friends/requests
 */
exports.getFriendRequests = async (req, res, next) => {
    try {
        const handle = req.user.handle;
        const { type = 'received' } = req.query;
        
        const result = await friendService.getFriendRequests(handle, type);
        
        res.json({ 
            success: true, 
            data: result
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Send friend request
 * POST /api/friends/request
 * Body: { to: handle } or { toHandle: handle }
 */
exports.sendFriendRequest = async (req, res, next) => {
    try {
        const fromHandle = req.user.handle;
        // Support both 'to' and 'toHandle' for backwards compatibility
        const toHandle = req.body.to || req.body.toHandle;
        
        if (!toHandle) {
            return res.status(400).json({
                success: false,
                message: 'Recipient handle is required'
            });
        }
        
        await friendService.sendFriendRequest(fromHandle, toHandle);
        
        res.json({ 
            success: true, 
            message: 'Friend request sent' 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Accept friend request
 * POST /api/friends/accept
 */
exports.acceptFriendRequest = async (req, res, next) => {
    try {
        const to = req.user.handle;
        const { from } = req.body;
        
        await friendService.acceptFriendRequest(from, to);
        
        res.json({ 
            success: true, 
            message: 'Friend request accepted' 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Reject friend request
 * POST /api/friends/reject
 */
exports.rejectFriendRequest = async (req, res, next) => {
    try {
        const to = req.user.handle;
        const { from } = req.body;
        
        await friendService.rejectFriendRequest(from, to);
        
        res.json({ 
            success: true, 
            message: 'Friend request rejected' 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Cancel friend request
 * POST /api/friends/cancel
 */
exports.cancelFriendRequest = async (req, res, next) => {
    try {
        const from = req.user.handle;
        const { to } = req.body;
        
        await friendService.cancelFriendRequest(from, to);
        
        res.json({ 
            success: true, 
            message: 'Friend request cancelled' 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Remove friend
 * DELETE /api/friends/:friendId
 */
exports.removeFriend = async (req, res, next) => {
    try {
        const handle = req.user.handle;
        const { friendId } = req.params;
        
        await friendService.removeFriend(handle, friendId);
        
        res.json({ 
            success: true, 
            message: 'Friend removed successfully' 
        });
    } catch (error) {
        next(error);
    }
};

/**
 * Check friendship status
 * GET /api/friends/status/:handle
 */
exports.checkFriendshipStatus = async (req, res, next) => {
    try {
        const userHandle = req.user.handle;
        const { handle } = req.params;
        
        const status = await friendService.areFriends(userHandle, handle);
        
        res.json({ 
            success: true, 
            data: { status } 
        });
    } catch (error) {
        next(error);
    }
};

module.exports = exports;
