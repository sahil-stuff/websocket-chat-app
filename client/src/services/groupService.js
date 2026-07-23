import api from './api'

const groupService = {
  // ==================== Group Operations ====================
  
  // Get all groups user is member of
  getUserGroups: async (params = {}) => {
    return api.get('/groups', { params })
  },

  // Alias for getUserGroups (for consistency)
  listGroups: async (params = {}) => {
    return api.get('/groups', { params })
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

  // Archive group
  archiveGroup: async (groupId) => {
    return api.post(`/groups/${groupId}/archive`)
  },

  // Unarchive group
  unarchiveGroup: async (groupId) => {
    return api.post(`/groups/${groupId}/unarchive`)
  },

  // Transfer ownership
  transferOwnership: async (groupId, newOwnerId) => {
    return api.post(`/groups/${groupId}/transfer-ownership`, { newOwnerId })
  },

  // Search groups
  searchGroups: async (query) => {
    return api.get('/groups/search', { params: { q: query } })
  },

  // Discover public groups
  discoverGroups: async (params = {}) => {
    return api.get('/groups/discover', { params })
  },

  // ==================== Group Settings ====================
  
  // Get group settings
  getGroupSettings: async (groupId) => {
    return api.get(`/groups/${groupId}/settings`)
  },

  // Update group settings
  updateGroupSettings: async (groupId, settings) => {
    return api.patch(`/groups/${groupId}/settings`, settings)
  },

  // ==================== Member Operations ====================
  
  // Get group members list
  getGroupMembers: async (groupId, params = {}) => {
    return api.get(`/groups/${groupId}/members`, { params })
  },

  // Add member to group
  addMember: async (groupId, userId, role = 'member') => {
    return api.post(`/groups/${groupId}/members`, { userId, role })
  },

  // Remove member from group
  removeMember: async (groupId, userId) => {
    return api.delete(`/groups/${groupId}/members/${userId}`)
  },

  // Update member role
  updateMemberRole: async (groupId, userId, role) => {
    return api.patch(`/groups/${groupId}/members/${userId}/role`, { role })
  },

  // Mute member
  muteMember: async (groupId, userId, duration) => {
    return api.post(`/groups/${groupId}/members/${userId}/mute`, { duration })
  },

  // Unmute member
  unmuteMember: async (groupId, userId) => {
    return api.post(`/groups/${groupId}/members/${userId}/unmute`)
  },

  // Ban member
  banMember: async (groupId, userId, reason) => {
    return api.post(`/groups/${groupId}/members/${userId}/ban`, { reason })
  },

  // Unban member
  unbanMember: async (groupId, userId) => {
    return api.post(`/groups/${groupId}/members/${userId}/unban`)
  },

  // ==================== Message Operations ====================
  
  // Get group messages with cursor pagination
  getGroupMessages: async (groupId, params = {}) => {
    return api.get(`/groups/${groupId}/messages`, { params })
  },

  // Send message to group
  sendGroupMessage: async (groupId, messageData) => {
    return api.post(`/groups/${groupId}/messages`, messageData)
  },

  // Edit message
  editMessage: async (groupId, messageId, content) => {
    return api.patch(`/groups/${groupId}/messages/${messageId}`, { content })
  },

  // Delete message
  deleteMessage: async (groupId, messageId, forEveryone = true) => {
    return api.delete(`/groups/${groupId}/messages/${messageId}?forEveryone=${forEveryone}`)
  },

  // React to message
  reactToMessage: async (groupId, messageId, data) => {
    return api.post(`/groups/${groupId}/messages/${messageId}/react`, data)
  },

  // Remove reaction
  removeReaction: async (groupId, messageId, emoji) => {
    return api.delete(`/groups/${groupId}/messages/${messageId}/react`, { data: { emoji } })
  },

  // Pin message
  pinMessage: async (groupId, messageId) => {
    return api.post(`/groups/${groupId}/messages/${messageId}/pin`)
  },

  // Unpin message
  unpinMessage: async (groupId, messageId) => {
    return api.delete(`/groups/${groupId}/messages/${messageId}/pin`)
  },

  // Get pinned messages
  getPinnedMessages: async (groupId) => {
    return api.get(`/groups/${groupId}/messages/pinned`)
  },

  // Search messages
  searchMessages: async (groupId, params = {}) => {
    return api.get(`/groups/${groupId}/messages/search`, { params })
  },

  // Report message
  reportMessage: async (groupId, messageId, reason) => {
    return api.post(`/groups/${groupId}/messages/${messageId}/report`, { reason })
  },

  // ==================== Invite Operations ====================
  
  // Create invite link
  createInvite: async (groupId, options = {}) => {
    return api.post(`/groups/${groupId}/invites`, options)
  },

  // Get group invites
  getInvites: async (groupId) => {
    return api.get(`/groups/${groupId}/invites`)
  },

  // Revoke invite
  revokeInvite: async (groupId, inviteId) => {
    return api.delete(`/groups/${groupId}/invites/${inviteId}`)
  },

  // Validate invite code
  validateInvite: async (code) => {
    return api.get(`/groups/invites/${code}/validate`)
  },

  // Join via invite code
  joinViaInvite: async (code) => {
    return api.post(`/groups/invites/${code}/join`)
  },
  
  // Join group directly
  joinGroup: async (groupId) => {
    return api.post(`/groups/${groupId}/join`)
  },

  // ==================== Join Request Operations ====================
  
  // Create join request
  createJoinRequest: async (groupId, message) => {
    return api.post(`/groups/${groupId}/join-requests`, { message })
  },

  // Get join requests
  getJoinRequests: async (groupId, params = {}) => {
    return api.get(`/groups/${groupId}/join-requests`, { params })
  },

  // Approve join request
  approveJoinRequest: async (groupId, requestId) => {
    return api.post(`/groups/${groupId}/join-requests/${requestId}/approve`)
  },

  // Reject join request
  rejectJoinRequest: async (groupId, requestId, reason) => {
    return api.post(`/groups/${groupId}/join-requests/${requestId}/reject`, { reason })
  },

  // ==================== Analytics ====================
  
  // Get group analytics
  getGroupAnalytics: async (groupId, timeRange = '30d') => {
    return api.get(`/groups/${groupId}/analytics`, { params: { timeRange } })
  },
}

export default groupService
