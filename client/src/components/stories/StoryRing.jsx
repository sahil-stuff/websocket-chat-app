import { useSelector } from 'react-redux'
import { formatDistanceToNow } from 'date-fns'
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function StoryRing({ storyGroup, onClick }) {
  const { user } = useSelector((state) => state.auth)
  
  const isOwn = storyGroup.isOwn || storyGroup.user._id === user._id
  const hasUnviewed = storyGroup.hasUnviewed
  const latestStory = storyGroup.stories[storyGroup.stories.length - 1]

  return (
    <div
      onClick={onClick}
      className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group"
    >
      {/* Story Ring with Gradient Border and Glassmorphism */}
      <div className={`
        w-20 h-20 rounded-full p-[2px] 
        transition-all duration-300
        group-hover:scale-105 group-hover:shadow-glass
        ${hasUnviewed 
          ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600' 
          : 'bg-gradient-to-br from-gray-300 to-gray-400 dark:from-gray-600 dark:to-gray-700'
        }
      `}>
        {/* Glassmorphism Ring */}
        <div className="w-full h-full backdrop-blur-[8px] bg-white/90 dark:bg-slate-800/90 rounded-full p-[2px] border border-white/20 dark:border-white/10">
          {/* Avatar */}
          <div className="w-full h-full rounded-full overflow-hidden shadow-inner">
            {storyGroup.user?.avatar ? (
              <img
                src={getAvatarUrl(storyGroup.user)}
                alt={storyGroup.user.name}
                className="w-full h-full object-cover group-hover:opacity-90 transition-opacity"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center">
                <span className="text-white text-2xl font-bold">
                  {storyGroup.user?.name?.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Username with subtle glassmorphism background */}
      <div className="backdrop-blur-[6px] bg-white/10 dark:bg-black/20 px-3 py-1 rounded-full border border-white/20 dark:border-white/10">
        <span className="text-xs text-slate-900 dark:text-white font-medium max-w-[80px] truncate text-center block">
          {isOwn ? 'Your Story' : storyGroup.user.name}
        </span>
      </div>

      {/* Time ago (subtle) */}
      {latestStory?.createdAt && (
        <span className="text-[10px] text-slate-500 dark:text-slate-400">
          {formatDistanceToNow(new Date(latestStory.createdAt), { addSuffix: false })}
        </span>
      )}
    </div>
  )
}