import api from './api'

export const locationService = {
  // Update user's location
  updateLocation: async (latitude, longitude, accuracy = null) => {
    try {
      const response = await api.post('/api/location/update', {
        coordinates: { latitude, longitude },
        accuracy,
        timestamp: new Date()
      })
      return response.data
    } catch (error) {
      console.error('Error updating location:', error)
      throw error
    }
  },

  // Get nearby users
  getNearbyUsers: async (radius = 10) => {
    try {
      const response = await api.get(`/api/location/nearby-users?radius=${radius}`)
      return response.data
    } catch (error) {
      console.error('Error fetching nearby users:', error)
      throw error
    }
  },

  // Get map data (all markers)
  getMapData: async () => {
    try {
      const response = await api.get('/api/location/map-data')
      return response.data
    } catch (error) {
      console.error('Error fetching map data:', error)
      throw error
    }
  },

  // Get nearby communities
  getNearbyCommunities: async (radius = 10) => {
    try {
      const response = await api.get(`/api/location/nearby-communities?radius=${radius}`)
      return response.data
    } catch (error) {
      console.error('Error fetching nearby communities:', error)
      throw error
    }
  },

  // Get nearby events
  getNearbyEvents: async (radius = 10) => {
    try {
      const response = await api.get(`/api/location/nearby-events?radius=${radius}`)
      return response.data
    } catch (error) {
      console.error('Error fetching nearby events:', error)
      throw error
    }
  },

  // Update location privacy settings
  updatePrivacySettings: async (settings) => {
    try {
      const response = await api.put('/api/location/privacy', settings)
      return response.data
    } catch (error) {
      console.error('Error updating privacy settings:', error)
      throw error
    }
  },

  // Get location history
  getLocationHistory: async () => {
    try {
      const response = await api.get('/api/location/history')
      return response.data
    } catch (error) {
      console.error('Error fetching location history:', error)
      throw error
    }
  },

  // Clear location history
  clearLocationHistory: async () => {
    try {
      const response = await api.delete('/api/location/history')
      return response.data
    } catch (error) {
      console.error('Error clearing location history:', error)
      throw error
    }
  },

  // Get current user's location settings
  getLocationSettings: async () => {
    try {
      const response = await api.get('/api/location/settings')
      return response.data
    } catch (error) {
      console.error('Error fetching location settings:', error)
      throw error
    }
  }
}

export default locationService
