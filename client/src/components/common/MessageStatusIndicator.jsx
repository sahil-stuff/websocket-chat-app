import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useSocketEvent } from '../../hooks/useSocket'

/**
 * MessageStatusIndicator - Shows message delivery/read status
 * @param {object} message - The message object
 */
export default function MessageStatusIndicator({ message }) {
  const { user } = useSelector((state) => state.auth)
  const [status, setStatus] = useState('sent')

  useEffect(() => {
    if (!message) return

    // Only show status for own messages
    if (message.senderId !== user._id) return

    // Determine status based on message properties
    if (message.readBy?.length > 0) {
      setStatus('read')
    } else if (message.deliveredTo?.length > 0) {
      setStatus('delivered')
    } else {
      setStatus('sent')
    }
  }, [message, user])

  // Listen for read receipts
  useSocketEvent('message:read', (data) => {
    if (data.messageId === message._id) {
      setStatus('read')
    }
  }, [message._id])

  // Listen for delivery receipts
  useSocketEvent('message:delivered', (data) => {
    if (data.messageId === message._id && status === 'sent') {
      setStatus('delivered')
    }
  }, [message._id, status])

  // Only show for own messages
  if (message.senderId !== user._id) return null

  const getStatusIcon = () => {
    switch (status) {
      case 'read':
        return (
          <div className="flex -space-x-1">
            <span className="material-symbols-outlined text-[#0d59f2] dark:text-blue-400 text-sm">done_all</span>
          </div>
        )
      case 'delivered':
        return <span className="material-symbols-outlined text-slate-400 dark:text-slate-500 text-sm">done_all</span>
      case 'sent':
        return <span className="material-symbols-outlined text-slate-400 dark:text-slate-500 text-sm">done</span>
      default:
        return <span className="material-symbols-outlined text-slate-400 dark:text-slate-500 text-sm">schedule</span>
    }
  }

  return (
    <div className="inline-flex items-center ml-1">
      {getStatusIcon()}
    </div>
  )
}
