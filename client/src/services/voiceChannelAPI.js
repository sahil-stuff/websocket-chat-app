import api from './api';

/**
 * Voice Channel API Service
 * All REST API calls for voice channels
 */

// Channel Management
export const getChannels = (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.category && filters.category !== 'All') params.append('category', filters.category);
  if (filters.search) params.append('search', filters.search);
  if (filters.tags && filters.tags.length > 0) params.append('tags', filters.tags.join(','));
  if (filters.limit) params.append('limit', filters.limit);
  if (filters.sort) params.append('sort', filters.sort);
  
  return api.get(`/voice-channels?${params.toString()}`);
};

export const createChannel = (data) => {
  return api.post('/voice-channels', data);
};

export const getChannel = (channelId) => {
  return api.get(`/voice-channels/${channelId}`);
};

export const updateChannel = (channelId, data) => {
  return api.put(`/voice-channels/${channelId}`, data);
};

export const deleteChannel = (channelId) => {
  return api.delete(`/voice-channels/${channelId}`);
};

// Participation
export const joinChannel = (channelId) => {
  return api.post(`/voice-channels/${channelId}/join`);
};

export const leaveChannel = (channelId) => {
  return api.post(`/voice-channels/${channelId}/leave`);
};

export const joinByCode = (code) => {
  return api.post('/voice-channels/join-by-code', { code });
};

// Invitations
export const inviteUser = (channelId, userId) => {
  return api.post(`/voice-channels/${channelId}/invite`, { userId });
};

export const getInvitations = () => {
  return api.get('/voice-channels/invitations/list');
};

export const acceptInvitation = (invitationId) => {
  return api.post(`/voice-channels/invitations/${invitationId}/accept`);
};

export const declineInvitation = (invitationId) => {
  return api.post(`/voice-channels/invitations/${invitationId}/decline`);
};

// Bookmarks
export const bookmarkChannel = (channelId) => {
  return api.post(`/voice-channels/${channelId}/bookmark`);
};

export const unbookmarkChannel = (channelId) => {
  return api.delete(`/voice-channels/${channelId}/bookmark`);
};

export const getBookmarks = () => {
  return api.get('/voice-channels/bookmarks/list');
};

// Moderation
export const moderateUser = (channelId, action, userId, reason) => {
  return api.post(`/voice-channels/${channelId}/moderate`, {
    action,
    userId,
    reason
  });
};

export const getActivity = (channelId, filters = {}) => {
  const params = new URLSearchParams();
  if (filters.type) params.append('type', filters.type);
  if (filters.limit) params.append('limit', filters.limit);
  
  return api.get(`/voice-channels/${channelId}/activity?${params.toString()}`);
};

// Discovery
export const getByCategory = (category) => {
  return api.get(`/voice-channels/category/${category}`);
};

export const searchByTags = (tags) => {
  const params = new URLSearchParams();
  params.append('tags', tags.join(','));
  return api.get(`/voice-channels/search/tags?${params.toString()}`);
};

export const getOnlineFriends = () => {
  return api.get('/voice-channels/friends/online');
};
