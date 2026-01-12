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

  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    const wrappedHandler = (...args) => {
      handlerRef.current(...args)
    }

    if (socketService.socket) {
      socketService.socket.on(event, wrappedHandler)
    }

    return () => {
      if (socketService.socket) {
        socketService.socket.off(event, wrappedHandler)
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
    // Send heartbeat every 30 seconds
    const heartbeatInterval = setInterval(() => {
      socketService.sendHeartbeat()
    }, 30000)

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
  useEffect(() => {
    if (chatId) {
      socketService.joinChat(chatId)
    }

    return () => {
      if (chatId) {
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
