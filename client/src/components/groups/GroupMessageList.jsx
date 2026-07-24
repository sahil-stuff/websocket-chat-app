import { useRef, useEffect, useState } from 'react'
import { getAvatarUrl } from '../../utils/avatarUtils'
import { formatDistanceToNow, format } from 'date-fns'
import MessageContextMenu from './MessageContextMenu'
import ShareMessageModal from './ShareMessageModal'
import toast from 'react-hot-toast'

/**
 * GroupMessageList Component
 * Displays group messages with support for text, images, videos, audio, documents
 */
export default function GroupMessageList({
  messages = [],
  currentUserId,
  currentUserRole = 'member',
  onLoadMore,
  onReply,
  onReact,
  onEdit,
  onDelete,
  onDeleteForMe,
  onPin,
  onDownload,
  loading = false,
  pendingMessages = new Map() // Delivery status tracking
}) {
  const messagesEndRef = useRef(null)
  const observerRef = useRef(null)
  const [contextMenu, setContextMenu] = useState(null)
  const [shareMessage, setShareMessage] = useState(null)
  const longPressTimer = useRef(null)

  // Scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom()
  }, [messages.length])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // Get user avatar
  const getUserAvatar = (user) => {
    if (!user) return null
    if (user.avatar) {
      return user.avatar.startsWith('http') 
        ? user.avatar 
        : getAvatarUrl(user.avatar)
    }
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name || 'User')}&background=667eea&color=fff&size=128`
  }

  // Format timestamp - show time for recent messages, relative time for older ones
  const formatTime = (date) => {
    try {
      const messageDate = new Date(date)
      const now = new Date()
      const diffInHours = (now - messageDate) / (1000 * 60 * 60)
      
      // If message is less than 24 hours old, show time (e.g., "2:30 PM")
      if (diffInHours < 24) {
        return format(messageDate, 'h:mm a')
      }
      // Otherwise show relative time (e.g., "2 days ago")
      return formatDistanceToNow(messageDate, { addSuffix: true })
    } catch (e) {
      return ''
    }
  }

  // Check if message is from current user
  const isOwnMessage = (message) => {
    return message.sender?._id === currentUserId || message.sender === currentUserId
  }

  // Handle context menu (right-click)
  const handleContextMenu = (e, message) => {
    e.preventDefault()
    setContextMenu({
      message,
      position: { x: e.clientX, y: e.clientY }
    })
  }

  // Handle long press (mobile)
  const handleTouchStart = (e, message) => {
    longPressTimer.current = setTimeout(() => {
      const touch = e.touches[0]
      setContextMenu({
        message,
        position: { x: touch.clientX, y: touch.clientY }
      })
    }, 500) // 500ms long press
  }

  const handleTouchEnd = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current)
    }
  }

  // Context menu actions
  const handleCopyMessage = () => {
    if (contextMenu?.message?.content) {
      navigator.clipboard.writeText(contextMenu.message.content)
      toast.success('Message copied to clipboard')
    }
  }

  const handleShareMessage = () => {
    setShareMessage(contextMenu?.message)
  }

  const handleDeleteForMe = async () => {
    if (contextMenu?.message?._id && onDeleteForMe) {
      await onDeleteForMe(contextMenu.message._id)
    }
  }

  const handleDeleteForAll = async () => {
    if (contextMenu?.message?._id && onDelete) {
      await onDelete(contextMenu.message._id)
    }
  }

  const handlePinMessage = async () => {
    if (contextMenu?.message?._id && onPin) {
      await onPin(contextMenu.message._id)
    }
  }

  const handleReportMessage = () => {
    toast.info('Report functionality coming soon')
  }

  const canDeleteForAll = (message) => {
    return isOwnMessage(message) || ['owner', 'admin', 'moderator'].includes(currentUserRole)
  }

  const canPinMessage = () => {
    return ['owner', 'admin'].includes(currentUserRole)
  }

  // Render text message
  const renderTextMessage = (message) => (
    <div className="text-white text-sm whitespace-pre-wrap break-words">
      {message.content}
    </div>
  )

  // Render image message
  const renderImageMessage = (message) => {
    const image = message.attachments?.[0]
    if (!image) return null

    return (
      <div className="mt-2">
        <img
          src={image.url}
          alt={image.filename || 'Image'}
          className="max-w-sm rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
          onClick={() => window.open(image.url, '_blank')}
        />
        {message.content && (
          <div className="text-white text-sm mt-2 whitespace-pre-wrap break-words">
            {message.content}
          </div>
        )}
      </div>
    )
  }

  // Render video message
  const renderVideoMessage = (message) => {
    const video = message.attachments?.[0]
    if (!video) return null

    return (
      <div className="mt-2">
        <video
          src={video.url}
          controls
          className="max-w-sm rounded-lg"
        />
        {message.content && (
          <div className="text-white text-sm mt-2 whitespace-pre-wrap break-words">
            {message.content}
          </div>
        )}
      </div>
    )
  }

  // Render audio message
  const renderAudioMessage = (message) => {
    const audio = message.attachments?.[0]
    if (!audio) return null

    return (
      <div className="mt-2">
        <audio
          src={audio.url}
          controls
          className="w-full max-w-sm"
        />
        {message.content && (
          <div className="text-white text-sm mt-2 whitespace-pre-wrap break-words">
            {message.content}
          </div>
        )}
      </div>
    )
  }

  // Render document message
  const renderDocumentMessage = (message) => {
    const doc = message.attachments?.[0]
    if (!doc) return null

    const getFileIcon = (mimetype) => {
      if (mimetype?.includes('pdf')) return 'picture_as_pdf'
      if (mimetype?.includes('word')) return 'description'
      if (mimetype?.includes('excel') || mimetype?.includes('spreadsheet')) return 'table_chart'
      if (mimetype?.includes('powerpoint') || mimetype?.includes('presentation')) return 'slideshow'
      return 'insert_drive_file'
    }

    const formatFileSize = (bytes) => {
      if (!bytes) return ''
      if (bytes < 1024) return bytes + ' B'
      if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
      return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
    }

    return (
      <div className="mt-2">
        <div className="flex items-center gap-3 p-3 bg-white/10 rounded-lg max-w-sm">
          <span className="material-symbols-outlined text-3xl text-primary">
            {getFileIcon(doc.mimetype)}
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-white text-sm font-medium truncate">
              {doc.filename || 'Document'}
            </div>
            <div className="text-slate-400 text-xs">
              {formatFileSize(doc.size)}
            </div>
          </div>
          <button
            onClick={() => window.open(doc.url, '_blank')}
            className="flex-shrink-0 p-2 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Download"
          >
            <span className="material-symbols-outlined text-white">download</span>
          </button>
        </div>
        {message.content && (
          <div className="text-white text-sm mt-2 whitespace-pre-wrap break-words">
            {message.content}
          </div>
        )}
      </div>
    )
  }

  // Render message content based on type
  const renderMessageContent = (message) => {
    if (message.attachments && message.attachments.length > 0) {
      const attachment = message.attachments[0]
      
      if (attachment.type === 'image' || attachment.mimetype?.startsWith('image/')) {
        return renderImageMessage(message)
      }
      if (attachment.type === 'video' || attachment.mimetype?.startsWith('video/')) {
        return renderVideoMessage(message)
      }
      if (attachment.type === 'audio' || attachment.mimetype?.startsWith('audio/')) {
        return renderAudioMessage(message)
      }
      return renderDocumentMessage(message)
    }

    return renderTextMessage(message)
  }

  // Format date for system messages
  const formatSystemDate = (date) => {
    try {
      const messageDate = new Date(date)
      const now = new Date()
      
      const isToday = messageDate.getDate() === now.getDate() && 
                      messageDate.getMonth() === now.getMonth() && 
                      messageDate.getFullYear() === now.getFullYear()
      
      const yesterday = new Date(now)
      yesterday.setDate(yesterday.getDate() - 1)
      const isYesterday = messageDate.getDate() === yesterday.getDate() && 
                          messageDate.getMonth() === yesterday.getMonth() && 
                          messageDate.getFullYear() === yesterday.getFullYear()

      if (isToday) return 'Today'
      if (isYesterday) return 'Yesterday'
      
      const diffInDays = Math.floor((now - messageDate) / (1000 * 60 * 60 * 24))
      if (diffInDays < 7) {
        return format(messageDate, 'EEEE') // Weekday
      }
      
      return format(messageDate, 'MMM d, yyyy') // Date
    } catch (e) {
      return ''
    }
  }

  // Render single message
  const renderMessage = (message, index) => {
    if (message.type === 'system') {
      return (
        <div key={message._id || index} className="flex justify-center my-4">
          <div className="bg-white/5 text-slate-400 text-xs px-4 py-1.5 rounded-full border border-white/10 flex items-center gap-2">
            <span className="font-semibold text-slate-300">{formatSystemDate(message.createdAt)}</span>
            <span>{' • '}</span>
            <span>{message.content}</span>
          </div>
        </div>
      )
    }

    const isOwn = isOwnMessage(message)
    const showAvatar = index === 0 || messages[index - 1]?.sender?._id !== message.sender?._id || messages[index - 1]?.type === 'system'

    return (
      <div
        key={message._id || index}
        className={`flex gap-3 mb-4 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
        onContextMenu={(e) => handleContextMenu(e, message)}
        onTouchStart={(e) => handleTouchStart(e, message)}
        onTouchEnd={handleTouchEnd}
      >
        {/* Avatar */}
        <div className="flex-shrink-0">
          {showAvatar ? (
            <img
              src={getUserAvatar(message.sender)}
              alt={message.sender?.name || 'User'}
              className="w-8 h-8 rounded-full object-cover border-2 border-white/20"
            />
          ) : (
            <div className="w-8 h-8" />
          )}
        </div>

        {/* Message Content */}
        <div className={`flex-1 max-w-[70%] ${isOwn ? 'items-end' : 'items-start'} flex flex-col`}>
          {/* Sender Name & Time - Always show timestamp */}
          <div className={`flex items-center gap-2 mb-1 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
            {showAvatar && (
              <span className="text-sm font-medium text-white">
                {isOwn ? 'You' : message.sender?.name || 'Unknown'}
              </span>
            )}
            <span className="text-xs text-slate-400">
              {formatTime(message.createdAt)}
            </span>
            {message.isPinned && (
              <span className="material-symbols-outlined text-xs text-yellow-400">
                push_pin
              </span>
            )}
          </div>

          {/* Message Bubble */}
          <div
            className={`rounded-2xl px-4 py-2 ${
              isOwn
                ? 'bg-primary text-white rounded-tr-sm'
                : 'bg-white/10 text-white rounded-tl-sm'
            }`}
          >
            {/* Reply Context */}
            {message.replyTo && (
              <div className="mb-2 pb-2 border-b border-white/20">
                <div className="text-xs text-slate-300 opacity-75">
                  Replying to {message.replyTo.sender?.name}
                </div>
                <div className="text-xs text-slate-300 opacity-75 truncate">
                  {message.replyTo.content}
                </div>
              </div>
            )}

            {/* Content */}
            {renderMessageContent(message)}

            {/* Edited Indicator */}
            {message.isEdited && (
              <div className="text-xs text-slate-300 opacity-75 mt-1">
                (edited)
              </div>
            )}

            {/* Delivery Status (for own messages) */}
            {isOwn && (
              <div className="flex items-center justify-end gap-1 mt-1">
                {message.deliveryStatus === 'sending' && (
                  <div className="flex items-center gap-1 text-xs text-slate-300">
                    <div className="animate-spin rounded-full h-3 w-3 border-b border-white"></div>
                    <span>Sending...</span>
                  </div>
                )}
                {message.deliveryStatus === 'sent' && (
                  <span className="material-symbols-outlined text-xs text-green-400" title="Sent">
                    check
                  </span>
                )}
                {message.deliveryStatus === 'failed' && (
                  <div className="flex items-center gap-1 text-xs text-red-400 cursor-help" title="Failed to send. Check your connection.">
                    <span className="material-symbols-outlined text-xs">
                      error
                    </span>
                    <span>Failed</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Reactions */}
          {message.reactions && message.reactions.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              {message.reactions.map((reaction, idx) => (
                <button
                  key={idx}
                  onClick={() => onReact && onReact(message._id, reaction.emoji)}
                  className="px-2 py-0.5 bg-white/10 rounded-full text-xs hover:bg-white/20 transition-colors"
                >
                  {reaction.emoji} {reaction.count}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Message Actions */}
        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex flex-col gap-1">
            {onReact && (
              <button
                onClick={() => onReact(message._id, '👍')}
                className="p-1 rounded hover:bg-white/10"
                aria-label="React"
                title="React 👍"
              >
                <span className="material-symbols-outlined text-sm text-slate-400">
                  thumb_up
                </span>
              </button>
            )}
            {onReply && (
              <button
                onClick={() => onReply(message)}
                className="p-1 rounded hover:bg-white/10"
                aria-label="Reply"
              >
                <span className="material-symbols-outlined text-sm text-slate-400">
                  reply
                </span>
              </button>
            )}
            {isOwn && onEdit && (
              <button
                onClick={() => onEdit(message)}
                className="p-1 rounded hover:bg-white/10"
                aria-label="Edit"
              >
                <span className="material-symbols-outlined text-sm text-slate-400">
                  edit
                </span>
              </button>
            )}
            {(isOwn || message.canDelete) && onDelete && (
              <button
                onClick={() => onDelete(message._id)}
                className="p-1 rounded hover:bg-white/10"
                aria-label="Delete"
              >
                <span className="material-symbols-outlined text-sm text-red-400">
                  delete
                </span>
              </button>
            )}
            <button
              onClick={(e) => handleContextMenu(e, message)}
              className="p-1 rounded hover:bg-white/10"
              aria-label="More options"
              title="More options"
            >
              <span className="material-symbols-outlined text-sm text-slate-400">
                more_vert
              </span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (loading && messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-slate-400">Loading messages...</p>
        </div>
      </div>
    )
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <span className="material-symbols-outlined text-6xl text-slate-600 mb-4 block">
            chat_bubble_outline
          </span>
          <p className="text-slate-400">No messages yet. Start the conversation!</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-2">
      {/* Load More Button */}
      {onLoadMore && (
        <div className="text-center mb-4">
          <button
            onClick={onLoadMore}
            className="text-sm text-primary hover:underline"
          >
            Load older messages
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="space-y-1">
        {messages.map((message, index) => (
          <div key={message._id || index} className="group">
            {renderMessage(message, index)}
          </div>
        ))}
      </div>

      {/* Scroll Anchor */}
      <div ref={messagesEndRef} />

      {/* Context Menu */}
      {contextMenu && (
        <MessageContextMenu
          message={contextMenu.message}
          position={contextMenu.position}
          onClose={() => setContextMenu(null)}
          onReply={() => {
            if (onReply) onReply(contextMenu.message);
          }}
          onCopy={handleCopyMessage}
          onShare={handleShareMessage}
          onDeleteForMe={handleDeleteForMe}
          onDeleteForAll={handleDeleteForAll}
          onPin={handlePinMessage}
          onReport={handleReportMessage}
          isOwnMessage={isOwnMessage(contextMenu.message)}
          canDeleteForAll={canDeleteForAll(contextMenu.message)}
          canPin={canPinMessage()}
        />
      )}

      {/* Share Message Modal */}
      {shareMessage && (
        <ShareMessageModal
          message={shareMessage}
          onClose={() => setShareMessage(null)}
          onShare={() => setShareMessage(null)}
        />
      )}
    </div>
  )
}
