import api from './api'

const communityService = {
  // Get discover communities - backend uses /api/communities/discover
  discoverCommunities: async () => {
    return api.get('/communities/discover')
  },

  // Get user's communities - backend uses /api/communities/my/:handle
  getUserCommunities: async (handle) => {
    return api.get(`/communities/my/${handle}`)
  },

  // Get community details - backend uses /api/communities/:communityId/details
  getCommunityDetails: async (communityId) => {
    return api.get(`/communities/${communityId}/details`)
  },

  // Create community - backend uses /api/communities
  createCommunity: async (communityData) => {
    return api.post('/communities', communityData)
  },

  // Join community - backend uses /api/communities/:communityId/join
  joinCommunity: async (communityId) => {
    return api.post(`/communities/${communityId}/join`)
  },

  // Leave community - backend uses /api/communities/:communityId/leave  
  leaveCommunity: async (communityId) => {
    return api.post(`/communities/${communityId}/leave`)
  },
}

export default communityService {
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
