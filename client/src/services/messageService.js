import api from './api'

const messageService = {
  // Get chat messages - backend uses /api/messages/:chatId
  getChatMessages: async (chatId, before = null) => {
    console.log('[messageService] getChatMessages - chatId:', chatId, 'before:', before)
    const url = before ? `/messages/${chatId}?before=${before}` : `/messages/${chatId}`;
    const response = await api.get(url)
    console.log('[messageService] getChatMessages - response:', response)
    console.log('[messageService] getChatMessages - messages count:', response.data?.length || response.messages?.length || 0)
    return response
  },

  // Get single message
  getSingleMessage: async (messageId) => {
    console.log('[messageService] getSingleMessage - messageId:', messageId)
    return api.get(`/messages/single/${messageId}`)
  },

  // Send message - backend uses POST /api/messages with chatId in body
  sendMessage: async (chatId, messageData) => {
    console.log('[messageService] sendMessage - chatId:', chatId)
    console.log('[messageService] sendMessage - messageData:', messageData)
    const response = await api.post('/messages', { chatId, ...messageData })
    console.log('[messageService] sendMessage - response:', response)
    return response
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
    return api.post('/upload/upload-audio', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Upload chat files
  uploadChatFiles: async (files) => {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))
    return api.post('/upload/upload-chat-files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Upload group files
  uploadGroupFiles: async (files) => {
    const formData = new FormData()
    files.forEach(file => formData.append('files', file))
    return api.post('/upload/upload-group-files', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },
}

export default messageService
