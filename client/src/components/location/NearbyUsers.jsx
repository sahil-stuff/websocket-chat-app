import { ChatBubbleLeftIcon, UserPlusIcon, MapPinIcon } from '@heroicons/react/24/outline'
import { formatDistanceToNow } from 'date-fns'

function NearbyUsers({ users }) {
  if (!users || users.length === 0) {
    return (
      <div className="text-center py-8">
        <MapPinIcon className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-500 dark:text-gray-400">No nearby users found</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {users.map((user) => (
        <div
          key={user._id}
          className="flex items-center justify-between p-4 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
        >
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="relative">
              {user.profilePicture ? (
                <img
                  src={user.profilePicture}
                  alt={user.username}
                  className="w-12 h-12 rounded-full object-cover ring-2 ring-blue-500"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center ring-2 ring-blue-500">
                  <span className="text-white font-semibold text-lg">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
              {/* Online indicator */}
              {user.isOnline && (
                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-white dark:border-gray-700"></div>
              )}
            </div>

            {/* User Info */}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {user.username}
              </h3>
              <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-gray-400">
                <span className="flex items-center gap-1">
                  <MapPinIcon className="w-4 h-4" />
                  {user.distance ? `${user.distance.toFixed(1)} km away` : 'Nearby'}
                </span>
                {user.lastActive && (
                  <span>
                    Active {formatDistanceToNow(new Date(user.lastActive), { addSuffix: true })}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              className="p-2 rounded-full bg-blue-500 text-white hover:bg-blue-600 transition-colors"
              title="Send Message"
            >
              <ChatBubbleLeftIcon className="w-5 h-5" />
            </button>
            <button
              className="p-2 rounded-full bg-gray-200 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500 transition-colors"
              title="Add Friend"
            >
              <UserPlusIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      ))}

      {/* Refresh Button */}
      <button
        onClick={() => window.location.reload()}
        className="w-full py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
      >
        Refresh
      </button>
    </div>
  )
}

export default NearbyUsers
