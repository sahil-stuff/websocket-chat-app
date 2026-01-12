import { MapPinIcon, UserGroupIcon, PlusIcon } from '@heroicons/react/24/outline'

function LocalGroups({ groups }) {
  if (!groups || groups.length === 0) {
    return (
      <div className="text-center py-8">
        <UserGroupIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500 dark:text-gray-400 mb-4">No local groups found</p>
        <button className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 font-medium">
          Create a Group
        </button>
      </div>
    )
  }

  const getCategoryIcon = (category) => {
    const icons = {
      gaming: '🎮',
      art: '🎨',
      music: '🎵',
      sports: '⚽',
      tech: '💻',
      food: '🍕',
      travel: '✈️',
      books: '📚',
      fitness: '💪',
      default: '👥'
    }
    return icons[category?.toLowerCase()] || icons.default
  }

  return (
    <div className="space-y-3">
      {groups.map((group) => (
        <div
          key={group._id}
          className="p-4 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors cursor-pointer"
        >
          <div className="flex items-start gap-3">
            {/* Group Icon/Image */}
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-2xl flex-shrink-0">
              {group.image ? (
                <img
                  src={group.image}
                  alt={group.name}
                  className="w-full h-full rounded-lg object-cover"
                />
              ) : (
                <span>{getCategoryIcon(group.category)}</span>
              )}
            </div>

            {/* Group Info */}
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 dark:text-white truncate">
                {group.name}
              </h3>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  <UserGroupIcon className="w-4 h-4" />
                  {group.memberCount || 0} members
                </span>
                {group.distance && (
                  <span className="flex items-center gap-1">
                    <MapPinIcon className="w-4 h-4" />
                    {group.distance.toFixed(1)} km
                  </span>
                )}
              </div>
              {group.description && (
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                  {group.description}
                </p>
              )}
            </div>

            {/* Join Button */}
            <button className="px-4 py-2 bg-purple-500 text-white rounded-lg hover:bg-purple-600 font-medium text-sm flex items-center gap-1 flex-shrink-0">
              <PlusIcon className="w-4 h-4" />
              Join
            </button>
          </div>

          {/* Category Badge */}
          {group.category && (
            <div className="mt-3 flex items-center gap-2">
              <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 text-xs font-medium rounded">
                {group.category}
              </span>
              {group.isPrivate && (
                <span className="px-2 py-1 bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-xs font-medium rounded">
                  🔒 Private
                </span>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export default LocalGroups
