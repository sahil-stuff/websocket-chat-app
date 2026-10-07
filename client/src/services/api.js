import axios from 'axios'

// API URLs from environment
// In development with Vite proxy, use relative URLs so proxy can forward
// In production OR when VITE_API_URL is set to external URL, use absolute URL
const isDevelopment = import.meta.env.DEV
const envApiUrl = import.meta.env.VITE_API_URL

// CRITICAL: Use absolute URL if VITE_API_URL is set to external URL (not localhost)
// This allows using ngrok frontend with Render backend
const getBaseURL = () => {
  // If VITE_API_URL is explicitly set, always use it directly
  // (bypasses Vite proxy which drops POST bodies from browser requests)
  if (envApiUrl) {
    console.log('[API] Using backend URL from env:', envApiUrl)
    return envApiUrl
  }
  
  // In development without explicit VITE_API_URL, fall back to relative proxy
  if (isDevelopment) {
    console.log('[API] Development mode: using relative URLs for Vite proxy')
    return '/api'
  }
  
  // In production, fallback to production URL
  return 'https://websocket-chat-app-x7xr.onrender.com/api'
}

const API_URL = getBaseURL()

// Base URL for static files (avatars, uploads) - without /api suffix
export const BASE_URL = API_URL.replace(/\/api$/, '')

// Export current API URL for debugging
export const getCurrentApiUrl = () => API_URL

// Create axios instance with correct baseURL
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
})

console.log('[API] Axios instance created with baseURL:', API_URL)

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
  async (error) => {
    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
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
  
  // Activity Logs
  getActivityLogs: (channelId, limit = 50) => 
    api.get(`/voice-channels/${channelId}/admin/audit-logs?limit=${limit}`),
  
  // Channel Settings
  updateSettings: (channelId, settings) => 
    api.put(`/voice-channels/${channelId}/admin/settings`, settings),
  
  // Recording
  startRecording: (channelId) => 
    api.post(`/voice-channels/${channelId}/recording/start`),
  pauseRecording: (channelId) => 
    api.post(`/voice-channels/${channelId}/recording/pause`),
  resumeRecording: (channelId) => 
    api.post(`/voice-channels/${channelId}/recording/resume`),
  stopRecording: (channelId) => 
    api.post(`/voice-channels/${channelId}/recording/stop`),
  getRecordingStatus: (channelId) => 
    api.get(`/voice-channels/${channelId}/recording/status`),
}

// User API - Follow/Unfollow and Relationship
export const userAPI = {
  // Get relationship status with another user
  getRelationshipStatus: (userId) => api.get(`/users/${userId}/relationship`),
  
  // Follow a user
  follow: (userId) => api.post(`/users/${userId}/follow`),
  
  // Unfollow a user
  unfollow: (userId) => api.delete(`/users/${userId}/follow`),
  
  // Get user followers
  getFollowers: (userId, params = {}) => api.get(`/users/${userId}/followers`, { params }),
  
  // Get user following
  getFollowing: (userId, params = {}) => api.get(`/users/${userId}/following`, { params }),
  
  // Search users
  searchUsers: (query, config = {}) => api.get(`/users/search`, { params: { q: query }, ...config }),
}

export default api
