import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Avatar from '../common/Avatar'
import UserProfile from '../common/UserProfile'
import GlassCard from '../ui/GlassCard'
import GlassModal from '../ui/GlassModal'
import { storyService } from '../../services'

const PostCard = ({ post, onPostUpdate, onPostDeleted }) => {
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)
  const videoRef = useRef(null)
  const [isLiked, setIsLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(post.likeCount || 0)
  const [commentCount, setCommentCount] = useState(post.commentCount || 0)
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [isLoadingComments, setIsLoadingComments] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [showMediaModal, setShowMediaModal] = useState(false)
  
  const isOwner = user?._id === post.author?._id
  
  // Auto-play video when in viewport
  useEffect(() => {
    if (!videoRef.current) return
    
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            videoRef.current?.play()
          } else {
            videoRef.current?.pause()
          }
        })
      },
      { threshold: 0.5 }
    )
    
    observer.observe(videoRef.current)
    
    return () => observer.disconnect()
  }, [])
  
  // Navigate to profile
  const handleProfileClick = (e) => {
    e.stopPropagation()
    if (post.author?.handle) {
      navigate(`/profile/${post.author.handle}`)
    }
  }
  
  // Format time ago
  const formatTimeAgo = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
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
    try {
      await storyService.likePost(post._id)
      setIsLiked(!isLiked)
      setLikeCount(prev => isLiked ? prev - 1 : prev + 1)
    } catch (error) {
      console.error('Failed to like post:', error)
    }
  }
  
  // Load comments when section is opened
  useEffect(() => {
    const loadComments = async () => {
      if (showComments) {
        setIsLoadingComments(true)
        try {
          const response = await storyService.getComments(post._id)
          console.log('Comments API response:', response)
          // API interceptor returns response.data directly, so response is already the data object
          if (response && response.success) {
            const fetchedComments = response.data.comments || []
            console.log('Fetched comments:', fetchedComments)
            setComments(fetchedComments)
          }
        } catch (error) {
          console.error('Failed to load comments:', error)
        } finally {
          setIsLoadingComments(false)
        }
      } else {
        // Reset comments when closing
        setComments([])
      }
    }
    
    loadComments()
  }, [showComments, post._id])
  
  // Handle comment submission
  const handleCommentSubmit = async () => {
    if (!newComment.trim()) return
    
    setIsSubmittingComment(true)
    try {
      const response = await storyService.addComment(post._id, newComment)
      
      // API interceptor returns response.data directly
      if (response && response.success) {
        const comment = response.data.comment
        setComments(prev => [comment, ...prev])
        setCommentCount(prev => prev + 1)
        setNewComment('')
      }
    } catch (error) {
      console.error('Failed to post comment:', error)
      alert('Failed to post comment. Please try again.')
    } finally {
      setIsSubmittingComment(false)
    }
  }
  
  // Handle share
  const handleShare = () => {
    // Copy link to clipboard
    const postUrl = `${window.location.origin}/posts/${post._id}`
    navigator.clipboard.writeText(postUrl)
    alert('Link copied to clipboard!')
  }
  
  // Handle delete post
  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this post?')) return
    
    try {
      await storyService.deletePost(post._id)
      if (onPostDeleted) {
        onPostDeleted(post._id)
      }
    } catch (error) {
      console.error('Failed to delete post:', error)
      alert('Failed to delete post')
    }
  }
  
  // Handle hide post
  const handleHide = async () => {
    try {
      await storyService.hidePost(post._id)
      if (onPostDeleted) {
        onPostDeleted(post._id)
      }
    } catch (error) {
      console.error('Failed to hide post:', error)
      alert('Failed to hide post')
    }
  }
  
  // Handle report post
  const handleReport = async () => {
    const reason = prompt('Why are you reporting this post?')
    if (!reason) return
    
    try {
      await storyService.reportPost(post._id, reason)
      alert('Post reported successfully')
      setShowMenu(false)
    } catch (error) {
      console.error('Failed to report post:', error)
      alert('Failed to report post')
    }
  }
  
  return (
    <>
    <GlassCard className="overflow-hidden mb-4 relative group" hover={false}>
      {/* Gradient Overlay for Modern Look */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-[20px]" />
      
      {/* Post Header */}
      <div className="p-4 flex items-start justify-between relative z-10">
        <UserProfile
          user={post.author}
          size="md"
          showName={true}
          showHandle={true}
          showAvatar={true}
          clickable={true}
          nameClassName="text-slate-900 dark:text-white font-semibold"
          handleClassName="text-slate-500 dark:text-slate-400 text-sm"
        />
        <div className="flex items-center gap-1">
          <span className="text-sm text-slate-500 dark:text-slate-400">{formatTimeAgo(post.createdAt)}</span>
          
          {/* More Options */}
          <div className="relative">
            <button 
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
            >
              <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">more_horiz</span>
            </button>
            
            {/* Dropdown Menu */}
            {showMenu && (
              <>
                <div 
                  className="fixed inset-0 z-10" 
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 z-20 overflow-hidden">
                  {isOwner ? (
                    <>
                      <button
                        onClick={() => {
                          setShowMenu(false)
                          // TODO: Implement edit
                          alert('Edit feature coming soon!')
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-3 text-slate-700 dark:text-slate-300"
                      >
                        <span className="material-symbols-outlined text-sm">edit</span>
                        <span>Edit post</span>
                      </button>
                      <button
                        onClick={() => {
                          setShowMenu(false)
                          handleDelete()
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-3 text-red-600 dark:text-red-400"
                      >
                        <span className="material-symbols-outlined text-sm">delete</span>
                        <span>Delete post</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setShowMenu(false)
                          handleHide()
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-3 text-slate-700 dark:text-slate-300"
                      >
                        <span className="material-symbols-outlined text-sm">visibility_off</span>
                        <span>Hide post</span>
                      </button>
                      <button
                        onClick={() => {
                          handleReport()
                        }}
                        className="w-full px-4 py-3 text-left hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-3 text-red-600 dark:text-red-400"
                      >
                        <span className="material-symbols-outlined text-sm">flag</span>
                        <span>Report post</span>
                      </button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      
      {/* Post Content */}
      <div className="px-4 pb-3 relative z-10">
        <p className="text-slate-900 dark:text-white whitespace-pre-wrap">
          {post.content}
        </p>
      </div>
      
      {/* Post Media */}
      {post.media && post.media.length > 0 && (
        <div className="px-4 pb-3 relative z-10">
          {post.media[0].type === 'image' ? (
            <img
              src={`http://localhost:4000/${post.media[0].url}`}
              alt="Post media"
              className="w-full rounded-xl object-cover max-h-96 cursor-pointer hover:opacity-95 transition-opacity"
              onClick={() => setShowMediaModal(true)}
            />
          ) : (
            <video
              ref={videoRef}
              src={`http://localhost:4000/${post.media[0].url}`}
              loop
              muted
              playsInline
              className="w-full rounded-xl object-cover max-h-96 cursor-pointer hover:opacity-95 transition-opacity"
              onClick={() => setShowMediaModal(true)}
            />
          )}
        </div>
      )}
      
      {/* Post Stats */}
      <div className="px-4 py-2 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400 border-t border-slate-200/50 dark:border-slate-700/50 relative z-10">
        <span>{likeCount} {likeCount === 1 ? 'like' : 'likes'}</span>
        <div className="flex items-center gap-4">
          <span>{commentCount} {commentCount === 1 ? 'comment' : 'comments'}</span>
          <span>{post.shareCount || 0} {post.shareCount === 1 ? 'share' : 'shares'}</span>
        </div>
      </div>
      
      {/* Post Actions */}
      <div className="px-4 py-2 flex items-center justify-around border-t border-slate-200/50 dark:border-slate-700/50 relative z-10">
        {/* Like Button */}
        <button
          onClick={handleLike}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors ${
            isLiked ? 'text-red-500' : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <span className={`material-symbols-outlined ${isLiked ? 'fill' : ''}`}>
            favorite
          </span>
          <span className="font-medium">Like</span>
        </button>
        
        {/* Comment Button */}
        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-slate-600 dark:text-slate-400"
        >
          <span className="material-symbols-outlined">comment</span>
          <span className="font-medium">Comment</span>
        </button>
        
        {/* Share Button */}
        <button
          onClick={handleShare}
          className="flex items-center gap-2 px-4 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-slate-600 dark:text-slate-400"
        >
          <span className="material-symbols-outlined">share</span>
          <span className="font-medium">Share</span>
        </button>
      </div>
      
      {/* Comments Section */}
      {showComments && (
        <div className="border-t border-slate-200/50 dark:border-slate-700/50 p-4 space-y-4 relative z-10 backdrop-blur-sm bg-white/5 dark:bg-black/10">
          {/* Comment Input */}
          <div className="flex items-start gap-3">
            <Avatar user={{ name: 'You' }} size="sm" />
            <div className="flex-1">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-white placeholder-slate-400"
                rows="2"
              />
              <div className="flex items-center justify-end gap-2 mt-2">
                <button
                  onClick={handleCommentSubmit}
                  disabled={!newComment.trim() || isSubmittingComment}
                  className="px-4 py-1.5 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-300 dark:disabled:bg-slate-600 text-white text-sm font-medium rounded-lg transition-colors disabled:cursor-not-allowed"
                >
                  {isSubmittingComment ? 'Posting...' : 'Post'}
                </button>
              </div>
            </div>
          </div>
          
          {/* Loading Comments */}
          {isLoadingComments && (
            <div className="flex items-center justify-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              <span className="ml-2 text-slate-500 dark:text-slate-400">Loading comments...</span>
            </div>
          )}
          
          {/* No Comments Message */}
          {!isLoadingComments && comments.length === 0 && (
            <div className="text-center py-4 text-slate-500 dark:text-slate-400">
              No comments yet. Be the first to comment!
            </div>
          )}
          
          {/* Comments List */}
          {!isLoadingComments && comments.length > 0 && (
            <div className="space-y-3">
              {comments.map((comment) => (
                <div key={comment._id} className="flex items-start gap-3">
                  <UserProfile
                    user={comment.user}
                    size="sm"
                    showName={false}
                    showAvatar={true}
                    clickable={true}
                  />
                  <div className="flex-1">
                    <div className="bg-slate-50 dark:bg-slate-700 rounded-lg p-3">
                      <UserProfile
                        user={comment.user}
                        size="sm"
                        showName={true}
                        showAvatar={false}
                        clickable={true}
                        nameClassName="text-slate-900 dark:text-white font-semibold"
                      />
                      <p className="text-slate-700 dark:text-slate-300 text-sm mt-1">
                        {comment.content}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>{formatTimeAgo(comment.createdAt)}</span>
                      <button className="hover:underline">Like</button>
                      <button className="hover:underline">Reply</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </GlassCard>
    
    {/* Media Viewer Modal */}
    {showMediaModal && post.media && post.media.length > 0 && (
      <GlassModal
        isOpen={showMediaModal}
        onClose={() => setShowMediaModal(false)}
        title="View Media"
        size="full"
      >
        <div className="flex items-center justify-center bg-black/80 rounded-xl p-2 min-h-[80vh]">
          {post.media[0].type === 'image' ? (
            <img
              src={`http://localhost:4000/${post.media[0].url}`}
              alt="Post media fullscreen"
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
          ) : (
            <video
              src={`http://localhost:4000/${post.media[0].url}`}
              controls
              autoPlay
              loop
              className="max-w-full max-h-[85vh] object-contain rounded-lg"
            />
          )}
        </div>
      </GlassModal>
    )}
  </>
  )
}

export default PostCard
