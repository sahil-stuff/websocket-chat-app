const User = require('../models/User');
const Friendship = require('../models/Friendship');
const FriendRequest = require('../models/FriendRequest');

/**
 * Get friends list
 * GET /api/friends
 */
exports.getFriends = async (req, res) => {
    try {
        const handle = req.user.handle;
        
        const friendships = await Friendship.find({
            $or: [{ user1: handle }, { user2: handle }]
        });
        
        const friendHandles = friendships.map(f => 
            f.user1 === handle ? f.user2 : f.user1
        );
        
        const friends = await User.find({ 
            handle: { $in: friendHandles } 
        }).select('handle name photo').lean();
        
        res.json({ 
            success: true, 
            data: { friends } 
        });
    } catch (error) {
        console.error('Error getting friends:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get friends' 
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
        
        const requests = await FriendRequest.find({
            to: handle,
            status: 'pending'
        }).lean();
        
        const senderHandles = requests.map(r => r.from);
        const senders = await User.find({
            handle: { $in: senderHandles }
        }).select('handle name photo').lean();
        
        const senderMap = {};
        senders.forEach(s => { senderMap[s.handle] = s; });
        
        const requestsWithSenders = requests.map(r => ({
            ...r,
            from: senderMap[r.from]
        }));
        
        res.json({ 
            success: true, 
            data: { requests: requestsWithSenders } 
        });
    } catch (error) {
        console.error('Error getting friend requests:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get friend requests' 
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
        
        // Get both users to check for blocks
        const [fromUser, toUser] = await Promise.all([
            User.findOne({ handle: from }),
            User.findOne({ handle: to })
        ]);
        
        if (!toUser) {
            return res.status(404).json({ 
                success: false, 
                message: 'User not found' 
            });
        }
        
        // Check if either user has blocked the other
        if (fromUser.blockedUsers && fromUser.blockedUsers.some(id => id.equals(toUser._id))) {
            return res.status(403).json({ 
                success: false, 
                message: 'You have blocked this user. Unblock them first to send a friend request.' 
            });
        }
        
        if (toUser.blockedUsers && toUser.blockedUsers.some(id => id.equals(fromUser._id))) {
            return res.status(403).json({ 
                success: false, 
                message: 'This user has blocked you. You cannot send them a friend request.' 
            });
        }
        
        // Check if request already exists
        const existing = await FriendRequest.findOne({ from, to, status: 'pending' });
        if (existing) {
            return res.status(400).json({ 
                success: false, 
                message: 'Friend request already sent' 
            });
        }
        
        // Check if already friends
        const friendship = await Friendship.findOne({
            $or: [
                { user1: from, user2: to },
                { user1: to, user2: from }
            ]
        });
        
        if (friendship) {
            return res.status(400).json({ 
                success: false, 
                message: 'Already friends' 
            });
        }
        
        const request = new FriendRequest({ from, to });
        await request.save();
        
        res.json({ 
            success: true, 
            message: 'Friend request sent' 
        });
    } catch (error) {
        console.error('Error sending friend request:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to send friend request' 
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
        
        const request = await FriendRequest.findOne({ from, to, status: 'pending' });
        if (!request) {
            return res.status(404).json({ 
                success: false, 
                message: 'Friend request not found' 
            });
        }
        
        request.status = 'accepted';
        await request.save();
        
        // Create friendship
        const friendship = new Friendship({ user1: from, user2: to });
        await friendship.save();
        
        res.json({ 
            success: true, 
            message: 'Friend request accepted' 
        });
    } catch (error) {
        console.error('Error accepting friend request:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to accept friend request' 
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
        
        const request = await FriendRequest.findOne({ from, to, status: 'pending' });
        if (!request) {
            return res.status(404).json({ 
                success: false, 
                message: 'Friend request not found' 
            });
        }
        
        request.status = 'declined';
        await request.save();
        
        res.json({ 
            success: true, 
            message: 'Friend request rejected' 
        });
    } catch (error) {
        console.error('Error rejecting friend request:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to reject friend request' 
        });
    }
};
