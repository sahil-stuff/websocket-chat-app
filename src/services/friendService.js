/**
 * Friend Service
 * 
 * Business logic for friend operations
 * 
 * @module services/friendService
 */

const FriendRequest = require('../models/FriendRequest');
const Friendship = require('../models/Friendship');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Get friend requests for a user
 * @param {string} userHandle - User handle
 * @param {string} type - Type (received, sent)
 * @returns {Promise<Array>} Array of friend requests
 */
exports.getFriendRequests = async (userHandle, type = 'received') => {
    // Find user by handle
    const user = await User.findByHandle(userHandle);
    
    if (!user) {
        throw new Error('User not found');
    }
    
    const query = type === 'received' 
        ? { receiver: user._id, status: 'pending' }
        : { sender: user._id, status: 'pending' };
    
    const requests = await FriendRequest.find(query)
        .populate('sender', 'handle name avatar')
        .populate('receiver', 'handle name avatar')
        .sort({ createdAt: -1 });
    
    return requests;
};

/**
 * Get friends list
 * @param {string} userHandle - User handle
 * @returns {Promise<Array>} Array of friends
 */
exports.getFriends = async (userHandle) => {
    // Find user by handle
    const user = await User.findByHandle(userHandle);
    
    if (!user) {
        throw new Error('User not found');
    }
    
    const friendships = await Friendship.find({
        $or: [{ user1: user._id }, { user2: user._id }]
    })
    .populate('user1', 'handle name avatar isOnline')
    .populate('user2', 'handle name avatar isOnline')
    .sort({ createdAt: -1 });
    
    // Extract friend data with friendship date
    const friends = friendships.map(friendship => {
        // Handle cases where populate might return null or incomplete data
        if (!friendship.user1 || !friendship.user2) {
            logger.warn('Friendship with null user reference found', { 
                friendshipId: friendship._id 
            });
            return null;
        }
        
        // Additional check for _id
        if (!friendship.user1._id || !friendship.user2._id || !user._id) {
            logger.warn('Friendship with missing _id found', { 
                friendshipId: friendship._id,
                user1Id: friendship.user1._id,
                user2Id: friendship.user2._id
            });
            return null;
        }
        
        const friendData = friendship.user1._id.equals(user._id) 
            ? friendship.user2 
            : friendship.user1;
        
        // Add friendship date to the friend object
        return {
            ...friendData.toObject(),
            friendsSince: friendship.createdAt
        };
    }).filter(friend => friend !== null); // Remove null entries
    
    return friends;
};

/**
 * Get friend suggestions based on a deterministic two-branch online/offline strategy
 * @param {string} userId - ID of the requesting user
 * @returns {Promise<Array>} Array of suggested users
 */
exports.getSuggestions = async (userId) => {
    const user = await User.findById(userId).lean();
    if (!user) throw new Error('User not found');

    // 1. Gather all excluded IDs
    const friendIds = user.friends || [];
    const blockedIds = user.blockedUsers || [];
    const mutedIds = user.mutedUsers || [];

    // Gather pending friend requests (sent or received)
    const pendingRequests = await FriendRequest.find({
        $or: [{ sender: userId }, { receiver: userId }],
        status: 'pending'
    }).lean();

    const pendingIds = pendingRequests.map(req => 
        req.sender.toString() === userId.toString() ? req.receiver : req.sender
    );

    // Combine all exclusions
    const excludedIds = [
        userId,
        ...friendIds,
        ...blockedIds,
        ...mutedIds,
        ...pendingIds
    ];

    const matchCondition = {
        _id: { $nin: excludedIds },
        accountStatus: 'active'
    };

    const limit = 20;
    
    // 2. Query Online branch first
    const onlineSuggestions = await User.find({
        ...matchCondition,
        isOnline: true
    })
    .sort({ lastSeen: -1, _id: -1 })
    .limit(limit)
    .lean();

    let finalSuggestions = [...onlineSuggestions];

    // 3. Query Offline branch if limit not reached
    if (finalSuggestions.length < limit) {
        const remainingLimit = limit - finalSuggestions.length;
        
        const offlineSuggestions = await User.find({
            ...matchCondition,
            isOnline: false
        })
        .sort({ lastSeen: -1, _id: -1 })
        .limit(remainingLimit)
        .lean();

        finalSuggestions = [...finalSuggestions, ...offlineSuggestions];
    }

    return finalSuggestions;
};

module.exports = exports;
