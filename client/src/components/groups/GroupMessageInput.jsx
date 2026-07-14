import { useState, useRef, useEffect } from 'react'
import toast from 'react-hot-toast'

/**
 * GroupMessageInput Component
 * Message input with media upload support
 */
export default function GroupMessageInput({
  groupId,
  replyTo,
  editingMessage,
  onSend,
  onTyping,
  onCancelReply,
  disabled = false
}) {
  const [message, setMessage] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const fileInputRef = useRef(null)
  const textareaRef = useRef(null)

  // Common emojis for quick access
  const quickEmojis = ['😊', '😂', '❤️', '👍', '🎉', '🔥', '💯', '🙏']

  // Update input if editingMessage changes
  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.content)
      textareaRef.current?.focus()
    }
  }, [editingMessage])

  // Handle text change
  const handleChange = (e) => {
    setMessage(e.target.value)
    if (onTyping) {
      onTyping()
    }
    
    // Auto-resize textarea
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px'
    }
  }

  // Handle file selection
  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || [])
    if (files.length === 0) return

    // Validate file size (100MB max)
    const maxSize = 100 * 1024 * 1024
    const validFiles = files.filter(file => {
      if (file.size > maxSize) {
        toast.error(`${file.name} is too large. Max size is 100MB`)
        return false
      }
      return true
    })

    if (validFiles.length > 0) {
      setSelectedFiles(prev => [...prev, ...validFiles.map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null
      }))])
    }

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Remove selected file
  const removeFile = (fileId) => {
    setSelectedFiles(prev => {
      const file = prev.find(f => f.id === fileId)
      if (file?.preview) {
        URL.revokeObjectURL(file.preview)
      }
      return prev.filter(f => f.id !== fileId)
    })
  }

  // Handle send
  const handleSend = async (e) => {
    e?.preventDefault()

    if ((!message.trim() && selectedFiles.length === 0) || disabled || uploading) {
      return
    }

    // Create temporary message ID for optimistic UI
    const tempMessageId = `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    
    try {
      setUploading(true)
      
      // Prepare data
      const data = {
        content: message.trim(),
        type: selectedFiles.length > 0 ? 'media' : 'text',
        attachments: [],
        replyTo: replyTo?._id || null,
        tempMessageId // Include temp ID for tracking
      }

      // Upload files if any
      if (selectedFiles.length > 0) {
        const formData = new FormData()
        selectedFiles.forEach(({ file }) => {
          formData.append('files', file)
        })

        // Upload files
        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          },
          body: formData
        })

        if (!uploadResponse.ok) {
          throw new Error('Failed to upload files')
        }

        const uploadResult = await uploadResponse.json()
        
        // Add uploaded files to attachments
        if (uploadResult.files) {
          data.attachments = uploadResult.files.map(file => ({
            type: file.mimetype?.startsWith('image/') ? 'image' :
                  file.mimetype?.startsWith('video/') ? 'video' :
                  file.mimetype?.startsWith('audio/') ? 'audio' : 'document',
            url: file.url,
            filename: file.filename,
            size: file.size,
            mimetype: file.mimetype
          }))
        }
      }

      // Send message with delivery status tracking
      await onSend(data)

      // Clear state only after successful send
      setMessage('')
      setSelectedFiles([])
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto'
      }
    } catch (error) {
      console.error('Error sending message:', error)
      toast.error('Failed to send message. Check your connection.')
      // Don't clear message on error so user can retry
    } finally {
      setUploading(false)
      setUploadProgress(0)
    }
  }

  // Handle key press
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  // Add emoji
  const addEmoji = (emoji) => {
    setMessage(prev => prev + emoji)
    setShowEmojiPicker(false)
    textareaRef.current?.focus()
  }

  // Get file type icon
  const getFileIcon = (file) => {
    if (file.type.startsWith('image/')) return 'image'
    if (file.type.startsWith('video/')) return 'videocam'
    if (file.type.startsWith('audio/')) return 'audiotrack'
    if (file.type.includes('pdf')) return 'picture_as_pdf'
    return 'insert_drive_file'
  }

  return (
    <div className="flex-shrink-0 border-t border-white/10 bg-background-dark p-4">
      {/* Reply or Edit Indicator */}
      {(replyTo || editingMessage) && (
        <div className="mb-2 p-2 bg-white/5 rounded-lg flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <div className="text-xs text-slate-400">
              {editingMessage ? 'Editing message' : `Replying to ${replyTo?.sender?.name}`}
            </div>
            <div className="text-sm text-white truncate">
              {editingMessage ? editingMessage.content : replyTo?.content}
            </div>
          </div>
          <button
            onClick={onCancelReply}
            className="flex-shrink-0 p-1 rounded hover:bg-white/10"
            aria-label="Cancel"
          >
            <span className="material-symbols-outlined text-sm text-slate-400">
              close
            </span>
          </button>
        </div>
      )}

      {/* File Preview */}
      {selectedFiles.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {selectedFiles.map(({ id, file, preview }) => (
            <div
              key={id}
              className="relative group"
            >
              {preview ? (
                <img
                  src={preview}
                  alt={file.name}
                  className="w-20 h-20 object-cover rounded-lg border-2 border-white/20"
                />
              ) : (
                <div className="w-20 h-20 flex flex-col items-center justify-center bg-white/10 rounded-lg border-2 border-white/20">
                  <span className="material-symbols-outlined text-2xl text-primary">
                    {getFileIcon(file)}
                  </span>
                  <span className="text-xs text-slate-400 mt-1 truncate max-w-full px-1">
                    {file.name.split('.').pop()}
                  </span>
                </div>
              )}
              <button
                onClick={() => removeFile(id)}
                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                aria-label="Remove file"
              >
                <span className="material-symbols-outlined text-white text-sm">
                  close
                </span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upload Progress */}
      {uploading && (
        <div className="mb-2">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <div className="flex-1 bg-white/10 rounded-full h-2 overflow-hidden">
              <div
                className="bg-primary h-full transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
            <span>{uploadProgress}%</span>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="flex items-end gap-2">
        {/* Emoji Picker Button */}
        <div className="relative">
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            disabled={disabled || uploading}
            aria-label="Add emoji"
          >
            <span className="material-symbols-outlined text-slate-400">
              mood
            </span>
          </button>

          {/* Quick Emoji Picker */}
          {showEmojiPicker && (
            <div className="absolute bottom-full left-0 mb-2 p-2 bg-white/10 backdrop-blur-lg rounded-lg border border-white/20 flex gap-1">
              {quickEmojis.map(emoji => (
                <button
                  key={emoji}
                  onClick={() => addEmoji(emoji)}
                  className="w-8 h-8 hover:bg-white/10 rounded transition-colors text-lg"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* File Upload Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-2 rounded-full hover:bg-white/10 transition-colors"
          disabled={disabled || uploading}
          aria-label="Attach file"
        >
          <span className="material-symbols-outlined text-slate-400">
            attach_file
          </span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
          onChange={handleFileSelect}
          className="hidden"
        />

        {/* Text Input */}
        <textarea
          ref={textareaRef}
          value={message}
          onChange={handleChange}
          onKeyPress={handleKeyPress}
          placeholder="Type a message..."
          disabled={disabled || uploading}
          rows={1}
          className="flex-1 px-4 py-2 bg-white/10 border border-white/20 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary resize-none max-h-32"
        />

        {/* Send Button */}
        <button
          onClick={handleSend}
          disabled={(!message.trim() && selectedFiles.length === 0) || disabled || uploading}
          className="p-2 rounded-full bg-primary hover:bg-primary/80 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          aria-label="Send message"
        >
          <span className="material-symbols-outlined text-white">
            send
          </span>
        </button>
      </div>

      {/* Character Count */}
      {message.length > 0 && (
        <div className="mt-1 text-xs text-slate-400 text-right">
          {message.length} / 10000
        </div>
      )}
    </div>
  )
}
