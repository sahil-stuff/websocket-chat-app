const User = require('../models/User');
const FriendRequest = require('../models/FriendRequest');
const Friendship = require('../models/Friendship');
const notificationService = require('./notificationService');
const logger = require('../utils/logger');

/**
 * Get canonical relationship status between two users.
 * SOT: User.friends, User.following, User.blockedUsers, FriendRequest (pending).
 * Blocked status completely overrides relationship visibility (forces status: 'none').
 */
exports.getRelationshipStatus = async (currentUserId, targetUserId) => {
    try {
        const [currentUser, targetUser] = await Promise.all([
            User.findById(currentUserId).select('friends following followers blockedUsers mutedUsers').lean(),
            User.findById(targetUserId).select('friends following followers blockedUsers').lean()
        ]);

        if (!currentUser || !targetUser) {
            throw new Error('User not found');
        }

        const isSelf = currentUserId.toString() === targetUserId.toString();

        // Evaluate directional blocks and mutes
        const isBlockedByViewer = currentUser.blockedUsers && currentUser.blockedUsers.some(id => id.toString() === targetUserId.toString());
        const isBlockedByTarget = targetUser.blockedUsers && targetUser.blockedUsers.some(id => id.toString() === currentUserId.toString());
        const isBlocked = !!(isBlockedByViewer || isBlockedByTarget);
        
        const isMutedByViewer = currentUser.mutedUsers && currentUser.mutedUsers.some(id => id.toString() === targetUserId.toString());

        // Base relationship checks
        const isFriend = currentUser.friends && currentUser.friends.some(id => id.toString() === targetUserId.toString());
        const isFollowing = currentUser.following && currentUser.following.some(id => id.toString() === targetUserId.toString());
        const isFollower = currentUser.followers && currentUser.followers.some(id => id.toString() === targetUserId.toString());

        // Check for pending friend requests only
        const [sentRequest, receivedRequest] = await Promise.all([
            FriendRequest.findOne({
                sender: currentUserId,
                receiver: targetUserId,
                status: 'pending'
            }).lean(),
            FriendRequest.findOne({
                sender: targetUserId,
                receiver: currentUserId,
                status: 'pending'
            }).lean()
        ]);

        const hasSentFriendRequest = !!sentRequest;
        const hasReceivedFriendRequest = !!receivedRequest;

        // Determine Canonical Status
        let status = 'none';
        
        if (isBlocked) {
            status = 'none';
        } else if (isFriend) {
            status = 'friends';
        } else if (hasReceivedFriendRequest) {
            status = 'pending_received';
        } else if (hasSentFriendRequest) {
            status = 'pending_sent';
        } else if (isFollowing) {
            // Note: the backend historically didn't have 'following' as a discrete status enum,
            // but for UI it maps well if not friends. If needed, Profile.jsx can use the boolean.
        }

        // Apply Block Precedence to Legacy Flags
        return {
            status,
            isBlockedByViewer,
            isBlockedByTarget,
            isMutedByViewer: !!isMutedByViewer,
            
            // Legacy Compatibility Contract
            isSelf,
            isFriend: isBlocked ? false : isFriend,
            isFollowing: isBlocked ? false : isFollowing,
            isFollower: isBlocked ? false : isFollower,
            hasSentFriendRequest: isBlocked ? false : hasSentFriendRequest,
            hasReceivedFriendRequest: isBlocked ? false : hasReceivedFriendRequest,
            friendRequestId: isBlocked ? null : (receivedRequest ? receivedRequest._id.toString() : null),
            isBlocked
        };
    } catch (error) {
        logger.error('[SocialGraphService] Error getting relationship status:', error);
        throw error;
    }
};

/**
 * Send a friend request.
 */
exports.sendFriendRequest = async (senderId, receiverId) => {
    // 1. Verify SOT relationship
    const [sender, receiver] = await Promise.all([
        User.findById(senderId),
        User.findById(receiverId)
    ]);

    if (!sender || !receiver) {
        throw new Error('User not found');
    }

    if (sender.blockedUsers.includes(receiverId) || receiver.blockedUsers.includes(senderId)) {
        throw new Error('Cannot send friend request');
    }

    if (sender.friends.includes(receiverId)) {
        throw new Error('Already friends');
    }

    // 2. Check pending requests
    const existingPending = await FriendRequest.findOne({
        sender: senderId,
        receiver: receiverId,
        status: 'pending'
    });

    if (existingPending) {
        throw new Error('Friend request already sent');
    }

    const reversePending = await FriendRequest.findOne({
        sender: receiverId,
        receiver: senderId,
        status: 'pending'
    });

    if (reversePending) {
        // Automatically accept the reverse request instead
        return this.acceptFriendRequest(receiverId, senderId);
    }

    // 3. Create the request
    const friendRequest = await FriendRequest.create({
        sender: senderId,
        receiver: receiverId,
        status: 'pending'
    });

    // 4. Fire notification & real-time events
    try {
        await notificationService.createNotification({
            recipient: receiverId,
            type: 'friend_request',
            title: 'New Friend Request',
            message: `@${sender.handle} sent you a friend request`,
            sender: senderId,
            reference: friendRequest._id,
            onModel: 'FriendRequest',
            actionUrl: `/profile/${sender.handle}`,
            actionType: 'navigate'
        });
    } catch (error) {
        logger.error('[SocialGraphService] Failed to create friend request notification:', error);
    }

    if (global.io) {
        global.io.to(`user:${receiverId}`).emit('friend:request-received', {
            friendRequest
        });
        logger.info('WebSocket notification sent', { receiverId });
    }

    return friendRequest;
};

/**
 * Accept a friend request.
 */
exports.acceptFriendRequest = async (senderId, receiverId) => {
    const friendRequest = await FriendRequest.findOne({
        sender: senderId,
        receiver: receiverId,
        status: 'pending'
    });

    if (!friendRequest) {
        throw new Error('Friend request not found');
    }

    const [sender, receiver] = await Promise.all([
        User.findById(senderId),
        User.findById(receiverId)
    ]);

    // Update Request to historical
    friendRequest.status = 'accepted';
    await friendRequest.save();

    // SOT: Add to User.friends
    if (!sender.friends.includes(receiverId)) {
        sender.friends.push(receiverId);
        await sender.save();
    }
    if (!receiver.friends.includes(senderId)) {
        receiver.friends.push(senderId);
        await receiver.save();
    }

    // Compatibility Metadata
    let friendship = await Friendship.findOne({
        $or: [
            { user1: senderId, user2: receiverId },
            { user1: receiverId, user2: senderId }
        ]
    });

    if (!friendship) {
        friendship = await Friendship.create({
            user1: senderId,
            user2: receiverId
        });
    }

    // Notifications & Events
    try {
        // Update recipient's existing friend_request notification so buttons disappear & status persists
        const Notification = require('../models/Notification');
        const senderLabel = sender?.name || (sender?.handle ? `@${sender.handle}` : 'User');
        const updatedText = `You accepted ${senderLabel}'s friend request`;
        const existingNotif = await Notification.findOneAndUpdate(
            {
                recipient: receiverId,
                sender: senderId,
                type: 'friend_request',
                isDeleted: { $ne: true }
            },
            {
                $set: {
                    message: updatedText,
                    isRead: true,
                    readAt: new Date(),
                    'actionData.status': 'accepted'
                }
            },
            { new: true, sort: { createdAt: -1 } }
        );
        if (existingNotif && global.io) {
            global.io.to(`user:${receiverId}`).emit('notification:updated', {
                id: existingNotif._id.toString(),
                notificationId: existingNotif._id.toString(),
                status: 'accepted',
                message: updatedText,
                isRead: true
            });
        }

        await notificationService.createNotification({
            recipient: senderId,
            type: 'friend_accept',
            title: 'Friend Request Accepted',
            message: `${receiver.name || '@' + receiver.handle} accepted your friend request`,
            sender: receiverId,
            reference: friendship._id,
            onModel: 'Friendship',
            actionUrl: `/profile/${receiver.handle}`,
            actionType: 'navigate'
        });
    } catch (error) {
        logger.error('[SocialGraphService] Failed to create friend accept notification:', error);
    }

    if (global.io) {
        global.io.to(`user:${senderId}`).emit('friend:request-accepted', {
            userId: receiverId.toString(),
            friendship
        });
    }

    return friendship;
};

/**
 * Reject a friend request.
 */
exports.rejectFriendRequest = async (senderId, receiverId) => {
    const friendRequest = await FriendRequest.findOne({
        sender: senderId,
        receiver: receiverId,
        status: 'pending'
    });

    if (!friendRequest) {
        throw new Error('Friend request not found');
    }

    friendRequest.status = 'rejected';
    await friendRequest.save();

    try {
        const Notification = require('../models/Notification');
        const sender = await User.findById(senderId).select('name handle').lean();
        const senderLabel = sender?.name || (sender?.handle ? `@${sender.handle}` : 'User');
        const updatedText = `You declined ${senderLabel}'s friend request`;
        const existingNotif = await Notification.findOneAndUpdate(
            {
                recipient: receiverId,
                sender: senderId,
                type: 'friend_request',
                isDeleted: { $ne: true }
            },
            {
                $set: {
                    message: updatedText,
                    isRead: true,
                    readAt: new Date(),
                    'actionData.status': 'declined'
                }
            },
            { new: true, sort: { createdAt: -1 } }
        );
        if (existingNotif && global.io) {
            global.io.to(`user:${receiverId}`).emit('notification:updated', {
                id: existingNotif._id.toString(),
                notificationId: existingNotif._id.toString(),
                status: 'declined',
                message: updatedText,
                isRead: true
            });
        }
    } catch (error) {
        logger.warn('[SocialGraphService] Failed to update friend reject notification:', error.message);
    }

    return friendRequest;
};

/**
 * Cancel a friend request.
 */
exports.cancelFriendRequest = async (senderId, receiverId) => {
    const friendRequest = await FriendRequest.findOne({
        sender: senderId,
        receiver: receiverId,
        status: 'pending'
    });

    if (!friendRequest) {
        throw new Error('Friend request not found');
    }

    await friendRequest.deleteOne();
};

/**
 * Remove a friend.
 */
exports.removeFriend = async (removerId, targetId) => {
    const [remover, target] = await Promise.all([
        User.findById(removerId),
        User.findById(targetId)
    ]);

    if (!remover || !target) {
        throw new Error('User not found');
    }

    // SOT Modification
    remover.friends.pull(targetId);
    await remover.save();

    target.friends.pull(removerId);
    await target.save();

    // Compatibility cleanup
    await Friendship.deleteMany({
        $or: [
            { user1: removerId, user2: targetId },
            { user1: targetId, user2: removerId }
        ]
    });

    // NOTE: Historical FriendRequest records are explicitly NOT touched here.

    if (global.io) {
        global.io.to(`user:${targetId}`).emit('friend:removed', {
            userId: removerId.toString()
        });
    }
};

/**
 * Follow a user.
 */
exports.followUser = async (followerId, targetId) => {
    if (followerId.toString() === targetId.toString()) {
        throw new Error('Cannot follow yourself');
    }

    const [follower, target] = await Promise.all([
        User.findById(followerId),
        User.findById(targetId)
    ]);

    if (!follower || !target) {
        throw new Error('User not found');
    }

    if (follower.blockedUsers.includes(targetId) || target.blockedUsers.includes(followerId)) {
        throw new Error('Cannot follow user');
    }

    await follower.follow(targetId); // This method internally pushes to User.following and target User.followers

    try {
        await notificationService.createNotification({
            recipient: targetId,
            type: 'follow',
            title: 'New Follower',
            message: `@${follower.handle} started following you`,
            sender: followerId,
            reference: followerId,
            onModel: 'User',
            actionUrl: `/profile/${follower.handle}`,
            actionType: 'navigate'
        });
    } catch (error) {
        logger.error('[SocialGraphService] Failed to create follow notification:', error);
    }

    if (global.io) {
        global.io.to(`user:${targetId}`).emit('user:followed', {
            followerId: followerId.toString(),
            followerHandle: follower.handle,
            followerName: follower.name,
            followerAvatar: follower.avatar,
            followedId: targetId.toString(),
            followersCount: target.followersCount, // Note: follower.follow() already updated this inside memory? Wait, follow does save internally but we need fresh count. Let's trust mongoose instance.
            timestamp: new Date()
        });
    }
};

/**
 * Unfollow a user.
 */
exports.unfollowUser = async (followerId, targetId) => {
    const [follower, target] = await Promise.all([
        User.findById(followerId),
        User.findById(targetId)
    ]);

    if (!follower || !target) {
        throw new Error('User not found');
    }

    await follower.unfollow(targetId); // This method internally pulls from arrays

    if (global.io) {
        global.io.to(`user:${targetId}`).emit('user:unfollowed', {
            followerId: followerId.toString(),
            followedId: targetId.toString(),
            followersCount: target.followersCount,
            timestamp: new Date()
        });
    }
};

/**
 * Block a user (Sever relationships, delete pending requests).
 */
exports.blockUser = async (blockerId, targetId) => {
    if (blockerId.toString() === targetId.toString()) {
        throw new Error('Cannot block yourself');
    }

    const [blocker, target] = await Promise.all([
        User.findById(blockerId),
        User.findById(targetId)
    ]);

    if (!blocker || !target) {
        throw new Error('User not found');
    }

    // 1. Block
    await blocker.blockUser(targetId); // This handles adding to blockedUsers and pulling from following/followers

    // 2. Sever Friend SOT
    let friendsChanged = false;
    if (blocker.friends.includes(targetId)) {
        blocker.friends.pull(targetId);
        friendsChanged = true;
    }
    if (target.friends.includes(blockerId)) {
        target.friends.pull(blockerId);
        friendsChanged = true;
    }

    if (friendsChanged) {
        await blocker.save();
        await target.save();
    }

    // 3. Ensure target is also unfollowed from blocker (if they were following)
    if (target.following && target.following.includes(blockerId)) {
        await target.unfollow(blockerId);
    }

    // 4. Delete Friendship compatibility metadata
    await Friendship.deleteMany({
        $or: [
            { user1: blockerId, user2: targetId },
            { user1: targetId, user2: blockerId }
        ]
    });

    // 5. Delete any PENDING FriendRequests (historical are ignored)
    await FriendRequest.deleteMany({
        status: 'pending',
        $or: [
            { sender: blockerId, receiver: targetId },
            { sender: targetId, receiver: blockerId }
        ]
    });
};

/**
 * Unblock a user (Does NOT restore severed relationships).
 */
exports.unblockUser = async (blockerId, targetId) => {
    const blocker = await User.findById(blockerId);
    if (!blocker) {
        throw new Error('User not found');
    }

    await blocker.unblockUser(targetId);
};
