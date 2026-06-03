import socketService from './socketService';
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
let listenersRegistered = false;

/**
 * Initialize voice channel WebSocket connection
 * Uses the existing socket from socketService instead of creating a new one
 */
export const initializeVoiceChannelSocket = () => {
  // Get the existing socket from socketService
  socket = socketService.getSocket();
  
  if (!socket) {
    console.error('[VoiceChannel Socket] Main socket not available');
    return null;
  }
  
  // Only register listeners once
  if (listenersRegistered) {
    console.log('[VoiceChannel Socket] Listeners already registered');
    return socket;
  }
  
  console.log('[VoiceChannel Socket] Registering event listeners on main socket');
  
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
  
  listenersRegistered = true;
  console.log('[VoiceChannel Socket] Event listeners registered successfully');
  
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
 * Note: This doesn't actually disconnect the main socket, just clears the reference
 */
export const disconnectVoiceChannelSocket = () => {
  if (socket && listenersRegistered) {
    // Remove voice channel event listeners
    socket.off('voice-channel:created');
    socket.off('voice-channel:updated');
    socket.off('voice-channel:deleted');
    socket.off('voice-channel:user-joined');
    socket.off('voice-channel:user-left');
    socket.off('voice:speaking-status');
    socket.off('voice:user-muted');
    socket.off('voice:video-status');
    socket.off('voice:screen-share-status');
    
    listenersRegistered = false;
    console.log('[VoiceChannel Socket] Event listeners removed');
  }
  socket = null;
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
