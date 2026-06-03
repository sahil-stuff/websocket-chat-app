/**
 * Meetings API Service
 * 
 * Professional meetings and webinars platform API
 * Supports meetings, webinars, classes, and events
 */

import api from './api';

const meetingsAPI = {
  // Get all meetings
  getMeetings: () => api.get('/meetings'),

  // Get meeting by ID
  getMeeting: (meetingId) => api.get(`/meetings/${meetingId}`),

  // Create/Schedule a meeting
  createMeeting: (data) => api.post('/meetings', data),
  scheduleMeeting: (data) => api.post('/meetings/schedule', data),

  // Join a meeting
  joinMeeting: (meetingId, data = {}) => api.post(`/meetings/${meetingId}/join`, data),

  // Leave a meeting
  leaveMeeting: (meetingId) => api.post(`/meetings/${meetingId}/leave`),

  // End meeting for all (host only)
  endMeeting: (meetingId) => api.post(`/meetings/${meetingId}/end`),

  // Update meeting settings
  updateMeeting: (meetingId, data) => api.put(`/meetings/${meetingId}`, data),

  // Delete/Cancel a meeting
  deleteMeeting: (meetingId) => api.delete(`/meetings/${meetingId}`),
  cancelMeeting: (meetingId, reason) => api.post(`/meetings/${meetingId}/cancel`, { reason }),

  // Get meetings by type
  getMeetingsByType: (type) => api.get(`/meetings/type/${type}`), // meeting, webinar, class, event

  // Get meetings by status
  getLiveMeetings: () => api.get('/meetings/live'),
  getUpcomingMeetings: () => api.get('/meetings/upcoming'),
  getRecordedMeetings: () => api.get('/meetings/recorded'),

  // Get meetings by category
  getMeetingsByCategory: (category) => api.get(`/meetings/category/${category}`),

  // Search meetings
  searchMeetings: (query) => api.get(`/meetings/search?q=${query}`),
  searchByTags: (tags) => api.get(`/meetings/search?tags=${tags.join(',')}`),

  // Join by code
  joinByCode: (code) => api.post('/meetings/join-by-code', { code }),

  // Registration (for webinars)
  registerForMeeting: (meetingId, data) => api.post(`/meetings/${meetingId}/register`, data),
  getRegisteredAttendees: (meetingId) => api.get(`/meetings/${meetingId}/attendees`),

  // Waiting room
  getWaitingParticipants: (meetingId) => api.get(`/meetings/${meetingId}/waiting`),
  approveParticipant: (meetingId, userId) => api.post(`/meetings/${meetingId}/approve`, { userId }),
  rejectParticipant: (meetingId, userId) => api.post(`/meetings/${meetingId}/reject`, { userId }),
  approveAll: (meetingId) => api.post(`/meetings/${meetingId}/approve-all`),

  // Invitations
  inviteUser: (meetingId, userId) => api.post(`/meetings/${meetingId}/invite`, { userId }),
  inviteByEmail: (meetingId, email) => api.post(`/meetings/${meetingId}/invite-email`, { email }),

  // Moderation
  kickParticipant: (meetingId, userId, reason) => 
    api.post(`/meetings/${meetingId}/kick`, { userId, reason }),
  
  muteParticipant: (meetingId, userId, reason) => 
    api.post(`/meetings/${meetingId}/mute`, { userId, reason }),
  
  banParticipant: (meetingId, userId, reason) => 
    api.post(`/meetings/${meetingId}/ban`, { userId, reason }),

  // Recording
  startRecording: (meetingId) => api.post(`/meetings/${meetingId}/recording/start`),
  stopRecording: (meetingId) => api.post(`/meetings/${meetingId}/recording/stop`),
  pauseRecording: (meetingId) => api.post(`/meetings/${meetingId}/recording/pause`),
  resumeRecording: (meetingId) => api.post(`/meetings/${meetingId}/recording/resume`),
  getRecordings: (meetingId) => api.get(`/meetings/${meetingId}/recordings`),

  // Q&A
  submitQuestion: (meetingId, question) => 
    api.post(`/meetings/${meetingId}/questions`, { question }),
  getQuestions: (meetingId, filter) => 
    api.get(`/meetings/${meetingId}/questions`, { params: { filter } }),
  upvoteQuestion: (questionId) => 
    api.post(`/questions/${questionId}/upvote`),
  downvoteQuestion: (questionId) => 
    api.post(`/questions/${questionId}/downvote`),
  answerQuestion: (questionId, answer) => 
    api.post(`/questions/${questionId}/answer`, { answer }),
  pinQuestion: (questionId) => 
    api.post(`/questions/${questionId}/pin`),
  deleteQuestion: (questionId) => 
    api.delete(`/questions/${questionId}`),

  // Polls
  createPoll: (meetingId, pollData) => 
    api.post(`/meetings/${meetingId}/polls`, pollData),
  getPolls: (meetingId, includeInactive) => 
    api.get(`/meetings/${meetingId}/polls`, { params: { includeInactive } }),
  votePoll: (pollId, optionIndex) => 
    api.post(`/polls/${pollId}/vote`, { optionIndex }),
  endPoll: (pollId) => 
    api.post(`/polls/${pollId}/end`),
  getPollResults: (pollId) => 
    api.get(`/polls/${pollId}/results`),
  deletePoll: (pollId) => 
    api.delete(`/polls/${pollId}`),

  // Chat
  sendMessage: (meetingId, content, type = 'text') => 
    api.post(`/meetings/${meetingId}/messages`, { content, type }),
  getMessages: (meetingId, options = {}) => 
    api.get(`/meetings/${meetingId}/messages`, { params: options }),
  deleteMessage: (meetingId, messageId) => 
    api.delete(`/meetings/${meetingId}/messages/${messageId}`),
  clearChat: (meetingId) => 
    api.delete(`/meetings/${meetingId}/messages/clear`),

  // Breakout Rooms
  createBreakoutRooms: (meetingId, config) => 
    api.post(`/meetings/${meetingId}/breakout-rooms`, config),
  getBreakoutRooms: (meetingId) => 
    api.get(`/meetings/${meetingId}/breakout-rooms`),
  joinBreakoutRoom: (meetingId, roomId) => 
    api.post(`/meetings/${meetingId}/breakout-rooms/${roomId}/join`),
  leaveBreakoutRoom: (meetingId, roomId) => 
    api.post(`/meetings/${meetingId}/breakout-rooms/${roomId}/leave`),
  closeBreakoutRoom: (meetingId, roomId) => 
    api.delete(`/meetings/${meetingId}/breakout-rooms/${roomId}`),
  broadcastToBreakoutRooms: (meetingId, message) => 
    api.post(`/meetings/${meetingId}/breakout-rooms/broadcast`, { message }),

  // Whiteboard
  saveWhiteboardStrokes: (meetingId, strokes) => 
    api.post(`/meetings/${meetingId}/whiteboard/strokes`, { strokes }),
  getWhiteboardData: (meetingId) => 
    api.get(`/meetings/${meetingId}/whiteboard`),
  clearWhiteboard: (meetingId) => 
    api.delete(`/meetings/${meetingId}/whiteboard`),

  // Recording
  startRecording: (meetingId) => api.post(`/meetings/${meetingId}/recording/start`),
  stopRecording: (meetingId) => api.post(`/meetings/${meetingId}/recording/stop`),
  getRecordings: (meetingId) => api.get(`/meetings/${meetingId}/recordings`),

  // Moderation
  kickParticipant: (meetingId, userId) => 
    api.post(`/meetings/${meetingId}/admin/kick`, { userId }),
  muteParticipant: (meetingId, userId) => 
    api.post(`/meetings/${meetingId}/admin/mute`, { userId }),

  // Analytics
  getMeetingAnalytics: (meetingId) => api.get(`/meetings/${meetingId}/analytics`),
  getAttendanceReport: (meetingId) => api.get(`/meetings/${meetingId}/attendance`),
};

export default meetingsAPI;
