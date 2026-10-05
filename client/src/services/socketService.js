import { io } from 'socket.io-client'
import { store } from '../store'
import { addMessage, updateMessage } from '../store/slices/messageSlice'
import { incrementUnread, updateChat, setTyping } from '../store/slices/chatSlice'
import { addNotification, markAsRead, updateUnreadCount } from '../store/slices/notificationSlice'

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
  } else if (!import.meta.env.DEV) {
    SOCKET_URL = PRODUCTION_SOCKET_URL
    console.log('[SocketService] ⚠️ Localhost socket not available, using production:', SOCKET_URL)
  } else {
    SOCKET_URL = LOCAL_SOCKET_URL
    console.log('[SocketService] ⚠️ Localhost socket not detected in DEV mode, keeping local URL:', SOCKET_URL)
  }
}

class SocketService {
  constructor() {
    this.socket = null
    this.connected = false
    this.wasDisconnected = false
    this.socketUrlInitialized = false
    this.lastPresenceBroadcast = 0
    this.PRESENCE_DEBOUNCE = 5000 // 5 seconds debounce for presence updates
    this.pendingMessages = [] // Queue for unacknowledged messages
    this.readinessPromise = null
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
      reconnectionDelayMax: 30000,
      reconnectionAttempts: Infinity,
      transports: ['websocket', 'polling'],
      upgrade: true,
      timeout: 20000,
    })

    this.setupConnectionListeners(token)
    this.setupEventListeners()
    
    // Force check connection status after a short delay
    setTimeout(() => {
      if (this.socket && this.socket.connected && !this.connected) {
        console.log('[SocketService] Socket connected but flag not set, fixing...')
        this.connected = true
        console.log('[SocketService] Socket ID:', this.socket.id)
      }
    }, 1000)
  }

  setupConnectionListeners(token) {
    if (!this.socket) return

    this.socket.on('connect', () => {
      this.connected = true
      console.log('[SocketService] ✅ Socket connected successfully')
      console.log('[SocketService] Socket ID:', this.socket.id)
      console.log('[SocketService] Connected flag set to:', this.connected)
      
      // Emit custom event for reconnection handling
      if (this.wasDisconnected) {
        console.log('[SocketService] Reconnected after disconnect')
        this.wasDisconnected = false
        // Flush any messages that failed during disconnect
        this.flushPendingMessages()
        // Trigger reconnection event for components to rejoin rooms
        window.dispatchEvent(new CustomEvent('socket:reconnected'))
      }
    })

    this.socket.on('connect_error', async (error) => {
      this.connected = false
      console.error('[SocketService] Connection error:', error.message)
      console.error('[SocketService] Error details:', error)
      
      // If localhost fails and we haven't tried production yet (only in non-DEV mode)
      if (SOCKET_URL === LOCAL_SOCKET_URL && !import.meta.env.VITE_SOCKET_URL && !import.meta.env.DEV) {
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

    // Handle token expiry from server
    this.socket.on('auth:token-expired', () => {
      console.warn('[SocketService] Token expired — attempting refresh')
      const token = localStorage.getItem('token')
      if (token) {
        this.socket.emit('auth:refresh', { token })
      } else {
        console.error('[SocketService] No token available for refresh — disconnecting')
        this.socket.disconnect()
        window.dispatchEvent(new CustomEvent('auth:session-expired'))
      }
    })

    // Handle successful token refresh
    this.socket.on('auth:refreshed', () => {
      console.log('[SocketService] Token refreshed successfully')
    })
  }

  setupEventListeners() {
    if (!this.socket) return
    
    // Remove all existing listeners to prevent duplicates
    this.socket.removeAllListeners()
    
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

    this.socket.on('message:reaction-updated', (data) => {
      const { messageId, chatId, reactions } = data
      store.dispatch(updateMessage({
        chatId,
        messageId,
        updates: { reactions }
      }))
    })

    this.socket.on('message:deleted-for-everyone', (data) => {
      const { messageId, chatId } = data
      store.dispatch(deleteMessage({
        chatId,
        messageId
      }))
    })

    this.socket.on('message:edited', (data) => {
      const { messageId, chatId, content } = data
      store.dispatch(updateMessage({
        chatId,
        messageId,
        updates: { content, isEdited: true }
      }))
    })

    // NOTE: chat:typing is handled locally in ChatWindow component via useSocketEvent
    // to avoid Redux overhead for temporary UI state

    // ==================== Enterprise Group Events ====================
    
    // Group message events
    this.socket.on('group:message:new', (data) => {
      console.log('[SocketService] New group message:', data)
      const { groupId, message } = data
      store.dispatch(addMessage({ chatId: groupId, message }))
      store.dispatch(incrementUnread(groupId))
      window.dispatchEvent(new CustomEvent('group:message:new', { detail: data }))
    })

    this.socket.on('group:message:edited', (data) => {
      console.log('[SocketService] Group message edited:', data)
      const { groupId, messageId, content } = data
      store.dispatch(updateMessage({ chatId: groupId, messageId, updates: { content, isEdited: true } }))
      window.dispatchEvent(new CustomEvent('group:message:edited', { detail: data }))
    })

    this.socket.on('group:message:deleted', (data) => {
      console.log('[SocketService] Group message deleted:', data)
      const { groupId, messageId } = data
      store.dispatch(updateMessage({ chatId: groupId, messageId, updates: { isDeleted: true } }))
      window.dispatchEvent(new CustomEvent('group:message:deleted', { detail: data }))
    })

    this.socket.on('group:message:reaction', (data) => {
      console.log('[SocketService] Group message reaction:', data)
      window.dispatchEvent(new CustomEvent('group:message:reaction', { detail: data }))
    })

    this.socket.on('group:message:mention', (data) => {
      console.log('[SocketService] Mentioned in group:', data)
      window.dispatchEvent(new CustomEvent('group:message:mention', { detail: data }))
    })

    this.socket.on('group:message:mention-all', (data) => {
      console.log('[SocketService] @all mention in group:', data)
      window.dispatchEvent(new CustomEvent('group:message:mention-all', { detail: data }))
    })

    // Group member events
    this.socket.on('group:member:added', (data) => {
      console.log('[SocketService] Member added to group:', data)
      window.dispatchEvent(new CustomEvent('group:member:added', { detail: data }))
    })

    this.socket.on('group:member:removed', (data) => {
      console.log('[SocketService] Member removed from group:', data)
      window.dispatchEvent(new CustomEvent('group:member:removed', { detail: data }))
    })

    this.socket.on('group:member:role-changed', (data) => {
      console.log('[SocketService] Member role changed:', data)
      window.dispatchEvent(new CustomEvent('group:member:role-changed', { detail: data }))
    })

    this.socket.on('group:member:online', (data) => {
      console.log('[SocketService] Group member came online:', data)
      window.dispatchEvent(new CustomEvent('group:member:online', { detail: data }))
    })

    this.socket.on('group:member:offline', (data) => {
      console.log('[SocketService] Group member went offline:', data)
      window.dispatchEvent(new CustomEvent('group:member:offline', { detail: data }))
    })

    // Group typing indicator
    this.socket.on('group:typing', (data) => {
      console.log('[SocketService] Group typing indicator:', data)
      const { groupId, userId, userName, isTyping } = data
      store.dispatch(setTyping({ chatId: groupId, userId, userName, isTyping }))
      window.dispatchEvent(new CustomEvent('group:typing', { detail: data }))
    })

    // Group read receipts
    this.socket.on('group:message:read-receipt', (data) => {
      console.log('[SocketService] Group message read receipt:', data)
      window.dispatchEvent(new CustomEvent('group:message:read-receipt', { detail: data }))
    })

    // Group updates
    this.socket.on('group:updated', (data) => {
      console.log('[SocketService] Group updated:', data)
      const { groupId, updates } = data
      store.dispatch(updateChat({ chatId: groupId, updates }))
      window.dispatchEvent(new CustomEvent('group:updated', { detail: data }))
    })

    // Legacy group events (for backward compatibility)
    this.socket.on('group:message', (data) => {
      const { groupId, message } = data
      store.dispatch(addMessage({ chatId: groupId, message }))
      store.dispatch(incrementUnread(groupId))
    })

    this.socket.on('group:user-joined', (data) => {
      const { groupId } = data
      store.dispatch(updateChat({
        chatId: groupId,
        updates: { lastActivity: new Date().toISOString() }
      }))
    })

    this.socket.on('group:user-left', (data) => {
      const { groupId } = data
      store.dispatch(updateChat({
        chatId: groupId,
        updates: { lastActivity: new Date().toISOString() }
      }))
    })

    // Friend request events - CRITICAL FOR REAL-TIME UPDATES
    this.socket.on('friend:request-received', (data) => {
      console.log('[SocketService] Friend request received:', data)
      // Dispatch custom event for components to listen
      window.dispatchEvent(new CustomEvent('friend:request-received', { detail: data }))
    })

    this.socket.on('friend:request-accepted', (data) => {
      console.log('[SocketService] Friend request accepted:', data)
      // Dispatch custom event for components to listen
      window.dispatchEvent(new CustomEvent('friend:request-accepted', { detail: data }))
    })

    this.socket.on('friend:removed', (data) => {
      console.log('[SocketService] Friend removed:', data)
      // Dispatch custom event for components to listen
      window.dispatchEvent(new CustomEvent('friend:removed', { detail: data }))
    })

    // Presence events - REAL-TIME ONLINE STATUS
    this.socket.on('user:online', (data) => {
      console.log('[SocketService] User came online:', data)
      // Dispatch directly to Redux store for reliable state update
      store.dispatch({ type: 'presence/setUserOnline', payload: data.userId })
    })

    this.socket.on('user:offline', (data) => {
      console.log('[SocketService] User went offline:', data)
      // Dispatch directly to Redux store for reliable state update
      store.dispatch({ type: 'presence/setUserOffline', payload: { userId: data.userId, lastSeen: data.lastSeen } })
    })

    // Follow/Unfollow events - REAL-TIME FOLLOWER UPDATES
    this.socket.on('user:followed', (data) => {
      console.log('[SocketService] User followed:', data)
      // Dispatch custom event for components to listen
      window.dispatchEvent(new CustomEvent('user:followed', { detail: data }))
    })

    this.socket.on('user:unfollowed', (data) => {
      console.log('[SocketService] User unfollowed:', data)
      // Dispatch custom event for components to listen
      window.dispatchEvent(new CustomEvent('user:unfollowed', { detail: data }))
    })

    // Call events - FOR VOICE/VIDEO CALLS
    this.socket.on('call:incoming', (data) => {
      console.log('[SocketService] Incoming call:', data)
      // Dispatch custom event for call UI
      window.dispatchEvent(new CustomEvent('call:incoming', { detail: data }))
    })

    this.socket.on('call:accepted', (data) => {
      console.log('[SocketService] Call accepted:', data)
      window.dispatchEvent(new CustomEvent('call:accepted', { detail: data }))
    })

    this.socket.on('call:rejected', (data) => {
      console.log('[SocketService] Call rejected:', data)
      window.dispatchEvent(new CustomEvent('call:rejected', { detail: data }))
    })

    this.socket.on('call:ended', (data) => {
      console.log('[SocketService] Call ended:', data)
      window.dispatchEvent(new CustomEvent('call:ended', { detail: data }))
    })

    this.socket.on('call:offer', (data) => {
      console.log('[SocketService] Call offer received:', data)
      window.dispatchEvent(new CustomEvent('call:offer', { detail: data }))
    })

    this.socket.on('call:answer', (data) => {
      console.log('[SocketService] Call answer received:', data)
      window.dispatchEvent(new CustomEvent('call:answer', { detail: data }))
    })

    this.socket.on('call:ice-candidate', (data) => {
      console.log('[SocketService] ICE candidate received:', data)
      window.dispatchEvent(new CustomEvent('call:ice-candidate', { detail: data }))
    })

    // ==================== Group Call Events ====================

    // Incoming group call ring (sent to all members when someone initiates)
    this.socket.on('group:call:incoming', (data) => {
      console.log('[SocketService] 📞 Incoming group call:', data)
      window.dispatchEvent(new CustomEvent('group:call:incoming', { detail: data }))
    })

    // Confirmed to the caller that their call was initiated and callId assigned
    this.socket.on('group:call:initiated', (data) => {
      console.log('[SocketService] ✅ Group call initiated:', data)
      window.dispatchEvent(new CustomEvent('group:call:initiated', { detail: data }))
    })

    // A member accepted and joined the call (sent to caller)
    this.socket.on('group:call:member-joined', (data) => {
      console.log('[SocketService] 👤 Group call member joined:', data)
      window.dispatchEvent(new CustomEvent('group:call:member-joined', { detail: data }))
    })

    // A member declined the ring (sent to caller)
    this.socket.on('group:call:member-declined', (data) => {
      console.log('[SocketService] ❌ Group call member declined:', data)
      window.dispatchEvent(new CustomEvent('group:call:member-declined', { detail: data }))
    })

    // Call ended / ring cancelled (dismiss pending incoming ring modals)
    this.socket.on('group:call:ring-cancelled', (data) => {
      console.log('[SocketService] 🔕 Group call ring cancelled:', data)
      window.dispatchEvent(new CustomEvent('group:call:ring-cancelled', { detail: data }))
    })

    // Full participant roster sent after joining/rejoining a call
    this.socket.on('group:call:participants', (data) => {
      console.log('[SocketService] 👥 Group call roster received:', data)
      window.dispatchEvent(new CustomEvent('group:call:participants', { detail: data }))
    })

    // In-call participant events (dispatched to window for GroupCallModal)
    this.socket.on('group:call:user-joined', (data) => {
      console.log('[SocketService] 📞 User joined group call:', data)
      window.dispatchEvent(new CustomEvent('group:call:user-joined', { detail: data }))
    })

    this.socket.on('group:call:user-left', (data) => {
      console.log('[SocketService] 📵 User left group call:', data)
      window.dispatchEvent(new CustomEvent('group:call:user-left', { detail: data }))
    })

    this.socket.on('group:call:audio-toggled', (data) => {
      window.dispatchEvent(new CustomEvent('group:call:audio-toggled', { detail: data }))
    })

    this.socket.on('group:call:video-toggled', (data) => {
      window.dispatchEvent(new CustomEvent('group:call:video-toggled', { detail: data }))
    })

    this.socket.on('group:call:ended', (data) => {
      console.log('[SocketService] 📵 Group call ended:', data)
      window.dispatchEvent(new CustomEvent('group:call:ended', { detail: data }))
    })

    // WebRTC signaling for group calls
    this.socket.on('group:call:offer', (data) => {
      window.dispatchEvent(new CustomEvent('group:call:offer', { detail: data }))
    })

    this.socket.on('group:call:answer', (data) => {
      window.dispatchEvent(new CustomEvent('group:call:answer', { detail: data }))
    })

    this.socket.on('group:call:ice-candidate', (data) => {
      window.dispatchEvent(new CustomEvent('group:call:ice-candidate', { detail: data }))
    })



    // Dating events - REAL-TIME DATING NOTIFICATIONS
    this.socket.on('dating:like_received', (data) => {
      console.log('[SocketService] Like received:', data)
      window.dispatchEvent(new CustomEvent('dating:like_received', { detail: data }))
    })

    this.socket.on('dating:super_like_received', (data) => {
      console.log('[SocketService] Super like received:', data)
      window.dispatchEvent(new CustomEvent('dating:super_like_received', { detail: data }))
    })

    this.socket.on('dating:match', (data) => {
      console.log('[SocketService] New match:', data)
      window.dispatchEvent(new CustomEvent('dating:match', { detail: data }))
    })

    this.socket.on('dating:profile_view', (data) => {
      console.log('[SocketService] Profile viewed:', data)
      window.dispatchEvent(new CustomEvent('dating:profile_view', { detail: data }))
    })

    // Notification events - ONLY ONE LISTENER for notification:new
    this.socket.on('notification:new', (notification) => {
      store.dispatch(addNotification(notification))
    })

    this.socket.on('notification:read', (data) => {
      const { notificationId } = data
      if (notificationId) {
        store.dispatch(markAsRead(notificationId))
      }
    })

    this.socket.on('notification:count:result', (data) => {
      const { count } = data
      if (typeof count === 'number') {
        store.dispatch(updateUnreadCount(count))
      }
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

  sendTyping(chatId, isTyping, typingType = 'text') {
    console.log('[SocketService] ===== sendTyping CALLED =====')
    console.log('[SocketService] chatId:', chatId)
    console.log('[SocketService] isTyping:', isTyping)
    console.log('[SocketService] typingType:', typingType)
    console.log('[SocketService] this.socket exists:', !!this.socket)
    console.log('[SocketService] this.connected:', this.connected)
    console.log('[SocketService] this.socket.connected:', this.socket?.connected)
    
    if (this.socket && this.connected) {
      console.log('[SocketService] ✅ EMITTING chat:typing event')
      this.socket.emit('chat:typing', { chatId, isTyping, typingType })
      console.log('[SocketService] ✅ EVENT EMITTED TO BACKEND')
    } else {
      console.error('[SocketService] ❌ CANNOT SEND - Socket not connected!')
      console.error('[SocketService] Socket exists:', !!this.socket)
      console.error('[SocketService] Connected flag:', this.connected)
      console.error('[SocketService] Actual socket.connected:', this.socket?.connected)
    }
  }

  sendMessage(messageData) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Sending message via socket:', messageData)
      this.socket.emit('chat:message', messageData, (response) => {
        if (response && response.success) {
          console.log('[SocketService] Message acknowledged:', response.messageId)
        } else {
          console.warn('[SocketService] Message not acknowledged, queuing for retry')
          this.pendingMessages.push(messageData)
        }
      })
      // Timeout fallback: if no ack in 5 seconds, queue for retry
      const timeoutId = setTimeout(() => {
        // Only queue if still no ack (check by content match)
        if (this.pendingMessages.indexOf(messageData) === -1) {
          this.pendingMessages.push(messageData)
        }
      }, 5000)
      // Clear timeout if ack arrives (handled in callback above)
      this.socket.once('chat:message', () => clearTimeout(timeoutId))
    } else {
      console.warn('[SocketService] Socket not connected — queuing message for retry')
      this.pendingMessages.push(messageData)
    }
  }

  flushPendingMessages() {
    if (!this.pendingMessages.length) return
    console.log(`[SocketService] Flushing ${this.pendingMessages.length} pending messages`)
    const messages = [...this.pendingMessages]
    this.pendingMessages = []
    messages.forEach(msg => this.sendMessage(msg))
  }

  // ==================== Group Methods ====================
  
  // Join group room
  joinGroup(groupId) {
    if (this.socket && this.connected) {
      console.log(`[SocketService] Joining group: ${groupId}`)
      this.socket.emit('group:join', { groupId })
    } else {
      console.error('[SocketService] Cannot join group - socket not connected')
    }
  }

  // Leave group room
  leaveGroup(groupId) {
    if (this.socket && this.connected) {
      console.log(`[SocketService] Leaving group: ${groupId}`)
      this.socket.emit('group:leave', { groupId })
    }
  }

  // Send group message
  sendGroupMessage(groupId, messageData) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Sending group message:', { groupId, messageData })
      this.socket.emit('group:message:send', { groupId, ...messageData })
    } else {
      console.error('[SocketService] Cannot send group message - socket not connected')
    }
  }

  // Send typing indicator
  sendGroupTyping(groupId, isTyping) {
    if (this.socket && this.connected) {
      const event = isTyping ? 'group:typing:start' : 'group:typing:stop'
      console.log(`[SocketService] Sending group typing: ${event}`, groupId)
      this.socket.emit(event, { groupId })
    }
  }

  // Mark group message as read
  markGroupMessageAsRead(groupId, messageId) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Marking group message as read:', { groupId, messageId })
      this.socket.emit('group:message:read', { groupId, messageId })
    }
  }

  // Edit group message
  editGroupMessage(groupId, messageId, content) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Editing group message:', { groupId, messageId })
      this.socket.emit('group:message:edit', { groupId, messageId, content })
    }
  }

  // Delete group message
  deleteGroupMessage(groupId, messageId) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Deleting group message:', { groupId, messageId })
      this.socket.emit('group:message:delete', { groupId, messageId })
    }
  }

  // React to group message
  reactToGroupMessage(groupId, messageId, emoji) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Reacting to group message:', { groupId, messageId, emoji })
      this.socket.emit('group:message:react', { groupId, messageId, emoji })
    }
  }

  // Remove reaction from group message
  unreactToGroupMessage(groupId, messageId, emoji) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Removing reaction from group message:', { groupId, messageId, emoji })
      this.socket.emit('group:message:unreact', { groupId, messageId, emoji })
    }
  }

  // Presence methods
  updatePresence(status, customMessage) {
    if (this.socket) {
      // Debounce presence updates to prevent flooding
      const now = Date.now()
      if (now - this.lastPresenceBroadcast < this.PRESENCE_DEBOUNCE) {
        console.log('[SocketService] Presence update debounced (too frequent)')
        return
      }
      this.lastPresenceBroadcast = now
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

  // Notification methods
  markNotificationAsRead(notificationId) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Marking notification as read:', notificationId);
      this.socket.emit('notification:read', { notificationId });
    }
  }

  markAllNotificationsAsRead() {
    if (this.socket && this.connected) {
      console.log('[SocketService] Marking all notifications as read');
      this.socket.emit('notification:read-all');
    }
  }

  deleteNotification(notificationId) {
    if (this.socket && this.connected) {
      console.log('[SocketService] Deleting notification:', notificationId);
      this.socket.emit('notification:delete', { notificationId });
    }
  }

  requestNotificationCount() {
    if (this.socket && this.connected) {
      console.log('[SocketService] Requesting notification count');
      this.socket.emit('notification:count');
    }
  }

  /**
   * Idempotent socket readiness waiter.
   * Shared among concurrent callers until connection resolves or fails.
   */
  async waitForSocketReady(timeoutMs = 7000) {
    if (this.socket && this.socket.connected) {
      this.connected = true;
      return this.socket;
    }

    if (this.readinessPromise) {
      return this.readinessPromise;
    }

    this.readinessPromise = new Promise((resolve, reject) => {
      let timer = null;

      const cleanup = () => {
        if (timer) clearTimeout(timer);
        if (this.socket) {
          this.socket.off('connect', onConnect);
          this.socket.off('connect_error', onConnectError);
        }
        this.readinessPromise = null;
      };

      const onConnect = () => {
        this.connected = true;
        const sock = this.socket;
        cleanup();
        resolve(sock);
      };

      const onConnectError = (err) => {
        if (!this.socket || !this.socket.io?.reconnection()) {
          cleanup();
          reject(err || new Error('Socket connection error'));
        }
      };

      timer = setTimeout(() => {
        cleanup();
        reject(new Error('Socket connection timeout'));
      }, timeoutMs);

      if (!this.socket) {
        const token = typeof localStorage !== 'undefined' ? localStorage.getItem('token') : null;
        this.connect(token).catch((err) => {
          cleanup();
          reject(err);
        });
      } else if (this.socket.connected) {
        onConnect();
        return;
      }

      if (this.socket) {
        this.socket.once('connect', onConnect);
        this.socket.once('connect_error', onConnectError);
      }
    });

    return this.readinessPromise;
  }

  // Get socket instance
  getSocket() {
    return this.socket
  }

  // Check if socket is connected
  isConnected() {
    // Check both our flag and the actual socket connection status
    const actuallyConnected = this.socket?.connected || false
    
    // If socket is connected but our flag isn't set, update it
    if (actuallyConnected && !this.connected) {
      console.log('[SocketService] Detected connected socket, updating flag')
      this.connected = true
    }
    
    return this.connected && actuallyConnected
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
