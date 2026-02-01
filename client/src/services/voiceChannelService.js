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
  },

  /**
   * Get channels by category
   */
  async getChannelsByCategory(category) {
    try {
      const response = await api.get(`/voice-channels/category/${category}`)
      return response
    } catch (error) {
      console.error('Error fetching channels by category:', error)
      throw error
    }
  },

  /**
   * Search channels by tags
   */
  async searchChannelsByTags(tags) {
    try {
      const tagsParam = Array.isArray(tags) ? tags.join(',') : tags
      const response = await api.get(`/voice-channels/search?tags=${tagsParam}`)
      return response
    } catch (error) {
      console.error('Error searching channels by tags:', error)
      throw error
    }
  },

  /**
   * Join channel by unique code
   */
  async joinByCode(code) {
    try {
      const response = await api.post('/voice-channels/join-by-code', { code })
      return response
    } catch (error) {
      console.error('Error joining channel by code:', error)
      throw error
    }
  },

  /**
   * Invite user to channel
   */
  async inviteUser(channelId, userId) {
    try {
      const response = await api.post(`/voice-channels/${channelId}/invite`, { userId })
      return response
    } catch (error) {
      console.error('Error inviting user to channel:', error)
      throw error
    }
  },

  /**
   * Get online friends in channels
   */
  async getOnlineFriendsInChannels() {
    try {
      const response = await api.get('/voice-channels/friends-online')
      return response
    } catch (error) {
      console.error('Error fetching online friends in channels:', error)
      throw error
    }
  },

  /**
   * Send invitation to user
   */
  async sendInvitation(channelId, userId) {
    try {
      const response = await api.post(`/voice-channels/${channelId}/invite`, { userId })
      return response
    } catch (error) {
      console.error('Error sending invitation:', error)
      throw error
    }
  },

  /**
   * Get user's pending invitations
   */
  async getUserInvitations() {
    try {
      const response = await api.get('/voice-channels/invitations')
      return response
    } catch (error) {
      console.error('Error fetching invitations:', error)
      throw error
    }
  },

  /**
   * Accept invitation
   */
  async acceptInvitation(invitationId) {
    try {
      const response = await api.post(`/voice-channels/invitations/${invitationId}/accept`)
      return response
    } catch (error) {
      console.error('Error accepting invitation:', error)
      throw error
    }
  },

  /**
   * Decline invitation
   */
  async declineInvitation(invitationId) {
    try {
      const response = await api.post(`/voice-channels/invitations/${invitationId}/decline`)
      return response
    } catch (error) {
      console.error('Error declining invitation:', error)
      throw error
    }
  },

  /**
   * Bookmark a channel
   */
  async bookmarkChannel(channelId) {
    try {
      const response = await api.post(`/voice-channels/${channelId}/bookmark`)
      return response
    } catch (error) {
      console.error('Error bookmarking channel:', error)
      throw error
    }
  },

  /**
   * Remove bookmark from a channel
   */
  async unbookmarkChannel(channelId) {
    try {
      const response = await api.delete(`/voice-channels/${channelId}/bookmark`)
      return response
    } catch (error) {
      console.error('Error removing bookmark:', error)
      throw error
    }
  },

  /**
   * Get user's bookmarked channels
   */
  async getBookmarkedChannels() {
    try {
      const response = await api.get('/voice-channels/bookmarks')
      return response
    } catch (error) {
      console.error('Error fetching bookmarked channels:', error)
      throw error
    }
  }
}

export default voiceChannelService
