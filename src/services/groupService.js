const { Group, GroupMember, GroupMessage, User } = require('../models');
const { NotFoundError, ForbiddenError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Generate unique 8-character alphanumeric code for groups
 */
function generateUniqueCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

class GroupService {
    /**
     * Create a new group
     */
    async createGroup(creatorId, data) {
        try {
            const creator = await User.findById(creatorId);
            if (!creator) {
                throw new NotFoundError('User not found');
            }

            // Generate unique code
            let uniqueCode;
            let isUnique = false;
            while (!isUnique) {
                uniqueCode = generateUniqueCode();
                const existing = await Group.findOne({ uniqueCode });
                if (!existing) isUnique = true;
            }

            // Create group
            const group = await Group.create({
                name: data.name,
                description: data.description,
                avatar: data.avatar,
                uniqueCode,
                type: data.type || 'private',
                owner: creatorId,
                createdBy: creatorId,
                tenant: creator.tenant,
                maxMembers: data.maxMembers || 500,
                settings: data.settings || {}
            });

            // Add creator as owner member
            await GroupMember.create({
                group: group._id,
                user: creatorId,
                tenant: creator.tenant,
                role: 'owner',
                addedBy: creatorId
            });

            // Emit WebSocket event for real-time updates
            if (global.io) {
                global.io.emit('group:created', { group });
            }

            logger.info('Group created', {
                groupId: group._id,
                name: group.name,
                createdBy: creatorId,
                uniqueCode
            });

            return group;
        } catch (error) {
            logger.error('Error creating group', { error: error.message, creatorId, data });
            throw error;
        }
    }

    /**
     * Get group by ID
     */
    async getGroup(groupId, userId) {
        const group = await Group.findById(groupId)
            .populate('owner', 'name avatar email')
            .lean();

        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check if user is member
        const isMember = await GroupMember.isMember(groupId, userId);
        if (!isMember && group.type === 'private') {
            throw new ForbiddenError('You are not a member of this group');
        }

        return group;
    }

    /**
     * Update group
     */
    async updateGroup(groupId, userId, updates) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check permission
        const member = await GroupMember.findOne({ group: groupId, user: userId });
        if (!member || !['owner', 'admin'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to update this group');
        }

        // Update allowed fields
        const allowedUpdates = ['name', 'description', 'avatar', 'maxMembers'];
        allowedUpdates.forEach(field => {
            if (updates[field] !== undefined) {
                group[field] = updates[field];
            }
        });

        await group.save();

        logger.info('Group updated', {
            groupId: group._id,
            updatedBy: userId,
            updates
        });

        return group;
    }

    /**
     * Delete group
     */
    async deleteGroup(groupId, userId) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Only owner can delete
        if (!group.owner.equals(userId)) {
            throw new ForbiddenError('Only the group owner can delete the group');
        }

        // Soft delete: mark as inactive
        group.isActive = false;
        await group.save();

        // Remove all members
        await GroupMember.updateMany(
            { group: groupId },
            { isActive: false }
        );

        logger.info('Group deleted', {
            groupId: group._id,
            deletedBy: userId
        });

        return { message: 'Group deleted successfully' };
    }

    /**
     * List groups for user
     */
    async listGroups(userId, filters = {}, pagination = {}) {
        const { page = 1, limit = 20 } = pagination;
        const skip = (page - 1) * limit;

        // Get groups where user is a member
        const memberGroups = await GroupMember.find({
            user: userId,
            isActive: true,
            isBanned: false
        }).select('group').lean();

        const groupIds = memberGroups.map(m => m.group);

        // Build query
        const query = {
            _id: { $in: groupIds },
            isActive: true
        };

        if (filters.type) {
            query.type = filters.type;
        }

        if (filters.isArchived !== undefined) {
            query.isArchived = filters.isArchived;
        }

        if (filters.search) {
            query.$text = { $search: filters.search };
        }

        // Execute query
        const [groups, total] = await Promise.all([
            Group.find(query)
                .select('name description avatar type memberCount lastActivity')
                .sort({ lastActivity: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            Group.countDocuments(query)
        ]);

        return {
            groups,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * Archive group
     */
    async archiveGroup(groupId, userId) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check permission
        const member = await GroupMember.findOne({ group: groupId, user: userId });
        if (!member || !['owner', 'admin'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to archive this group');
        }

        await group.archive();

        logger.info('Group archived', {
            groupId: group._id,
            archivedBy: userId
        });

        return group;
    }

    /**
     * Unarchive group
     */
    async unarchiveGroup(groupId, userId) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check permission
        const member = await GroupMember.findOne({ group: groupId, user: userId });
        if (!member || !['owner', 'admin'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to unarchive this group');
        }

        await group.unarchive();

        logger.info('Group unarchived', {
            groupId: group._id,
            unarchivedBy: userId
        });

        return group;
    }

    /**
     * Transfer ownership
     */
    async transferOwnership(groupId, currentOwnerId, newOwnerId) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Verify current owner
        if (!group.owner.equals(currentOwnerId)) {
            throw new ForbiddenError('Only the current owner can transfer ownership');
        }

        // Verify new owner is a member
        const newOwnerMember = await GroupMember.findOne({
            group: groupId,
            user: newOwnerId,
            isActive: true
        });

        if (!newOwnerMember) {
            throw new ValidationError('New owner must be a member of the group');
        }

        // Update group owner
        group.owner = newOwnerId;
        await group.save();

        // Update roles
        await GroupMember.updateOne(
            { group: groupId, user: currentOwnerId },
            { role: 'admin' }
        );

        await GroupMember.updateOne(
            { group: groupId, user: newOwnerId },
            { role: 'owner' }
        );

        logger.info('Group ownership transferred', {
            groupId: group._id,
            from: currentOwnerId,
            to: newOwnerId
        });

        return group;
    }

    /**
     * Get group settings
     */
    async getGroupSettings(groupId, userId) {
        const group = await Group.findById(groupId).select('settings').lean();
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Verify membership
        const isMember = await GroupMember.isMember(groupId, userId);
        if (!isMember) {
            throw new ForbiddenError('You are not a member of this group');
        }

        return group.settings;
    }

    /**
     * Update group settings
     */
    async updateGroupSettings(groupId, userId, settings) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Check permission
        const member = await GroupMember.findOne({ group: groupId, user: userId });
        if (!member || !['owner', 'admin'].includes(member.role)) {
            throw new ForbiddenError('You do not have permission to update settings');
        }

        // Update settings
        group.settings = { ...group.settings, ...settings };
        await group.save();

        logger.info('Group settings updated', {
            groupId: group._id,
            updatedBy: userId
        });

        return group.settings;
    }

    /**
     * Search groups
     */
    async searchGroups(userId, query) {
        // Get user's groups
        const memberGroups = await GroupMember.find({
            user: userId,
            isActive: true
        }).select('group').lean();

        const groupIds = memberGroups.map(m => m.group);

        // Search
        const groups = await Group.find({
            _id: { $in: groupIds },
            isActive: true,
            $text: { $search: query }
        })
            .select('name description avatar type memberCount')
            .limit(20)
            .lean();

        return groups;
    }

    /**
     * Discover public groups
     */
    async discoverGroups(filters = {}, pagination = {}, userId = null) {
        const { page = 1, limit = 20 } = pagination;
        const skip = (page - 1) * limit;

        // Build query for public, discoverable groups
        const query = {
            type: 'public',
            isDiscoverable: true,
            isActive: true,
            isArchived: false
        };

        // Apply filters
        if (filters.category) {
            query.category = filters.category;
        }

        if (filters.tags && filters.tags.length > 0) {
            query.tags = { $in: filters.tags };
        }

        if (filters.search) {
            query.$text = { $search: filters.search };
        }

        // Build sort
        let sort = {};
        switch (filters.sortBy) {
            case 'members':
                sort = { memberCount: -1 };
                break;
            case 'activity':
                sort = { lastActivity: -1 };
                break;
            case 'created':
                sort = { createdAt: -1 };
                break;
            default:
                sort = { lastActivity: -1 };
        }

        const User = require('../models/User');
        
        let excludedOwnerIds = [];
        let mutedOwnerIds = [];

        if (userId) {
            const currentUser = await User.findById(userId).select('blockedUsers mutedUsers');
            if (currentUser) {
                // Find users who have blocked current user OR are not active
                const blockingOrInactiveUsers = await User.find({
                    $or: [
                        { accountStatus: { $ne: 'active' } },
                        { blockedUsers: userId }
                    ]
                }).select('_id');

                const blockingOrInactiveIds = blockingOrInactiveUsers.map(u => u._id);
                const myBlockedIds = currentUser.blockedUsers || [];
                
                // Combine and deduplicate
                const allExcluded = [...blockingOrInactiveIds, ...myBlockedIds];
                // Convert to strings for Set deduplication, then back to ObjectIds if needed, 
                // but mongoose $nin handles arrays of ObjectIds/strings well.
                excludedOwnerIds = allExcluded;
                mutedOwnerIds = currentUser.mutedUsers || [];
            }
        } else {
            const inactiveUsers = await User.find({ accountStatus: { $ne: 'active' } }).select('_id');
            excludedOwnerIds = inactiveUsers.map(u => u._id);
        }

        if (excludedOwnerIds.length > 0) {
            query.owner = { $nin: excludedOwnerIds };
        }

        // Exclude groups the user is already a member of
        if (userId) {
            const GroupMember = require('../models/GroupMember');
            const userMemberships = await GroupMember.find({ user: userId, isActive: true }).select('group');
            const joinedGroupIds = userMemberships.map(m => m.group);
            if (joinedGroupIds.length > 0) {
                query._id = { $nin: joinedGroupIds };
            }
        }

        // Execute query via aggregation for proper mute deprioritization before limit
        const pipeline = [];

        if (filters.search) {
            pipeline.push({ $match: { $text: { $search: filters.search } } });
        }

        pipeline.push({ $match: query });

        // Add isMutedOwner field for sorting
        pipeline.push({
            $addFields: {
                isMutedOwner: { $in: ['$owner', mutedOwnerIds] }
            }
        });

        // Ensure deterministic sort
        const finalSort = {
            isMutedOwner: 1, // false (0) first, true (1) last
            ...sort,
            _id: -1 // deterministic tie-break
        };

        pipeline.push({ $sort: finalSort });
        pipeline.push({ $skip: skip });
        pipeline.push({ $limit: limit });

        // Lookup owner manually since we're in aggregate
        pipeline.push({
            $lookup: {
                from: 'users',
                localField: 'owner',
                foreignField: '_id',
                as: 'owner'
            }
        });
        pipeline.push({ $unwind: { path: '$owner', preserveNullAndEmptyArrays: true } });

        // Project necessary fields (to match .select('name description avatar type memberCount owner tags category joinMethod lastActivity'))
        pipeline.push({
            $project: {
                name: 1,
                description: 1,
                avatar: 1,
                type: 1,
                memberCount: 1,
                owner: {
                    _id: 1,
                    name: 1,
                    avatar: 1,
                    handle: 1
                },
                tags: 1,
                category: 1,
                joinMethod: 1,
                lastActivity: 1
            }
        });

        const [groups, total] = await Promise.all([
            Group.aggregate(pipeline),
            Group.countDocuments(query)
        ]);

        return {
            groups,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };
    }

    /**
     * End group for all members (owner only)
     */
    async endGroupForAll(groupId, userId) {
        const group = await Group.findById(groupId);
        if (!group) {
            throw new NotFoundError('Group not found');
        }

        // Only owner can end group
        if (!group.owner.equals(userId)) {
            throw new ForbiddenError('Only the group owner can end the group for all');
        }

        // Get all member IDs before clearing
        const members = await GroupMember.find({ 
            group: groupId, 
            isActive: true 
        }).select('user').lean();
        const memberIds = members.map(m => m.user.toString());

        // Mark group as ended
        group.isActive = false;
        group.isArchived = true;
        group.archivedAt = new Date();
        await group.save();

        // Deactivate all members
        await GroupMember.updateMany(
            { group: groupId },
            { isActive: false }
        );

        logger.info('Group ended for all', { 
            groupId, 
            userId, 
            memberCount: memberIds.length 
        });

        return {
            group,
            memberIds // Return for WebSocket notification
        };
    }
}

module.exports = new GroupService();
