import api from './api'

const communityService = {
  // Get all communities
  getCommunities: async () => {
    return api.get('/communities')
  },

  // Get user's communities
  getUserCommunities: async () => {
    return api.get('/communities/my')
  },

  // Get community by ID
  getCommunityById: async (communityId) => {
    return api.get(`/communities/${communityId}`)
  },

  // Create community
  createCommunity: async (communityData) => {
    return api.post('/communities', communityData)
  },

  // Update community
  updateCommunity: async (communityId, updates) => {
    return api.put(`/communities/${communityId}`, updates)
  },

  // Delete community
  deleteCommunity: async (communityId) => {
    return api.delete(`/communities/${communityId}`)
  },

  // Join community
  joinCommunity: async (communityId) => {
    return api.post(`/communities/${communityId}/join`)
  },

  // Leave community
  leaveCommunity: async (communityId) => {
    return api.post(`/communities/${communityId}/leave`)
  },

  // Get community members
  getCommunityMembers: async (communityId) => {
    return api.get(`/communities/${communityId}/members`)
  },

  // Get community channels
  getCommunityChannels: async (communityId) => {
    return api.get(`/communities/${communityId}/channels`)
  },

  // Get channel by ID
  getChannelById: async (communityId, channelId) => {
    return api.get(`/communities/${communityId}/channels/${channelId}`)
  },

  // Create channel
  createChannel: async (communityId, channelData) => {
    return api.post(`/communities/${communityId}/channels`, channelData)
  },

  // Update channel
  updateChannel: async (communityId, channelId, updates) => {
    return api.put(`/communities/${communityId}/channels/${channelId}`, updates)
  },

  // Delete channel
  deleteChannel: async (communityId, channelId) => {
    return api.delete(`/communities/${communityId}/channels/${channelId}`)
  },

  // Get channel messages
  getChannelMessages: async (communityId, channelId, params) => {
    return api.get(`/communities/${communityId}/channels/${channelId}/messages`, { params })
  },

  // Send channel message
  sendChannelMessage: async (communityId, channelId, message) => {
    return api.post(`/communities/${communityId}/channels/${channelId}/messages`, message)
  },

  // Add member to community
  addMember: async (communityId, userId, role = 'member') => {
    return api.post(`/communities/${communityId}/members`, { userId, role })
  },

  // Remove member from community
  removeMember: async (communityId, userId) => {
    return api.delete(`/communities/${communityId}/members/${userId}`)
  },

  // Update member role
  updateMemberRole: async (communityId, userId, role) => {
    return api.put(`/communities/${communityId}/members/${userId}/role`, { role })
  },

  // Search communities
  searchCommunities: async (query) => {
    return api.get('/communities/search', { params: { query } })
  },
}

export default communityService
