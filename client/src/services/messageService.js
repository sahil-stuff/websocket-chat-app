import api from './api'

const messageService = {
  // Get chat messages
  getChatMessages: async (chatId, page = 1, limit = 50) => {
    return api.get(`/messages/${chatId}`, { params: { page, limit } })
  },

  // Send message
  sendMessage: async (messageData) => {
    return api.post('/messages', messageData)
  },

  // Edit message
  editMessage: async (messageId, content) => {
    return api.patch(`/messages/${messageId}`, { content })
  },

  // Delete message
  deleteMessage: async (messageId) => {
    return api.delete(`/messages/${messageId}`)
  },

  // React to message
  reactToMessage: async (messageId, emoji) => {
    return api.post(`/messages/${messageId}/react`, { emoji })
  },

  // Remove reaction
  removeReaction: async (messageId) => {
    return api.delete(`/messages/${messageId}/react`)
  },

  // Mark as read
  markAsRead: async (messageId) => {
    return api.post(`/messages/${messageId}/read`)
  },

  // Pin message
  pinMessage: async (messageId) => {
    return api.post(`/messages/${messageId}/pin`)
  },

  // Unpin message
  unpinMessage: async (messageId) => {
    return api.delete(`/messages/${messageId}/pin`)
  },

  // Star message
  starMessage: async (messageId) => {
    return api.post(`/messages/${messageId}/star`)
  },

  // Get starred messages
  getStarredMessages: async () => {
    return api.get('/messages/starred')
  },

  // Search messages
  searchMessages: async (chatId, query) => {
    return api.get(`/messages/${chatId}/search`, { params: { query } })
  },

  // Get media messages
  getMediaMessages: async (chatId) => {
    return api.get(`/messages/${chatId}/media`)
  },
}

export default messageService
