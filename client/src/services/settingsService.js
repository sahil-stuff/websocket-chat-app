/**
 * Settings Service
 * API calls for user settings management
 */

import api from './api'

export const settingsService = {
  /**
   * Get user settings
   */
  async getSettings() {
    try {
      const response = await api.get('/settings')
      return response
    } catch (error) {
      console.error('Error fetching settings:', error)
      throw error
    }
  },

  /**
   * Update account settings
   */
  async updateAccount(data) {
    try {
      const response = await api.put('/settings/account', data)
      return response
    } catch (error) {
      console.error('Error updating account:', error)
      throw error
    }
  },

  /**
   * Update privacy settings
   */
  async updatePrivacy(data) {
    try {
      const response = await api.put('/settings/privacy', data)
      return response
    } catch (error) {
      console.error('Error updating privacy:', error)
      throw error
    }
  },

  /**
   * Update appearance settings
   */
  async updateAppearance(data) {
    try {
      const response = await api.put('/settings/appearance', data)
      return response
    } catch (error) {
      console.error('Error updating appearance:', error)
      throw error
    }
  },

  /**
   * Update notification settings
   */
  async updateNotifications(data) {
    try {
      const response = await api.put('/settings/notifications', data)
      return response
    } catch (error) {
      console.error('Error updating notifications:', error)
      throw error
    }
  }
}

export default settingsService
