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

/**
 * Send friend request
 * @param {string} senderId - Sender user ID
 * @param {string} receiverId - Receiver user ID
 * @returns {Promise<Object>} Created friend request
 */
exports.sendFriendRequest = async (senderId, receiverId) => {
    if (senderId === receiverId) {
        throw new Error('Cannot send friend request to yourself');
    }
    
    // Check if already friends
    const existingFriendship = await Friendship.findOne({
        $or: [
            { user1: senderId, user2: receiverId },
            { user1: receiverId, user2: senderId }
        ]
    });
    
    if (existingFriendship) {
        throw new Error('Already friends');
    }
    
    // Check if request already exists
    const existingRequest = await FriendRequest.findOne({
        sender: senderId,
        receiver: receiverId,
        status: 'pending'
    });
    
    if (existingRequest) {
        throw new Error('Friend request already sent');
    }
    
    const friendRequest = await FriendRequest.create({
        sender: senderId,
        receiver: receiverId
    });
    
    await friendRequest.populate('sender', 'handle name avatar');
    
    // Notify receiver via WebSocket
    if (global.io) {
        global.io.to(`user:${receiverId}`).emit('friend:request-received', {
            friendRequest
        });
    }
    
    return friendRequest;
};

/**
 * Accept friend request
 * @param {string} requestId - Friend request ID
 * @param {string} userId - User ID accepting
 * @returns {Promise<Object>} Created friendship
 */
exports.acceptFriendRequest = async (requestId, userId) => {
    const friendRequest = await FriendRequest.findById(requestId);
    
    if (!friendRequest) {
        throw new Error('Friend request not found');
    }
    
    if (!friendRequest.receiver.equals(userId)) {
        throw new Error('You can only accept requests sent to you');
    }
    
    if (friendRequest.status !== 'pending') {
        throw new Error('Request already processed');
    }
    
    // Create friendship
    const friendship = await Friendship.create({
        user1: friendRequest.sender,
        user2: friendRequest.receiver
    });
    
    // Update request status
    friendRequest.status = 'accepted';
    await friendRequest.save();
    
    // Notify sender
    if (global.io) {
        global.io.to(`user:${friendRequest.sender}`).emit('friend:request-accepted', {
            userId: friendRequest.receiver,
            friendship
        });
    }
    
    return friendship;
};

/**
 * Reject friend request
 * @param {string} requestId - Friend request ID
 * @param {string} userId - User ID rejecting
 * @returns {Promise<void>}
 */
exports.rejectFriendRequest = async (requestId, userId) => {
    const friendRequest = await FriendRequest.findById(requestId);
    
    if (!friendRequest) {
        throw new Error('Friend request not found');
    }
    
    if (!friendRequest.receiver.equals(userId)) {
        throw new Error('You can only reject requests sent to you');
    }
    
    friendRequest.status = 'rejected';
    await friendRequest.save();
};

/**
 * Cancel friend request
 * @param {string} requestId - Friend request ID
 * @param {string} userId - User ID canceling
 * @returns {Promise<void>}
 */
exports.cancelFriendRequest = async (requestId, userId) => {
    const friendRequest = await FriendRequest.findById(requestId);
    
    if (!friendRequest) {
        throw new Error('Friend request not found');
    }
    
    if (!friendRequest.sender.equals(userId)) {
        throw new Error('You can only cancel requests you sent');
    }
    
    await friendRequest.deleteOne();
};

/**
 * Get friend requests for a user
 * @param {string} userId - User ID
 * @param {string} type - Type (received, sent)
 * @returns {Promise<Array>} Array of friend requests
 */
exports.getFriendRequests = async (userId, type = 'received') => {
    const query = type === 'received' 
        ? { receiver: userId, status: 'pending' }
        : { sender: userId, status: 'pending' };
    
    const requests = await FriendRequest.find(query)
        .populate('sender', 'handle name avatar')
        .populate('receiver', 'handle name avatar')
        .sort({ createdAt: -1 });
    
    return requests;
};

/**
 * Get friends list
 * @param {string} userId - User ID
 * @returns {Promise<Array>} Array of friends
 */
exports.getFriends = async (userId) => {
    const friendships = await Friendship.find({
        $or: [{ user1: userId }, { user2: userId }]
    })
    .populate('user1', 'handle name avatar status.isOnline')
    .populate('user2', 'handle name avatar status.isOnline')
    .sort({ createdAt: -1 });
    
    // Extract friend data
    const friends = friendships.map(friendship => {
        return friendship.user1._id.equals(userId) 
            ? friendship.user2 
            : friendship.user1;
    });
    
    return friends;
};

/**
 * Remove friend
 * @param {string} userId - User ID
 * @param {string} friendId - Friend user ID to remove
 * @returns {Promise<void>}
 */
exports.removeFriend = async (userId, friendId) => {
    const friendship = await Friendship.findOne({
        $or: [
            { user1: userId, user2: friendId },
            { user1: friendId, user2: userId }
        ]
    });
    
    if (!friendship) {
        throw new Error('Friendship not found');
    }
    
    await friendship.deleteOne();
    
    // Notify the other user
    if (global.io) {
        global.io.to(`user:${friendId}`).emit('friend:removed', {
            userId
        });
    }
};

/**
 * Check if users are friends
 * @param {string} userId1 - First user ID
 * @param {string} userId2 - Second user ID
 * @returns {Promise<boolean>} Whether users are friends
 */
exports.areFriends = async (userId1, userId2) => {
    const friendship = await Friendship.findOne({
        $or: [
            { user1: userId1, user2: userId2 },
            { user1: userId2, user2: userId1 }
        ]
    });
    
    return !!friendship;
};

module.exports = exports;
