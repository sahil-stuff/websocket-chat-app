import GlassCard from '../ui/GlassCard'

/**
 * VoiceChannelCard Component
 * 
 * Displays a voice channel with glassmorphism design
 * 
 * @param {Object} channel - Channel data
 * @param {Function} onJoin - Join channel handler
 * @param {Function} onCopyCode - Copy code handler
 * @param {Function} onBookmark - Bookmark toggle handler
 * @param {boolean} isBookmarked - Whether channel is bookmarked
 */
export default function VoiceChannelCard({ channel, onJoin, onCopyCode, onBookmark, isBookmarked = false }) {
  const getCategoryIcon = (category) => {
    const icons = {
      Gaming: 'sports_esports',
      Study: 'school',
      Music: 'music_note',
      Social: 'diversity_3',
      Work: 'business',
      Other: 'call'
    }
    return icons[category] || 'call'
  }

  const getCategoryColor = (category) => {
    const colors = {
      Gaming: 'purple',
      Study: 'blue',
      Music: 'pink',
      Social: 'green',
      Work: 'orange',
      Other: 'slate'
    }
    return colors[category] || 'slate'
  }

  const color = getCategoryColor(channel.category)
  const icon = getCategoryIcon(channel.category)

  return (
    <GlassCard className="p-6 hover:scale-[1.02] hover:-translate-y-1">
      {/* Header with Bookmark */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-1">
            {channel.name}
          </h3>
          {channel.description && (
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              {channel.description}
            </p>
          )}
        </div>
        {onBookmark && (
          <button 
            onClick={(e) => {
              e.stopPropagation()
              onBookmark(channel._id)
            }}
            className="ml-2 p-2 rounded-xl bg-white/20 dark:bg-white/10 hover:bg-yellow-500/20 dark:hover:bg-yellow-500/20 transition-all duration-300 group"
            title={isBookmarked ? 'Remove bookmark' : 'Bookmark channel'}
          >
            <span className={`material-symbols-outlined transition-colors ${
              isBookmarked 
                ? 'text-yellow-500' 
                : 'text-slate-400 group-hover:text-yellow-500'
            }`}>
              {isBookmarked ? 'bookmark' : 'bookmark_border'}
            </span>
          </button>
        )}
      </div>

      {/* Category Icon & Info */}
      <div className="flex items-center gap-3 mb-4">
        <div className={`w-12 h-12 rounded-xl bg-${color}-500/20 flex items-center justify-center flex-shrink-0`}>
          <span className={`material-symbols-outlined text-${color}-500`}>{icon}</span>
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-1 rounded-full bg-green-500/20 text-green-600 dark:text-green-400 text-xs font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span>
              LIVE
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <span className="material-symbols-outlined text-sm">group</span>
              {channel.memberCount || 0}/{channel.maxParticipants}
            </span>
          </div>
        </div>
      </div>

      {/* Category & Tags */}
      <div className="flex flex-wrap gap-2 mb-4">
        <span className={`px-3 py-1 rounded-full bg-${color}-500/20 text-${color}-600 dark:text-${color}-400 text-xs font-medium`}>
          {channel.category}
        </span>
        {channel.isPublic ? (
          <span className="px-3 py-1 rounded-full bg-green-500/20 text-green-600 dark:text-green-400 text-xs font-medium flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">public</span>
            Public
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-orange-500/20 text-orange-600 dark:text-orange-400 text-xs font-medium flex items-center gap-1">
            <span className="material-symbols-outlined text-xs">lock</span>
            Private
          </span>
        )}
        {channel.tags && channel.tags.length > 0 && (
          <>
            {channel.tags.slice(0, 3).map(tag => (
              <span key={tag} className="px-3 py-1 rounded-full bg-slate-500/20 text-slate-600 dark:text-slate-400 text-xs">
                #{tag}
              </span>
            ))}
          </>
        )}
      </div>

      {/* Footer - Code & Join Button */}
      <div className="flex items-center justify-between pt-4 border-t border-white/20 dark:border-white/10">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            onClick={(e) => {
              e.stopPropagation()
              onCopyCode(channel.uniqueCode)
            }}
            className="px-3 py-2 bg-white/20 dark:bg-white/10 hover:bg-white/30 dark:hover:bg-white/20 text-slate-700 dark:text-slate-300 text-sm rounded-xl font-medium transition-all duration-300 flex items-center gap-2 group"
            title="Copy channel code"
          >
            <span className="material-symbols-outlined text-base group-hover:scale-110 transition-transform">content_copy</span>
            <span className="font-mono">{channel.uniqueCode}</span>
          </button>
          {channel.creator && (
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              by {channel.creator.name || channel.creator.handle}
            </span>
          )}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation()
            onJoin(channel._id)
          }}
          disabled={channel.memberCount >= channel.maxParticipants}
          className="ml-3 px-6 py-3 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-400 disabled:cursor-not-allowed text-white rounded-xl font-medium transition-all duration-300 hover:scale-105 disabled:hover:scale-100 flex items-center gap-2"
        >
          {channel.memberCount >= channel.maxParticipants ? (
            <>
              <span className="material-symbols-outlined text-base">block</span>
              Full
            </>
          ) : (
            <>
              <span className="material-symbols-outlined text-base">call</span>
              Join
            </>
          )}
        </button>
      </div>
    </GlassCard>
  )
}
