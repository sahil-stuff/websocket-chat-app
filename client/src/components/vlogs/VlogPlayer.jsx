import { useState, useRef, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { formatDistanceToNow } from 'date-fns'
import axios from 'axios'

export default function VlogPlayer({ vlog, isOpen, onClose, onLike, onDelete }) {
  const { token, user } = useSelector((state) => state.auth)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [loadingComments, setLoadingComments] = useState(false)
  const [submittingComment, setSubmittingComment] = useState(false)
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(vlog?.likes || 0)
  const [viewIncremented, setViewIncremented] = useState(false)
  const videoRef = useRef(null)

  const isOwner = user?._id === vlog?.creator._id

  useEffect(() => {
    if (isOpen && vlog) {
      loadComments()
      checkIfLiked()
      
      // Increment view count after 3 seconds of watching
      if (!viewIncremented) {
        const timer = setTimeout(() => {
          incrementView()
        }, 3000)
        return () => clearTimeout(timer)
      }
    }
  }, [isOpen, vlog])

  const loadComments = async () => {
    if (!vlog?._id) return
    
    setLoadingComments(true)
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/vlogs/${vlog._id}/comments`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setComments(response.data.comments || [])
    } catch (err) {
      console.error('Failed to load comments:', err)
    } finally {
      setLoadingComments(false)
    }
  }

  const checkIfLiked = async () => {
    if (!vlog?._id) return
    
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/vlogs/${vlog._id}/like-status`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setLiked(response.data.liked)
    } catch (err) {
      console.error('Failed to check like status:', err)
    }
  }

  const incrementView = async () => {
    if (!vlog?._id || viewIncremented) return
    
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/vlogs/${vlog._id}/view`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setViewIncremented(true)
    } catch (err) {
      console.error('Failed to increment view:', err)
    }
  }

  const handleLike = async () => {
    if (!vlog?._id) return
    
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/vlogs/${vlog._id}/like`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setLiked(response.data.liked)
      setLikeCount(response.data.likeCount)
      onLike?.(vlog._id, response.data.liked)
    } catch (err) {
      console.error('Failed to like vlog:', err)
    }
  }

  const handleComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim() || !vlog?._id) return
    
    setSubmittingComment(true)
    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/vlogs/${vlog._id}/comment`,
        { text: newComment.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setComments([response.data.comment, ...comments])
      setNewComment('')
    } catch (err) {
      console.error('Failed to post comment:', err)
    } finally {
      setSubmittingComment(false)
    }
  }

  const handleShare = () => {
    const url = `${window.location.origin}/vlogging?v=${vlog._id}`
    if (navigator.share) {
      navigator.share({
        title: vlog.title,
        text: vlog.description,
        url: url,
      })
    } else {
      navigator.clipboard.writeText(url)
      alert('Link copied to clipboard!')
    }
  }

  const formatViews = (count) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`
    return count
  }

  if (!isOpen || !vlog) return null

  return (
    <div className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center">
      <div className="w-full h-full max-w-7xl flex flex-col lg:flex-row overflow-hidden">
        {/* Video Section */}
        <div className="flex-1 flex flex-col bg-black">
          {/* Close Button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
          >
            <span className="material-symbols-outlined text-2xl">close</span>
          </button>

          {/* Video Player */}
          <div className="flex-1 flex items-center justify-center">
            <video
              ref={videoRef}
              src={vlog.videoUrl}
              poster={vlog.thumbnail}
              controls
              autoPlay
              className="w-full h-full"
            />
          </div>

          {/* Video Info (Mobile) */}
          <div className="lg:hidden p-4 bg-slate-900 dark:bg-slate-950 text-white">
            <h1 className="text-xl font-bold mb-2">{vlog.title}</h1>
            <div className="flex items-center gap-4 text-sm text-slate-300 mb-4">
              <span>{formatViews(vlog.views || 0)} views</span>
              <span>•</span>
              <span>{formatDistanceToNow(new Date(vlog.createdAt), { addSuffix: true })}</span>
            </div>

            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full bg-cover bg-center"
                style={{
                  backgroundImage: vlog.creator.avatar
                    ? `url(${vlog.creator.avatar})`
                    : `url(https://ui-avatars.com/api/?name=${vlog.creator.name})`,
                }}
              />
              <div className="flex-1">
                <div className="font-semibold">{vlog.creator.name}</div>
              </div>
            </div>

            <div className="flex items-center gap-2 mt-4">
              <button
                onClick={handleLike}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                  liked
                    ? 'bg-red-500 text-white'
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <span className="material-symbols-outlined" style={{ fontVariationSettings: liked ? "'FILL' 1" : "'FILL' 0" }}>
                  favorite
                </span>
                <span className="text-sm font-semibold">{likeCount}</span>
              </button>

              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20"
              >
                <span className="material-symbols-outlined">share</span>
                <span className="text-sm font-semibold">Share</span>
              </button>

              {isOwner && (
                <button
                  onClick={() => {
                    if (confirm('Delete this vlog?')) {
                      onDelete?.(vlog._id)
                      onClose()
                    }
                  }}
                  className="ml-auto p-2 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400"
                >
                  <span className="material-symbols-outlined">delete</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Info & Comments Section (Desktop) */}
        <div className="hidden lg:flex lg:w-96 xl:w-[28rem] flex-col bg-white dark:bg-slate-900">
          {/* Header */}
          <div className="p-4 border-b border-slate-200 dark:border-white/10">
            <h1 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
              {vlog.title}
            </h1>
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
              <span>{formatViews(vlog.views || 0)} views</span>
              <span>•</span>
              <span>{formatDistanceToNow(new Date(vlog.createdAt), { addSuffix: true })}</span>
            </div>
          </div>

          {/* Creator Info */}
          <div className="p-4 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center gap-3 mb-4">
              <div
                className="w-12 h-12 rounded-full bg-cover bg-center"
                style={{
                  backgroundImage: vlog.creator.avatar
                    ? `url(${vlog.creator.avatar})`
                    : `url(https://ui-avatars.com/api/?name=${vlog.creator.name})`,
                }}
              />
              <div className="flex-1">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {vlog.creator.name}
                </div>
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  @{vlog.creator.handle}
                </div>
              </div>
            </div>

            {vlog.description && (
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                {vlog.description}
              </p>
            )}

            {vlog.tags && vlog.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {vlog.tags.map((tag, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 bg-slate-100 dark:bg-white/5 text-xs text-[#0d59f2] rounded-full"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 mt-4">
              <button
                onClick={handleLike}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${
                  liked
                    ? 'bg-red-500 text-white'
                    : 'bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20'
                }`}
              >
                <span className="material-symbols-outlined text-xl" style={{ fontVariationSettings: liked ? "'FILL' 1" : "'FILL' 0" }}>
                  favorite
                </span>
                <span className="text-sm font-semibold">{likeCount}</span>
              </button>

              <button
                onClick={handleShare}
                className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20"
              >
                <span className="material-symbols-outlined text-xl">share</span>
              </button>

              {isOwner && (
                <button
                  onClick={() => {
                    if (confirm('Delete this vlog?')) {
                      onDelete?.(vlog._id)
                      onClose()
                    }
                  }}
                  className="ml-auto p-2 rounded-full bg-red-500/20 hover:bg-red-500/30 text-red-400"
                >
                  <span className="material-symbols-outlined">delete</span>
                </button>
              )}
            </div>
          </div>

          {/* Comments */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-white/10">
              <h3 className="font-semibold text-slate-900 dark:text-white">
                Comments ({comments.length})
              </h3>
            </div>

            {/* Comment Input */}
            <form onSubmit={handleComment} className="p-4 border-b border-slate-200 dark:border-white/10">
              <div className="flex gap-3">
                <div
                  className="w-8 h-8 rounded-full bg-cover bg-center flex-shrink-0"
                  style={{
                    backgroundImage: user?.avatar
                      ? `url(${user.avatar})`
                      : `url(https://ui-avatars.com/api/?name=${user?.name})`,
                  }}
                />
                <div className="flex-1">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Add a comment..."
                    className="w-full px-3 py-2 bg-slate-100 dark:bg-white/5 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0d59f2] text-sm"
                  />
                  {newComment && (
                    <div className="flex gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => setNewComment('')}
                        className="px-3 py-1 text-sm text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 rounded transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={submittingComment}
                        className="px-3 py-1 text-sm bg-[#0d59f2] text-white rounded hover:bg-[#0d59f2]/90 disabled:opacity-50"
                      >
                        Comment
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </form>

            {/* Comments List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loadingComments ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#0d59f2] border-t-transparent"></div>
                </div>
              ) : comments.length === 0 ? (
                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                  No comments yet. Be the first to comment!
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment._id} className="flex gap-3">
                    <div
                      className="w-8 h-8 rounded-full bg-cover bg-center flex-shrink-0"
                      style={{
                        backgroundImage: comment.user.avatar
                          ? `url(${comment.user.avatar})`
                          : `url(https://ui-avatars.com/api/?name=${comment.user.name})`,
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {comment.user.name}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">
                        {comment.text}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
