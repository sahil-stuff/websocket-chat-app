import api from './api';

/**
 * Dating & Matchmaking API Service
 */
const datingService = {
  // Profile Management
  getProfile: () => api.get('/dating/profile'),
  getProfileById: (profileId) => api.get(`/dating/profile/${profileId}`),
  createProfile: (profileData) => api.post('/dating/profile/create', profileData),
  updateProfile: (profileData) => api.put('/dating/profile', profileData),
  deleteProfile: () => api.delete('/dating/profile'),
  pauseProfile: () => api.post('/dating/profile/pause'),
  resumeProfile: () => api.post('/dating/profile/resume'),

  // Discovery & Swiping
  getDiscoveryFeed: (params = {}) => api.get('/dating/discovery/feed', { params }),
  likeProfile: (profileId, isSuperLike = false) => api.post(`/dating/discovery/like/${profileId}`, { isSuperLike }),
  passProfile: (profileId) => api.post(`/dating/discovery/pass/${profileId}`),

  // Matches & Interaction
  getMatches: () => api.get('/dating/matches'),
  unmatch: (matchId) => api.delete(`/dating/matches/${matchId}`),
  createMatchChat: (matchId) => api.post(`/dating/matches/${matchId}/chat`),
  getLikesReceived: () => api.get('/dating/likes/received'),

  // Location & Privacy Controls
  updateLocation: (latitude, longitude) => api.post('/dating/location/update', { latitude, longitude }),
  getLocation: () => api.get('/dating/location'),
  updatePrivacy: (settings) => api.put('/dating/profile/privacy', settings),
  blockProfile: (profileId) => api.post(`/dating/profile/block/${profileId}`),
  unblockProfile: (profileId) => api.post(`/dating/profile/unblock/${profileId}`),
  reportProfile: (profileId, reason) => api.post(`/dating/profile/report/${profileId}`, { reason }),
};

export default datingService;
