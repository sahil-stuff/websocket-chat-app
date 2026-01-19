import api from './api'

const vlogService = {
  /**
   * Get discover feed of vlogs with pagination and filters
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Number of vlogs per page (default: 12)
   * @param {string} category - Category filter (optional)
   * @param {string} sort - Sort option: 'recent', 'views', 'trending' (default: 'recent')
   * @param {string} search - Search query (optional)
   * @returns {Promise} Response with vlogs array
   */
  async getDiscoverVlogs(page = 1, limit = 12, category = '', sort = 'recent', search = '') {
    const params = { page, limit, sort }
    
    if (category && category !== 'All') {
      params.category = category
    }
    
    if (search) {
      params.search = search
    }
    
    return api.get('/vlogs/discover', { params })
  },

  /**
   * Get user's vlogs by handle
   * @param {string} handle - User handle
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Number of vlogs per page (default: 12)
   * @returns {Promise} Response with user's vlogs
   */
  async getMyVlogs(handle, page = 1, limit = 12) {
    return api.get(`/vlogs/my-vlogs/${handle}`, {
      params: { page, limit }
    })
  },

  /**
   * Get single vlog by ID
   * @param {string} vlogId - Vlog ID
   * @returns {Promise} Response with vlog data
   */
  async getVlogById(vlogId) {
    return api.get(`/vlogs/${vlogId}`)
  },

  /**
   * Create new vlog
   * @param {Object} vlogData - Vlog data including video file
   * @param {File} vlogData.video - Video file
   * @param {File} vlogData.thumbnail - Thumbnail file (optional)
   * @param {string} vlogData.title - Vlog title
   * @param {string} vlogData.description - Vlog description
   * @param {string} vlogData.category - Category
   * @param {string} vlogData.tags - Tags (comma-separated)
   * @param {string} vlogData.privacy - Privacy setting
   * @param {Function} onProgress - Progress callback
   * @returns {Promise} Response with created vlog
   */
  async createVlog(vlogData, onProgress) {
    const formData = new FormData()
    formData.append('video', vlogData.video)
    
    if (vlogData.thumbnail) {
      formData.append('thumbnail', vlogData.thumbnail)
    }
    
    formData.append('title', vlogData.title)
    formData.append('description', vlogData.description || '')
    formData.append('category', vlogData.category)
    formData.append('tags', vlogData.tags || '')
    formData.append('privacy', vlogData.privacy || 'public')

    return api.post('/vlogs', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          )
          onProgress(percentCompleted)
        }
      }
    })
  },

  /**
   * Update vlog information
   * @param {string} vlogId - Vlog ID
   * @param {Object} updates - Fields to update
   * @returns {Promise} Response with updated vlog
   */
  async updateVlog(vlogId, updates) {
    return api.put(`/vlogs/${vlogId}`, updates)
  },

  /**
   * Delete vlog
   * @param {string} vlogId - Vlog ID
   * @returns {Promise} Response
   */
  async deleteVlog(vlogId) {
    return api.delete(`/vlogs/${vlogId}`)
  },

  /**
   * Like or unlike a vlog
   * @param {string} vlogId - Vlog ID
   * @returns {Promise} Response with liked status and like count
   */
  async likeVlog(vlogId) {
    return api.post(`/vlogs/${vlogId}/like`)
  },

  /**
   * Get like status for a vlog
   * @param {string} vlogId - Vlog ID
   * @returns {Promise} Response with liked status
   */
  async getLikeStatus(vlogId) {
    return api.get(`/vlogs/${vlogId}/like-status`)
  },

  /**
   * Add comment to vlog
   * @param {string} vlogId - Vlog ID
   * @param {string} text - Comment text
   * @returns {Promise} Response with created comment
   */
  async commentOnVlog(vlogId, text) {
    return api.post(`/vlogs/${vlogId}/comment`, { text })
  },

  /**
   * Get vlog comments
   * @param {string} vlogId - Vlog ID
   * @returns {Promise} Response with comments array
   */
  async getVlogComments(vlogId) {
    return api.get(`/vlogs/${vlogId}/comments`)
  },

  /**
   * Increment vlog view count
   * @param {string} vlogId - Vlog ID
   * @returns {Promise} Response
   */
  async incrementVlogView(vlogId) {
    return api.post(`/vlogs/${vlogId}/view`)
  },

  /**
   * Search vlogs
   * @param {string} query - Search query
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Number of results (default: 12)
   * @returns {Promise} Response with search results
   */
  async searchVlogs(query, page = 1, limit = 12) {
    return api.get('/vlogs/search', {
      params: { q: query, page, limit }
    })
  },

  /**
   * Get trending hashtags
   * @param {number} limit - Number of hashtags (default: 10)
   * @returns {Promise} Response with trending hashtags
   */
  async getTrendingHashtags(limit = 10) {
    return api.get('/vlogs/trending/hashtags', {
      params: { limit }
    })
  },

  /**
   * Get vlogs by hashtag
   * @param {string} hashtag - Hashtag (without #)
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Number of vlogs (default: 12)
   * @returns {Promise} Response with vlogs
   */
  async getVlogsByHashtag(hashtag, page = 1, limit = 12) {
    return api.get(`/vlogs/hashtag/${hashtag}`, {
      params: { page, limit }
    })
  },

  /**
   * Upload vlog video with progress tracking
   * @param {File} file - Video file
   * @param {Function} onProgress - Progress callback (receives percentage)
   * @returns {Promise} Response with uploaded video URL
   */
  async uploadVlogVideo(file, onProgress) {
    const formData = new FormData()
    formData.append('video', file)

    return api.post('/vlogs/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / progressEvent.total
          )
          onProgress(percentCompleted)
        }
      }
    })
  },

  /**
   * Upload vlog thumbnail
   * @param {File} file - Thumbnail image file
   * @returns {Promise} Response with uploaded thumbnail URL
   */
  async uploadVlogThumbnail(file) {
    const formData = new FormData()
    formData.append('thumbnail', file)

    return api.post('/vlogs/upload/thumbnail', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    })
  },

  /**
   * Report vlog
   * @param {string} vlogId - Vlog ID
   * @param {string} reason - Report reason
   * @returns {Promise} Response
   */
  async reportVlog(vlogId, reason) {
    return api.post(`/vlogs/${vlogId}/report`, { reason })
  },

  /**
   * Get vlog analytics (for owner)
   * @param {string} vlogId - Vlog ID
   * @returns {Promise} Response with analytics data
   */
  async getVlogAnalytics(vlogId) {
    return api.get(`/vlogs/${vlogId}/analytics`)
  },

  /**
   * Toggle save vlog
   * @param {string} vlogId - Vlog ID
   * @returns {Promise} Response with saved status
   */
  async toggleSaveVlog(vlogId) {
    return api.post(`/vlogs/${vlogId}/save`)
  },

  /**
   * Get saved vlogs
   * @param {number} page - Page number (default: 1)
   * @param {number} limit - Number of vlogs (default: 12)
   * @returns {Promise} Response with saved vlogs
   */
  async getSavedVlogs(page = 1, limit = 12) {
    return api.get('/vlogs/saved', {
      params: { page, limit }
    })
  }
}

export default vlogService
