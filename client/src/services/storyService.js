import api from './api'

const storyService = {
  // Create story
  createStory: async (storyData) => {
    return api.post('/stories', storyData)
  },

  // Get all active stories
  getStories: async () => {
    return api.get('/stories')
  },

  // Get friends' stories
  getFriendsStories: async () => {
    return api.get('/stories/friends')
  },

  // Get user's stories
  getUserStories: async (userId) => {
    return api.get(`/stories/user/${userId}`)
  },

  // Get story by ID
  getStoryById: async (storyId) => {
    return api.get(`/stories/${storyId}`)
  },

  // Like story
  likeStory: async (storyId) => {
    return api.post(`/stories/${storyId}/like`)
  },

  // Unlike story
  unlikeStory: async (storyId) => {
    return api.delete(`/stories/${storyId}/like`)
  },

  // Reply to story
  replyToStory: async (storyId, message) => {
    return api.post(`/stories/${storyId}/reply`, { message })
  },

  // Delete story
  deleteStory: async (storyId) => {
    return api.delete(`/stories/${storyId}`)
  },

  // Get story stats
  getStoryStats: async (storyId) => {
    return api.get(`/stories/${storyId}/stats`)
  },

  // Get story views
  getStoryViews: async (storyId) => {
    return api.get(`/stories/${storyId}/views`)
  },

  // Archive story
  archiveStory: async (storyId) => {
    return api.post(`/stories/${storyId}/archive`)
  },

  // Hide story from user
  hideStoryFrom: async (storyId, userId) => {
    return api.post(`/stories/${storyId}/hide`, { userId })
  },

  // Report story
  reportStory: async (storyId, reason) => {
    return api.post(`/stories/${storyId}/report`, { reason })
  },
}

export default storyService
