const { GroupMember } = require('../models');
const cache = require('../utils/cache');

// Role permissions mapping
const ROLE_PERMISSIONS = {
    owner: [
        'group.view', 'group.edit', 'group.delete',
        'member.add', 'member.remove', 'member.promote',
        'message.send', 'message.delete', 'message.pin',
        'media.upload', 'call.start', 'invite.create',
        'settings.edit'
    ],
    admin: [
        'group.view', 'group.edit',
        'member.add', 'member.remove', 'member.promote',
        'message.send', 'message.delete', 'message.pin',
        'media.upload', 'call.start', 'invite.create',
        'settings.edit'
    ],
    moderator: [
        'group.view',
        'member.add',
        'message.send', 'message.delete', 'message.pin',
        'media.upload', 'call.start'
    ],
    member: [
        'group.view',
        'message.send',
        'media.upload',
        'call.start'
    ],
    guest: [
        'group.view'
    ]
};

class GroupPermissionService {
    /**
     * Check if user has permission
     */
    async checkPermission(groupId, userId, permission) {
        const permissions = await this.getUserPermissions(groupId, userId);
        return permissions.includes(permission);
    }

    /**
     * Get user's permissions in group
     */
    async getUserPermissions(groupId, userId) {
        const cacheKey = `permissions:${groupId}:${userId}`;
        
        // Try cache first
        let permissions = await cache.get(cacheKey);
        if (permissions) return permissions;

        // Get member
        const member = await GroupMember.findOne({
            group: groupId,
            user: userId,
            isActive: true
        }).lean();

        if (!member) return [];

        // Get role permissions
        permissions = this.getRolePermissions(member.role);

        // Merge custom permissions if any
        if (member.customPermissions && member.customPermissions.length > 0) {
            permissions = this._mergePermissions(permissions, member.customPermissions);
        }

        // Cache for 5 minutes
        await cache.set(cacheKey, permissions, 300);

        return permissions;
    }

    /**
     * Get permissions for a role
     */
    getRolePermissions(role) {
        return ROLE_PERMISSIONS[role] || [];
    }

    /**
     * Check if user can perform action
     */
    async canPerformAction(groupId, userId, action) {
        return await this.checkPermission(groupId, userId, action);
    }

    /**
     * Get effective permissions (role + custom)
     */
    async getEffectivePermissions(groupId, userId) {
        return await this.getUserPermissions(groupId, userId);
    }

    /**
     * Invalidate permission cache
     */
    async invalidateCache(groupId, userId) {
        const cacheKey = `permissions:${groupId}:${userId}`;
        await cache.del(cacheKey);
    }

    /**
     * Helper: Merge permissions
     */
    _mergePermissions(rolePermissions, customPermissions) {
        // Custom permissions override role permissions
        const merged = new Set(rolePermissions);
        
        customPermissions.forEach(perm => {
            if (perm.startsWith('-')) {
                // Remove permission
                merged.delete(perm.substring(1));
            } else {
                // Add permission
                merged.add(perm);
            }
        });

        return Array.from(merged);
    }
}

module.exports = new GroupPermissionService();
