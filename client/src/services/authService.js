import api from './api'

const authService = {
  // Register
  register: async (userData) => {
    return api.post('/auth/register', userData)
  },

  // Login
  login: async (credentials) => {
    return api.post('/auth/login', credentials)
  },

  // Logout
  logout: async () => {
    return api.post('/auth/logout')
  },

  // Get current user
  getCurrentUser: async () => {
    return api.get('/auth/me')
  },

  // Refresh token
  refreshToken: async (refreshToken) => {
    return api.post('/auth/refresh', { refreshToken })
  },

  // Request password reset
  requestPasswordReset: async (email) => {
    return api.post('/auth/password/reset-request', { email })
  },

  // Reset password
  resetPassword: async (token, newPassword) => {
    return api.post('/auth/password/reset', { token, newPassword })
  },

  // Change password
  changePassword: async (currentPassword, newPassword) => {
    return api.post('/auth/password/change', { currentPassword, newPassword })
  },

  // Verify email
  verifyEmail: async (token) => {
    return api.get(`/auth/verify/${token}`)
  },

  // Resend verification email
  resendVerification: async () => {
    return api.post('/auth/verify/resend')
  },
}

export default authService
