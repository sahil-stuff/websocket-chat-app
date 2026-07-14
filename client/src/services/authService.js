import api from './api'

const authService = {
  // Register — uses native fetch to guarantee Content-Type: application/json
  // Axios auto-detects file inputs on the page and switches to multipart/form-data
  register: async (userData) => {
    const payload = {
      handle: userData.handle,
      name: userData.name,
      email: userData.email,
      password: userData.password,
      dateOfBirth: userData.dateOfBirth,
      ...(userData.gender            && { gender: userData.gender }),
      ...(userData.avatar            && { avatar: userData.avatar }),
      ...(userData.securityQuestions && { securityQuestions: userData.securityQuestions }),
    }

    console.log('[authService.register] fetch payload:', payload)

    // Resolve the backend base URL (same logic as api.js)
    const envUrl = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'
    const url = `${envUrl}/auth/register`

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'include',
    })

    const data = await res.json()

    if (!res.ok) {
      // Mirror Axios error shape so authSlice catch block works unchanged
      const err = new Error(data.message || 'Registration failed')
      err.response = { data }
      throw err
    }

    // Mirror Axios interceptor: return the server JSON directly
    return data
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
