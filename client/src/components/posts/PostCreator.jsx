import { useState, useRef } from 'react'
import { useSelector } from 'react-redux'
import { storyService } from '../../services'
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function PostCreator({ onPostCreated, onClose }) {
  const { user } = useSelector((state) => state.auth)
  const [content, setContent] = useState('')
  const [mediaFiles, setMediaFiles] = useState([])
  const [mediaPreviews, setMediaPreviews] = useState([])
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState(null)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  
  const fileInputRef = useRef(null)
  const videoInputRef = useRef(null)
  const cameraInputRef = useRef(null)

  // Common emojis for quick access
  const commonEmojis = ['😀', '😂', '❤️', '👍', '🎉', '🔥', '✨', '💯', '👏', '🙌', '😍', '🤔', '😎', '🥳', '💪']

  // Handle file selection (images)
  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files)
    if (files.length === 0) return

    // Limit to 10 images total
    const remainingSlots = 10 - mediaFiles.length
    const filesToAdd = files.slice(0, remainingSlots)

    // Validate file types and sizes
    const validFiles = filesToAdd.filter(file => {
      if (!file.type.startsWith('image/')) {
        setError('Only image files are allowed')
        return false
      }
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        setError('Image size must be less than 10MB')
        return false
      }
      return true
    })

    // Add files and create previews
    setMediaFiles([...mediaFiles, ...validFiles])
    
    validFiles.forEach(file => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setMediaPreviews(prev => [...prev, { type: 'image', url: reader.result, file }])
      }
      reader.readAsDataURL(file)
    })
  }

  // Handle video selection
  const handleVideoSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!file.type.startsWith('video/')) {
      setError('Only video files are allowed')
      return
    }

    if (file.size > 100 * 1024 * 1024) { // 100MB limit
      setError('Video size must be less than 100MB')
      return
    }

    // Replace any existing media with this video (videos are exclusive)
    setMediaFiles([file])
    
    const reader = new FileReader()
    reader.onloadend = () => {
      setMediaPreviews([{ type: 'video', url: reader.result, file }])
    }
    reader.readAsDataURL(file)
  }

  // Handle camera capture
  const handleCameraCapture = (e) => {
    const file = e.target.files[0]
    if (file) {
      setMediaFiles([...mediaFiles, file])
      
      const reader = new FileReader()
      reader.onloadend = () => {
        setMediaPreviews(prev => [...prev, { type: 'image', url: reader.result, file }])
      }
      reader.readAsDataURL(file)
    }
  }

  // Remove media
  const removeMedia = (index) => {
    setMediaFiles(mediaFiles.filter((_, i) => i !== index))
    setMediaPreviews(mediaPreviews.filter((_, i) => i !== index))
  }

  // Insert emoji
  const insertEmoji = (emoji) => {
    setContent(content + emoji)
    setShowEmojiPicker(false)
  }

  // Detect and highlight hashtags and mentions
  const renderContent = (text) => {
    if (!text) return null
    
    const parts = text.split(/(\s+|#\w+|@\w+)/)
    
    return parts.map((part, index) => {
      if (part.startsWith('#')) {
        return <span key={index} className="text-[#0d59f2]">{part}</span>
      } else if (part.startsWith('@')) {
        return <span key={index} className="text-[#0d59f2]">{part}</span>
      }
      return <span key={index}>{part}</span>
    })
  }

  // Create post
  const handleCreatePost = async () => {
    if (!content.trim() && mediaFiles.length === 0) {
      setError('Please add some content or media')
      return
    }

    setIsCreating(true)
    setError(null)

    try {
      const formData = new FormData()
      formData.append('content', content)
      formData.append('privacy', 'public')
      
      // Add first media file (backend currently supports single file)
      if (mediaFiles.length > 0) {
        formData.append('media', mediaFiles[0])
      }

      const response = await storyService.createPost(formData)
      
      console.log('[PostCreator] API response:', response);
      
      if (response.success) {
        // Reset form
        setContent('')
        setMediaFiles([])
        setMediaPreviews([])
        
        // Notify parent - response structure is { success: true, data: { post } }
        if (onPostCreated) {
          onPostCreated(response.data?.post || response.post)
        }
        
        // Close modal if in modal mode
        if (onClose) {
          onClose()
        }
      } else {
        setError(response.message || 'Failed to create post. Please try again.')
      }
    } catch (err) {
      console.error('Failed to create post:', err)
      setError(err.response?.data?.message || err.message || 'Failed to create post. Please try again.')
    } finally {
      setIsCreating(false)
    }
  }

  const userAvatar = getAvatarUrl(user) || getFallbackAvatarUrl(user)

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div
          className="w-12 h-12 rounded-full bg-cover bg-center"
          style={{ backgroundImage: `url(${userAvatar})` }}
        />
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-white">Create Post</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">Share your thoughts with your friends</p>
        </div>
      </div>

      {/* Content Input */}
      <div className="mb-4">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="What's on your mind?"
          className="w-full px-4 py-3 rounded-xl bg-slate-100 dark:bg-gray-700 border border-slate-300 dark:border-gray-600 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d59f2] resize-none"
          rows={4}
          disabled={isCreating}
        />
        <div className="flex items-center justify-between mt-2">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            {content.length} characters
          </div>
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">
              emoji_emotions
            </span>
          </button>
        </div>

        {/* Emoji Picker */}
        {showEmojiPicker && (
          <div className="mt-2 p-3 bg-slate-50 dark:bg-gray-700 rounded-xl grid grid-cols-10 gap-2">
            {commonEmojis.map((emoji, index) => (
              <button
                key={index}
                onClick={() => insertEmoji(emoji)}
                className="text-2xl hover:scale-125 transition-transform"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Media Previews */}
      {mediaPreviews.length > 0 && (
        <div className="mb-4 grid grid-cols-2 md:grid-cols-3 gap-2">
          {mediaPreviews.map((preview, index) => (
            <div key={index} className="relative group">
              {preview.type === 'video' ? (
                <video
                  src={preview.url}
                  className="w-full h-32 object-cover rounded-lg"
                />
              ) : (
                <img
                  src={preview.url}
                  alt={`Preview ${index + 1}`}
                  className="w-full h-32 object-cover rounded-lg"
                />
              )}
              <button
                onClick={() => removeMedia(index)}
                className="absolute top-2 right-2 w-8 h-8 bg-black/70 hover:bg-black/90 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg text-red-600 dark:text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Add Photo */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Add photos"
            disabled={isCreating || mediaPreviews.some(p => p.type === 'video')}
          >
            <span className="material-symbols-outlined text-green-500">image</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />

          {/* Add Video */}
          <button
            onClick={() => videoInputRef.current?.click()}
            className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Add video"
            disabled={isCreating || mediaFiles.length > 0}
          >
            <span className="material-symbols-outlined text-red-500">videocam</span>
          </button>
          <input
            ref={videoInputRef}
            type="file"
            accept="video/*"
            onChange={handleVideoSelect}
            className="hidden"
          />

          {/* Camera */}
          <button
            onClick={() => cameraInputRef.current?.click()}
            className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Take photo"
            disabled={isCreating || mediaPreviews.some(p => p.type === 'video')}
          >
            <span className="material-symbols-outlined text-blue-500">photo_camera</span>
          </button>
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleCameraCapture}
            className="hidden"
          />
        </div>

        {/* Submit Button */}
        <button
          onClick={handleCreatePost}
          disabled={isCreating || (!content.trim() && mediaFiles.length === 0)}
          className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isCreating ? (
            <>
              <span className="material-symbols-outlined animate-spin">refresh</span>
              Posting...
            </>
          ) : (
            'Post'
          )}
        </button>
      </div>
    </div>
  )
}
