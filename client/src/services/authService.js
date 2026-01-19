import api from './api'

const authService = {
  // Register  
  register: async (userData) => {
    // Prepare data for backend
    const registerData = {
      handle: userData.handle,
      name: userData.name,
      email: userData.email,
      password: userData.password,
      dateOfBirth: userData.dateOfBirth
    }
    
    // Add optional fields if provided
    if (userData.gender) registerData.gender = userData.gender
    if (userData.avatar) registerData.avatar = userData.avatar
    if (userData.securityQuestions) registerData.securityQuestions = userData.securityQuestions
    
    return api.post('/auth/register', registerData)
  },

  // Login - backend expects {email, password}
  login: async (credentials) => {
    const loginData = {
      email: credentials.email,
      password: credentials.password
    }
    return api.post('/auth/login', loginData)
  },

  // Logout - not implemented in backend, just clear local storage
  logout: async () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    return Promise.resolve({ success: true })
  },

  // Get current user - use /auth/me endpoint or users endpoint
  getCurrentUser: async () => {
    // Use the /auth/me endpoint which returns current authenticated user
    return api.get('/auth/me')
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
