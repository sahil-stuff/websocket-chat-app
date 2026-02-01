import { useEffect, useRef } from 'react'
import socketService from '../services/socketService'

/**
 * Custom hook for voice channel WebSocket events
 * Handles room joining, event listeners, and reconnection
 * 
 * @param {Object} options - Configuration options
 * @param {string} options.channelId - Specific channel ID to join (optional)
 * @param {boolean} options.joinList - Whether to join the channels list room
 * @param {Function} options.onChannelCreated - Handler for channel created event
 * @param {Function} options.onChannelUpdated - Handler for channel updated event
 * @param {Function} options.onChannelDeleted - Handler for channel deleted event
 * @param {Function} options.onUserJoined - Handler for user joined event
 * @param {Function} options.onUserLeft - Handler for user left event
 * @param {Function} options.onInvitationReceived - Handler for invitation received event
 * @param {Function} options.onReconnect - Handler for reconnection event
 */
export function useVoiceChannelSocket(options = {}) {
  const {
    channelId,
    joinList = false,
    onChannelCreated,
    onChannelUpdated,
    onChannelDeleted,
    onUserJoined,
    onUserLeft,
    onInvitationReceived,
    onReconnect
  } = options

  const handlersRef = useRef({
    onChannelCreated,
    onChannelUpdated,
    onChannelDeleted,
    onUserJoined,
    onUserLeft,
    onInvitationReceived,
    onReconnect
  })

  // Update handlers ref when they change
  useEffect(() => {
    handlersRef.current = {
      onChannelCreated,
      onChannelUpdated,
      onChannelDeleted,
      onUserJoined,
      onUserLeft,
      onInvitationReceived,
      onReconnect
    }
  }, [onChannelCreated, onChannelUpdated, onChannelDeleted, onUserJoined, onUserLeft, onInvitationReceived, onReconnect])

  useEffect(() => {
    const socket = socketService.getSocket()
    
    // Join appropriate rooms
    if (socket && socketService.isConnected()) {
      if (joinList) {
        socket.emit('voice-channels:join-list')
      }
      if (channelId) {
        socket.emit('voice-channel:join-room', channelId)
      }
    }

    // Event handlers with ref to avoid stale closures
    const handleChannelCreated = (data) => {
      if (handlersRef.current.onChannelCreated) {
        handlersRef.current.onChannelCreated(data)
      }
    }

    const handleChannelUpdated = (data) => {
      if (handlersRef.current.onChannelUpdated) {
        handlersRef.current.onChannelUpdated(data)
      }
    }

    const handleChannelDeleted = (data) => {
      if (handlersRef.current.onChannelDeleted) {
        handlersRef.current.onChannelDeleted(data)
      }
    }

    const handleUserJoined = (data) => {
      if (handlersRef.current.onUserJoined) {
        handlersRef.current.onUserJoined(data)
      }
    }

    const handleUserLeft = (data) => {
      if (handlersRef.current.onUserLeft) {
        handlersRef.current.onUserLeft(data)
      }
    }

    const handleInvitationReceived = (data) => {
      if (handlersRef.current.onInvitationReceived) {
        handlersRef.current.onInvitationReceived(data)
      }
    }

    // Register event listeners
    socketService.on('voice-channel:created', handleChannelCreated)
    socketService.on('voice-channel:updated', handleChannelUpdated)
    socketService.on('voice-channel:deleted', handleChannelDeleted)
    socketService.on('voice-channel:user-joined', handleUserJoined)
    socketService.on('voice-channel:user-left', handleUserLeft)
    socketService.on('voice-channel:invitation-received', handleInvitationReceived)

    // Handle reconnection
    const handleReconnect = () => {
      const socket = socketService.getSocket()
      if (socket && socketService.isConnected()) {
        // Rejoin rooms
        if (joinList) {
          socket.emit('voice-channels:join-list')
        }
        if (channelId) {
          socket.emit('voice-channel:join-room', channelId)
        }
        
        // Call reconnect handler
        if (handlersRef.current.onReconnect) {
          handlersRef.current.onReconnect()
        }
      }
    }

    window.addEventListener('socket:reconnected', handleReconnect)

    // Cleanup
    return () => {
      const socket = socketService.getSocket()
      if (socket) {
        if (joinList) {
          socket.emit('voice-channels:leave-list')
        }
        if (channelId) {
          socket.emit('voice-channel:leave-room', channelId)
        }
      }

      socketService.off('voice-channel:created', handleChannelCreated)
      socketService.off('voice-channel:updated', handleChannelUpdated)
      socketService.off('voice-channel:deleted', handleChannelDeleted)
      socketService.off('voice-channel:user-joined', handleUserJoined)
      socketService.off('voice-channel:user-left', handleUserLeft)
      socketService.off('voice-channel:invitation-received', handleInvitationReceived)
      window.removeEventListener('socket:reconnected', handleReconnect)
    }
  }, [channelId, joinList])
}

export default useVoiceChannelSocket
