import api from './api'

const messageService = {
  // Get chat messages - backend uses /api/messages/:chatId
  getChatMessages: async (chatId) => {
    return api.get(`/messages/${chatId}`)
  },

  // Get single message
  getSingleMessage: async (messageId) => {
    return api.get(`/messages/single/${messageId}`)
  },

  // Send message - backend uses POST /api/messages with chatId in body
  sendMessage: async (chatId, messageData) => {
    return api.post('/messages', { chatId, ...messageData })
  },

  // Delete message - backend uses DELETE /api/messages/:messageId
  deleteMessage: async (messageId) => {
    return api.delete(`/messages/${messageId}`)
  },

  // Delete for me
  deleteMessageForMe: async (messageId) => {
    return api.post(`/messages/${messageId}/delete-for-me`)
  },

  // Delete for all
  deleteMessageForAll: async (messageId) => {
    return api.post(`/messages/${messageId}/delete-for-all`)
  },

  // React to message - backend uses /api/messages/:messageId/react
  reactToMessage: async (messageId, emoji) => {
    return api.post(`/messages/${messageId}/react`, { emoji })
  },

  // Mark delivered
  markDelivered: async (chatId, messageIds) => {
    return api.post(`/messages/${chatId}/mark-delivered`, { messageIds })
  },

  // Upload audio
  uploadAudio: async (audioFile) => {
    const formData = new FormData()
    formData.append('audio', audioFile)
    return api.post('/upload-audio', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Upload chat files
  uploadChatFiles: async (files) => {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))
    return api.post('/upload-chat-files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Upload group files
  uploadGroupFiles: async (files) => {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))
    return api.post('/upload-group-files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
}

export default messageService
