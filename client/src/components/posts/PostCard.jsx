import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import Avatar from '../common/Avatar'
import UserProfile from '../common/UserProfile'
import GlassCard from '../ui/GlassCard'
import GlassModal from '../ui/GlassModal'
import ConfirmModal from '../common/ConfirmModal'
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
  const [replyingTo, setReplyingTo] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [commentLikes, setCommentLikes] = useState({})
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  })
  const [reportModal, setReportModal] = useState({
    isOpen: false,
    reportReason: ''
  })
  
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
            
            // Initialize like states for comments and replies
            const initialLikes = {}
            fetchedComments.forEach(comment => {
              if (comment.likes && comment.likes.includes(user?._id)) {
                initialLikes[comment._id] = true
              }
              if (comment.replies) {
                comment.replies.forEach(reply => {
                  if (reply.likes && reply.likes.includes(user?._id)) {
                    initialLikes[reply._id] = true
                  }
                })
              }
            })
            setCommentLikes(initialLikes)
          }
        } catch (error) {
          console.error('Failed to load comments:', error)
        } finally {
          setIsLoadingComments(false)
        }
      } else {
        // Reset comments when closing
        setComments([])
        setCommentLikes({})
      }
    }
    
    loadComments()
  }, [showComments, post._id, user?._id])
  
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
      toast.error('Failed to post comment. Please try again.')
    } finally {
      setIsSubmittingComment(false)
    }
  }
  
  // Handle reply submission
  const handleReplySubmit = async (commentId) => {
    if (!replyText.trim()) return
    
    setIsSubmittingComment(true)
    try {
      const response = await storyService.addCommentReply(post._id, commentId, replyText)
      
      if (response && response.success) {
        // Reload comments to show the new reply
        const commentsResponse = await storyService.getComments(post._id)
        if (commentsResponse && commentsResponse.success) {
          setComments(commentsResponse.data.comments || [])
        }
        setReplyText('')
        setReplyingTo(null)
      }
    } catch (error) {
      console.error('Failed to post reply:', error)
      toast.error('Failed to post reply. Please try again.')
    } finally {
      setIsSubmittingComment(false)
    }
  }
  
  // Handle comment like
  const handleCommentLike = async (commentId) => {
    try {
      const response = await storyService.likeComment(post._id, commentId)
      
      if (response && response.success) {
        // Update the comment in the list with new like count
        setComments(prev => prev.map(comment => {
          if (comment._id === commentId) {
            return {
              ...comment,
              likes: response.data.liked 
                ? [...(comment.likes || []), user._id]
                : (comment.likes || []).filter(id => id !== user._id)
            }
          }
          return comment
        }))
        
        // Toggle like state for UI
        setCommentLikes(prev => ({
          ...prev,
          [commentId]: response.data.liked
        }))
      }
    } catch (error) {
      console.error('Failed to like comment:', error)
      toast.error('Failed to like comment')
    }
  }
  
  // Handle share
  const handleShare = () => {
    // Copy link to clipboard
    const postUrl = `${window.location.origin}/posts/${post._id}`
    navigator.clipboard.writeText(postUrl)
    toast.success('Link copied to clipboard!')
  }
  
  // Handle delete post
  const handleDelete = async () => {
    try {
      await storyService.deletePost(post._id)
      if (onPostDeleted) {
        onPostDeleted(post._id)
      }
      toast.success('Post deleted successfully')
    } catch (error) {
      console.error('Failed to delete post:', error)
      toast.error('Failed to delete post')
    }
  }
  
  // Show delete confirmation
  const showDeleteConfirmation = () => {
    setShowMenu(false)
    setConfirmModal({
      isOpen: true,
      title: 'Delete Post',
      message: 'Are you sure you want to delete this post? This action cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Cancel',
      confirmButtonClass: 'bg-red-500 hover:bg-red-600',
      onConfirm: handleDelete
    })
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
      toast.error('Failed to hide post')
    }
  }
  
  // Handle report post
  const handleReport = async () => {
    if (!reportModal.reportReason.trim()) {
      toast.error('Please provide a reason for reporting')
      return
    }
    
    try {
      await storyService.reportPost(post._id, reportModal.reportReason)
      toast.success('Post reported successfully')
      setReportModal({ isOpen: false, reportReason: '' })
    } catch (error) {
      console.error('Failed to report post:', error)
      toast.error('Failed to report post')
    }
  }
  
  // Show report modal
  const showReportModal = () => {
    setShowMenu(false)
    setReportModal({ isOpen: true, reportReason: '' })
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
                          toast('Edit feature coming soon!', { icon: 'ℹ️' })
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
        <div className="border-t border-slate-200/50 dark:border-slate-700/50 p-6 space-y-5 relative z-10 bg-gradient-to-b from-white/30 to-white/10 dark:from-slate-800/30 dark:to-slate-900/10 backdrop-blur-xl">
          {/* Comment Input */}
          <div className="flex items-start gap-3 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-2xl p-4 shadow-lg border border-white/60 dark:border-slate-700/60">
            <Avatar user={user} size="sm" />
            <div className="flex-1">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Share your thoughts..."
                className="w-full px-4 py-3 bg-white/60 dark:bg-slate-700/60 backdrop-blur-sm border-2 border-white/80 dark:border-slate-600/80 rounded-xl resize-none focus:outline-none focus:border-blue-400/80 dark:focus:border-blue-400/80 text-slate-900 dark:text-white placeholder-slate-400 transition-all shadow-inner"
                rows="2"
              />
              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-2 text-slate-400">
                  <button className="p-1.5 hover:bg-white/50 dark:hover:bg-slate-700/50 rounded-lg transition-colors backdrop-blur-sm">
                    <span className="material-symbols-outlined text-lg">sentiment_satisfied</span>
                  </button>
                  <button className="p-1.5 hover:bg-white/50 dark:hover:bg-slate-700/50 rounded-lg transition-colors backdrop-blur-sm">
                    <span className="material-symbols-outlined text-lg">image</span>
                  </button>
                </div>
                <button
                  onClick={handleCommentSubmit}
                  disabled={!newComment.trim() || isSubmittingComment}
                  className="px-5 py-2 bg-gradient-to-r from-blue-500/90 to-blue-600/90 hover:from-blue-600/90 hover:to-blue-700/90 disabled:from-slate-300/60 disabled:to-slate-300/60 dark:disabled:from-slate-600/60 dark:disabled:to-slate-600/60 text-white text-sm font-semibold rounded-xl transition-all disabled:cursor-not-allowed shadow-lg shadow-blue-500/30 disabled:shadow-none backdrop-blur-sm"
                >
                  {isSubmittingComment ? (
                    <span className="flex items-center gap-2">
                      <span className="animate-spin material-symbols-outlined text-sm">progress_activity</span>
                      Posting...
                    </span>
                  ) : (
                    'Post Comment'
                  )}
                </button>
              </div>
            </div>
          </div>
          
          {/* Loading Comments */}
          {isLoadingComments && (
            <div className="flex items-center justify-center py-8">
              <div className="flex flex-col items-center gap-3 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-2xl p-6 border border-white/60 dark:border-slate-700/60">
                <div className="animate-spin rounded-full h-8 w-8 border-3 border-blue-500/80 border-t-transparent"></div>
                <span className="text-sm text-slate-600 dark:text-slate-300 font-medium">Loading comments...</span>
              </div>
            </div>
          )}
          
          {/* No Comments Message */}
          {!isLoadingComments && comments.length === 0 && (
            <div className="text-center py-12 bg-white/30 dark:bg-slate-800/30 backdrop-blur-xl rounded-2xl border-2 border-dashed border-white/60 dark:border-slate-700/60">
              <span className="material-symbols-outlined text-5xl text-slate-400 dark:text-slate-500 mb-3 block">
                chat_bubble_outline
              </span>
              <p className="text-slate-600 dark:text-slate-300 font-medium">No comments yet</p>
              <p className="text-slate-400 dark:text-slate-500 text-sm mt-1">Be the first to share your thoughts!</p>
            </div>
          )}
          
          {/* Comments List */}
          {!isLoadingComments && comments.length > 0 && (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment._id} className="space-y-3">
                  <div className="flex items-start gap-3 group">
                    <UserProfile
                      user={comment.user}
                      size="sm"
                      showName={false}
                      showAvatar={true}
                      clickable={true}
                    />
                    <div className="flex flex-col items-start min-w-0">
                      {/* Comment Bubble - Width fits content */}
                      <div className="inline-block min-w-[12rem] max-w-[85%] bg-white/50 dark:bg-slate-700/50 backdrop-blur-xl rounded-2xl rounded-tl-sm p-4 shadow-lg border border-white/70 dark:border-slate-600/70 group-hover:shadow-xl group-hover:bg-white/60 dark:group-hover:bg-slate-700/60 transition-all">
                        <UserProfile
                          user={comment.user}
                          size="sm"
                          showName={true}
                          showAvatar={false}
                          clickable={true}
                          nameClassName="text-slate-900 dark:text-white font-bold text-sm"
                        />
                        <p className="text-slate-700 dark:text-slate-200 text-sm mt-2 leading-relaxed break-words">
                          {comment.content}
                        </p>
                      </div>
                      
                      {/* Comment Actions */}
                      <div className="flex items-center gap-4 mt-2 px-2">
                        <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                          {formatTimeAgo(comment.createdAt)}
                        </span>
                        <button 
                          onClick={() => handleCommentLike(comment._id)}
                          className={`text-xs font-semibold hover:underline flex items-center gap-1.5 transition-colors ${
                            commentLikes[comment._id] || (comment.likes && comment.likes.includes(user?._id))
                              ? 'text-red-500' 
                              : 'text-slate-500 dark:text-slate-400 hover:text-red-500'
                          }`}
                        >
                          <span className={`material-symbols-outlined text-base ${
                            commentLikes[comment._id] || (comment.likes && comment.likes.includes(user?._id))
                              ? 'fill'
                              : ''
                          }`}>
                            favorite
                          </span>
                          {commentLikes[comment._id] || (comment.likes && comment.likes.includes(user?._id)) 
                            ? 'Liked' 
                            : 'Like'}
                          {comment.likes && comment.likes.length > 0 && (
                            <span className="ml-0.5 text-slate-400">({comment.likes.length})</span>
                          )}
                        </button>
                        <button 
                          onClick={() => setReplyingTo(comment._id)}
                          className="text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-blue-500 dark:hover:text-blue-400 hover:underline transition-colors"
                        >
                          Reply
                        </button>
                      </div>
                      
                      {/* Reply Input */}
                      {replyingTo === comment._id && (
                        <div className="mt-3 w-full flex items-start gap-2 bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-xl p-3 border border-white/60 dark:border-slate-700/60 shadow-lg">
                          <Avatar user={user} size="xs" />
                          <div className="flex-1">
                            <textarea
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder={`Reply to ${comment.user?.name || 'user'}...`}
                              className="w-full px-3 py-2 bg-white/60 dark:bg-slate-700/60 backdrop-blur-sm border border-white/80 dark:border-slate-600/80 rounded-lg resize-none focus:outline-none focus:border-blue-400/80 dark:focus:border-blue-400/80 text-slate-900 dark:text-white placeholder-slate-400 text-sm transition-all shadow-inner"
                              rows="2"
                              autoFocus
                            />
                            <div className="flex items-center justify-end gap-2 mt-2">
                              <button
                                onClick={() => {
                                  setReplyingTo(null)
                                  setReplyText('')
                                }}
                                className="px-3 py-1.5 text-slate-600 dark:text-slate-300 text-sm font-medium hover:bg-white/50 dark:hover:bg-slate-700/50 rounded-lg transition-colors backdrop-blur-sm"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={() => handleReplySubmit(comment._id)}
                                disabled={!replyText.trim() || isSubmittingComment}
                                className="px-4 py-1.5 bg-gradient-to-r from-blue-500/90 to-blue-600/90 hover:from-blue-600/90 hover:to-blue-700/90 disabled:from-slate-300/60 disabled:to-slate-300/60 dark:disabled:from-slate-600/60 dark:disabled:to-slate-600/60 text-white text-sm font-semibold rounded-lg transition-all disabled:cursor-not-allowed shadow-md shadow-blue-500/30 disabled:shadow-none backdrop-blur-sm"
                              >
                                {isSubmittingComment ? 'Posting...' : 'Reply'}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                      
                      {/* Replies */}
                      {comment.replies && comment.replies.length > 0 && (
                        <div className="mt-3 space-y-3 pl-6 border-l-2 border-white/40 dark:border-slate-600/40">
                          {comment.replies.map((reply) => (
                            <div key={reply._id} className="flex items-start gap-2 group">
                              <UserProfile
                                user={reply.user}
                                size="xs"
                                showName={false}
                                showAvatar={true}
                                clickable={true}
                              />
                              <div className="flex flex-col items-start min-w-0">
                                {/* Reply Bubble - Width fits content */}
                                <div className="inline-block min-w-[10rem] max-w-[80%] bg-white/40 dark:bg-slate-800/40 backdrop-blur-xl rounded-xl rounded-tl-sm p-3 shadow-md border border-white/60 dark:border-slate-700/60 group-hover:shadow-lg group-hover:bg-white/50 dark:group-hover:bg-slate-800/50 transition-all">
                                  <UserProfile
                                    user={reply.user}
                                    size="xs"
                                    showName={true}
                                    showAvatar={false}
                                    clickable={true}
                                    nameClassName="text-slate-900 dark:text-white font-bold text-xs"
                                  />
                                  <p className="text-slate-700 dark:text-slate-200 text-xs mt-1.5 leading-relaxed break-words">
                                    {reply.content}
                                  </p>
                                </div>
                                
                                {/* Reply Actions */}
                                <div className="flex items-center gap-3 mt-1.5 px-2">
                                  <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                                    {formatTimeAgo(reply.createdAt)}
                                  </span>
                                  <button 
                                    onClick={() => handleCommentLike(reply._id)}
                                    className={`text-xs font-semibold hover:underline flex items-center gap-1 transition-colors ${
                                      commentLikes[reply._id] || (reply.likes && reply.likes.includes(user?._id))
                                        ? 'text-red-500' 
                                        : 'text-slate-500 dark:text-slate-400 hover:text-red-500'
                                    }`}
                                  >
                                    <span className={`material-symbols-outlined text-sm ${
                                      commentLikes[reply._id] || (reply.likes && reply.likes.includes(user?._id))
                                        ? 'fill'
                                        : ''
                                    }`}>
                                      favorite
                                    </span>
                                    {commentLikes[reply._id] || (reply.likes && reply.likes.includes(user?._id))
                                      ? 'Liked' 
                                      : 'Like'}
                                    {reply.likes && reply.likes.length > 0 && (
                                      <span className="ml-0.5 text-slate-400">({reply.likes.length})</span>
                                    )}
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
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
