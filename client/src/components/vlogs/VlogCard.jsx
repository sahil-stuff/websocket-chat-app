import { useState } from 'react'
import { useSelector } from 'react-redux'
import { formatDistanceToNow } from 'date-fns'

export default function VlogCard({ vlog, onPlay, onEdit, onDelete }) {
  const { user } = useSelector((state) => state.auth)
  const [showMenu, setShowMenu] = useState(false)
  const [imageLoaded, setImageLoaded] = useState(false)

  const isOwner = user?._id === vlog.creator._id

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatViews = (count) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`
    return count
  }

  return (
    <div className="group cursor-pointer">
      {/* Thumbnail */}
      <div className="relative aspect-video mb-3 rounded-xl overflow-hidden bg-slate-200 dark:bg-white/5">
        {!imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-[#0d59f2] border-t-transparent"></div>
          </div>
        )}
        <img
          src={vlog.thumbnail || 'https://via.placeholder.com/640x360?text=Video'}
          alt={vlog.title}
          className={`w-full h-full object-cover transition-all duration-300 ${
            imageLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          onLoad={() => setImageLoaded(true)}
          onClick={onPlay}
        />
        
        {/* Play Overlay */}
        <div 
          onClick={onPlay}
          className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center">
            <span className="material-symbols-outlined text-4xl text-[#0d59f2] ml-1">play_arrow</span>
          </div>
        </div>

        {/* Duration Badge */}
        {vlog.duration && (
          <div className="absolute bottom-2 right-2 px-2 py-1 rounded bg-black/80 text-white text-xs font-semibold">
            {formatDuration(vlog.duration)}
          </div>
        )}
      </div>

      {/* Vlog Info */}
      <div className="flex gap-3">
        {/* Creator Avatar */}
        <div
          className="w-9 h-9 rounded-full bg-cover bg-center flex-shrink-0 cursor-pointer"
          style={{
            backgroundImage: vlog.creator.avatar
              ? `url(${vlog.creator.avatar})`
              : `url(https://ui-avatars.com/api/?name=${vlog.creator.name})`,
          }}
          onClick={(e) => {
            e.stopPropagation()
            // Navigate to creator profile
          }}
        />

        {/* Title and Stats */}
        <div className="flex-1 min-w-0">
          <h3 
            className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 mb-1 cursor-pointer hover:text-[#0d59f2]"
            onClick={onPlay}
          >
            {vlog.title}
          </h3>
          
          <div className="flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
            <span className="cursor-pointer hover:text-slate-900 dark:hover:text-white">
              {vlog.creator.name}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>{formatViews(vlog.views || 0)} views</span>
            <span>•</span>
            <span>{formatDistanceToNow(new Date(vlog.createdAt), { addSuffix: true })}</span>
            {vlog.category && (
              <>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-full bg-[#0d59f2]/20 text-[#0d59f2] text-xs font-medium">
                  {vlog.category}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Three-dot Menu (for owner) */}
        {isOwner && (
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowMenu(!showMenu)
              }}
              className="p-1 rounded-full hover:bg-white/10 transition-colors"
            >
              <span className="material-symbols-outlined text-slate-600 dark:text-slate-400">
                more_vert
              </span>
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 mt-1 w-40 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-white/10 z-20 overflow-hidden">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowMenu(false)
                      onEdit()
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined text-base">edit</span>
                    Edit
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowMenu(false)
                      onDelete()
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-white/5 flex items-center gap-2 text-red-500"
                  >
                    <span className="material-symbols-outlined text-base">delete</span>
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
