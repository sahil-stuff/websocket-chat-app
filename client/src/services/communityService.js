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

export default communityService
