import api from './api'

const storyService = {
  // Get all stories - backend uses /api/stories
  getStories: async () => {
    return api.get('/stories')
  },

  // Create story - backend uses /api/stories (POST)
  createStory: async (storyFormData) => {
    return api.post('/stories', storyFormData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Get user's stories - backend uses /api/stories/:handle
  getUserStories: async (handle) => {
    return api.get(`/stories/${handle}`)
  },

  // View story - backend uses /api/stories/:storyId/view
  viewStory: async (storyId) => {
    return api.post(`/stories/${storyId}/view`)
  },

  // Get story views - who viewed the story
  getStoryViews: async (storyId) => {
    return api.get(`/stories/${storyId}/views`)
  },

  // Reply to story
  replyToStory: async (storyId, message) => {
    return api.post(`/stories/${storyId}/reply`, { message })
  },

  // Delete story - backend uses /api/stories/delete
  deleteStory: async (storyId) => {
    return api.post('/stories/delete', { storyId })
  },

  // Get stories map
  getStoriesMap: async (handle) => {
    return api.get(`/stories/map/${handle}`)
  },

  // Story Highlights
  getHighlights: async (userId) => {
    return api.get(`/stories/highlights/${userId}`)
  },

  createHighlight: async (highlightData) => {
    return api.post('/stories/highlights', highlightData)
  },

  addStoryToHighlight: async (highlightId, storyId) => {
    return api.post(`/stories/highlights/${highlightId}/add`, { storyId })
  },

  deleteHighlight: async (highlightId) => {
    return api.delete(`/stories/highlights/${highlightId}`)
  },

  // Create post - backend uses /api/posts
  createPost: async (postFormData) => {
    return api.post('/posts', postFormData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  // Get posts
  getPosts: async (handle) => {
    return api.get(`/posts/${handle}`)
  },

  // Like post
  likePost: async (postId) => {
    return api.post(`/posts/${postId}/like`)
  },

  // Comment on post
  addComment: async (postId, content) => {
    return api.post(`/posts/${postId}/comments`, { content })
  },

  // Get comments
  getComments: async (postId, limit = 20, skip = 0) => {
    return api.get(`/posts/${postId}/comments?limit=${limit}&skip=${skip}`)
  },

  // Like comment
  likeComment: async (postId, commentId) => {
    return api.post(`/posts/${postId}/comments/${commentId}/like`)
  },

  // Reply to comment
  addCommentReply: async (postId, commentId, content) => {
    return api.post(`/posts/${postId}/comments/${commentId}/reply`, { content })
  },

  // Delete comment
  deleteComment: async (postId, commentId) => {
    return api.delete(`/posts/${postId}/comments/${commentId}`)
  },

  // Delete post
  deletePost: async (postId) => {
    return api.delete(`/posts/${postId}`)
  },

  // Archive post
  archivePost: async (postId) => {
    return api.patch(`/posts/${postId}/archive`)
  },

  // Hide post
  hidePost: async (postId) => {
    return api.patch(`/posts/${postId}/hide`)
  },
  
  // Report post
  reportPost: async (postId, reason) => {
    return api.post(`/posts/${postId}/report`, { reason })
  },
}

export default storyService
