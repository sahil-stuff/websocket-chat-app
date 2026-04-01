/**
 * useOnlineStatus Hook
 * 
 * Listens for real-time online/offline status updates via WebSocket
 * and provides a way to track user online status (IMMEDIATE updates, no debouncing)
 * 
 * @module hooks/useOnlineStatus
 */

import { useState, useEffect } from 'react'
import socketService from '../services/socketService'

/**
 * Track online status for a specific user
 * @param {string} userId - User ID to track
 * @param {boolean} initialStatus - Initial online status
 * @returns {boolean} Current online status
 */
export function useUserOnlineStatus(userId, initialStatus = false) {
  const [isOnline, setIsOnline] = useState(initialStatus)

  useEffect(() => {
    if (!userId) return

    // Listen for user coming online - IMMEDIATE update
    const handleUserOnline = (event) => {
      if (event.detail.userId === userId) {
        console.log(`[useOnlineStatus] User ${userId} is now online`)
        setIsOnline(true) // ✅ IMMEDIATE
      }
    }

    // Listen for user going offline - IMMEDIATE update
    const handleUserOffline = (event) => {
      if (event.detail.userId === userId) {
        console.log(`[useOnlineStatus] User ${userId} is now offline`)
        setIsOnline(false) // ✅ IMMEDIATE
      }
    }

    // Listen for status updates - IMMEDIATE update
    const handleUserStatus = (event) => {
      if (event.detail.userId === userId) {
        const status = event.detail.status
        console.log(`[useOnlineStatus] User ${userId} status: ${status}`)
        const isOnlineStatus = status === 'online' || status === 'away' || status === 'busy'
        setIsOnline(isOnlineStatus) // ✅ IMMEDIATE
      }
    }

    window.addEventListener('user:online', handleUserOnline)
    window.addEventListener('user:offline', handleUserOffline)
    window.addEventListener('user:status', handleUserStatus)

    return () => {
      window.removeEventListener('user:online', handleUserOnline)
      window.removeEventListener('user:offline', handleUserOffline)
      window.removeEventListener('user:status', handleUserStatus)
    }
  }, [userId])

  return isOnline
}

/**
 * Track online status for multiple users (IMMEDIATE updates, no debouncing)
 * @param {Array<{_id: string, isOnline: boolean}>} users - Array of users
 * @returns {Map<string, boolean>} Map of userId to online status
 */
export function useMultipleUsersOnlineStatus(users = []) {
  const [onlineStatusMap, setOnlineStatusMap] = useState(() => {
    const map = new Map()
    users.forEach(user => {
      if (user._id) {
        map.set(user._id, user.isOnline || false)
      }
    })
    return map
  })

  // Update map when users change - using useMemo-like approach
  useEffect(() => {
    setOnlineStatusMap(prevMap => {
      const newMap = new Map()
      users.forEach(user => {
        if (user._id) {
          // Preserve real-time status if we have it, otherwise use user's status
          const hasRealtimeStatus = prevMap.has(user._id)
          newMap.set(user._id, hasRealtimeStatus ? prevMap.get(user._id) : (user.isOnline || false))
        }
      })
      return newMap
    })
  }, [users.length, users.map(u => u._id).join(',')]) // Only update when user IDs change

  useEffect(() => {
    // Listen for user coming online - IMMEDIATE update
    const handleUserOnline = (event) => {
      const userId = event.detail.userId
      console.log(`[useOnlineStatus] User ${userId} came online`)
      setOnlineStatusMap(prev => {
        const newMap = new Map(prev)
        newMap.set(userId, true) // ✅ IMMEDIATE
        return newMap
      })
    }

    // Listen for user going offline - IMMEDIATE update
    const handleUserOffline = (event) => {
      const userId = event.detail.userId
      console.log(`[useOnlineStatus] User ${userId} went offline`)
      setOnlineStatusMap(prev => {
        const newMap = new Map(prev)
        newMap.set(userId, false) // ✅ IMMEDIATE
        return newMap
      })
    }

    // Listen for status updates - IMMEDIATE update
    const handleUserStatus = (event) => {
      const { userId, status } = event.detail
      console.log(`[useOnlineStatus] User ${userId} status: ${status}`)
      const isOnline = status === 'online' || status === 'away' || status === 'busy'
      setOnlineStatusMap(prev => {
        const newMap = new Map(prev)
        newMap.set(userId, isOnline) // ✅ IMMEDIATE
        return newMap
      })
    }

    window.addEventListener('user:online', handleUserOnline)
    window.addEventListener('user:offline', handleUserOffline)
    window.addEventListener('user:status', handleUserStatus)

    return () => {
      window.removeEventListener('user:online', handleUserOnline)
      window.removeEventListener('user:offline', handleUserOffline)
      window.removeEventListener('user:status', handleUserStatus)
    }
  }, [])

  return onlineStatusMap
}

/**
 * Get online status for a user from the map
 * @param {Map<string, boolean>} onlineStatusMap - Map from useMultipleUsersOnlineStatus
 * @param {string} userId - User ID to check
 * @param {boolean} fallback - Fallback value if not in map
 * @returns {boolean} Online status
 */
export function getOnlineStatus(onlineStatusMap, userId, fallback = false) {
  return onlineStatusMap.has(userId) ? onlineStatusMap.get(userId) : fallback
}

export default useUserOnlineStatus
