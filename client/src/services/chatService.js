import api from './api'

const chatService = {
  // Get user chats
  getUserChats: async () => {
    return api.get('/chats')
  },

  // Create individual chat
  createIndividualChat: async (userId) => {
    return api.post('/chats/individual', { userId })
  },

  // Create group chat
  createGroupChat: async (name, participants) => {
    return api.post('/chats/group', { name, participants })
  },

  // Get chat by ID
  getChatById: async (chatId) => {
    return api.get(`/chats/${chatId}`)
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

  // Delete chat
  deleteChat: async (chatId) => {
    return api.delete(`/chats/${chatId}`)
  },

  // Search chats
  searchChats: async (query) => {
    return api.get('/chats/search', { params: { query } })
  },

  // Get unread count
  getUnreadCount: async () => {
    return api.get('/chats/unread/count')
  },
}

export default chatService
