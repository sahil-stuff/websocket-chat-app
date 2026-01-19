import api from './api'

const userService = {
  // Get user profile - backend uses /api/users/:identifier
  getUserProfile: async (handle) => {
    return api.get(`/users/${handle}`)
  },

  // Get public profile (backend uses same endpoint with optionalAuth middleware)
  getPublicProfile: async (handle) => {
    return api.get(`/users/${handle}`)
  },

  // Get social profile (use main profile endpoint)
  getSocialProfile: async (handle) => {
    return api.get(`/users/${handle}`)
  },

  // Update profile - backend uses PATCH /api/users/profile
  updateProfile: async (profileData) => {
    return api.patch('/users/profile', profileData)
  },

  // Update profile picture (use main profile update endpoint)
  updateAvatar: async (avatarUrl) => {
    return api.patch('/users/profile', { avatar: avatarUrl })
  },

  // Update social profile (use main profile update)
  updateSocialProfile: async (data) => {
    return api.patch('/users/profile', data)
  },

  // Friend requests - backend endpoints
  sendFriendRequest: async (toHandle) => {
    return api.post('/friends/request', { toHandle })
  },

  acceptFriendRequest: async (fromHandle) => {
    return api.post('/friends/accept', { fromHandle })
  },

  declineFriendRequest: async (fromHandle) => {
    return api.post('/friends/reject', { fromHandle })
  },

  cancelFriendRequest: async (toHandle) => {
    return api.post('/friends/cancel', { toHandle })
  },

  removeFriend: async (friendHandle) => {
    return api.post('/friends/remove', { friendHandle })
  },

  // Get friends list
  getFriends: async () => {
    return api.get('/friends')
  },

  // Get friend requests
  getFriendRequests: async () => {
    return api.get('/friends/requests')
  },

  // Get friend suggestions
  getFriendSuggestions: async () => {
    return api.get('/friends/suggestions')
  },

  // Block/Unblock
  restrictUser: async (userHandle) => {
    return api.post('/restrict', { userHandle })
  },

  unrestrictUser: async (userHandle) => {
    return api.post('/unrestrict', { userHandle })
  },

  getRestrictedUsers: async () => {
    return api.get('/restricted')
  },

  getBlockingStatus: async (otherHandle) => {
    return api.get(`/blocking-status?otherHandle=${otherHandle}`)
  },

  // Delete account - backend uses DELETE /users/account
  deleteAccount: async (password) => {
    return api.delete('/users/account', { 
      data: { password, confirmation: 'DELETE' } 
    })
  },

  // Get online users
  getOnlineUsers: async () => {
    return api.get('/online-users')
  },
}

export default userService
