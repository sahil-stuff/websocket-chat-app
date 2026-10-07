const friendService = require('../services/friendService');

/**
 * Get friends list
 * GET /api/friends
 */
exports.getFriends = async (req, res) => {
    try {
        const handle = req.user.handle;
        const friends = await friendService.getFriends(handle);
        
        res.json({ 
            success: true, 
            data: { friends } 
        });
    } catch (error) {
        console.error('Error getting friends:', error);
        res.status(error.message === 'User not found' ? 404 : 500).json({ 
            success: false, 
            message: error.message || 'Failed to get friends' 
        });
    }
};

/**
 * Get friend suggestions
 * GET /api/friends/suggestions
 */
exports.getSuggestions = async (req, res) => {
    try {
        const userId = req.user.id;
        const suggestions = await friendService.getSuggestions(userId);
        
        const { toPublicUserDTO } = require('../dtos/PublicUserDTO');
        const sanitizedSuggestions = suggestions.map(user => toPublicUserDTO(user, req.user));

        res.json({
            success: true,
            data: { suggestions: sanitizedSuggestions }
        });
    } catch (error) {
        console.error('Error getting friend suggestions:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get friend suggestions'
        });
    }
};

/**
 * Get friend requests
 * GET /api/friends/requests
 */
exports.getFriendRequests = async (req, res) => {
    try {
        const handle = req.user.handle;
        const rawRequests = await friendService.getFriendRequests(handle, 'received');
        
        // Translate internal schema properties to established external API contract
        const requests = rawRequests.map(req => {
            const r = req.toObject ? req.toObject() : req;
            return {
                ...r,
                from: r.sender,
                to: r.receiver
            };
        });
        
        res.json({ 
            success: true, 
            data: { requests } 
        });
    } catch (error) {
        console.error('Error getting friend requests:', error);
        res.status(error.message === 'User not found' ? 404 : 500).json({ 
            success: false, 
            message: error.message || 'Failed to get friend requests' 
        });
    }
};

/**
 * Send friend request
 * POST /api/friends/request
 */
exports.sendFriendRequest = async (req, res) => {
    try {
        const from = req.user.handle;
        const { to } = req.body;
        
        if (!to) {
            return res.status(400).json({ 
                success: false, 
                message: 'Recipient handle is required' 
            });
        }
        
        await friendService.sendFriendRequest(from, to);
        
        res.json({ 
            success: true, 
            message: 'Friend request sent' 
        });
    } catch (error) {
        console.error('Error sending friend request:', error);
        
        let statusCode = 500;
        const msgLower = error.message ? error.message.toLowerCase() : '';
        if (msgLower.includes('not found')) statusCode = 404;
        if (msgLower.includes('already') || msgLower.includes('cannot')) statusCode = 400;
        
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to send friend request',
        });
    }
};

/**
 * Accept friend request
 * POST /api/friends/accept
 */
exports.acceptFriendRequest = async (req, res) => {
    try {
        const to = req.user.handle;
        const { from } = req.body;
        
        if (!from) {
            return res.status(400).json({ 
                success: false, 
                message: 'Sender handle is required' 
            });
        }
        
        await friendService.acceptFriendRequest(from, to);
        
        res.json({ 
            success: true, 
            message: 'Friend request accepted' 
        });
    } catch (error) {
        console.error('Error accepting friend request:', error);
        
        let statusCode = 500;
        if (error.message.includes('not found')) statusCode = 404;
        
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to accept friend request' 
        });
    }
};

/**
 * Reject friend request
 * POST /api/friends/reject
 */
exports.rejectFriendRequest = async (req, res) => {
    try {
        const to = req.user.handle;
        const { from } = req.body;
        
        if (!from) {
            return res.status(400).json({ 
                success: false, 
                message: 'Sender handle is required' 
            });
        }
        
        await friendService.rejectFriendRequest(from, to);
        
        res.json({ 
            success: true, 
            message: 'Friend request rejected' 
        });
    } catch (error) {
        console.error('Error rejecting friend request:', error);
        
        let statusCode = 500;
        if (error.message.includes('not found')) statusCode = 404;
        
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to reject friend request' 
        });
    }
};

/**
 * Remove a friend
 * POST /api/friends/remove
 */
exports.removeFriend = async (req, res) => {
    try {
        const handle = req.user.handle;
        // Accept 'friendHandle' or 'friend' or 'to' for flexibility
        const friendHandle = req.body.friendHandle || req.body.friend || req.body.to;
        
        if (!friendHandle) {
            return res.status(400).json({ 
                success: false, 
                message: 'Friend handle is required' 
            });
        }
        
        await friendService.removeFriend(handle, friendHandle);
        
        res.json({ 
            success: true, 
            message: 'Friend removed successfully' 
        });
    } catch (error) {
        console.error('Error removing friend:', error);
        
        let statusCode = 500;
        if (error.message.includes('not found')) statusCode = 404;
        
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to remove friend' 
        });
    }
};
