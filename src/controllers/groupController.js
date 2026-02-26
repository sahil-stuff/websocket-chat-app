const groupService = require('../services/groupService');
const groupMemberService = require('../services/groupMemberService');
const groupMessageService = require('../services/groupMessageService');
const groupInviteService = require('../services/groupInviteService');

/**
 * Group Controller
 * Handles HTTP requests for group operations
 */

// Create group
exports.createGroup = async (req, res, next) => {
    try {
        const group = await groupService.createGroup(req.user.id, req.body);
        
        // Populate the group with owner and member info for immediate display
        const populatedGroup = await groupService.getGroup(group._id, req.user.id);
        
        res.status(201).json({
            success: true,
            data: populatedGroup
        });
    } catch (error) {
        next(error);
    }
};

// Get group
exports.getGroup = async (req, res, next) => {
    try {
        const group = await groupService.getGroup(req.params.groupId, req.user.id);
        res.json({
            success: true,
            data: group
        });
    } catch (error) {
        next(error);
    }
};

// Update group
exports.updateGroup = async (req, res, next) => {
    try {
        const group = await groupService.updateGroup(
            req.params.groupId,
            req.user.id,
            req.body
        );
        res.json({
            success: true,
            data: group
        });
    } catch (error) {
        next(error);
    }
};

// Delete group
exports.deleteGroup = async (req, res, next) => {
    try {
        const result = await groupService.deleteGroup(req.params.groupId, req.user.id);
        res.json({
            success: true,
            message: result.message
        });
    } catch (error) {
        next(error);
    }
};

// List groups
exports.listGroups = async (req, res, next) => {
    try {
        const { page, limit, type, isArchived, search } = req.query;
        
        const result = await groupService.listGroups(
            req.user.id,
            { type, isArchived: isArchived === 'true', search },
            { page: parseInt(page) || 1, limit: parseInt(limit) || 20 }
        );
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Archive group
exports.archiveGroup = async (req, res, next) => {
    try {
        const group = await groupService.archiveGroup(req.params.groupId, req.user.id);
        res.json({
            success: true,
            data: group
        });
    } catch (error) {
        next(error);
    }
};

// Unarchive group
exports.unarchiveGroup = async (req, res, next) => {
    try {
        const group = await groupService.unarchiveGroup(req.params.groupId, req.user.id);
        res.json({
            success: true,
            data: group
        });
    } catch (error) {
        next(error);
    }
};

// Transfer ownership
exports.transferOwnership = async (req, res, next) => {
    try {
        const group = await groupService.transferOwnership(
            req.params.groupId,
            req.user.id,
            req.body.newOwnerId
        );
        res.json({
            success: true,
            data: group
        });
    } catch (error) {
        next(error);
    }
};

// Get group settings
exports.getSettings = async (req, res, next) => {
    try {
        const settings = await groupService.getGroupSettings(
            req.params.groupId,
            req.user.id
        );
        res.json({
            success: true,
            data: settings
        });
    } catch (error) {
        next(error);
    }
};

// Update group settings
exports.updateSettings = async (req, res, next) => {
    try {
        const settings = await groupService.updateGroupSettings(
            req.params.groupId,
            req.user.id,
            req.body
        );
        res.json({
            success: true,
            data: settings
        });
    } catch (error) {
        next(error);
    }
};

// Search groups
exports.searchGroups = async (req, res, next) => {
    try {
        const groups = await groupService.searchGroups(req.user.id, req.query.q);
        res.json({
            success: true,
            data: groups
        });
    } catch (error) {
        next(error);
    }
};

// Discover public groups
exports.discoverGroups = async (req, res, next) => {
    try {
        const { page, limit, category, tags, search, sortBy } = req.query;
        
        const result = await groupService.discoverGroups(
            { category, tags: tags ? tags.split(',') : [], search, sortBy },
            { page: parseInt(page) || 1, limit: parseInt(limit) || 20 }
        );
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Add member
exports.addMember = async (req, res, next) => {
    try {
        const member = await groupMemberService.addMember(
            req.params.groupId,
            req.body.userId,
            req.user.id,
            req.body.role || 'member'
        );
        res.status(201).json({
            success: true,
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// Remove member
exports.removeMember = async (req, res, next) => {
    try {
        const result = await groupMemberService.removeMember(
            req.params.groupId,
            req.params.userId,
            req.user.id
        );
        res.json({
            success: true,
            message: result.message
        });
    } catch (error) {
        next(error);
    }
};

// Update member role
exports.updateMemberRole = async (req, res, next) => {
    try {
        const member = await groupMemberService.updateMemberRole(
            req.params.groupId,
            req.params.userId,
            req.body.role,
            req.user.id
        );
        res.json({
            success: true,
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// List members
exports.listMembers = async (req, res, next) => {
    try {
        const { page, limit, role, search } = req.query;
        
        const result = await groupMemberService.listMembers(
            req.params.groupId,
            { role, search },
            { page: parseInt(page) || 1, limit: parseInt(limit) || 50 }
        );
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Mute member
exports.muteMember = async (req, res, next) => {
    try {
        const member = await groupMemberService.muteMember(
            req.params.groupId,
            req.params.userId,
            req.body.duration,
            req.user.id
        );
        res.json({
            success: true,
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// Unmute member
exports.unmuteMember = async (req, res, next) => {
    try {
        const member = await groupMemberService.unmuteMember(
            req.params.groupId,
            req.params.userId,
            req.user.id
        );
        res.json({
            success: true,
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// Ban member
exports.banMember = async (req, res, next) => {
    try {
        const member = await groupMemberService.banMember(
            req.params.groupId,
            req.params.userId,
            req.body.reason,
            req.user.id
        );
        res.json({
            success: true,
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// Unban member
exports.unbanMember = async (req, res, next) => {
    try {
        const member = await groupMemberService.unbanMember(
            req.params.groupId,
            req.params.userId,
            req.user.id
        );
        res.json({
            success: true,
            data: member
        });
    } catch (error) {
        next(error);
    }
};

// Send message
exports.sendMessage = async (req, res, next) => {
    try {
        const message = await groupMessageService.sendMessage(
            req.params.groupId,
            req.user.id,
            req.body
        );
        res.status(201).json({
            success: true,
            data: message
        });
    } catch (error) {
        next(error);
    }
};

// Get messages
exports.getMessages = async (req, res, next) => {
    try {
        const { cursor, limit, before, after } = req.query;
        
        const result = await groupMessageService.getMessages(
            req.params.groupId,
            req.user.id,
            { cursor, limit: parseInt(limit) || 50, before, after }
        );
        
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Edit message
exports.editMessage = async (req, res, next) => {
    try {
        const message = await groupMessageService.editMessage(
            req.params.messageId,
            req.user.id,
            req.body.content
        );
        res.json({
            success: true,
            data: message
        });
    } catch (error) {
        next(error);
    }
};

// Delete message
exports.deleteMessage = async (req, res, next) => {
    try {
        const result = await groupMessageService.deleteMessage(
            req.params.messageId,
            req.user.id
        );
        res.json({
            success: true,
            message: result.message
        });
    } catch (error) {
        next(error);
    }
};

// React to message
exports.reactToMessage = async (req, res, next) => {
    try {
        const message = await groupMessageService.reactToMessage(
            req.params.messageId,
            req.user.id,
            req.body.emoji
        );
        res.json({
            success: true,
            data: message
        });
    } catch (error) {
        next(error);
    }
};

// Remove reaction
exports.removeReaction = async (req, res, next) => {
    try {
        const message = await groupMessageService.removeReaction(
            req.params.messageId,
            req.user.id,
            req.params.emoji
        );
        res.json({
            success: true,
            data: message
        });
    } catch (error) {
        next(error);
    }
};

// Pin message
exports.pinMessage = async (req, res, next) => {
    try {
        const message = await groupMessageService.pinMessage(
            req.params.messageId,
            req.user.id
        );
        res.json({
            success: true,
            data: message
        });
    } catch (error) {
        next(error);
    }
};

// Unpin message
exports.unpinMessage = async (req, res, next) => {
    try {
        const message = await groupMessageService.unpinMessage(
            req.params.messageId,
            req.user.id
        );
        res.json({
            success: true,
            data: message
        });
    } catch (error) {
        next(error);
    }
};

// Get pinned messages
exports.getPinnedMessages = async (req, res, next) => {
    try {
        const messages = await groupMessageService.getPinnedMessages(
            req.params.groupId,
            req.user.id
        );
        res.json({
            success: true,
            data: messages
        });
    } catch (error) {
        next(error);
    }
};

// Search messages
exports.searchMessages = async (req, res, next) => {
    try {
        const { q, sender, type, from, to } = req.query;
        
        const messages = await groupMessageService.searchMessages(
            req.params.groupId,
            req.user.id,
            q,
            { sender, type, from, to }
        );
        
        res.json({
            success: true,
            data: messages
        });
    } catch (error) {
        next(error);
    }
};

// Create invite
exports.createInvite = async (req, res, next) => {
    try {
        const invite = await groupInviteService.createInvite(
            req.params.groupId,
            req.user.id,
            req.body
        );
        res.status(201).json({
            success: true,
            data: invite
        });
    } catch (error) {
        next(error);
    }
};

// Get invites
exports.getInvites = async (req, res, next) => {
    try {
        const invites = await groupInviteService.getInvites(
            req.params.groupId,
            req.user.id
        );
        res.json({
            success: true,
            data: invites
        });
    } catch (error) {
        next(error);
    }
};

// Revoke invite
exports.revokeInvite = async (req, res, next) => {
    try {
        const result = await groupInviteService.revokeInvite(
            req.params.inviteId,
            req.user.id
        );
        res.json({
            success: true,
            message: result.message
        });
    } catch (error) {
        next(error);
    }
};

// Validate invite
exports.validateInvite = async (req, res, next) => {
    try {
        const result = await groupInviteService.validateInvite(req.params.code);
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

// Join via invite
exports.joinViaInvite = async (req, res, next) => {
    try {
        const result = await groupInviteService.joinViaInvite(
            req.params.code,
            req.user.id
        );
        res.json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};
