import { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import socketService from '../services/socketService'

/**
 * Custom hook for using Socket.IO events
 * @param {string} event - The event name to listen to
 * @param {function} handler - The event handler function
 * @param {array} deps - Dependencies array for the effect
 */
export function useSocketEvent(event, handler, deps = []) {
  const handlerRef = useRef(handler)
  const wrappedHandlerRef = useRef(null)

  // Update handler ref when handler changes
  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    console.log(`[useSocketEvent] Setting up listener for event: ${event}`)
    console.log(`[useSocketEvent] Socket exists:`, !!socketService.socket)
    console.log(`[useSocketEvent] Socket connected:`, socketService.socket?.connected)
    
    // Create wrapped handler once and store in ref
    const wrappedHandler = (...args) => {
      console.log(`[useSocketEvent] Event received: ${event}`, args)
      handlerRef.current(...args)
    }
    
    // Store in ref so cleanup can access the same function reference
    wrappedHandlerRef.current = wrappedHandler

    if (socketService.socket) {
      console.log(`[useSocketEvent] ✅ Registering listener for: ${event}`)
      socketService.socket.on(event, wrappedHandler)
    } else {
      console.warn(`[useSocketEvent] ⚠️ Socket not available for event: ${event}`)
    }

    return () => {
      console.log(`[useSocketEvent] Cleaning up listener for: ${event}`)
      if (socketService.socket && wrappedHandlerRef.current) {
        socketService.socket.off(event, wrappedHandlerRef.current)
      }
    }
  }, [event, ...deps])
}

/**
 * Hook for managing typing indicators
 * @param {string} chatId - The chat ID
 */
export function useTypingIndicator(chatId) {
  const typingTimeoutRef = useRef(null)

  const sendTyping = (isTyping) => {
    if (!chatId) return

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }

    // Send typing event
    socketService.sendTyping(chatId, isTyping)

    // Auto-stop typing after 3 seconds
    if (isTyping) {
      typingTimeoutRef.current = setTimeout(() => {
        socketService.sendTyping(chatId, false)
      }, 3000)
    }
  }

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
    }
  }, [])

  return sendTyping
}

/**
 * Hook for managing online presence
 */
export function useOnlinePresence() {
  const { user } = useSelector((state) => state.auth)

  useEffect(() => {
    // Send heartbeat every 15 seconds (reduced from 30s to prevent false offline status)
    // Backend grace period is 30s, so 15s gives 2x buffer for network latency
    const heartbeatInterval = setInterval(() => {
      socketService.sendHeartbeat()
    }, 15000)

    // Update presence on visibility change
    const handleVisibilityChange = () => {
      const status = document.hidden ? 'away' : 'online'
      socketService.updatePresence(status)
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    // Set initial presence
    socketService.updatePresence('online')

    return () => {
      clearInterval(heartbeatInterval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      socketService.updatePresence('offline')
    }
  }, [user])
}

/**
 * Hook for joining/leaving chat rooms
 * @param {string} chatId - The chat ID
 */
export function useChatRoom(chatId) {
  const retryCountRef = useRef(0)
  const maxRetries = 10

  useEffect(() => {
    if (!chatId) return

    retryCountRef.current = 0

    // Wait for socket to be connected before joining
    const joinRoom = () => {
      if (socketService.socket && socketService.connected) {
        console.log(`[useChatRoom] Joining chat room: ${chatId}`)
        socketService.joinChat(chatId)
        retryCountRef.current = 0 // Reset on success
      } else {
        retryCountRef.current++
        
        if (retryCountRef.current >= maxRetries) {
          console.error(`[useChatRoom] Failed to join chat after ${maxRetries} attempts. Socket not connected.`)
          console.error('[useChatRoom] Please check:')
          console.error('  1. Backend is running on port 4000')
          console.error('  2. VITE_SOCKET_URL is set correctly in client/.env')
          console.error('  3. Frontend was restarted after .env changes')
          console.error('  4. No CORS or network errors')
          return
        }
        
        console.warn(`[useChatRoom] Socket not connected, retrying in 1s... (attempt ${retryCountRef.current}/${maxRetries})`)
        // Retry after 1 second
        setTimeout(joinRoom, 1000)
      }
    }

    joinRoom()

    return () => {
      if (chatId && socketService.socket && socketService.connected) {
        console.log(`[useChatRoom] Leaving chat room: ${chatId}`)
        socketService.leaveChat(chatId)
      }
    }
  }, [chatId])
}

/**
 * Hook for managing message read receipts
 * @param {string} chatId - The chat ID
 * @param {array} messages - The messages array
 */
export function useReadReceipts(chatId, messages) {
  const { user } = useSelector((state) => state.auth)

  useEffect(() => {
    if (!chatId || !messages?.length) return

    // Mark last message as read when messages change
    const lastMessage = messages[messages.length - 1]
    if (lastMessage && lastMessage.senderId !== user._id && !lastMessage.readBy?.find(r => r.user === user._id)) {
      socketService.socket?.emit('message:read', {
        messageId: lastMessage._id,
        chatId
      })
    }
  }, [chatId, messages, user])
}

export default {
  useSocketEvent,
  useTypingIndicator,
  useOnlinePresence,
  useChatRoom,
  useReadReceipts
}
