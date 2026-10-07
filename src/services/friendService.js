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
const notificationService = require('./notificationService');
const logger = require('../utils/logger');

/**
 * Send friend request
 * @param {string} senderHandle - Sender user handle
 * @param {string} receiverHandle - Receiver user handle
 * @returns {Promise<Object>} Created friend request
 */
exports.sendFriendRequest = async (senderHandle, receiverHandle) => {
    logger.info('Sending friend request', { senderHandle, receiverHandle });
    
    // Find users by handle
    const sender = await User.findByHandle(senderHandle);
    const receiver = await User.findByHandle(receiverHandle);
    
    if (!sender) {
        logger.warn('Sender not found', { senderHandle });
        throw new Error('Sender not found');
    }
    
    if (!receiver) {
        logger.warn('Receiver not found', { receiverHandle });
        throw new Error('User not found');
    }
    
    const senderId = sender._id;
    const receiverId = receiver._id;
    
    if (senderId.equals(receiverId)) {
        logger.warn('Attempted to send friend request to self', { senderHandle });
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
        logger.warn('Users already friends', { senderHandle, receiverHandle });
        throw new Error('Already friends');
    }
    
    // Check if request already exists
    const existingRequest = await FriendRequest.findOne({
        sender: senderId,
        receiver: receiverId,
        status: 'pending'
    });
    
    if (existingRequest) {
        logger.warn('Friend request already exists', { senderHandle, receiverHandle });
        throw new Error('Friend request already sent');
    }
    
    const friendRequest = await FriendRequest.create({
        sender: senderId,
        receiver: receiverId
    });
    
    await friendRequest.populate('sender', 'handle name avatar');
    
    logger.info('Friend request created successfully', { 
        senderHandle, 
        receiverHandle,
        requestId: friendRequest._id 
    });
    
    // Create notification for receiver
    try {
        logger.debug('Creating friend request notification', {
            recipientId: receiverId.toString(),
            senderId: senderId.toString(),
            senderHandle
        });
        
        const notification = await notificationService.createFriendRequestNotification(
            receiverId.toString(),
            senderId.toString(),
            senderHandle
        );
        
        logger.info('Friend request notification created successfully', { 
            notificationId: notification._id,
            recipientId: receiverId.toString(),
            senderId: senderId.toString()
        });
    } catch (error) {
        logger.error('Failed to create friend request notification', { 
            error: error.message,
            stack: error.stack,
            recipientId: receiverId.toString(),
            senderId: senderId.toString(),
            senderHandle
        });
        // Don't fail the friend request if notification fails
    }
    
    // Notify receiver via WebSocket
    if (global.io) {
        global.io.to(`user:${receiverId}`).emit('friend:request-received', {
            friendRequest
        });
        logger.info('WebSocket notification sent', { receiverId });
    }
    
    return friendRequest;
};

/**
 * Accept friend request
 * @param {string} fromHandle - Sender handle
 * @param {string} toHandle - Receiver handle (user accepting)
 * @returns {Promise<Object>} Created friendship
 */
exports.acceptFriendRequest = async (fromHandle, toHandle) => {
    // Find users by handle
    const fromUser = await User.findByHandle(fromHandle);
    const toUser = await User.findByHandle(toHandle);
    
    if (!fromUser || !toUser) {
        throw new Error('User not found');
    }
    
    // Find the pending friend request
    const friendRequest = await FriendRequest.findOne({
        sender: fromUser._id,
        receiver: toUser._id,
        status: 'pending'
    });
    
    if (!friendRequest) {
        throw new Error('Friend request not found');
    }
    
    // Create friendship
    const friendship = await Friendship.create({
        user1: friendRequest.sender,
        user2: friendRequest.receiver
    });
    
    // Update request status
    friendRequest.status = 'accepted';
    await friendRequest.save();
    
    // Add to each other's friends arrays
    if (!fromUser.friends.includes(toUser._id)) {
        fromUser.friends.push(toUser._id);
        await fromUser.save();
    }
    
    if (!toUser.friends.includes(fromUser._id)) {
        toUser.friends.push(fromUser._id);
        await toUser.save();
    }
    
    // Create notification for BOTH users
    try {
        // Notification for sender (original requester): "toHandle started following you"
        logger.debug('Creating friend accepted notification for sender', {
            recipientId: friendRequest.sender.toString(),
            senderId: friendRequest.receiver.toString(),
            senderHandle: toHandle
        });
        
        await notificationService.createFriendAcceptedNotification(
            friendRequest.sender.toString(),
            friendRequest.receiver.toString(),
            toHandle
        );
        
        logger.info('Friend accepted notification created for sender');
        
        // Notification for receiver (user who accepted): "fromHandle started following you"
        logger.debug('Creating friend accepted notification for receiver', {
            recipientId: friendRequest.receiver.toString(),
            senderId: friendRequest.sender.toString(),
            senderHandle: fromHandle
        });
        
        await notificationService.createFriendAcceptedNotification(
            friendRequest.receiver.toString(),
            friendRequest.sender.toString(),
            fromHandle
        );
        
        logger.info('Friend accepted notification created for receiver');
    } catch (error) {
        logger.error('Failed to create friend accepted notifications', { 
            error: error.message,
            stack: error.stack
        });
        // Don't fail the acceptance if notification fails
    }
    
    // Notify sender via WebSocket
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
 * @param {string} fromHandle - Sender handle
 * @param {string} toHandle - Receiver handle (user rejecting)
 * @returns {Promise<void>}
 */
exports.rejectFriendRequest = async (fromHandle, toHandle) => {
    // Find users by handle
    const fromUser = await User.findByHandle(fromHandle);
    const toUser = await User.findByHandle(toHandle);
    
    if (!fromUser || !toUser) {
        throw new Error('User not found');
    }
    
    // Find the pending friend request
    const friendRequest = await FriendRequest.findOne({
        sender: fromUser._id,
        receiver: toUser._id,
        status: 'pending'
    });
    
    if (!friendRequest) {
        throw new Error('Friend request not found');
    }
    
    friendRequest.status = 'rejected';
    await friendRequest.save();
};

/**
 * Cancel friend request
 * @param {string} fromHandle - Sender handle (user canceling)
 * @param {string} toHandle - Receiver handle
 * @returns {Promise<void>}
 */
exports.cancelFriendRequest = async (fromHandle, toHandle) => {
    // Find users by handle
    const fromUser = await User.findByHandle(fromHandle);
    const toUser = await User.findByHandle(toHandle);
    
    if (!fromUser || !toUser) {
        throw new Error('User not found');
    }
    
    // Find the pending friend request
    const friendRequest = await FriendRequest.findOne({
        sender: fromUser._id,
        receiver: toUser._id,
        status: 'pending'
    });
    
    if (!friendRequest) {
        throw new Error('Friend request not found');
    }
    
    await friendRequest.deleteOne();
};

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
 * Remove friend
 * @param {string} userHandle - User handle
 * @param {string} friendHandle - Friend handle to remove
 * @returns {Promise<void>}
 */
exports.removeFriend = async (userHandle, friendHandle) => {
    // Find users by handle
    const user = await User.findByHandle(userHandle);
    const friend = await User.findByHandle(friendHandle);
    
    if (!user || !friend) {
        throw new Error('User not found');
    }
    
    const friendship = await Friendship.findOne({
        $or: [
            { user1: user._id, user2: friend._id },
            { user1: friend._id, user2: user._id }
        ]
    });
    
    if (!friendship) {
        throw new Error('Friendship not found');
    }
    
    await friendship.deleteOne();
    
    // Remove from each other's friends arrays
    user.friends.pull(friend._id);
    await user.save();
    
    friend.friends.pull(user._id);
    await friend.save();
    
    // Notify the other user
    if (global.io) {
        global.io.to(`user:${friend._id}`).emit('friend:removed', {
            userId: user._id
        });
    }
};

/**
 * Check if users are friends
 * @param {string} userHandle1 - First user handle
 * @param {string} userHandle2 - Second user handle
 * @returns {Promise<boolean>} Whether users are friends
 */
exports.areFriends = async (userHandle1, userHandle2) => {
    // Find users by handle
    const user1 = await User.findByHandle(userHandle1);
    const user2 = await User.findByHandle(userHandle2);
    
    if (!user1 || !user2) {
        return false;
    }
    
    const friendship = await Friendship.findOne({
        $or: [
            { user1: user1._id, user2: user2._id },
            { user1: user2._id, user2: user1._id }
        ]
    });
    
    return !!friendship;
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
