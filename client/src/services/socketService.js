import { io } from 'socket.io-client'
import store from '../store'
import { addMessage, updateMessage } from '../store/slices/messageSlice'
import { incrementUnread, updateChat, setTyping } from '../store/slices/chatSlice'
import { addNotification } from '../store/slices/notificationSlice'

class SocketService {
  constructor() {
    this.socket = null
    this.connected = false
  }

  connect(token) {
    if (this.connected) return

    const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000'

    this.socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    })

    this.socket.on('connect', () => {
      this.connected = true
    })

    this.socket.on('disconnect', () => {
      this.connected = false
    })

    this.setupEventListeners()
  }

  setupEventListeners() {
    // Chat events
    this.socket.on('chat:message', (data) => {
      const { chatId, message } = data
      store.dispatch(addMessage({ chatId, message }))
      store.dispatch(incrementUnread(chatId))
    })

    this.socket.on('message:read', (data) => {
      const { messageId, chatId, userId, readAt } = data
      store.dispatch(updateMessage({
        chatId,
        messageId,
        updates: { readBy: [{ user: userId, readAt }] }
      }))
    })

    this.socket.on('message:reaction', (data) => {
      const { messageId, chatId, userId, emoji } = data
      store.dispatch(updateMessage({
        chatId,
        messageId,
        updates: { reactions: [{ user: userId, emoji }] }
      }))
    })

    this.socket.on('message:deleted', (data) => {
      const { messageId, chatId } = data
      store.dispatch(updateMessage({
        chatId,
        messageId,
        updates: { isDeleted: true }
      }))
    })

    this.socket.on('chat:typing', (data) => {
      const { chatId, userId, userName, isTyping } = data
      store.dispatch(setTyping({ chatId, userId, userName, isTyping }))
    })

    // Group events
    this.socket.on('group:message', (data) => {
      const { groupId, message } = data
      store.dispatch(addMessage({ chatId: groupId, message }))
      store.dispatch(incrementUnread(groupId))
    })

    this.socket.on('group:typing', (data) => {
      const { groupId, userId, userName, isTyping } = data
      store.dispatch(setTyping({ chatId: groupId, userId, userName, isTyping }))
    })

    this.socket.on('group:user-joined', (data) => {
      const { groupId, user } = data
      store.dispatch(updateChat({ 
        chatId: groupId, 
        updates: { lastActivity: new Date().toISOString() }
      }))
    })

    this.socket.on('group:user-left', (data) => {
      const { groupId, userId } = data
      store.dispatch(updateChat({ 
        chatId: groupId, 
        updates: { lastActivity: new Date().toISOString() }
      }))
    })

    // Notification events
    this.socket.on('notification', (notification) => {
      store.dispatch(addNotification(notification))
    })

    // Presence events
    this.socket.on('user:online', (data) => {
      // User online event received
    })

    this.socket.on('user:offline', (data) => {
      // User offline event received
    })

    // Error events
    this.socket.on('error', (error) => {
      console.error('Socket error:', error)
    })
  }

  // Chat methods
  joinChat(chatId) {
    if (this.socket) {
      this.socket.emit('chat:join', chatId)
    }
  }

  leaveChat(chatId) {
    if (this.socket) {
      this.socket.emit('chat:leave', chatId)
    }
  }

  sendTyping(chatId, isTyping) {
    if (this.socket) {
      this.socket.emit('chat:typing', { chatId, isTyping })
    }
  }

  sendMessage(messageData) {
    if (this.socket) {
      this.socket.emit('chat:message', messageData)
    }
  }

  // Group methods
  joinGroup(groupId) {
    if (this.socket) {
      this.socket.emit('join-group', groupId)
    }
  }

  leaveGroup(groupId) {
    if (this.socket) {
      this.socket.emit('leave-group', groupId)
    }
  }

  sendGroupTyping(groupId, isTyping) {
    if (this.socket) {
      this.socket.emit('group:typing', { groupId, isTyping })
    }
  }

  sendGroupMessage(messageData) {
    if (this.socket) {
      this.socket.emit('group:message', messageData)
    }
  }

  // Presence methods
  updatePresence(status, customMessage) {
    if (this.socket) {
      this.socket.emit('presence:update', { status, customMessage })
    }
  }

  sendHeartbeat() {
    if (this.socket) {
      this.socket.emit('presence:heartbeat')
    }
  }

  // Call methods
  initiateCall(recipientId, callType, offer) {
    if (this.socket) {
      this.socket.emit('call:initiate', { recipientId, callType, offer })
    }
  }

  acceptCall(callId, answer) {
    if (this.socket) {
      this.socket.emit('call:accept', { callId, answer })
    }
  }

  rejectCall(callId, reason) {
    if (this.socket) {
      this.socket.emit('call:reject', { callId, reason })
    }
  }

  endCall(callId) {
    if (this.socket) {
      this.socket.emit('call:end', { callId })
    }
  }

  sendIceCandidate(recipientId, candidate) {
    if (this.socket) {
      this.socket.emit('call:ice-candidate', { recipientId, candidate })
    }
  }

  // Generic emit method for custom events
  emit(event, data) {
    if (this.socket) {
      this.socket.emit(event, data)
    }
  }

  // Generic on method for listening to custom events
  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback)
    }
  }

  // Generic off method for removing event listeners
  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback)
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
      this.connected = false
    }
  }
}

export default new SocketService()
