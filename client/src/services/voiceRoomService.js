import api from './api';

/**
 * Voice Room Service
 * API service for voice rooms (separate from meetings)
 * Endpoint: /api/voice-rooms
 */
class VoiceRoomService {
  // ==================== CRUD Operations ====================
  
  /**
   * Get all voice rooms with optional filters
   * @param {Object} filters - Filter options (category, tags, isPublic, etc.)
   * @returns {Promise<Object>} Response with rooms array
   */
  async getVoiceRooms(filters = {}) {
    const response = await api.get('/voice-rooms', { params: filters });
    return response.data || response;
  }
  
  /**
   * Get a specific voice room by ID
   * @param {string} roomId - Voice room ID
   * @returns {Promise<Object>} Response with room data
   */
  async getVoiceRoom(roomId) {
    const response = await api.get(`/voice-rooms/${roomId}`);
    return response.data || response;
  }
  
  /**
   * Create a new voice room
   * @param {Object} roomData - Room creation data
   * @returns {Promise<Object>} Response with created room
   */
  async createVoiceRoom(roomData) {
    const response = await api.post('/voice-rooms', roomData);
    return response.data || response;
  }
  
  /**
   * Update a voice room
   * @param {string} roomId - Voice room ID
   * @param {Object} updates - Update data
   * @returns {Promise<Object>} Response with updated room
   */
  async updateVoiceRoom(roomId, updates) {
    const response = await api.put(`/voice-rooms/${roomId}`, updates);
    return response.data || response;
  }
  
  /**
   * Delete a voice room
   * @param {string} roomId - Voice room ID
   * @returns {Promise<Object>} Response
   */
  async deleteVoiceRoom(roomId) {
    const response = await api.delete(`/voice-rooms/${roomId}`);
    return response.data || response;
  }
  
  // ==================== Participant Management ====================
  
  /**
   * Join a voice room
   * @param {string} roomId - Voice room ID
   * @param {string} displayName - User's display name
   * @returns {Promise<Object>} Response with room and participant data
   */
  async joinVoiceRoom(roomId, displayName) {
    const response = await api.post(`/voice-rooms/${roomId}/join`, { displayName });
    return response.data || response;
  }
  
  /**
   * Leave a voice room
   * @param {string} roomId - Voice room ID
   * @returns {Promise<Object>} Response
   */
  async leaveVoiceRoom(roomId) {
    const response = await api.post(`/voice-rooms/${roomId}/leave`);
    return response.data || response;
  }
  
  /**
   * Get participants in a voice room
   * @param {string} roomId - Voice room ID
   * @returns {Promise<Object>} Response with participants array
   */
  async getParticipants(roomId) {
    const response = await api.get(`/voice-rooms/${roomId}/participants`);
    return response.data || response;
  }
  
  // ==================== Discovery ====================
  
  /**
   * Get featured voice rooms
   * @returns {Promise<Object>} Response with featured rooms
   */
  async getFeaturedRooms() {
    const response = await api.get('/voice-rooms/featured');
    return response.data || response;
  }
  
  /**
   * Get trending voice rooms
   * @returns {Promise<Object>} Response with trending rooms
   */
  async getTrendingRooms() {
    const response = await api.get('/voice-rooms/trending');
    return response.data || response;
  }
  
  /**
   * Search voice rooms by tags
   * @param {string|Array} tags - Tags to search for
   * @returns {Promise<Object>} Response with matching rooms
   */
  async searchByTags(tags) {
    const tagsParam = Array.isArray(tags) ? tags.join(',') : tags;
    const response = await api.get('/voice-rooms/search', { params: { tags: tagsParam } });
    return response.data || response;
  }
  
  /**
   * Get voice rooms by category
   * @param {string} category - Category name
   * @returns {Promise<Object>} Response with rooms in category
   */
  async getByCategory(category) {
    const response = await api.get(`/voice-rooms/category/${category}`);
    return response.data || response;
  }
  
  // ==================== Moderation (from existing API) ====================
  
  /**
   * Mute a user in the voice room
   * @param {string} roomId - Voice room ID
   * @param {string} targetUserId - User to mute
   * @param {string} reason - Reason for muting
   * @returns {Promise<Object>} Response
   */
  async muteUser(roomId, targetUserId, reason) {
    const response = await api.post(`/voice-rooms/${roomId}/moderate/mute`, { targetUserId, reason });
    return response.data || response;
  }
  
  /**
   * Unmute a user in the voice room
   * @param {string} roomId - Voice room ID
   * @param {string} targetUserId - User to unmute
   * @returns {Promise<Object>} Response
   */
  async unmuteUser(roomId, targetUserId) {
    const response = await api.post(`/voice-rooms/${roomId}/moderate/unmute`, { targetUserId });
    return response.data || response;
  }
  
  /**
   * Kick a user from the voice room
   * @param {string} roomId - Voice room ID
   * @param {string} targetUserId - User to kick
   * @param {string} reason - Reason for kicking
   * @returns {Promise<Object>} Response
   */
  async kickUser(roomId, targetUserId, reason) {
    const response = await api.post(`/voice-rooms/${roomId}/moderate/kick`, { targetUserId, reason });
    return response.data || response;
  }
  
  /**
   * Ban a user from the voice room
   * @param {string} roomId - Voice room ID
   * @param {string} targetUserId - User to ban
   * @param {string} reason - Reason for banning
   * @returns {Promise<Object>} Response
   */
  async banUser(roomId, targetUserId, reason) {
    const response = await api.post(`/voice-rooms/${roomId}/moderate/ban`, { targetUserId, reason });
    return response.data || response;
  }
  
  /**
   * Unban a user from the voice room
   * @param {string} roomId - Voice room ID
   * @param {string} targetUserId - User to unban
   * @returns {Promise<Object>} Response
   */
  async unbanUser(roomId, targetUserId) {
    const response = await api.post(`/voice-rooms/${roomId}/moderate/unban`, { targetUserId });
    return response.data || response;
  }
}

export default new VoiceRoomService();
