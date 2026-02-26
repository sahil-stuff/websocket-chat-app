/**
 * Group Permissions Utility
 * Centralized permission checks for group operations
 * 
 * Role Hierarchy:
 * Owner > Admin > Moderator > Member > Guest
 */

export const GroupPermissions = {
  /**
   * Check if user can manage members (add, remove, change roles)
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canManageMembers: (userRole) => {
    return ['owner', 'admin'].includes(userRole)
  },

  /**
   * Check if user can change group settings
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canChangeSettings: (userRole) => {
    return ['owner', 'admin'].includes(userRole)
  },

  /**
   * Check if user can delete messages
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canDeleteMessages: (userRole) => {
    return ['owner', 'admin', 'moderator'].includes(userRole)
  },

  /**
   * Check if user can pin/unpin messages
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canPinMessages: (userRole) => {
    return ['owner', 'admin', 'moderator'].includes(userRole)
  },

  /**
   * Check if user can mute members
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canMuteMembers: (userRole) => {
    return ['owner', 'admin', 'moderator'].includes(userRole)
  },

  /**
   * Check if user can remove a specific member
   * @param {string} userRole - Current user's role
   * @param {string} targetRole - Target member's role
   * @returns {boolean}
   */
  canRemoveMember: (userRole, targetRole) => {
    if (userRole === 'owner') return targetRole !== 'owner'
    if (userRole === 'admin') return !['owner', 'admin'].includes(targetRole)
    if (userRole === 'moderator') return targetRole === 'member'
    return false
  },

  /**
   * Check if user can change a member's role
   * @param {string} userRole - Current user's role
   * @param {string} targetRole - Target member's current role
   * @param {string} newRole - New role to assign
   * @returns {boolean}
   */
  canChangeRole: (userRole, targetRole, newRole = null) => {
    if (userRole === 'owner') return true
    if (userRole === 'admin') {
      // Admin can't change owner or other admins
      if (['owner', 'admin'].includes(targetRole)) return false
      // Admin can't promote to admin
      if (newRole === 'admin') return false
      return true
    }
    return false
  },

  /**
   * Check if user can delete the group
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canDeleteGroup: (userRole) => {
    return userRole === 'owner'
  },

  /**
   * Check if user can transfer ownership
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canTransferOwnership: (userRole) => {
    return userRole === 'owner'
  },

  /**
   * Check if user can create invite links
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canCreateInvites: (userRole) => {
    return ['owner', 'admin'].includes(userRole)
  },

  /**
   * Check if user can ban members
   * @param {string} userRole - Current user's role
   * @param {string} targetRole - Target member's role
   * @returns {boolean}
   */
  canBanMember: (userRole, targetRole) => {
    if (userRole === 'owner') return targetRole !== 'owner'
    if (userRole === 'admin') return !['owner', 'admin'].includes(targetRole)
    return false
  },

  /**
   * Check if user can start voice/video calls
   * @param {string} userRole - Current user's role
   * @returns {boolean}
   */
  canStartCalls: (userRole) => {
    return ['owner', 'admin', 'moderator', 'member'].includes(userRole)
  },

  /**
   * Check if user can send messages
   * @param {string} userRole - Current user's role
   * @param {object} groupSettings - Group permission settings
   * @returns {boolean}
   */
  canSendMessages: (userRole, groupSettings = {}) => {
    const { sendMessages = 'all' } = groupSettings
    
    if (sendMessages === 'all') return true
    if (sendMessages === 'moderators') {
      return ['owner', 'admin', 'moderator'].includes(userRole)
    }
    if (sendMessages === 'admins') {
      return ['owner', 'admin'].includes(userRole)
    }
    return false
  },

  /**
   * Check if user can add members
   * @param {string} userRole - Current user's role
   * @param {object} groupSettings - Group permission settings
   * @returns {boolean}
   */
  canAddMembers: (userRole, groupSettings = {}) => {
    const { addMembers = 'moderators' } = groupSettings
    
    if (addMembers === 'all') return true
    if (addMembers === 'moderators') {
      return ['owner', 'admin', 'moderator'].includes(userRole)
    }
    if (addMembers === 'admins') {
      return ['owner', 'admin'].includes(userRole)
    }
    return false
  },

  /**
   * Get role badge color
   * @param {string} role - User's role
   * @returns {string} Tailwind CSS classes
   */
  getRoleBadgeColor: (role) => {
    switch (role) {
      case 'owner':
        return 'bg-yellow-500 text-white'
      case 'admin':
        return 'bg-red-500 text-white'
      case 'moderator':
        return 'bg-blue-500 text-white'
      case 'member':
        return 'bg-green-500 text-white'
      case 'guest':
        return 'bg-gray-500 text-white'
      default:
        return 'bg-slate-500 text-white'
    }
  },

  /**
   * Get role display name
   * @param {string} role - User's role
   * @returns {string}
   */
  getRoleDisplayName: (role) => {
    return role.charAt(0).toUpperCase() + role.slice(1)
  },

  /**
   * Get available roles for dropdown based on current user role
   * @param {string} userRole - Current user's role
   * @returns {Array<{value: string, label: string}>}
   */
  getAvailableRoles: (userRole) => {
    const allRoles = [
      { value: 'owner', label: 'Owner' },
      { value: 'admin', label: 'Admin' },
      { value: 'moderator', label: 'Moderator' },
      { value: 'member', label: 'Member' },
      { value: 'guest', label: 'Guest' }
    ]

    if (userRole === 'owner') {
      return allRoles
    }
    if (userRole === 'admin') {
      // Admin can't assign owner or admin roles
      return allRoles.filter(r => !['owner', 'admin'].includes(r.value))
    }
    return []
  }
}

export default GroupPermissions

