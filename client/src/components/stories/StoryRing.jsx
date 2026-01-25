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
      {/* Story Ring with Gradient Border */}
      <div className={`w-20 h-20 rounded-full p-[2px] ${
        hasUnviewed 
          ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-600' 
          : 'bg-gray-300 dark:bg-gray-600'
      }`}>
        {/* White/Dark Ring */}
        <div className="w-full h-full bg-white dark:bg-slate-800 rounded-full p-[2px]">
          {/* Avatar */}
          <div className="w-full h-full rounded-full overflow-hidden">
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

      {/* Username */}
      <span className="text-xs text-slate-900 dark:text-white font-medium max-w-[80px] truncate text-center">
        {isOwn ? 'Your Story' : storyGroup.user.name}
      </span>

      {/* Time ago (subtle) */}
      {latestStory?.createdAt && (
        <span className="text-[10px] text-slate-500 dark:text-slate-400">
          {formatDistanceToNow(new Date(latestStory.createdAt), { addSuffix: false })}
        </span>
      )}
    </div>
  )
}