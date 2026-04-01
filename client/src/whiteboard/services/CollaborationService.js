import socketService from '../../services/socketService';
import colorTeamService from './ColorTeamService';

/**
 * CollaborationService
 * Manages real-time collaborative whiteboard synchronization
 */
class CollaborationService {
  constructor() {
    this.meetingId = null;
    this.userId = null;
    this.userName = null;
    this.isConnected = false;
    this.listeners = new Map();
  }
  
  /**
   * Join whiteboard session
   */
  join(meetingId, userId, userName) {
    // Prevent joining the same session multiple times
    if (this.isConnected && this.meetingId === meetingId && this.userId === userId) {
      console.log('[CollaborationService] Already connected to this session, skipping join');
      return;
    }
    
    // Leave previous session if connected to a different one
    if (this.isConnected && this.meetingId !== meetingId) {
      console.log('[CollaborationService] Leaving previous session before joining new one');
      this.leave();
    }
    
    this.meetingId = meetingId;
    this.userId = userId;
    this.userName = userName;
    
    const socket = socketService.getSocket();
    if (!socket) {
      console.error('[CollaborationService] Socket not available');
      return;
    }
    
    console.log('[CollaborationService] Joining whiteboard session:', {
      meetingId,
      userId,
      userName
    });
    
    // Backend will assign color
    socket.emit('whiteboard:join', {
      meetingId,
      userId,
      userName
    });
    
    this.isConnected = true;
  }
  
  /**
   * Leave whiteboard session
   */
  leave() {
    if (!this.isConnected) return;
    
    const socket = socketService.getSocket();
    if (!socket) return;
    
    console.log('[CollaborationService] Leaving whiteboard session');
    
    socket.emit('whiteboard:leave', {
      meetingId: this.meetingId,
      userId: this.userId,
      userName: this.userName
    });
    
    // Backend will remove user color
    
    this.isConnected = false;
    this.removeAllListeners();
  }
  
  /**
   * Emit drawing action
   */
  emitDraw(action, data) {
    if (!this.isConnected) return;
    
    const socket = socketService.getSocket();
    if (!socket) return;
    
    console.log('[CollaborationService] Emitting draw:', { action, dataKeys: Object.keys(data) });
    
    socket.emit('whiteboard:draw', {
      meetingId: this.meetingId,
      action,
      data
    });
  }
  
  /**
   * Emit object modification
   */
  emitModify(objectId, changes) {
    if (!this.isConnected) return;
    
    const socket = socketService.getSocket();
    if (!socket) return;
    
    socket.emit('whiteboard:modify', {
      meetingId: this.meetingId,
      objectId,
      changes
    });
  }
  
  /**
   * Emit object deletion
   */
  emitDelete(objectId) {
    if (!this.isConnected) return;
    
    const socket = socketService.getSocket();
    if (!socket) return;
    
    socket.emit('whiteboard:delete', {
      meetingId: this.meetingId,
      objectId
    });
  }
  
  /**
   * Emit clear canvas
   */
  emitClear() {
    if (!this.isConnected) return;
    
    const socket = socketService.getSocket();
    if (!socket) return;
    
    socket.emit('whiteboard:clear', {
      meetingId: this.meetingId
    });
  }
  
  /**
   * End session (host only)
   */
  endSession() {
    if (!this.isConnected) return;
    
    const socket = socketService.getSocket();
    if (!socket) return;
    
    socket.emit('whiteboard:end-session', {
      meetingId: this.meetingId
    });
  }
  
  /**
   * Register event listener
   */
  on(event, callback) {
    const socket = socketService.getSocket();
    if (!socket) return;
    
    // Remove existing listener for this event first to prevent duplicates
    this.off(event);
    
    socket.on(event, callback);
    this.listeners.set(event, callback);
  }
  
  /**
   * Remove event listener
   */
  off(event) {
    const socket = socketService.getSocket();
    if (!socket) return;
    
    const callback = this.listeners.get(event);
    if (callback) {
      socket.off(event, callback);
      this.listeners.delete(event);
    }
  }
  
  /**
   * Get current user's color
   */
  getUserColor() {
    return colorTeamService.getUserColor(this.userId);
  }
  
  /**
   * Get all user colors
   */
  getAllUserColors() {
    return colorTeamService.getAllUserColors();
  }
  
  /**
   * Remove all listeners
   */
  removeAllListeners() {
    const socket = socketService.getSocket();
    if (!socket) return;
    
    this.listeners.forEach((callback, event) => {
      socket.off(event, callback);
    });
    
    this.listeners.clear();
  }
}

// Singleton instance
const collaborationService = new CollaborationService();

export default collaborationService;
