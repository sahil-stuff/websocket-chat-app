import axios from 'axios'

// API URLs from environment
const LOCAL_API_URL = 'http://localhost:4000/api'
const PRODUCTION_API_URL = 'https://websocket-chat-app-x7xr.onrender.com/api'

// Determine which API URL to use
let API_URL = import.meta.env.VITE_API_URL || LOCAL_API_URL

// Auto-detect: Try localhost first, fallback to production
let isLocalAvailable = false

// Check if localhost is available
const checkLocalhost = async () => {
  try {
    const response = await fetch('http://localhost:4000/health', {
      method: 'GET',
      signal: AbortSignal.timeout(2000) // 2 second timeout
    })
    return response.ok
  } catch (error) {
    return false
  }
}

// Initialize API URL on app load
const initializeApiUrl = async () => {
  // If explicitly set in .env, use that
  if (import.meta.env.VITE_API_URL) {
    API_URL = import.meta.env.VITE_API_URL
    console.log('[API] Using .env configured URL:', API_URL)
    return
  }

  // Otherwise, auto-detect
  console.log('[API] Auto-detecting backend...')
  isLocalAvailable = await checkLocalhost()
  
  if (isLocalAvailable) {
    API_URL = LOCAL_API_URL
    console.log('[API] ✅ Localhost detected, using:', API_URL)
  } else {
    API_URL = PRODUCTION_API_URL
    console.log('[API] ⚠️ Localhost not available, using production:', API_URL)
  }
}

// Initialize immediately (non-blocking)
initializeApiUrl().catch(err => {
  console.error('[API] Failed to initialize:', err)
  // Fallback to production if initialization fails
  API_URL = PRODUCTION_API_URL
})

// Base URL for static files (avatars, uploads) - without /api suffix
export const BASE_URL = API_URL.replace(/\/api$/, '')

// Export current API URL for debugging
export const getCurrentApiUrl = () => API_URL

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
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

// Response interceptor to handle errors and retry with fallback
api.interceptors.response.use(
  (response) => response.data,
  async (error) => {
    const originalRequest = error.config

    // If request failed and we're using localhost, try production
    if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
      if (API_URL === LOCAL_API_URL && !originalRequest._retry) {
        console.log('[API] Localhost failed, switching to production')
        API_URL = PRODUCTION_API_URL
        api.defaults.baseURL = PRODUCTION_API_URL
        originalRequest._retry = true
        originalRequest.baseURL = PRODUCTION_API_URL
        return api(originalRequest)
      }
    }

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
}

export default api
