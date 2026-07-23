import { useEffect, useRef } from 'react'
import PropTypes from 'prop-types'

/**
 * MessageContextMenu Component
 * Context menu for message actions (right-click or long-press)
 */
export default function MessageContextMenu({
  message,
  position,
  onClose,
  onReply,
  onCopy,
  onShare,
  onDeleteForMe,
  onDeleteForAll,
  onPin,
  onReport,
  isOwnMessage,
  canDeleteForAll,
  canPin
}) {
  const menuRef = useRef(null)

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onClose()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('touchstart', handleClickOutside)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('touchstart', handleClickOutside)
    }
  }, [onClose])

  // Close on ESC key
  useEffect(() => {
    const handleEsc = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEsc)
    return () => document.removeEventListener('keydown', handleEsc)
  }, [onClose])

  const handleAction = (action) => {
    action()
    onClose()
  }

  const menuItems = [
    {
      label: 'Reply to Message',
      icon: 'reply',
      action: () => handleAction(onReply),
      show: true
    },
    {
      label: 'Copy Text',
      icon: 'content_copy',
      action: () => handleAction(onCopy),
      show: message.content && !message.content.startsWith('[Attachment]')
    },
    {
      label: 'Share Message',
      icon: 'share',
      action: () => handleAction(onShare),
      show: true
    },
    {
      label: message.isPinned ? 'Unpin Message' : 'Pin Message',
      icon: 'push_pin',
      action: () => handleAction(onPin),
      show: canPin,
      className: 'text-yellow-400'
    },
    {
      label: 'Delete for Me',
      icon: 'delete_outline',
      action: () => handleAction(onDeleteForMe),
      show: true,
      className: 'text-red-400'
    },
    {
      label: 'Delete for All',
      icon: 'delete_forever',
      action: () => handleAction(onDeleteForAll),
      show: canDeleteForAll,
      className: 'text-red-500'
    },
    {
      label: 'Report Message',
      icon: 'flag',
      action: () => handleAction(onReport),
      show: !isOwnMessage,
      className: 'text-orange-400'
    }
  ]

  const visibleItems = menuItems.filter(item => item.show)

  return (
    <div
      ref={menuRef}
      className="fixed z-50 min-w-[200px] backdrop-blur-[10px] bg-white/10 dark:bg-black/20 border border-white/20 rounded-lg shadow-glass overflow-hidden animate-scaleIn"
      style={{
        top: `${position.y}px`,
        left: `${position.x}px`,
        maxHeight: 'calc(100vh - 20px)',
        transform: position.y > window.innerHeight / 2 ? 'translateY(-100%)' : 'none'
      }}
    >
      {visibleItems.map((item, index) => (
        <button
          key={index}
          onClick={item.action}
          className={`
            w-full flex items-center gap-3 px-4 py-3
            text-left text-sm
            hover:bg-white/10 transition-colors
            ${item.className || 'text-white'}
            ${index !== visibleItems.length - 1 ? 'border-b border-white/10' : ''}
          `}
        >
          <span className="material-symbols-outlined text-lg">
            {item.icon}
          </span>
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  )
}

MessageContextMenu.propTypes = {
  message: PropTypes.object.isRequired,
  position: PropTypes.shape({
    x: PropTypes.number.isRequired,
    y: PropTypes.number.isRequired
  }).isRequired,
  onClose: PropTypes.func.isRequired,
  onCopy: PropTypes.func.isRequired,
  onShare: PropTypes.func.isRequired,
  onDeleteForMe: PropTypes.func.isRequired,
  onDeleteForAll: PropTypes.func.isRequired,
  onPin: PropTypes.func.isRequired,
  onReport: PropTypes.func.isRequired,
  isOwnMessage: PropTypes.bool.isRequired,
  canDeleteForAll: PropTypes.bool.isRequired,
  canPin: PropTypes.bool.isRequired
}
