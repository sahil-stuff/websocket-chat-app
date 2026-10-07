const { Group, GroupMember, User } = require('../models');
const { NotFoundError, ForbiddenError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

class GroupMemberService {
    /**
     * Add member to group
     */
    async addMember(groupId, userId, addedBy, role = 'member') {
        // Get group
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check if group is full
        if (group.isFull) {
            throw new ValidationError('Group has reached maximum member limit');
        }

        // Check if user exists
        const user = await User.findById(userId);
        if (!user) {
            throw new NotFoundError('User not found');
        }

        // Check if already a member
        const existingMember = await GroupMember.findOne({
            group: groupId,
            user: userId
        });

        if (existingMember) {
            if (existingMember.isActive) {
                throw new ValidationError('User is already a member');
            }
            // Reactivate if was inactive
            existingMember.isActive = true;
            existingMember.isBanned = false;
            existingMember.addedBy = addedBy;
            await existingMember.save();
            await group.incrementMemberCount();
            return existingMember;
        }

        // Check permission of adder
        const adderMember = await GroupMember.findOne({
            group: groupId,
            user: addedBy
        });

        if (!adderMember) {
            throw new ForbiddenError('You are not a member of this group');
        }

        // Check if adder has permission based on group settings
        const canAdd = this._canAddMembers(group, adderMember.role);
        if (!canAdd) {
            throw new ForbiddenError('You do not have permission to add members');
        }

        // Create member
        const member = await GroupMember.create({
            group: groupId,
            user: userId,
            tenant: user.tenant,
            role,
            addedBy
        });

        // Increment member count
        await group.incrementMemberCount();

        // Send notification and create system message if added by someone else
        if (addedBy && addedBy.toString() !== userId.toString()) {
            const adder = await User.findById(addedBy);
            const addedUser = await User.findById(userId);
            if (adder && addedUser) {
                // Send notification
                const notificationService = require('./notificationService');
                await notificationService.createGroupAddedNotification(
                    userId.toString(),
                    addedBy.toString(),
                    adder.handle || adder.name,
                    groupId.toString(),
                    group.name
                ).catch(err => logger.error('Failed to create group added notification:', err));

                // Create system message
                const GroupMessage = require('../models/GroupMessage');
                const sysMessage = await GroupMessage.create({
                    group: groupId,
                    sender: addedBy,
                    tenant: user.tenant,
                    content: `${adder.name || adder.handle} added ${addedUser.name || addedUser.handle}`,
                    type: 'system'
                });

                // Emit system message via WebSocket
                if (global.io) {
                    global.io.to(`group:${groupId}`).emit('group:message:new', {
                        groupId: groupId.toString(),
                        message: sysMessage
                    });
                }
            }
        }

        logger.info('Member added to group', {
            groupId,
            userId,
            addedBy,
            role
        });

        return member.populate('user', 'name avatar email');
    }

    /**
     * Remove member from group
     */
    async removeMember(groupId, userId, removedBy) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Cannot remove owner
        if (group.owner.equals(userId)) {
            throw new ValidationError('Cannot remove group owner');
        }

        const member = await GroupMember.findOne({
            group: groupId,
            user: userId,
            isActive: true
        });

        if (!member) {
            throw new NotFoundError('Member not found');
        }

        // Check permission
        const removerMember = await GroupMember.findOne({
            group: groupId,
            user: removedBy
        });

        if (!removerMember) {
            throw new ForbiddenError('You are not a member of this group');
        }

        // Check if remover has permission
        const canRemove = this._canRemoveMembers(removerMember.role, member.role);
        if (!canRemove && !userId.equals(removedBy)) {
            throw new ForbiddenError('You do not have permission to remove this member');
        }

        // Remove member (soft delete)
        member.isActive = false;
        await member.save();

        // Decrement member count
        await group.decrementMemberCount();

        logger.info('Member removed from group', {
            groupId,
            userId,
            removedBy
        });

        return { message: 'Member removed successfully' };
    }

    /**
     * Update member role
     */
    async updateMemberRole(groupId, userId, newRole, updatedBy) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Cannot change owner role
        if (group.owner.equals(userId)) {
            throw new ValidationError('Cannot change owner role');
        }

        const member = await GroupMember.findOne({
            group: groupId,
            user: userId,
            isActive: true
        });

        if (!member) {
            throw new NotFoundError('Member not found');
        }

        // Check permission
        const updaterMember = await GroupMember.findOne({
            group: groupId,
            user: updatedBy
        });

        if (!updaterMember || !['owner', 'admin'].includes(updaterMember.role)) {
            throw new ForbiddenError('You do not have permission to change roles');
        }

        // Update role
        await member.updateRole(newRole);

        logger.info('Member role updated', {
            groupId,
            userId,
            newRole,
            updatedBy
        });

        return member;
    }

    /**
     * Get member
     */
    async getMember(groupId, userId) {
        const member = await GroupMember.findOne({
            group: groupId,
            user: userId
        })
            .populate('user', 'name avatar email isOnline')
            .lean();

        if (!member) {
            throw new NotFoundError('Member not found');
        }

        return member;
    }

    /**
     * List members
     */
    async listMembers(groupId, filters = {}, pagination = {}, currentUserId = null) {
        const { page = 1, limit = 50 } = pagination;
        const skip = (page - 1) * limit;

        // Build query
        const query = {
            group: groupId,
            isActive: true
        };

        if (filters.role) {
            query.role = filters.role;
        }

        let aggregatedExcludedIds = [];
        
        // Fetch inactive users
        const inactiveUsers = await User.find({ accountStatus: { $ne: 'active' } }).select('_id');
        aggregatedExcludedIds.push(...inactiveUsers.map(u => u._id));

        if (currentUserId) {
            const currentUser = await User.findById(currentUserId).select('blockedUsers');
            if (currentUser) {
                // Find users who have blocked current user
                const blockingUsers = await User.find({ blockedUsers: currentUserId }).select('_id');
                const blockingIds = blockingUsers.map(u => u._id);
                const myBlockedIds = currentUser.blockedUsers || [];
                
                aggregatedExcludedIds.push(...blockingIds, ...myBlockedIds);
            }
        }

        if (aggregatedExcludedIds.length > 0) {
            query.user = { $nin: aggregatedExcludedIds };
        }

        if (filters.search) {
            // Search by user name
            const userSearchQuery = {
                name: new RegExp(filters.search, 'i')
            };
            if (aggregatedExcludedIds.length > 0) {
                userSearchQuery._id = { $nin: aggregatedExcludedIds };
            }
            const users = await User.find(userSearchQuery).select('_id').lean();
            // $in and $nin can conflict if on the same field in some mongoose queries, 
            // so we just override it with the filtered $in
            query.user = { $in: users.map(u => u._id) };
        }

        // Execute query
        const [members, total] = await Promise.all([
            GroupMember.find(query)
                .populate('user') // We'll let the controller sanitize via toPublicUserDTO
                .sort({ joinedAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            GroupMember.countDocuments(query)
        ]);

        return {
            members,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * Get member count
     */
    async getMemberCount(groupId) {
        return await GroupMember.countDocuments({
            group: groupId,
            isActive: true,
            isBanned: false
        });
    }

    /**
     * Mute member
     */
    async muteMember(groupId, userId, duration, mutedBy) {
        const member = await GroupMember.findOne({
            group: groupId,
            user: userId,
            isActive: true
        });

        if (!member) {
            throw new NotFoundError('Member not found');
        }

        // Check permission
        const muterMember = await GroupMember.findOne({
            group: groupId,
            user: mutedBy
        });

        if (!muterMember || !['owner', 'admin', 'moderator'].includes(muterMember.role)) {
            throw new ForbiddenError('You do not have permission to mute members');
        }

        await member.mute(duration);

        logger.info('Member muted', {
            groupId,
            userId,
            duration,
            mutedBy
        });

        return member;
    }

    /**
     * Unmute member
     */
    async unmuteMember(groupId, userId, unmutedBy) {
        const member = await GroupMember.findOne({
            group: groupId,
            user: userId
        });

        if (!member) {
            throw new NotFoundError('Member not found');
        }

        // Check permission
        const unmuterMember = await GroupMember.findOne({
            group: groupId,
            user: unmutedBy
        });

        if (!unmuterMember || !['owner', 'admin', 'moderator'].includes(unmuterMember.role)) {
            throw new ForbiddenError('You do not have permission to unmute members');
        }

        await member.unmute();

        logger.info('Member unmuted', {
            groupId,
            userId,
            unmutedBy
        });

        return member;
    }

    /**
     * Ban member
     */
    async banMember(groupId, userId, reason, bannedBy) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Cannot ban owner
        if (group.owner.equals(userId)) {
            throw new ValidationError('Cannot ban group owner');
        }

        const member = await GroupMember.findOne({
            group: groupId,
            user: userId
        });

        if (!member) {
            throw new NotFoundError('Member not found');
        }

        // Check permission
        const bannerMember = await GroupMember.findOne({
            group: groupId,
            user: bannedBy
        });

        if (!bannerMember || !['owner', 'admin', 'moderator'].includes(bannerMember.role)) {
            throw new ForbiddenError('You do not have permission to ban members');
        }

        await member.ban(bannedBy, reason);
        await group.decrementMemberCount();

        logger.info('Member banned', {
            groupId,
            userId,
            reason,
            bannedBy
        });

        return member;
    }

    /**
     * Unban member
     */
    async unbanMember(groupId, userId, unbannedBy) {
        const member = await GroupMember.findOne({
            group: groupId,
            user: userId
        });

        if (!member) {
            throw new NotFoundError('Member not found');
        }

        // Check permission
        const unbannerMember = await GroupMember.findOne({
            group: groupId,
            user: unbannedBy
        });

        if (!unbannerMember || !['owner', 'admin'].includes(unbannerMember.role)) {
            throw new ForbiddenError('You do not have permission to unban members');
        }

        await member.unban();

        const group = await Group.findById(groupId);
        await group.incrementMemberCount();

        logger.info('Member unbanned', {
            groupId,
            userId,
            unbannedBy
        });

        return member;
    }

    /**
     * Helper: Check if role can add members
     */
    _canAddMembers(group, role) {
        const setting = group.settings.whoCanAddMembers;
        
        if (setting === 'owner') {
            return role === 'owner';
        }
        if (setting === 'admins') {
            return ['owner', 'admin'].includes(role);
        }
        return true; // 'all'
    }

    /**
     * Helper: Check if remover can remove member
     */
    _canRemoveMembers(removerRole, memberRole) {
        const roleHierarchy = {
            owner: 5,
            admin: 4,
            moderator: 3,
            member: 2,
            guest: 1
        };

        return roleHierarchy[removerRole] > roleHierarchy[memberRole];
    }
}

module.exports = new GroupMemberService();
