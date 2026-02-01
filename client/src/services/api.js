import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

// Base URL for static files (avatars, uploads) - without /api suffix
export const BASE_URL = API_URL.replace(/\/api$/, '')

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Voice Channel API
export const voiceChannelAPI = {
  // Get all voice channels
  getAll: () => api.get('/voice-channels'),
  
  // Get channel by ID
  getById: (id) => api.get(`/voice-channels/${id}`),
  
  // Create channel
  create: (data) => api.post('/voice-channels', data),
  
  // Join channel
  join: (id) => api.post(`/voice-channels/${id}/join`),
  
  // Leave channel
  leave: (id) => api.post(`/voice-channels/${id}/leave`),
  
  // Delete channel
  delete: (id) => api.delete(`/voice-channels/${id}`),
  
  // Moderation actions
  muteUser: (channelId, targetUserId, reason) => 
    api.post(`/voice-channels/${channelId}/moderate/mute`, { targetUserId, reason }),
  
  unmuteUser: (channelId, targetUserId) => 
    api.post(`/voice-channels/${channelId}/moderate/unmute`, { targetUserId }),
  
  kickUser: (channelId, targetUserId, reason) => 
    api.post(`/voice-channels/${channelId}/moderate/kick`, { targetUserId, reason }),
  
  banUser: (channelId, targetUserId, reason) => 
    api.post(`/voice-channels/${channelId}/moderate/ban`, { targetUserId, reason }),
  
  unbanUser: (channelId, targetUserId) => 
    api.post(`/voice-channels/${channelId}/moderate/unban`, { targetUserId }),
  
  promoteToModerator: (channelId, targetUserId) => 
    api.post(`/voice-channels/${channelId}/moderate/promote`, { targetUserId }),
  
  demoteToMember: (channelId, targetUserId) => 
    api.post(`/voice-channels/${channelId}/moderate/demote`, { targetUserId }),
  
  getModerationLogs: (channelId, limit = 50) => 
    api.get(`/voice-channels/${channelId}/moderate/logs?limit=${limit}`),
  
  // Bookmarks
  bookmark: (id) => api.post(`/voice-channels/${id}/bookmark`),
  unbookmark: (id) => api.delete(`/voice-channels/${id}/bookmark`),
  getBookmarks: () => api.get('/voice-channels/bookmarks'),
  
  // Invitations
  sendInvitation: (channelId, userId) => 
    api.post(`/voice-channels/${channelId}/invite`, { userId }),
  getInvitations: () => api.get('/voice-channels/invitations'),
  acceptInvitation: (invitationId) => 
    api.post(`/voice-channels/invitations/${invitationId}/accept`),
  declineInvitation: (invitationId) => 
    api.post(`/voice-channels/invitations/${invitationId}/decline`),
}

export default api
