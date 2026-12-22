const Group = require('../models/Group');
const Message = require('../models/Message');

/**
 * Create group
 * POST /api/groups
 */
exports.createGroup = async (req, res) => {
    try {
        const { name, description, members } = req.body;
        const groupService = require('../services/groupService');
        const userId = req.user.id;
        
        if (!name) {
            return res.status(400).json({ 
                success: false, 
                message: 'Group name is required' 
            });
        }
        
        const group = await groupService.createGroup(userId, req.body);
        
        res.json({ 
            success: true, 
            data: { group } 
        });
    } catch (error) {
        console.error('Error creating group:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to create group', 
            error: error.message 
        });
    }
};

/**
 * Get user's groups
 * GET /api/groups
 */
exports.getUserGroups = async (req, res) => {
    try {
        const groupService = require('../services/groupService');
        const userId = req.user.id;
        
        const result = await groupService.listGroups(userId);
        
        res.json({ 
            success: true, 
            data: { groups: result.groups } 
        });
    } catch (error) {
        console.error('Error getting groups:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get groups' 
        });
    }
};

/**
 * Discover public groups
 * GET /api/groups/discover
 */
exports.discoverGroups = async (req, res) => {
    try {
        const groupService = require('../services/groupService');
        const filters = req.query;
        const pagination = {
            page: parseInt(req.query.page) || 1,
            limit: parseInt(req.query.limit) || 20
        };
        
        const result = await groupService.discoverGroups(filters, pagination, req.user.id);
        
        const currentUserId = req.user.id;
        const User = require('../models/User');
        const { toPublicUserDTO } = require('../dtos/PublicUserDTO');
        
        let friendIds = new Set();
        if (currentUserId) {
            const currentUser = await User.findById(currentUserId).select('friends').lean();
            if (currentUser && currentUser.friends) {
                currentUser.friends.forEach(id => friendIds.add(id.toString()));
            }
        }
        
        result.groups = result.groups.map(group => {
            const groupObj = typeof group.toObject === 'function' ? group.toObject() : { ...group };
            if (groupObj.owner) {
                const isSelf = currentUserId && groupObj.owner._id && groupObj.owner._id.toString() === currentUserId.toString();
                const isFriend = currentUserId && groupObj.owner._id && friendIds.has(groupObj.owner._id.toString());
                groupObj.owner = toPublicUserDTO(groupObj.owner, { isSelf, isFriend });
            }
            return groupObj;
        });

        res.json({ 
            success: true, 
            data: result 
        });
    } catch (error) {
        console.error('Error discovering groups:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to discover groups' 
        });
    }
};

/**
 * Get specific group
 * GET /api/groups/:groupId
 */
exports.getGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const groupService = require('../services/groupService');
        const userId = req.user.id;
        
        const group = await groupService.getGroup(groupId, userId);
        if (!group) {
            return res.status(404).json({ 
                success: false, 
                message: 'Group not found' 
            });
        }
        
        res.json({ 
            success: true, 
            data: { group } 
        });
    } catch (error) {
        console.error('Error getting group:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get group' 
        });
    }
};

/**
 * Get group members
 * GET /api/groups/:groupId/members
 */
exports.getMembers = async (req, res) => {
    try {
        const { groupId } = req.params;
        const currentUserId = req.user ? req.user.id : null;
        const groupMemberService = require('../services/groupMemberService');
        const User = require('../models/User');
        const { toPublicUserDTO } = require('../dtos/PublicUserDTO');
        const filters = req.query;
        const pagination = {
            page: parseInt(req.query.page) || 1,
            limit: parseInt(req.query.limit) || 50
        };
        
        const result = await groupMemberService.listMembers(groupId, filters, pagination, currentUserId);
        
        // Fetch friend IDs for the current user to pass to PublicUserDTO
        let friendIds = new Set();
        if (currentUserId) {
            const currentUser = await User.findById(currentUserId).select('friends').lean();
            if (currentUser && currentUser.friends) {
                currentUser.friends.forEach(id => friendIds.add(id.toString()));
            }
        }
        
        // Sanitize members
        const sanitizedMembers = result.members.map(member => {
            const memberObj = typeof member.toObject === 'function' ? member.toObject() : { ...member };
            if (memberObj.user) {
                const isSelf = currentUserId && memberObj.user._id && memberObj.user._id.toString() === currentUserId.toString();
                const isFriend = currentUserId && memberObj.user._id && friendIds.has(memberObj.user._id.toString());
                memberObj.user = toPublicUserDTO(memberObj.user, { isSelf, isFriend });
            }
            return memberObj;
        });

        res.json({ 
            success: true, 
            data: { members: sanitizedMembers, pagination: result.pagination }
        });
    } catch (error) {
        console.error('Error getting group members:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get group members' 
        });
    }
};

/**
 * Join group directly (public groups)
 * POST /api/groups/:groupId/join
 */
exports.joinGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.id;
        
        const Group = require('../models/Group');
        const GroupMember = require('../models/GroupMember');
        
        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ success: false, message: 'Group not found' });
        }
        
        if (group.type !== 'public') {
            return res.status(403).json({ success: false, message: 'Cannot join private group directly' });
        }

        // Phase 6: Blocked join prevention
        if (group.owner.toString() !== userId.toString()) {
            const User = require('../models/User');
            const owner = await User.findById(group.owner).select('blockedUsers');
            const currentUser = await User.findById(userId).select('blockedUsers');
            
            if (owner && owner.blockedUsers && owner.blockedUsers.includes(userId)) {
                return res.status(403).json({ success: false, message: 'Cannot join this group' });
            }
            if (currentUser && currentUser.blockedUsers && currentUser.blockedUsers.includes(group.owner)) {
                return res.status(403).json({ success: false, message: 'Cannot join this group' });
            }
        }
        
        
        // Check if already a member
        let member = await GroupMember.findOne({ group: groupId, user: userId });
        
        if (member) {
            if (member.isActive) {
                return res.status(400).json({ success: false, message: 'Already a member' });
            }
            // Reactivate
            member.isActive = true;
            member.joinedAt = new Date();
            await member.save();
            await group.incrementMemberCount();
        } else {
            member = await GroupMember.create({
                group: groupId,
                user: userId,
                role: 'member',
                addedBy: userId
            });
            await group.incrementMemberCount();
        }
        
        res.json({ success: true, data: { member } });
    } catch (error) {
        console.error('Error joining group:', error);
        res.status(500).json({ success: false, message: 'Failed to join group' });
    }
};

/**
 * Add member to group
 * POST /api/groups/:groupId/members
 */
exports.addMember = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { userId, handle } = req.body;
        const addedBy = req.user.id;
        
        const User = require('../models/User');
        let userToAdd;
        
        if (userId) {
            userToAdd = await User.findById(userId);
        } else if (handle) {
            userToAdd = await User.findOne({ handle });
        }
        
        if (!userToAdd) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const groupMemberService = require('../services/groupMemberService');
        const member = await groupMemberService.addMember(groupId, userToAdd._id, addedBy);
        
        res.json({ 
            success: true, 
            data: { member } 
        });
    } catch (error) {
        console.error('Error adding member:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 
                           error.name === 'ValidationError' ? 400 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to add member' 
        });
    }
};

/**
 * Remove member from group
 * DELETE /api/groups/:groupId/members/:identifier
 */
exports.removeMember = async (req, res) => {
    try {
        const { groupId, identifier } = req.params;
        const removedBy = req.user.id;
        
        const User = require('../models/User');
        const mongoose = require('mongoose');
        
        let userToRemove;
        if (mongoose.Types.ObjectId.isValid(identifier)) {
            userToRemove = await User.findById(identifier);
        } else {
            userToRemove = await User.findOne({ handle: identifier });
        }
        
        if (!userToRemove) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        const groupMemberService = require('../services/groupMemberService');
        const result = await groupMemberService.removeMember(groupId, userToRemove._id, removedBy);
        
        res.json({ 
            success: true, 
            message: result.message 
        });
    } catch (error) {
        console.error('Error removing member:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 
                           error.name === 'ValidationError' ? 400 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to remove member' 
        });
    }
};

/**
 * Update group settings
 * PATCH /api/groups/:groupId/settings
 */
exports.updateSettings = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.id;
        const settings = req.body;
        
        const groupService = require('../services/groupService');
        const group = await groupService.updateGroupSettings(groupId, userId, settings);
        
        res.json({ 
            success: true, 
            data: { group } 
        });
    } catch (error) {
        console.error('Error updating settings:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 
                           error.name === 'ValidationError' ? 400 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to update settings' 
        });
    }
};

/**
 * Get group messages
 * GET /api/groups/:groupId/messages
 */
exports.getMessages = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.id;
        const limit = parseInt(req.query.limit) || 50;
        const cursor = req.query.cursor;
        
        const groupMessageService = require('../services/groupMessageService');
        const result = await groupMessageService.getMessages(groupId, userId, { 
            limit, 
            cursor 
        });
        
        res.json({ 
            success: true, 
            data: result 
        });
    } catch (error) {
        console.error('Error getting messages:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to get messages' 
        });
    }
};

/**
 * Send group message
 * POST /api/groups/:groupId/messages
 */
exports.sendMessage = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.id;
        const data = req.body;
        
        const groupMessageService = require('../services/groupMessageService');
        const message = await groupMessageService.sendMessage(groupId, userId, data);
        
        // Broadcast via WebSocket if available
        if (global.io) {
            global.io.to(`group:${groupId}`).emit('group:message:new', {
                groupId,
                message
            });
            
            // Broadcast to all group members so inactive chats can be updated
            const GroupMember = require('../models/GroupMember');
            const members = await GroupMember.find({ group: groupId, status: 'active' });
            members.forEach(member => {
                global.io.to(`user:${member.user.toString()}`).emit('group:message:new', {
                    groupId,
                    message
                });
            });

            // Handle mentions
            if (data.mentions && data.mentions.length > 0) {
                data.mentions.forEach(mentionedUserId => {
                    global.io.to(`user:${mentionedUserId}`).emit('group:message:mention', {
                        groupId,
                        messageId: message._id,
                        sender: message.sender
                    });
                });
            }
            
            if (data.mentionsAll) {
                global.io.to(`group:${groupId}`).emit('group:message:mention-all', {
                    groupId,
                    messageId: message._id,
                    sender: message.sender
                });
            }
        }
        
        res.status(201).json({ 
            success: true, 
            data: message 
        });
    } catch (error) {
        console.error('Error sending message:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 
                           error.name === 'ValidationError' ? 400 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to send message' 
        });
    }
};

/**
 * Edit group message
 * PATCH /api/groups/:groupId/messages/:messageId
 */
exports.editMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { content } = req.body;
        const userId = req.user.id;
        
        const groupMessageService = require('../services/groupMessageService');
        const message = await groupMessageService.editMessage(messageId, userId, content);
        
        // Broadcast via WebSocket
        if (global.io) {
            global.io.to(`group:${message.group}`).emit('group:message:edited', {
                groupId: message.group,
                messageId,
                content: message.content,
                isEdited: true,
                editedAt: message.editedAt
            });
        }
        
        res.json({ 
            success: true, 
            message: 'Message edited successfully',
            data: { message } 
        });
    } catch (error) {
        console.error('Error editing message:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 
                           error.name === 'ValidationError' ? 400 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to edit message' 
        });
    }
};

/**
 * Delete group message
 * DELETE /api/groups/:groupId/messages/:messageId
 */
exports.deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user.id;
        const forEveryone = req.query.forEveryone !== 'false';
        
        const groupMessageService = require('../services/groupMessageService');
        const message = await groupMessageService.getMessage(messageId, userId);
        const groupId = message.group;
        
        await groupMessageService.deleteMessage(messageId, userId, forEveryone);
        
        // Broadcast via WebSocket
        if (forEveryone && global.io) {
            global.io.to(`group:${groupId}`).emit('group:message:deleted', {
                groupId: groupId,
                messageId
            });
        }
        
        res.json({ 
            success: true, 
            message: 'Message deleted successfully' 
        });
    } catch (error) {
        console.error('Error deleting message:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to delete message' 
        });
    }
};

/**
 * React to group message
 * POST /api/groups/:groupId/messages/:messageId/react
 */
exports.reactToMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { emoji } = req.body;
        const userId = req.user.id;
        
        const groupMessageService = require('../services/groupMessageService');
        const message = await groupMessageService.reactToMessage(messageId, userId, emoji);
        
        // Broadcast via WebSocket
        if (global.io) {
            global.io.to(`group:${message.group}`).emit('group:message:reaction', {
                groupId: message.group,
                messageId,
                userId,
                emoji,
                action: 'add'
            });
        }
        
        res.json({ 
            success: true, 
            message: 'Reaction added successfully',
            data: { message } 
        });
    } catch (error) {
        console.error('Error reacting to message:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to react to message' 
        });
    }
};

/**
 * Remove reaction from group message
 * DELETE /api/groups/:groupId/messages/:messageId/react
 */
exports.removeReaction = async (req, res) => {
    try {
        const { messageId } = req.params;
        const { emoji } = req.body;
        const userId = req.user.id;
        
        const groupMessageService = require('../services/groupMessageService');
        const message = await groupMessageService.removeReaction(messageId, userId, emoji);
        
        // Broadcast via WebSocket
        if (global.io) {
            global.io.to(`group:${message.group}`).emit('group:message:reaction', {
                groupId: message.group,
                messageId,
                userId,
                emoji,
                action: 'remove'
            });
        }
        
        res.json({ 
            success: true, 
            message: 'Reaction removed successfully',
            data: { message } 
        });
    } catch (error) {
        console.error('Error removing reaction:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to remove reaction' 
        });
    }
};

/**
 * End group for all members
 * POST /api/groups/:groupId/end
 */
exports.endGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.id;
        
        const groupService = require('../services/groupService');
        const result = await groupService.endGroupForAll(groupId, userId);
        
        res.json({ 
            success: true, 
            message: 'Group ended for all members',
            data: { group: result.group } 
        });
    } catch (error) {
        console.error('Error ending group:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                          error.name === 'ForbiddenError' ? 403 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to end group' 
        });
    }
};

/**
 * Create group invite
 * POST /api/groups/:groupId/invites
 */
exports.createInvite = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.id;
        const options = req.body;
        
        const groupInviteService = require('../services/groupInviteService');
        const invite = await groupInviteService.createInvite(groupId, userId, options);
        
        res.status(201).json({ 
            success: true, 
            data: { invite } 
        });
    } catch (error) {
        console.error('Error creating invite:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 400;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to create invite' 
        });
    }
};

/**
 * Get group invites
 * GET /api/groups/:groupId/invites
 */
exports.getInvites = async (req, res) => {
    try {
        const { groupId } = req.params;
        const userId = req.user.id;
        
        const groupInviteService = require('../services/groupInviteService');
        const invites = await groupInviteService.getInvites(groupId, userId);
        
        res.json({ 
            success: true, 
            data: { invites } 
        });
    } catch (error) {
        console.error('Error getting invites:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to get invites' 
        });
    }
};

/**
 * Revoke invite
 * DELETE /api/groups/:groupId/invites/:inviteId
 */
exports.revokeInvite = async (req, res) => {
    try {
        const { inviteId } = req.params;
        const userId = req.user.id;
        
        const groupInviteService = require('../services/groupInviteService');
        const result = await groupInviteService.revokeInvite(inviteId, userId);
        
        res.json({ 
            success: true, 
            message: result.message 
        });
    } catch (error) {
        console.error('Error revoking invite:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ForbiddenError' ? 403 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to revoke invite' 
        });
    }
};

/**
 * Validate invite code
 * GET /api/groups/invites/:code/validate
 */
exports.validateInvite = async (req, res) => {
    try {
        const { code } = req.params;
        
        const groupInviteService = require('../services/groupInviteService');
        const result = await groupInviteService.validateInvite(code);
        
        res.json({ 
            success: true, 
            data: result 
        });
    } catch (error) {
        console.error('Error validating invite:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 400;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to validate invite' 
        });
    }
};

/**
 * Join group via invite code
 * POST /api/groups/invites/:code/join
 */
exports.joinViaInvite = async (req, res) => {
    try {
        const { code } = req.params;
        const userId = req.user.id;
        
        const groupInviteService = require('../services/groupInviteService');
        const result = await groupInviteService.joinViaInvite(code, userId);
        
        res.json({ 
            success: true, 
            data: result 
        });
    } catch (error) {
        console.error('Error joining via invite:', error);
        const statusCode = error.name === 'NotFoundError' ? 404 : 
                           error.name === 'ValidationError' ? 400 : 500;
        res.status(statusCode).json({ 
            success: false, 
            message: error.message || 'Failed to join group' 
        });
    }
};

/**
 * Update member role (owner/admin)
 * PATCH /api/groups/:groupId/members/:userId/role
 */
exports.updateMemberRole = async (req, res) => {
    try {
        const { groupId, userId: targetUserId } = req.params;
        const { role } = req.body;
        const groupMemberService = require('../services/groupMemberService');
        const updated = await groupMemberService.updateMemberRole(groupId, targetUserId, role, req.user.id);
        res.json({ success: true, data: { member: updated } });
    } catch (error) {
        const statusCode = error.name === 'ForbiddenError' ? 403 :
                           error.name === 'NotFoundError' ? 404 :
                           error.name === 'ValidationError' ? 400 : 500;
        res.status(statusCode).json({ success: false, message: error.message || 'Failed to update role' });
    }
};

/**
 * Mute / Unmute group notifications
 * POST / DELETE /api/groups/:groupId/mute
 */
exports.muteGroup = async (req, res) => {
    try {
        const GroupMember = require('../models/GroupMember');
        await GroupMember.findOneAndUpdate(
            { group: req.params.groupId, user: req.user.id },
            { $set: { isMuted: true } }
        );
        res.json({ success: true, isMuted: true });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message || 'Failed to mute group' });
    }
};

exports.unmuteGroup = async (req, res) => {
    try {
        const GroupMember = require('../models/GroupMember');
        await GroupMember.findOneAndUpdate(
            { group: req.params.groupId, user: req.user.id },
            { $set: { isMuted: false, mutedUntil: null } }
        );
        res.json({ success: true, isMuted: false });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message || 'Failed to unmute group' });
    }
};
