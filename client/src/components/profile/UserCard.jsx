import { Link } from 'react-router-dom';

export default function UserCard({ user, onFollow, showFollowButton = true }) {
  return (
    <div className="bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <Link to={`/profile/${user._id}`} className="flex items-center space-x-3 flex-1">
          <div className="relative">
            <img
              src={user.avatar || '/default-avatar.png'}
              alt={user.name}
              className="w-12 h-12 rounded-full object-cover"
            />
            {user.isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold truncate">{user.name}</h4>
            <p className="text-sm text-gray-600 truncate">@{user.handle}</p>
            {user.bio && (
              <p className="text-sm text-gray-500 truncate mt-1">{user.bio}</p>
            )}
          </div>
        </Link>

        {showFollowButton && (
          <button
            onClick={() => onFollow(user._id)}
            className={`px-4 py-2 rounded-lg font-medium text-sm ${
              user.isFollowing
                ? 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
          >
            {user.isFollowing ? 'Following' : 'Follow'}
          </button>
        )}
      </div>
    </div>
  );
}
