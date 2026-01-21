import { useState } from 'react'
import Avatar from '../common/Avatar'
import { storyService } from '../../services'

const PostCard = ({ post, onPostUpdate }) => {
  const [isLiked, setIsLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(post.likeCount || 0)
  const [commentCount, setCommentCount] = useState(post.commentCount || 0)
  const [showComments, setShowComments] = useState(false)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  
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
  
  // Handle comment submission
  const handleCommentSubmit = async () => {
    if (!newComment.trim()) return
    
    setIsSubmittingComment(true)
    try {
      const response = await storyService.addComment(post._id, newComment)
      
      if (response.data && response.data.success) {
        const comment = response.data.data.comment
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
  
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
      {/* Post Header */}
      <div className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar user={post.author} size="md" />
          <div>
            <p className="font-semibold text-slate-900 dark:text-white">
              {post.author?.name || 'Unknown User'}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              @{post.author?.handle || 'unknown'} · {formatTimeAgo(post.createdAt)}
            </p>
          </div>
        </div>
        
        {/* More Options */}
        <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors">
          <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">more_horiz</span>
        </button>
      </div>
      
      {/* Post Content */}
      <div className="px-4 pb-3">
        <p className="text-slate-900 dark:text-white whitespace-pre-wrap">
          {post.content}
        </p>
      </div>
      
      {/* Post Media */}
      {post.media && post.media.length > 0 && (
        <div className="px-4 pb-3">
          {post.media[0].type === 'image' ? (
            <img
              src={post.media[0].path}
              alt="Post media"
              className="w-full rounded-xl object-cover max-h-96"
            />
          ) : (
            <video
              src={post.media[0].path}
              controls
              className="w-full rounded-xl object-cover max-h-96"
            />
          )}
        </div>
      )}
      
      {/* Post Stats */}
      <div className="px-4 py-2 flex items-center justify-between text-sm text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-700">
        <span>{likeCount} {likeCount === 1 ? 'like' : 'likes'}</span>
        <div className="flex items-center gap-4">
          <span>{commentCount} {commentCount === 1 ? 'comment' : 'comments'}</span>
          <span>{post.shareCount || 0} {post.shareCount === 1 ? 'share' : 'shares'}</span>
        </div>
      </div>
      
      {/* Post Actions */}
      <div className="px-4 py-2 flex items-center justify-around border-t border-slate-200 dark:border-slate-700">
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
        <div className="border-t border-slate-200 dark:border-slate-700 p-4 space-y-4">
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
          
          {/* Comments List */}
          {comments.length > 0 && (
            <div className="space-y-3">
              {comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-3">
                  <Avatar user={comment.author} size="sm" />
                  <div className="flex-1">
                    <div className="bg-slate-50 dark:bg-slate-700 rounded-lg p-3">
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        {comment.author.name}
                      </p>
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
    </div>
  )
}

export default PostCard
