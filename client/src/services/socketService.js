import { io } from 'socket.io-client'
import store from '../store'
import { addMessage, updateMessage } from '../store/slices/messageSlice'
import { incrementUnread, updateChat, setTyping } from '../store/slices/chatSlice'
import { addNotification } from '../store/slices/notificationSlice'

// Socket URLs
const LOCAL_SOCKET_URL = 'http://localhost:4000'
const PRODUCTION_SOCKET_URL = 'https://websocket-chat-app-x7xr.onrender.com'

// Check if localhost socket is available
const checkLocalhostSocket = async () => {
  try {
    const response = await fetch('http://localhost:4000/health', {
      method: 'GET',
      signal: AbortSignal.timeout(2000) // 2 second timeout
    })
    return response.ok
  } catch (error) {
    return false
  }
}

// Initialize socket URL
let SOCKET_URL = LOCAL_SOCKET_URL
let isLocalSocketAvailable = false

const initializeSocketUrl = async () => {
  // If explicitly set in .env, use that
  if (import.meta.env.VITE_SOCKET_URL) {
    SOCKET_URL = import.meta.env.VITE_SOCKET_URL
    console.log('[SocketService] Using .env configured URL:', SOCKET_URL)
    return
  }

  // Otherwise, auto-detect
  console.log('[SocketService] Auto-detecting socket backend...')
  isLocalSocketAvailable = await checkLocalhostSocket()
  
  if (isLocalSocketAvailable) {
    SOCKET_URL = LOCAL_SOCKET_URL
    console.log('[SocketService] ✅ Localhost socket detected, using:', SOCKET_URL)
  } else {
    SOCKET_URL = PRODUCTION_SOCKET_URL
    console.log('[SocketService] ⚠️ Localhost socket not available, using production:', SOCKET_URL)
  }
}

class SocketService {
  constructor() {
    this.socket = null
    this.connected = false
    this.wasDisconnected = false
    this.socketUrlInitialized = false
  }

  async connect(token) {
    console.log('[SocketService] connect() called')
    console.log('[SocketService] Token provided:', token ? 'Yes' : 'No')
    console.log('[SocketService] Current connected status:', this.connected)
    console.log('[SocketService] Current socket:', this.socket ? 'exists' : 'null')
    
    if (this.socket && this.connected) {
      console.log('[SocketService] Already connected')
      return
    }

    // Disconnect existing socket if any
    if (this.socket) {
      console.log('[SocketService] Disconnecting existing socket')
      this.socket.disconnect()
      this.socket = null
    }

    // Initialize socket URL if not done yet
    if (!this.socketUrlInitialized) {
      await initializeSocketUrl()
      this.socketUrlInitialized = true
    }
    
    console.log('[SocketService] Attempting to connect to:', SOCKET_URL)
    console.log('[SocketService] Token provided:', token ? 'Yes' : 'No')

    this.socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: Infinity,
      transports: ['websocket', 'polling'],
      upgrade: true,
      timeout: 20000,
    })

    this.setupConnectionListeners(token)
    this.setupEventListeners()
  }

  setupConnectionListeners(token) {
    if (!this.socket) return

    this.socket.on('connect', () => {
      this.connected = true
      console.log('[SocketService] Socket connected successfully')
      console.log('[SocketService] Socket ID:', this.socket.id)
      
      // Emit custom event for reconnection handling
      if (this.wasDisconnected) {
        console.log('[SocketService] Reconnected after disconnect')
        this.wasDisconnected = false
        // Trigger reconnection event for components to rejoin rooms
        window.dispatchEvent(new CustomEvent('socket:reconnected'))
      }
    })

    this.socket.on('connect_error', async (error) => {
      this.connected = false
      console.error('[SocketService] Connection error:', error.message)
      console.error('[SocketService] Error details:', error)
      
      // If localhost fails and we haven't tried production yet, switch to production
      if (SOCKET_URL === LOCAL_SOCKET_URL && !import.meta.env.VITE_SOCKET_URL) {
        console.log('[SocketService] Localhost connection failed, switching to production')
        SOCKET_URL = PRODUCTION_SOCKET_URL
        
        // Disconnect and reconnect with production URL
        if (this.socket) {
          this.socket.disconnect()
        }
        
        // Reconnect with production URL
        this.socket = io(PRODUCTION_SOCKET_URL, {
          auth: { token },
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: Infinity,
          transports: ['websocket', 'polling'],
          upgrade: true,
          timeout: 20000,
        })
        
        // Re-setup event listeners
        this.setupConnectionListeners(token)
        this.setupEventListeners()
      }
    })

    this.socket.on('disconnect', (reason) => {
      this.connected = false
      this.wasDisconnected = true
      console.log('[SocketService] Socket disconnected. Reason:', reason)
      
      if (reason === 'io server disconnect') {
        // Server disconnected the socket, try to reconnect manually
        console.log('[SocketService] Server disconnected, attempting to reconnect...')
        this.socket.connect()
      }
    })

    this.socket.on('reconnect', (attemptNumber) => {
      console.log('[SocketService] Reconnected after', attemptNumber, 'attempts')
    })

    this.socket.on('reconnect_attempt', (attemptNumber) => {
      console.log('[SocketService] Reconnection attempt', attemptNumber)
    })

    this.socket.on('reconnect_error', (error) => {
      console.error('[SocketService] Reconnection error:', error.message)
    })

    this.socket.on('reconnect_failed', () => {
      console.error('[SocketService] Reconnection failed after all attempts')
    })

    this.socket.on('error', (error) => {
      console.error('[SocketService] Socket error:', error)
    })

    // Listen for chat join confirmation
    this.socket.on('chat:joined', (data) => {
      console.log('[SocketService] Successfully joined chat:', data)
    })

    // Listen for chat leave confirmation
    this.socket.on('chat:left', (data) => {
      console.log('[SocketService] Successfully left chat:', data)
    })
  }

  setupEventListeners() {
    console.log('[SocketService] Setting up event listeners')
    
    // Chat events
    this.socket.on('chat:message', (data) => {
      console.log('[SocketService] ===== RECEIVED chat:message EVENT =====')
      console.log('[SocketService] Received chat:message event:', data)
      console.log('[SocketService] chatId:', data.chatId)
      console.log('[SocketService] message:', data.message)
      const { chatId, message } = data
      console.log('[SocketService] Dispatching addMessage to Redux')
      store.dispatch(addMessage({ chatId, message }))
      store.dispatch(incrementUnread(chatId))
      console.log('[SocketService] ===== END chat:message EVENT =====')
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

    // NOTE: chat:typing is handled locally in ChatWindow component via useSocketEvent
    // to avoid Redux overhead for temporary UI state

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
    if (this.socket && this.connected) {
      console.log(`[SocketService] Joining chat: ${chatId}`)
      this.socket.emit('chat:join', chatId)
    } else {
      console.error('[SocketService] Cannot join chat - socket not connected')
    }
  }

  leaveChat(chatId) {
    if (this.socket && this.connected) {
      console.log(`[SocketService] Leaving chat: ${chatId}`)
      this.socket.emit('chat:leave', chatId)
    }
  }

  sendTyping(chatId, isTyping) {
    if (this.socket && this.connected) {
      console.log(`[SocketService] Sending typing indicator: ${chatId}, isTyping: ${isTyping}`)
      this.socket.emit('chat:typing', { chatId, isTyping })
    }
  }

  sendMessage(messageData) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Sending message via socket:', messageData)
      this.socket.emit('chat:message', messageData)
    } else {
      console.error('[SocketService] Cannot send message - socket not connected')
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

  // Get socket instance
  getSocket() {
    return this.socket
  }

  // Check if socket is connected
  isConnected() {
    return this.connected && this.socket?.connected
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
      this.connected = false
    }
  }
}

const socketServiceInstance = new SocketService();

// Make it available globally for debugging
if (typeof window !== 'undefined') {
  window.socketService = socketServiceInstance;
}

export default socketServiceInstance;
