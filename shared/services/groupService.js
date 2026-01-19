import api from './api'

const groupService = {
  // Get all groups user is member of
  getUserGroups: async () => {
    return api.get('/groups')
  },

  // Get group details by ID
  getGroupById: async (groupId) => {
    return api.get(`/groups/${groupId}`)
  },

  // Create new group
  createGroup: async (groupData) => {
    return api.post('/groups', groupData)
  },

  // Update group info
  updateGroup: async (groupId, updates) => {
    return api.patch(`/groups/${groupId}`, updates)
  },

  // Delete group
  deleteGroup: async (groupId) => {
    return api.delete(`/groups/${groupId}`)
  },

  // Join public group
  joinGroup: async (groupId) => {
    return api.post(`/groups/${groupId}/join`)
  },

  // Leave group
  leaveGroup: async (groupId) => {
    return api.post(`/groups/${groupId}/leave`)
  },

  // Invite user to group
  inviteToGroup: async (groupId, userId) => {
    return api.post(`/groups/${groupId}/invite`, { userId })
  },

  // Remove member from group
  removeFromGroup: async (groupId, userId) => {
    return api.delete(`/groups/${groupId}/members/${userId}`)
  },

  // Get group members list
  getGroupMembers: async (groupId) => {
    return api.get(`/groups/${groupId}/members`)
  },

  // Update member role (admin, moderator, member)
  updateMemberRole: async (groupId, userId, role) => {
    return api.patch(`/groups/${groupId}/members/${userId}/role`, { role })
  },

  // Get group chat messages with pagination
  getGroupMessages: async (groupId, page = 1, limit = 50) => {
    return api.get(`/groups/${groupId}/messages`, {
      params: { page, limit }
    })
  },

  // Send message to group
  sendGroupMessage: async (groupId, message) => {
    return api.post(`/groups/${groupId}/messages`, { message })
  },

  // Search public groups
  searchGroups: async (query) => {
    return api.get('/groups/search', {
      params: { q: query }
    })
  },

  // Get suggested groups
  getGroupSuggestions: async () => {
    return api.get('/groups/suggestions')
  },

  // Mute group notifications
  muteGroup: async (groupId, duration) => {
    return api.post(`/groups/${groupId}/mute`, { duration })
  },

  // Unmute group notifications
  unmuteGroup: async (groupId) => {
    return api.delete(`/groups/${groupId}/mute`)
  },

  // Archive group
  archiveGroup: async (groupId) => {
    return api.post(`/groups/${groupId}/archive`)
  },

  // Unarchive group
  unarchiveGroup: async (groupId) => {
    return api.delete(`/groups/${groupId}/archive`)
  },

  // Upload group icon/avatar
  uploadGroupIcon: async (groupId, file) => {
    const formData = new FormData()
    formData.append('icon', file)
    
    return api.post(`/groups/${groupId}/icon`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  },

  // Mark group messages as read
  markAsRead: async (groupId) => {
    return api.post(`/groups/${groupId}/read`)
  },

  // Pin group
  pinGroup: async (groupId) => {
    return api.post(`/groups/${groupId}/pin`)
  },

  // Unpin group
  unpinGroup: async (groupId) => {
    return api.delete(`/groups/${groupId}/pin`)
  },

  // Get group settings
  getGroupSettings: async (groupId) => {
    return api.get(`/groups/${groupId}/settings`)
  },

  // Update group settings
  updateGroupSettings: async (groupId, settings) => {
    return api.patch(`/groups/${groupId}/settings`, settings)
  },

  // Block user from group (admin only)
  blockUserFromGroup: async (groupId, userId) => {
    return api.post(`/groups/${groupId}/block`, { userId })
  },

  // Unblock user from group (admin only)
  unblockUserFromGroup: async (groupId, userId) => {
    return api.delete(`/groups/${groupId}/block/${userId}`)
  },

  // Report group
  reportGroup: async (groupId, reason) => {
    return api.post(`/groups/${groupId}/report`, { reason })
  },
}

export default groupService
