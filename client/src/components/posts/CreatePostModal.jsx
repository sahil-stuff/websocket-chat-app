import { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import Avatar from '../common/Avatar'

const CreatePostModal = ({ isOpen, onClose, onPostCreated }) => {
  const { user } = useSelector((state) => state.auth)
  
  // Form state
  const [content, setContent] = useState('')
  const [mediaFiles, setMediaFiles] = useState([])
  const [mediaPreviews, setMediaPreviews] = useState([])
  const [hashtags, setHashtags] = useState([])
  const [mentions, setMentions] = useState([])
  const [location, setLocation] = useState(null)
  const [collaborators, setCollaborators] = useState([])
  const [privacy, setPrivacy] = useState('public')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState(null)
  const [showLocationPicker, setShowLocationPicker] = useState(false)
  const [showPrivacyMenu, setShowPrivacyMenu] = useState(false)
  const [showCollaboratorPicker, setShowCollaboratorPicker] = useState(false)
  
  // Refs
  const fileInputRef = useRef(null)
  const videoInputRef = useRef(null)
  const textareaRef = useRef(null)
  
  // Auto-detect hashtags and mentions
  useEffect(() => {
    const text = content
    
    // Extract hashtags
    const hashtagMatches = text.match(/#[\w]+/g) || []
    setHashtags([...new Set(hashtagMatches.map(tag => tag.slice(1)))])
    
    // Extract mentions
    const mentionMatches = text.match(/@[\w]+/g) || []
    setMentions([...new Set(mentionMatches.map(mention => mention.slice(1)))])
  }, [content])
  
  // Handle file selection
  const handleFileSelect = (e, type = 'image') => {
    const files = Array.from(e.target.files)
    
    if (files.length === 0) return
    
    // Validate file types and sizes
    const validFiles = files.filter(file => {
      if (type === 'image') {
        return file.type.startsWith('image/') && file.size <= 10 * 1024 * 1024 // 10MB
      } else {
        return file.type.startsWith('video/') && file.size <= 100 * 1024 * 1024 // 100MB
      }
    })
    
    if (validFiles.length === 0) {
      setError('Invalid file type or size. Images: max 10MB, Videos: max 100MB')
      return
    }
    
    // Create previews
    validFiles.forEach(file => {
      const reader = new FileReader()
      reader.onloadend = () => {
        setMediaPreviews(prev => [...prev, {
          url: reader.result,
          type: file.type.startsWith('image/') ? 'image' : 'video',
          name: file.name
        }])
      }
      reader.readAsDataURL(file)
    })
    
    setMediaFiles(prev => [...prev, ...validFiles])
    setError(null)
  }
  
  // Remove media
  const removeMedia = (index) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index))
    setMediaPreviews(prev => prev.filter((_, i) => i !== index))
  }
  
  // Handle camera capture
  const handleCameraCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      // TODO: Implement camera capture UI
      alert('Camera capture feature coming soon!')
      stream.getTracks().forEach(track => track.stop())
    } catch (err) {
      setError('Camera access denied')
    }
  }
  
  // Handle post submission
  const handleSubmit = async () => {
    if (!content.trim() && mediaFiles.length === 0) {
      setError('Please add some content or media')
      return
    }
    
    setIsSubmitting(true)
    setError(null)
    
    try {
      const formData = new FormData()
      formData.append('content', content)
      formData.append('privacy', privacy)
      
      // Add media files
      mediaFiles.forEach((file, index) => {
        formData.append('media', file)
      })
      
      // Add metadata
      if (hashtags.length > 0) {
        formData.append('hashtags', JSON.stringify(hashtags))
      }
      if (mentions.length > 0) {
        formData.append('mentions', JSON.stringify(mentions))
      }
      if (location) {
        formData.append('location', JSON.stringify(location))
      }
      if (collaborators.length > 0) {
        formData.append('collaborators', JSON.stringify(collaborators))
      }
      
      // Call the callback with form data
      await onPostCreated(formData)
      
      // Reset form
      handleClose()
    } catch (err) {
      setError(err.message || 'Failed to create post')
    } finally {
      setIsSubmitting(false)
    }
  }
  
  // Handle close
  const handleClose = () => {
    setContent('')
    setMediaFiles([])
    setMediaPreviews([])
    setHashtags([])
    setMentions([])
    setLocation(null)
    setCollaborators([])
    setPrivacy('public')
    setError(null)
    onClose()
  }
  
  if (!isOpen) return null
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Create Post</h2>
          <button
            onClick={handleClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
          >
            <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">close</span>
          </button>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* User Info */}
          <div className="flex items-center gap-3">
            <Avatar user={user} size="md" />
            <div>
              <p className="font-semibold text-slate-900 dark:text-white">{user?.name}</p>
              <button
                onClick={() => setShowPrivacyMenu(!showPrivacyMenu)}
                className="flex items-center gap-1 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                <span className="material-symbols-outlined text-sm">
                  {privacy === 'public' ? 'public' : privacy === 'friends' ? 'group' : 'lock'}
                </span>
                <span className="capitalize">{privacy}</span>
                <span className="material-symbols-outlined text-sm">expand_more</span>
              </button>
              
              {/* Privacy Menu */}
              {showPrivacyMenu && (
                <div className="absolute mt-2 bg-white dark:bg-slate-700 rounded-xl shadow-lg border border-slate-200 dark:border-slate-600 py-2 z-10">
                  {['public', 'friends', 'private'].map((option) => (
                    <button
                      key={option}
                      onClick={() => {
                        setPrivacy(option)
                        setShowPrivacyMenu(false)
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-600 flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm">
                        {option === 'public' ? 'public' : option === 'friends' ? 'group' : 'lock'}
                      </span>
                      <span className="capitalize text-slate-900 dark:text-white">{option}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          
          {/* Text Input */}
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's on your mind?"
            className="w-full min-h-[120px] p-3 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400"
            maxLength={5000}
          />
          
          {/* Character Count */}
          <div className="text-right text-sm text-slate-500">
            {content.length} / 5000
          </div>
          
          {/* Detected Hashtags & Mentions */}
          {(hashtags.length > 0 || mentions.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {hashtags.map((tag, i) => (
                <span key={`tag-${i}`} className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-300 rounded-full text-sm">
                  #{tag}
                </span>
              ))}
              {mentions.map((mention, i) => (
                <span key={`mention-${i}`} className="px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-600 dark:text-purple-300 rounded-full text-sm">
                  @{mention}
                </span>
              ))}
            </div>
          )}
          
          {/* Media Previews */}
          {mediaPreviews.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {mediaPreviews.map((preview, index) => (
                <div key={index} className="relative group">
                  {preview.type === 'image' ? (
                    <img
                      src={preview.url}
                      alt={preview.name}
                      className="w-full h-48 object-cover rounded-xl"
                    />
                  ) : (
                    <video
                      src={preview.url}
                      className="w-full h-48 object-cover rounded-xl"
                      controls
                    />
                  )}
                  <button
                    onClick={() => removeMedia(index)}
                    className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              ))}
            </div>
          )}
          
          {/* Location */}
          {location && (
            <div className="flex items-center gap-2 p-3 bg-slate-50 dark:bg-slate-700 rounded-xl">
              <span className="material-symbols-outlined text-blue-500">location_on</span>
              <span className="text-slate-900 dark:text-white">{location.name}</span>
              <button
                onClick={() => setLocation(null)}
                className="ml-auto p-1 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-full"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>
          )}
          
          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-100 dark:bg-red-900 text-red-600 dark:text-red-300 rounded-xl">
              {error}
            </div>
          )}
        </div>
        
        {/* Footer Actions */}
        <div className="border-t border-slate-200 dark:border-slate-700 p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {/* Photo Upload */}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
                title="Add Photo"
              >
                <span className="material-symbols-outlined text-green-500">image</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFileSelect(e, 'image')}
                className="hidden"
              />
              
              {/* Video Upload */}
              <button
                onClick={() => videoInputRef.current?.click()}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
                title="Add Video"
              >
                <span className="material-symbols-outlined text-red-500">videocam</span>
              </button>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                onChange={(e) => handleFileSelect(e, 'video')}
                className="hidden"
              />
              
              {/* Camera */}
              <button
                onClick={handleCameraCapture}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
                title="Camera"
              >
                <span className="material-symbols-outlined text-blue-500">photo_camera</span>
              </button>
              
              {/* Location */}
              <button
                onClick={() => setShowLocationPicker(!showLocationPicker)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
                title="Add Location"
              >
                <span className="material-symbols-outlined text-orange-500">location_on</span>
              </button>
              
              {/* Collaborators */}
              <button
                onClick={() => setShowCollaboratorPicker(!showCollaboratorPicker)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
                title="Tag People"
              >
                <span className="material-symbols-outlined text-purple-500">person_add</span>
              </button>
            </div>
          </div>
          
          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting || (!content.trim() && mediaFiles.length === 0)}
            className="w-full py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white font-semibold rounded-xl transition-colors disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default CreatePostModal
