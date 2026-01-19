import api from './api'

const chatService = {
  // Get user chats - backend uses /api/chats (no parameter, uses JWT token)
  getUserChats: async () => {
    console.log('chatService.getUserChats - about to call api.get("/chats")')
    const result = await api.get('/chats')
    console.log('chatService.getUserChats - got result:', result)
    return result
  },

  // Get chats with details
  getChatsWithDetails: async (handle) => {
    return api.get(`/chats-with-details/${handle}`)
  },

  // Create individual chat - backend uses /api/chats/individual
  createChat: async (userId) => {
    return api.post('/chats/individual', { userId })
  },

  // Create group
  createGroup: async (groupData) => {
    return api.post('/groups', groupData)
  },

  // Update chat
  updateChat: async (chatId, updates) => {
    return api.patch(`/chats/${chatId}`, updates)
  },

  // Add participants
  addParticipants: async (chatId, userIds) => {
    return api.post(`/chats/${chatId}/participants`, { userIds })
  },

  // Remove participant
  removeParticipant: async (chatId, userId) => {
    return api.delete(`/chats/${chatId}/participants/${userId}`)
  },

  // Mute chat
  muteChat: async (chatId, duration) => {
    return api.post(`/chats/${chatId}/mute`, { duration })
  },

  // Unmute chat
  unmuteChat: async (chatId) => {
    return api.delete(`/chats/${chatId}/mute`)
  },

  // Archive chat
  archiveChat: async (chatId) => {
    return api.post(`/chats/${chatId}/archive`)
  },

  // Mark as read
  markAsRead: async (chatId) => {
    return api.post(`/chats/${chatId}/read`)
  },

  // Delete chat - backend uses DELETE /api/chats/:chatId
  deleteChat: async (chatId) => {
    return api.delete(`/chats/${chatId}`)
  },

  // Clear chat
  clearChat: async (chatId) => {
    return api.post(`/chats/${chatId}/clear`)
  },

  // Get user groups - backend uses /api/groups (uses JWT token)
  getUserGroups: async () => {
    return api.get('/groups')
  },
}

export default chatService
