import { useState, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'
import { storyService } from '../../services'
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils'
import ConfirmModal from '../common/ConfirmModal'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function StoryViewer({ storyGroups, initialGroupIndex = 0, onClose }) {
  const [currentGroupIndex, setCurrentGroupIndex] = useState(initialGroupIndex)
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [isMuted, setIsMuted] = useState(false)
  const [replyText, setReplyText] = useState('')
  const [touchStart, setTouchStart] = useState(null)
  const [showViewers, setShowViewers] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  
  const { user } = useSelector((state) => state.auth)
  const progressInterval = useRef(null)
  const videoRef = useRef(null)

  const currentGroup = storyGroups[currentGroupIndex]
  const currentStory = currentGroup?.stories[currentStoryIndex]
  const isOwn = currentGroup?.user._id === user._id

  const STORY_DURATION = 5000 // 5 seconds

  // Progress timer
  useEffect(() => {
    if (!currentStory || isPaused) {
      if (progressInterval.current) {
        clearInterval(progressInterval.current)
      }
      return
    }

    setProgress(0)
    
    progressInterval.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          handleNext()
          return 0
        }
        return prev + (100 / (STORY_DURATION / 100))
      })
    }, 100)

    return () => {
      if (progressInterval.current) {
        clearInterval(progressInterval.current)
      }
    }
  }, [currentStory, isPaused, currentGroupIndex, currentStoryIndex])

  // Mark story as viewed
  useEffect(() => {
    if (currentStory && !isOwn) {
      storyService.viewStory(currentStory._id).catch(err => 
        console.error('Failed to mark story as viewed:', err)
      )
    }
  }, [currentStory?._id, isOwn])

  const handleNext = () => {
    // Next story in current group
    if (currentStoryIndex < currentGroup.stories.length - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1)
      setProgress(0)
    } 
    // Next group
    else if (currentGroupIndex < storyGroups.length - 1) {
      setCurrentGroupIndex(currentGroupIndex + 1)
      setCurrentStoryIndex(0)
      setProgress(0)
    } 
    // No more stories - schedule close for next tick
    else {
      setTimeout(() => onClose(), 0)
    }
  }

  const handlePrevious = () => {
    // Previous story in current group
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1)
      setProgress(0)
    } 
    // Previous group
    else if (currentGroupIndex > 0) {
      const prevGroupIndex = currentGroupIndex - 1
      setCurrentGroupIndex(prevGroupIndex)
      setCurrentStoryIndex(storyGroups[prevGroupIndex].stories.length - 1)
      setProgress(0)
    }
  }

  const handleTapLeft = () => {
    handlePrevious()
  }

  const handleTapRight = () => {
    handleNext()
  }

  const handleTouchStart = (e) => {
    setTouchStart(e.touches[0].clientX)
  }

  const handleTouchEnd = (e) => {
    if (!touchStart) return
    
    const touchEnd = e.changedTouches[0].clientX
    const diff = touchStart - touchEnd

    // Swipe left (next group)
    if (diff > 50 && currentGroupIndex < storyGroups.length - 1) {
      setCurrentGroupIndex(currentGroupIndex + 1)
      setCurrentStoryIndex(0)
      setProgress(0)
    }
    // Swipe right (previous group)
    else if (diff < -50 && currentGroupIndex > 0) {
      setCurrentGroupIndex(currentGroupIndex - 1)
      setCurrentStoryIndex(0)
      setProgress(0)
    }

    setTouchStart(null)
  }

  const handleReply = async () => {
    if (!replyText.trim()) return
    
    try {
      // await storyService.replyToStory(currentStory._id, replyText)
      setReplyText('')
      // Show success feedback
    } catch (error) {
      console.error('Failed to send reply:', error)
    }
  }

  const handleDeleteStory = async () => {
    setIsDeleting(true)
    try {
      await storyService.deleteStory(currentStory._id)
      toast.success('Story deleted successfully')
      
      // Remove story from current group
      const updatedStories = [...currentGroup.stories]
      updatedStories.splice(currentStoryIndex, 1)
      
      // If no more stories in this group, close viewer
      if (updatedStories.length === 0) {
        onClose()
        return
      }
      
      // Move to next story or previous if at end
      if (currentStoryIndex >= updatedStories.length) {
        setCurrentStoryIndex(updatedStories.length - 1)
      }
      
      setProgress(0)
      setShowDeleteConfirm(false)
    } catch (error) {
      console.error('Failed to delete story:', error)
      toast.error('Failed to delete story. Please try again.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') handleNext()
    else if (e.key === 'ArrowLeft') handlePrevious()
    else if (e.key === 'Escape') onClose()
  }

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [currentGroupIndex, currentStoryIndex])

  if (!currentGroup || !currentStory) return null

  return (
    <div 
      className="fixed inset-0 bg-black z-50 flex items-center justify-center"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-50 text-white hover:bg-white/20 rounded-full p-2 transition-colors"
      >
        <span className="material-symbols-outlined text-3xl">close</span>
      </button>

      {/* Progress Bars */}
      <div className="absolute top-0 left-0 right-0 z-40 flex gap-1 p-2">
        {currentGroup.stories.map((_, index) => (
          <div key={index} className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden">
            <div
              className="h-full bg-white transition-all duration-100"
              style={{
                width: index < currentStoryIndex 
                  ? '100%' 
                  : index === currentStoryIndex 
                    ? `${progress}%` 
                    : '0%'
              }}
            />
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="absolute top-4 left-0 right-0 z-40 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* User Avatar */}
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white">
            {currentGroup.user?.avatar ? (
              <img
                src={getAvatarUrl(currentGroup.user)}
                alt={currentGroup.user.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                <span className="text-white text-lg font-bold">
                  {currentGroup.user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {/* User Info */}
          <div>
            <p className="text-white font-semibold text-sm">{currentGroup.user.name}</p>
            <p className="text-white/80 text-xs">
              {formatDistanceToNow(new Date(currentStory.createdAt), { addSuffix: true })}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Delete Button (only for own stories) */}
          {isOwn && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="text-white hover:bg-red-500/30 rounded-full p-2 transition-colors"
              title="Delete story"
            >
              <span className="material-symbols-outlined">delete</span>
            </button>
          )}

          {/* Mute/Unmute Button */}
          <button
            onClick={() => setIsMuted(!isMuted)}
            className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
          >
            <span className="material-symbols-outlined">
              {isMuted ? 'volume_off' : 'volume_up'}
            </span>
          </button>
        </div>
      </div>

      {/* Story Content */}
      <div
        className="relative w-full h-full max-w-lg flex items-center justify-center"
        onMouseDown={() => setIsPaused(true)}
        onMouseUp={() => setIsPaused(false)}
        onTouchStart={(e) => {
          setIsPaused(true)
          handleTouchStart(e)
        }}
        onTouchEnd={(e) => {
          setIsPaused(false)
          handleTouchEnd(e)
        }}
      >
        {/* Navigation Areas - Tap left/right */}
        <div className="absolute inset-0 flex z-30">
          <div className="w-1/3 h-full cursor-pointer" onClick={handleTapLeft} />
          <div className="w-1/3 h-full" />
          <div className="w-1/3 h-full cursor-pointer" onClick={handleTapRight} />
        </div>

        {/* Media Content */}
        <div className="relative w-full h-full flex items-center justify-center">
          {currentStory.type === 'image' ? (
            <img
              src={currentStory.mediaUrl}
              alt="Story"
              className="max-h-full max-w-full object-contain"
            />
          ) : currentStory.type === 'video' ? (
            <video
              ref={videoRef}
              src={currentStory.mediaUrl}
              className="max-h-full max-w-full object-contain"
              autoPlay
              muted={isMuted}
              loop={false}
              onEnded={handleNext}
            />
          ) : currentStory.type === 'text' ? (
            <div
              className="w-full h-full flex items-center justify-center p-8"
              style={{ backgroundColor: currentStory.backgroundColor || '#667eea' }}
            >
              <p 
                className="text-2xl md:text-4xl font-bold text-center max-w-md"
                style={{ color: currentStory.textColor || '#FFFFFF' }}
              >
                {currentStory.caption}
              </p>
            </div>
          ) : null}

          {/* Text Overlay (for image/video stories with caption) */}
          {currentStory.caption && currentStory.type !== 'text' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <p
                className="text-white text-xl md:text-2xl font-bold text-center px-6 max-w-md"
                style={{
                  textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(0,0,0,0.5)'
                }}
              >
                {currentStory.caption}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="absolute bottom-0 left-0 right-0 z-40 p-4">
        <div className="max-w-lg mx-auto">
          {isOwn ? (
            /* View Count for Own Stories */
            <button
              onClick={() => setShowViewers(!showViewers)}
              className="w-full px-4 py-3 bg-white/10 backdrop-blur-sm border border-white/30 rounded-full text-white flex items-center justify-center gap-2 hover:bg-white/20 transition-colors"
            >
              <span className="material-symbols-outlined">visibility</span>
              <span className="font-medium">
                {currentStory.viewedBy?.length || 0} {currentStory.viewedBy?.length === 1 ? 'view' : 'views'}
              </span>
            </button>
          ) : (
            /* Reply Input for Others' Stories */
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleReply()}
                placeholder="Send message..."
                className="flex-1 px-4 py-3 bg-transparent border border-white/50 rounded-full text-white placeholder-white/70 focus:outline-none focus:border-white"
              />
              
              <button className="text-white hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-3xl">favorite</span>
              </button>

              <button 
                onClick={handleReply}
                className="text-white hover:scale-110 transition-transform"
              >
                <span className="material-symbols-outlined text-3xl">send</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Viewers List Modal (for own stories) */}
      {showViewers && isOwn && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-end justify-center p-4">
          <div className="bg-white dark:bg-slate-800 rounded-t-3xl w-full max-w-lg max-h-[70vh] overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Viewers ({currentStory.viewedBy?.length || 0})
              </h3>
              <button
                onClick={() => setShowViewers(false)}
                className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="overflow-y-auto max-h-[60vh]">
              {currentStory.viewedBy?.map((view, index) => (
                <div key={index} className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                    <span className="text-white font-bold">
                      {view.user?.name?.charAt(0).toUpperCase() || 'U'}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900 dark:text-white">{view.user?.name || 'User'}</p>
                    <p className="text-xs text-slate-500">
                      {view.viewedAt ? formatDistanceToNow(new Date(view.viewedAt), { addSuffix: true }) : 'Recently'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Story Reactions (Instagram Style) */}
      <div className="absolute bottom-24 right-4 z-40 flex flex-col gap-3">
        {['❤️', '😂', '😮', '😢', '👏'].map((emoji) => (
          <button
            key={emoji}
            className="text-3xl hover:scale-125 transition-transform filter drop-shadow-lg"
          >
            {emoji}
          </button>
        ))}
      </div>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteStory}
        title="Delete Story"
        message="Are you sure you want to delete this story? This action cannot be undone."
        confirmText={isDeleting ? 'Deleting...' : 'Delete'}
        cancelText="Cancel"
        confirmButtonClass="bg-red-500 hover:bg-red-600"
      />
    </div>
  )
}
