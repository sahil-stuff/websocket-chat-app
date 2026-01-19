import api from './api'

const userService = {
  // Get user profile - backend uses /api/users/:handle
  getUserProfile: async (handle) => {
    return api.get(`/users/${handle}`)
  },

  // Get public profile
  getPublicProfile: async (handle) => {
    return api.get(`/users/${handle}/public`)
  },

  // Get social profile
  getSocialProfile: async (handle) => {
    return api.get(`/users/${handle}/social`)
  },

  // Update profile - backend uses /api/users/profile
  updateProfile: async (formData) => {
    return api.patch('/users/profile', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Update profile picture
  updateAvatar: async (file) => {
    const formData = new FormData()
    formData.append('photo', file)
    return api.post('/users/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Update social profile
  updateSocialProfile: async (data) => {
    return api.patch('/users/social', data)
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
    return api.get('/friends/requests')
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
    return api.delete('/users/account', { data: { password } })
  },

  // Get online users
  getOnlineUsers: async () => {
    return api.get('/online-users')
  },
}

export default userService
