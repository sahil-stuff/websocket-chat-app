import api from './api'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

/**
 * Voice Channel Service
 * Handles all voice channel related API calls
 */

export const voiceChannelService = {
  /**
   * Get all active voice channels
   */
  async getVoiceChannels() {
    try {
      const response = await api.get('/voice-channels')
      return response
    } catch (error) {
      console.error('Error fetching voice channels:', error)
      throw error
    }
  },

  /**
   * Get a specific voice channel by ID
   */
  async getVoiceChannel(channelId) {
    try {
      const response = await api.get(`/voice-channels/${channelId}`)
      return response
    } catch (error) {
      console.error('Error fetching voice channel:', error)
      throw error
    }
  },

  /**
   * Create a new voice channel
   */
  async createVoiceChannel(data) {
    try {
      const response = await api.post('/voice-channels', data)
      return response
    } catch (error) {
      console.error('Error creating voice channel:', error)
      throw error
    }
  },

  /**
   * Join a voice channel
   */
  async joinVoiceChannel(channelId, handle) {
    try {
      const response = await api.post(`/voice-channels/${channelId}/join`, { handle })
      return response
    } catch (error) {
      console.error('Error joining voice channel:', error)
      throw error
    }
  },

  /**
   * Leave a voice channel
   */
  async leaveVoiceChannel(channelId, handle) {
    try {
      const response = await api.post(`/voice-channels/${channelId}/leave`, { handle })
      return response
    } catch (error) {
      console.error('Error leaving voice channel:', error)
      throw error
    }
  }
}

export default voiceChannelService
