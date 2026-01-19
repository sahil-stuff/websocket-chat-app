import api from './api'
import { storage } from '../utils/platform'

const authService = {
  // Register  
  register: async (userData) => {
    const formData = new FormData()
    Object.keys(userData).forEach(key => {
      if (userData[key] !== null && userData[key] !== undefined) {
        formData.append(key, userData[key])
      }
    })
    return api.post('/auth/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Login - backend expects {email, password}
  login: async (credentials) => {
    return api.post('/auth/login', credentials)
  },

  // Logout - not implemented in backend, just clear local storage
  logout: async () => {
    storage.removeItem('token')
    storage.removeItem('user')
    return Promise.resolve({ success: true })
  },

  // Get current user - use auth/me endpoint
  getCurrentUser: async () => {
    return api.get('/auth/me')
  },

  // Security questions for password reset
  getSecurityQuestions: async (identifier) => {
    return api.post('/auth/get-security-questions', { identifier })
  },

  // Reset password using security questions
  resetPassword: async (identifier, answers, newPassword) => {
    return api.post('/auth/reset-password-security', { identifier, answers, newPassword })
  },

  // Set security questions
  setSecurityQuestions: async (questions) => {
    return api.post('/auth/set-security-questions', { questions })
  },

  // Verify email
  verifyEmail: async (token) => {
    return api.get(`/auth/verify?token=${token}`)
  },

  // Validate email
  validateEmail: async (email) => {
    return api.post('/auth/validate-email', { email })
  },
}

export default authService
