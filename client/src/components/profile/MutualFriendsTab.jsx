import { useState, useEffect } from 'react'
import axios from 'axios'
import { useSelector } from 'react-redux'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function MutualFriendsTab({ profileUserId, currentUserId }) {
  const [mutualFriends, setMutualFriends] = useState([])
  const [loading, setLoading] = useState(true)
  const { token } = useSelector((state) => state.auth)

  useEffect(() => {
    loadMutualFriends()
  }, [profileUserId, currentUserId])

  const loadMutualFriends = async () => {
    try {
      // For now, using mock data
      // In production, this would call: /api/profile/:handle/mutual-friends/:currentUser
      
      // If viewing own profile, show empty state
      if (profileUserId === currentUserId) {
        setMutualFriends([])
        setLoading(false)
        return
      }

      // Mock mutual friends data
      setMutualFriends([
        {
          _id: '1',
          name: 'Sarah Johnson',
          handle: 'sarahj',
          photo: null,
          mutualCount: 5,
          isFriend: true
        },
        {
          _id: '2',
          name: 'Mike Chen',
          handle: 'mikechen',
          photo: null,
          mutualCount: 3,
          isFriend: false
        }
      ])
    } catch (error) {
      console.error('Failed to load mutual friends:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddFriend = async (friendId) => {
    try {
      // API call to add friend
      console.log('Add friend:', friendId)
      // Refresh mutual friends
      loadMutualFriends()
    } catch (error) {
      console.error('Failed to add friend:', error)
    }
  }

  const handleMessage = (friendId) => {
    // Navigate to chat with friend
    console.log('Message friend:', friendId)
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-12">
        <div className="flex items-center justify-center">
          <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
        </div>
      </div>
    )
  }

  // Own profile - show different message
  if (profileUserId === currentUserId) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-12 text-center">
        <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
          <span className="material-symbols-outlined text-slate-400 text-5xl">people</span>
        </div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
          Mutual Friends
        </h3>
        <p className="text-slate-600 dark:text-slate-400">
          Visit another profile to see mutual friends
        </p>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <span className="material-symbols-outlined">people</span>
          Mutual Friends ({mutualFriends.length})
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Friends you have in common
        </p>
      </div>

      {/* Mutual Friends List */}
      {mutualFriends.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <span className="material-symbols-outlined text-slate-400 text-5xl">person_off</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            No mutual friends
          </h3>
          <p className="text-slate-600 dark:text-slate-400">
            You don't have any mutual friends with this user yet
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-700">
          {mutualFriends.map((friend) => (
            <div
              key={friend._id}
              className="p-6 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            >
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div
                  className="w-16 h-16 rounded-full bg-cover bg-center ring-2 ring-slate-200 dark:ring-slate-600 flex-shrink-0"
                  style={{
                    backgroundImage: friend.photo
                      ? `url(${API_URL}/${friend.photo})`
                      : `url(https://ui-avatars.com/api/?name=${encodeURIComponent(friend.name)}&size=64&background=0d59f2&color=fff)`
                  }}
                />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-slate-900 dark:text-white truncate">
                    {friend.name}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 truncate">
                    @{friend.handle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">people</span>
                    {friend.mutualCount} mutual friends
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 flex-shrink-0">
                  {friend.isFriend ? (
                    <button
                      onClick={() => handleMessage(friend._id)}
                      className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-medium transition-colors text-sm flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">send</span>
                      Message
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAddFriend(friend._id)}
                      className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-medium transition-colors text-sm flex items-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">person_add</span>
                      Add Friend
                    </button>
                  )}
                  <button className="px-4 py-2 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 text-slate-900 dark:text-white rounded-lg font-medium transition-colors text-sm">
                    <span className="material-symbols-outlined text-sm">person</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
