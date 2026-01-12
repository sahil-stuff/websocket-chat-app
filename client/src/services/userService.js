import api from './api'

const userService = {
  // Get user profile
  getUserProfile: async (userId) => {
    return api.get(`/users/${userId}`)
  },

  // Update user profile
  updateProfile: async (updates) => {
    return api.put('/users/profile', updates)
  },

  // Update avatar
  updateAvatar: async (file) => {
    const formData = new FormData()
    formData.append('avatar', file)
    return api.put('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Search users
  searchUsers: async (query) => {
    return api.get('/users/search', { params: { query } })
  },

  // Get user suggestions
  getUserSuggestions: async (limit = 10) => {
    return api.get('/users/suggestions', { params: { limit } })
  },

  // Follow user
  followUser: async (userId) => {
    return api.post(`/users/${userId}/follow`)
  },

  // Unfollow user
  unfollowUser: async (userId) => {
    return api.delete(`/users/${userId}/follow`)
  },

  // Get followers
  getFollowers: async (userId) => {
    return api.get(`/users/${userId}/followers`)
  },

  // Get following
  getFollowing: async (userId) => {
    return api.get(`/users/${userId}/following`)
  },

  // Block user
  blockUser: async (userId) => {
    return api.post(`/users/${userId}/block`)
  },

  // Unblock user
  unblockUser: async (userId) => {
    return api.delete(`/users/${userId}/block`)
  },

  // Get blocked users
  getBlockedUsers: async () => {
    return api.get('/users/blocked')
  },

  // Update privacy settings
  updatePrivacySettings: async (settings) => {
    return api.put('/users/privacy', settings)
  },

  // Update notification settings
  updateNotificationSettings: async (settings) => {
    return api.put('/users/notifications', settings)
  },

  // Get online status
  getOnlineStatus: async (userId) => {
    return api.get(`/users/${userId}/status`)
  },

  // Update status
  updateStatus: async (status) => {
    return api.put('/users/status', status)
  },
}

export default userService
