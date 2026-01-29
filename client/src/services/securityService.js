/**
 * Security Service
 * API calls for security features (password, security questions)
 */

import api from './api'

export const securityService = {
  /**
   * Change password
   */
  async changePassword(currentPassword, newPassword, confirmPassword) {
    try {
      const response = await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
        confirmPassword
      })
      return response
    } catch (error) {
      console.error('Error changing password:', error)
      throw error
    }
  },

  /**
   * Get predefined security questions
   */
  async getPredefinedQuestions() {
    try {
      const response = await api.get('/auth/security-questions/predefined')
      return response
    } catch (error) {
      console.error('Error fetching predefined questions:', error)
      throw error
    }
  },

  /**
   * Setup security questions
   */
  async setupSecurityQuestions(questions) {
    try {
      const response = await api.post('/auth/security-questions', { questions })
      return response
    } catch (error) {
      console.error('Error setting up security questions:', error)
      throw error
    }
  },

  /**
   * Get user's security questions
   */
  async getSecurityQuestions() {
    try {
      const response = await api.get('/auth/security-questions')
      return response
    } catch (error) {
      console.error('Error fetching security questions:', error)
      throw error
    }
  },

  /**
   * Forgot password - get security questions by email
   */
  async forgotPassword(email) {
    try {
      const response = await api.post('/auth/forgot-password', { email })
      return response
    } catch (error) {
      console.error('Error in forgot password:', error)
      throw error
    }
  },

  /**
   * Reset password using security questions
   */
  async resetPasswordWithQuestions(email, answers, newPassword, confirmPassword) {
    try {
      const response = await api.post('/auth/reset-password-questions', {
        email,
        answers,
        newPassword,
        confirmPassword
      })
      return response
    } catch (error) {
      console.error('Error resetting password:', error)
      throw error
    }
  }
}

export default securityService
