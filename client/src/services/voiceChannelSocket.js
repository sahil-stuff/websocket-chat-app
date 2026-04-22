import { io } from 'socket.io-client';
import store from '../store';
import {
  channelCreated,
  channelUpdated,
  channelDeleted,
  addParticipant,
  removeParticipant,
  updateParticipant
} from '../store/slices/voiceChannelSlice';

let socket = null;

/**
 * Initialize voice channel WebSocket connection
 */
export const initializeVoiceChannelSocket = (token) => {
  if (socket) return socket;
  
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
  
  socket = io(API_URL, {
    auth: { token },
    transports: ['websocket', 'polling']
  });
  
  // Connection events
  socket.on('connect', () => {
    console.log('[VoiceChannel Socket] Connected');
  });
  
  socket.on('disconnect', () => {
    console.log('[VoiceChannel Socket] Disconnected');
  });
  
  socket.on('connect_error', (error) => {
    console.error('[VoiceChannel Socket] Connection error:', error);
  });
  
  // Channel lifecycle events
  socket.on('voice-channel:created', (channel) => {
    store.dispatch(channelCreated(channel));
  });
  
  socket.on('voice-channel:updated', (channel) => {
    store.dispatch(channelUpdated(channel));
  });
  
  socket.on('voice-channel:deleted', ({ channelId }) => {
    store.dispatch(channelDeleted(channelId));
  });
  
  // Participant events
  socket.on('voice-channel:user-joined', ({ user, channel }) => {
    store.dispatch(addParticipant({ user, role: 'member', joinedAt: new Date() }));
    store.dispatch(channelUpdated(channel));
  });
  
  socket.on('voice-channel:user-left', ({ userId, channel }) => {
    store.dispatch(removeParticipant(userId));
    if (channel) {
      store.dispatch(channelUpdated(channel));
    }
  });
  
  // Participant state events
  socket.on('voice:speaking-status', ({ userId, isSpeaking }) => {
    store.dispatch(updateParticipant({ userId, updates: { isSpeaking } }));
  });
  
  socket.on('voice:user-muted', ({ userId, isMuted }) => {
    store.dispatch(updateParticipant({ userId, updates: { isMuted } }));
  });
  
  socket.on('voice:video-status', ({ userId, isVideoEnabled }) => {
    store.dispatch(updateParticipant({ userId, updates: { isVideoEnabled } }));
  });
  
  socket.on('voice:screen-share-status', ({ userId, isSharing }) => {
    store.dispatch(updateParticipant({ userId, updates: { isScreenSharing: isSharing } }));
  });
  
  return socket;
};

/**
 * Get socket instance
 */
export const getSocket = () => socket;

/**
 * Join channel room
 */
export const joinChannelRoom = (channelId) => {
  if (socket) {
    socket.emit('voice-channel:join-room', channelId);
  }
};

/**
 * Leave channel room
 */
export const leaveChannelRoom = (channelId) => {
  if (socket) {
    socket.emit('voice-channel:leave-room', channelId);
  }
};

/**
 * Join channels list room
 */
export const joinChannelsListRoom = () => {
  if (socket) {
    socket.emit('voice-channels:join-list');
  }
};

/**
 * Leave channels list room
 */
export const leaveChannelsListRoom = () => {
  if (socket) {
    socket.emit('voice-channels:leave-list');
  }
};

/**
 * Update speaking status
 */
export const updateSpeakingStatus = (channelId, isSpeaking) => {
  if (socket) {
    socket.emit('voice:speaking-status', { channelId, isSpeaking });
  }
};

/**
 * Update video status
 */
export const updateVideoStatus = (channelId, isVideoEnabled) => {
  if (socket) {
    socket.emit('voice:video-status', { channelId, isVideoEnabled });
  }
};

/**
 * Update screen share status
 */
export const updateScreenShareStatus = (channelId, isSharing) => {
  if (socket) {
    socket.emit('voice:screen-share-status', { channelId, isSharing });
  }
};

/**
 * Disconnect socket
 */
export const disconnectVoiceChannelSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export default {
  initializeVoiceChannelSocket,
  getSocket,
  joinChannelRoom,
  leaveChannelRoom,
  joinChannelsListRoom,
  leaveChannelsListRoom,
  updateSpeakingStatus,
  updateVideoStatus,
  updateScreenShareStatus,
  disconnectVoiceChannelSocket
};
