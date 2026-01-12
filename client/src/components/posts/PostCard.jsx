import { useState } from 'react'
import { Link } from 'react-router-dom'
import MediaCarousel from './MediaCarousel'
import PostActions from './PostActions'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function PostCard({ post, currentUser, onDelete, onLike, onEdit }) {
  const [showMenu, setShowMenu] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editedContent, setEditedContent] = useState(post.content)
  // Handle both number (like count) and array (liked user handles) formats
  const [likes, setLikes] = useState(Array.isArray(post.likes) ? post.likes : [])
  const [likeCount, setLikeCount] = useState(
    typeof post.likes === 'number' ? post.likes : (post.likes?.length || 0)
  )
  const [commentCount] = useState(post.comments?.length || 0)

  // Handle author as both string (handle) and object {handle, name, photo}
  const authorHandle = typeof post.author === 'string' ? post.author : post.author?.handle
  const authorName = post.author?.name || post.authorData?.name || authorHandle
  const authorPhoto = post.author?.photo || post.authorData?.photo
  
  const isOwner = currentUser?.handle === authorHandle

  // Format timestamp
  const getTimeAgo = (timestamp) => {
    const now = new Date()
    const date = new Date(timestamp)
    const diffMs = now - date
    const diffMinutes = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffMinutes < 1) return 'just now'
    if (diffMinutes < 60) return `${diffMinutes}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  // Handle like
  const handleLike = async () => {
    const wasLiked = likes.includes(currentUser?.handle)
    
    // Optimistic update
    if (wasLiked) {
      setLikes(likes.filter(h => h !== currentUser?.handle))
      setLikeCount(prev => Math.max(0, prev - 1))
    } else {
      setLikes([...likes, currentUser?.handle])
      setLikeCount(prev => prev + 1)
    }
    
    // Call parent handler
    if (onLike) {
      await onLike(post._id)
    }
  }

  // Handle edit save
  const handleSaveEdit = () => {
    if (onEdit) {
      onEdit(post._id, editedContent)
    }
    setIsEditing(false)
  }

  // Parse hashtags and mentions
  const renderContent = (content) => {
    if (!content) return null
    
    const parts = content.split(/(\s+|#\w+|@\w+)/)
    
    return parts.map((part, index) => {
      if (part.startsWith('#')) {
        return (
          <span key={index} className="text-[#0d59f2] hover:underline cursor-pointer">
            {part}
          </span>
        )
      } else if (part.startsWith('@')) {
        return (
          <Link
            key={index}
            to={`/profile/${part.slice(1)}`}
            className="text-[#0d59f2] hover:underline"
          >
            {part}
          </Link>
        )
      }
      return <span key={index}>{part}</span>
    })
  }

  // Get user avatar
  const userAvatar = authorPhoto
    ? `${API_URL}/${authorPhoto}`
    : `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&size=128`

  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-200 dark:border-gray-700 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Post Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <Link to={`/profile/${authorHandle}`}>
            <div
              className="w-12 h-12 rounded-full bg-cover bg-center ring-2 ring-white dark:ring-gray-800 cursor-pointer hover:opacity-90 transition-opacity"
              style={{ backgroundImage: `url(${userAvatar})` }}
            />
          </Link>

          {/* User Info */}
          <div>
            <Link to={`/profile/${authorHandle}`} className="hover:underline">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                {authorName}
              </h3>
            </Link>
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <span>@{authorHandle}</span>
              <span>•</span>
              <span>{getTimeAgo(post.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Three-dot Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 hover:bg-slate-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">
              more_vert
            </span>
          </button>

          {showMenu && (
            <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-gray-800 rounded-xl shadow-lg border border-slate-200 dark:border-gray-700 py-2 z-10">
              {isOwner ? (
                <>
                  <button
                    onClick={() => {
                      setIsEditing(true)
                      setShowMenu(false)
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-gray-700 text-slate-900 dark:text-white flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm">edit</span>
                    Edit Post
                  </button>
                  <button
                    onClick={() => {
                      if (onDelete) onDelete(post._id)
                      setShowMenu(false)
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-gray-700 text-red-600 flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                    Delete Post
                  </button>
                </>
              ) : (
                <>
                  <button className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-gray-700 text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">flag</span>
                    Report Post
                  </button>
                  <button className="w-full px-4 py-2 text-left hover:bg-slate-100 dark:hover:bg-gray-700 text-slate-900 dark:text-white flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">block</span>
                    Hide Post
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Post Content */}
      <div className="px-4 pb-3">
        {isEditing ? (
          <div className="space-y-2">
            <textarea
              value={editedContent}
              onChange={(e) => setEditedContent(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
              rows={4}
            />
            <div className="flex gap-2">
              <button
                onClick={handleSaveEdit}
                className="px-4 py-2 bg-[#0d59f2] text-white rounded-lg hover:bg-[#0d59f2]/90 transition-colors"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setIsEditing(false)
                  setEditedContent(post.content)
                }}
                className="px-4 py-2 bg-slate-200 dark:bg-gray-700 text-slate-900 dark:text-white rounded-lg hover:bg-slate-300 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="text-slate-900 dark:text-white whitespace-pre-wrap leading-relaxed">
            {renderContent(post.content)}
          </p>
        )}
      </div>

      {/* Post Media */}
      {post.media && post.media.path && (
        <div className="w-full">
          {post.media.type === 'video' ? (
            <video
              src={`${API_URL}/${post.media.path}`}
              controls
              className="w-full max-h-[600px] object-contain bg-black"
            />
          ) : post.media.type === 'image' ? (
            <img
              src={`${API_URL}/${post.media.path}`}
              alt="Post media"
              className="w-full max-h-[600px] object-cover cursor-pointer"
            />
          ) : null}
        </div>
      )}

      {/* Multiple Media - Carousel */}
      {post.media && Array.isArray(post.media) && post.media.length > 0 && (
        <MediaCarousel media={post.media} />
      )}

      {/* Post Actions */}
      <PostActions
        likes={likeCount}
        isLiked={likes.includes(currentUser?.handle)}
        commentCount={commentCount}
        onLike={handleLike}
        onComment={() => console.log('Open comment modal')}
        onShare={() => console.log('Share post')}
      />
    </div>
  )
}
