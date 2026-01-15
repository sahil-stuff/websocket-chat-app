import api from './api'

const authService = {
  // Register  
  register: async (userData) => {
    const formData = new FormData()
    Object.keys(userData).forEach(key => {
      if (userData[key] !== null && userData[key] !== undefined) {
        formData.append(key, userData[key])
      }
    })
    return api.post('/register', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Login - backend expects {email, password}
  login: async (credentials) => {
    console.log(credentials)
    return api.post('/login', credentials)
  },

  // Logout - not implemented in backend, just clear local storage
  logout: async () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    return Promise.resolve({ success: true })
  },

  // Get current user - use profile endpoint
  getCurrentUser: async () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    if (user.handle) {
      return api.get(`/profile/${user.handle}`)
    }
    return Promise.reject(new Error('No user logged in'))
  },

  // Security questions for password reset
  getSecurityQuestions: async (identifier) => {
    return api.post('/get-security-questions', { identifier })
  },

  // Reset password using security questions
  resetPassword: async (identifier, answers, newPassword) => {
    return api.post('/reset-password-security', { identifier, answers, newPassword })
  },

  // Set security questions
  setSecurityQuestions: async (questions) => {
    return api.post('/set-security-questions', { questions })
  },

  // Verify email
  verifyEmail: async (token) => {
    return api.post('/verify-email', { token })
  },

  // Validate email
  validateEmail: async (email) => {
    return api.post('/validate-email', { email })
  },
}

export default authService
