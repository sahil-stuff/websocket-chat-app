import { useState, useEffect } from 'react'
import { useSocketEvent } from '../../hooks/useSocket'

/**
 * OnlineStatusIndicator - Shows real-time online status with pulse animation
 * @param {string} userId - The user ID to check status for
 * @param {string} size - Size variant: 'sm', 'md', 'lg'
 * @param {boolean} showText - Whether to show "Online" text
 */
export default function OnlineStatusIndicator({ userId, size = 'sm', showText = false }) {
  const [isOnline, setIsOnline] = useState(false)

  // Listen for user online/offline events
  useSocketEvent('user:status', (data) => {
    if (data.userId === userId) {
      setIsOnline(data.status === 'online')
    }
  }, [userId])

  // Listen for initial status
  useEffect(() => {
    // Fetch initial status from API or socket
    // For now, assume offline until we get an event
    setIsOnline(false)
  }, [userId])

  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  }

  const textSizeClasses = {
    sm: 'text-xs',
    md: 'text-sm',
    lg: 'text-base'
  }

  if (!isOnline && !showText) return null

  return (
    <div className="flex items-center gap-1">
      <div className={`${sizeClasses[size]} rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-slate-400'}`} />
      {showText && (
        <span className={`${textSizeClasses[size]} ${isOnline ? 'text-green-500' : 'text-slate-400'}`}>
          {isOnline ? 'Online' : 'Offline'}
        </span>
      )}
    </div>
  )
}
