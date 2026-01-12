import { useState } from 'react'

export default function PostActions({ likes, isLiked, commentCount, onLike, onComment, onShare }) {
  const [likeAnimation, setLikeAnimation] = useState(false)

  const handleLike = () => {
    setLikeAnimation(true)
    setTimeout(() => setLikeAnimation(false), 300)
    onLike?.()
  }

  return (
    <div className="px-4 py-3 border-t border-slate-200 dark:border-gray-700">
      {/* Like and Comment Counts */}
      {(likes > 0 || commentCount > 0) && (
        <div className="flex items-center justify-between mb-3 text-sm text-slate-600 dark:text-slate-400">
          {likes > 0 && (
            <button className="hover:underline flex items-center gap-1">
              <span className="material-symbols-outlined text-red-500" style={{ fontSize: '18px' }}>
                favorite
              </span>
              {likes} {likes === 1 ? 'like' : 'likes'}
            </button>
          )}
          {commentCount > 0 && (
            <button onClick={onComment} className="hover:underline">
              {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
            </button>
          )}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between">
        {/* Like Button */}
        <button
          onClick={handleLike}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
            isLiked
              ? 'text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-700'
          } ${likeAnimation ? 'scale-110' : 'scale-100'}`}
        >
          <span className={`material-symbols-outlined ${isLiked ? 'fill-icon' : ''}`}>
            favorite
          </span>
          <span className="font-medium text-sm">Like</span>
        </button>

        {/* Comment Button */}
        <button
          onClick={onComment}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-700 transition-colors"
        >
          <span className="material-symbols-outlined">chat_bubble</span>
          <span className="font-medium text-sm">Comment</span>
        </button>

        {/* Share Button */}
        <button
          onClick={onShare}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-gray-700 transition-colors"
        >
          <span className="material-symbols-outlined">share</span>
          <span className="font-medium text-sm">Share</span>
        </button>
      </div>
    </div>
  )
}
