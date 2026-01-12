import api from './api'

const userService = {
  // Get user profile - backend uses /api/profile/:handle
  getUserProfile: async (handle) => {
    return api.get(`/profile/${handle}`)
  },

  // Get public profile
  getPublicProfile: async (handle) => {
    return api.get(`/profile-public/${handle}`)
  },

  // Get social profile
  getSocialProfile: async (handle) => {
    return api.get(`/profile-social/${handle}`)
  },

  // Update profile - backend uses /api/profile-update
  updateProfile: async (formData) => {
    return api.post('/profile-update', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Update profile picture
  updateAvatar: async (file) => {
    const formData = new FormData()
    formData.append('photo', file)
    return api.post('/profile-picture/update', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Update social profile
  updateSocialProfile: async (data) => {
    return api.post('/profile-social/update', data)
  },

  // Friend requests - backend endpoints
  sendFriendRequest: async (toHandle) => {
    return api.post('/friend-request/send', { toHandle })
  },

  acceptFriendRequest: async (fromHandle) => {
    return api.post('/friend-request/accept', { fromHandle })
  },

  declineFriendRequest: async (fromHandle) => {
    return api.post('/friend-request/decline', { fromHandle })
  },

  cancelFriendRequest: async (toHandle) => {
    return api.post('/friend-request/cancel', { toHandle })
  },

  removeFriend: async (friendHandle) => {
    return api.post('/friend/remove', { friendHandle })
  },

  // Get friends list
  getFriends: async () => {
    return api.get('/friends')
  },

  // Get friend requests
  getFriendRequests: async () => {
    return api.get('/friend-requests')
  },

  // Get friend suggestions
  getFriendSuggestions: async () => {
    return api.get('/friend-suggestions')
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

  // Delete account
  deleteAccount: async (password) => {
    return api.post('/delete-account', { password })
  },

  // Get online users
  getOnlineUsers: async () => {
    return api.get('/online-users')
  }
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
