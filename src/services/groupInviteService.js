const { Group, GroupMember, GroupInvite, GroupJoinRequest } = require('../models');
const { NotFoundError, ForbiddenError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');
const QRCode = require('qrcode');

class GroupInviteService {
    /**
     * Create invite link
     */
    async createInvite(groupId, userId, options = {}) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check permission
        const member = await GroupMember.findOne({ group: groupId, user: userId });
        if (!member || !['owner', 'admin'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to create invites');
        }

        // Generate unique code
        let code;
        let isUnique = false;
        while (!isUnique) {
            code = GroupInvite.generateCode();
            const existing = await GroupInvite.findOne({ code });
            if (!existing) isUnique = true;
        }

        // Generate QR code
        const inviteUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/invite/${code}`;
        const qrCode = await QRCode.toDataURL(inviteUrl);

        // Create invite
        const invite = await GroupInvite.create({
            group: groupId,
            tenant: group.tenant,
            createdBy: userId,
            code,
            qrCode,
            maxUses: options.maxUses || 0,
            expiresAt: options.expiresAt || null,
            requireApproval: options.requireApproval || false
        });

        logger.info('Group invite created', {
            groupId,
            inviteId: invite._id,
            code,
            createdBy: userId
        });

        return {
            ...invite.toObject(),
            url: inviteUrl
        };
    }

    /**
     * Get invites for group
     */
    async getInvites(groupId, userId) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check permission
        const member = await GroupMember.findOne({ group: groupId, user: userId });
        if (!member || !['owner', 'admin'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to view invites');
        }

        const invites = await GroupInvite.find({
            group: groupId,
            isActive: true
        })
            .populate('createdBy', 'name avatar')
            .sort({ createdAt: -1 })
            .lean();

        return invites.map(invite => ({
            ...invite,
            url: `${process.env.CLIENT_URL || 'http://localhost:5173'}/invite/${invite.code}`
        }));
    }

    /**
     * Revoke invite
     */
    async revokeInvite(inviteId, userId) {
        const invite = await GroupInvite.findById(inviteId);
        if (!invite) {
            throw new NotFoundError('Invite not found');
        }

        // Check permission
        const member = await GroupMember.findOne({ 
            group: invite.group, 
            user: userId 
        });
        
        if (!member || !['owner', 'admin'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to revoke invites');
        }

        await invite.revoke(userId);

        logger.info('Group invite revoked', {
            inviteId,
            groupId: invite.group,
            revokedBy: userId
        });

        return { message: 'Invite revoked successfully' };
    }

    /**
     * Validate invite
     */
    async validateInvite(code) {
        const invite = await GroupInvite.findOne({ code })
            .populate('group', 'name avatar memberCount type')
            .lean();

        if (!invite) {
            throw new NotFoundError('Invalid invite code');
        }

        const isValid = invite.isActive && 
                       (!invite.expiresAt || invite.expiresAt > new Date()) &&
                       (invite.maxUses === 0 || invite.usesCount < invite.maxUses);

        return {
            isValid,
            group: invite.group,
            requireApproval: invite.requireApproval,
            expiresAt: invite.expiresAt,
            usesRemaining: invite.maxUses > 0 ? invite.maxUses - invite.usesCount : null
        };
    }

    /**
     * Join via invite
     */
    async joinViaInvite(code, userId) {
        const invite = await GroupInvite.findOne({ code });
        if (!invite) {
            throw new NotFoundError('Invalid invite code');
        }

        if (!invite.isValid()) {
            throw new ValidationError('This invite is no longer valid');
        }

        const group = await Group.findById(invite.group);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check if already a member
        const existingMember = await GroupMember.findOne({
            group: invite.group,
            user: userId
        });

        if (existingMember && existingMember.isActive) {
            throw new ValidationError('You are already a member of this group');
        }

        // If requires approval, create join request
        if (invite.requireApproval) {
            const existingRequest = await GroupJoinRequest.findOne({
                group: invite.group,
                user: userId,
                status: 'pending'
            });

            if (existingRequest) {
                throw new ValidationError('You already have a pending join request');
            }

            const joinRequest = await GroupJoinRequest.create({
                group: invite.group,
                user: userId,
                tenant: group.tenant,
                inviteCode: code
            });

            return {
                requiresApproval: true,
                joinRequest
            };
        }

        // Add member directly
        const groupMemberService = require('./groupMemberService');
        const member = await groupMemberService.addMember(
            invite.group,
            userId,
            invite.createdBy,
            'member'
        );

        // Increment invite uses
        await invite.incrementUses();

        logger.info('User joined group via invite', {
            groupId: invite.group,
            userId,
            inviteCode: code
        });

        return {
            requiresApproval: false,
            member,
            group
        };
    }
}

module.exports = new GroupInviteService();
