import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function FriendSuggestions({ currentUserId }) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(true)
  const { token } = useSelector((state) => state.auth)
  const navigate = useNavigate()

  useEffect(() => {
    loadSuggestions()
  }, [currentUserId])

  const loadSuggestions = async () => {
    try {
      // For now, using mock data
      // In production, this would call: /api/friend-suggestions
      
      setSuggestions([
        {
          _id: '1',
          name: 'Alex Rodriguez',
          handle: 'alexr',
          photo: null,
          mutualFriends: 12,
          bio: 'Software Engineer | Tech Enthusiast'
        },
        {
          _id: '2',
          name: 'Emma Watson',
          handle: 'emmaw',
          photo: null,
          mutualFriends: 8,
          bio: 'Designer & Artist'
        },
        {
          _id: '3',
          name: 'David Kim',
          handle: 'davidk',
          photo: null,
          mutualFriends: 5,
          bio: 'Photographer | Travel Lover'
        },
        {
          _id: '4',
          name: 'Lisa Chen',
          handle: 'lisachen',
          photo: null,
          mutualFriends: 15,
          bio: 'Content Creator'
        },
        {
          _id: '5',
          name: 'Ryan Taylor',
          handle: 'ryantaylor',
          photo: null,
          mutualFriends: 6,
          bio: 'Fitness Coach'
        }
      ])
    } catch (error) {
      console.error('Failed to load friend suggestions:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddFriend = async (friendId) => {
    try {
      // API call to add friend
      console.log('Add friend:', friendId)
      // Remove from suggestions after adding
      setSuggestions(suggestions.filter(s => s._id !== friendId))
    } catch (error) {
      console.error('Failed to add friend:', error)
    }
  }

  const handleViewProfile = (handle) => {
    navigate(`/profile/${handle}`)
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-center py-8">
          <span className="material-symbols-outlined text-[#0d59f2] text-3xl animate-spin">refresh</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm sticky top-24">
      {/* Header */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <span className="material-symbols-outlined">person_add</span>
          Friend Suggestions
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
          People you may know
        </p>
      </div>

      {/* Suggestions List */}
      {suggestions.length === 0 ? (
        <div className="p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <span className="material-symbols-outlined text-slate-400 text-3xl">person_search</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No suggestions available
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-700">
          {suggestions.slice(0, 5).map((suggestion) => (
            <div
              key={suggestion._id}
              className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            >
              {/* User Info */}
              <div className="flex items-start gap-3 mb-3">
                <div
                  className="w-12 h-12 rounded-full bg-cover bg-center ring-2 ring-slate-200 dark:ring-slate-600 flex-shrink-0 cursor-pointer"
                  onClick={() => handleViewProfile(suggestion.handle)}
                  style={{
                    backgroundImage: suggestion.photo
                      ? `url(${API_URL}/${suggestion.photo})`
                      : `url(https://ui-avatars.com/api/?name=${encodeURIComponent(suggestion.name)}&size=48&background=0d59f2&color=fff)`
                  }}
                />
                
                <div className="flex-1 min-w-0">
                  <h4
                    className="font-bold text-sm text-slate-900 dark:text-white truncate cursor-pointer hover:text-[#0d59f2] transition-colors"
                    onClick={() => handleViewProfile(suggestion.handle)}
                  >
                    {suggestion.name}
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                    @{suggestion.handle}
                  </p>
                  {suggestion.mutualFriends > 0 && (
                    <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 flex items-center gap-1">
                      <span className="material-symbols-outlined text-xs">people</span>
                      {suggestion.mutualFriends} mutual
                    </p>
                  )}
                </div>
              </div>

              {/* Bio */}
              {suggestion.bio && (
                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-3">
                  {suggestion.bio}
                </p>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2">
                <button
                  onClick={() => handleAddFriend(suggestion._id)}
                  className="flex-1 px-3 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-medium transition-colors text-xs flex items-center justify-center gap-1"
                >
                  <span className="material-symbols-outlined text-sm">person_add</span>
                  Add
                </button>
                <button
                  onClick={() => handleViewProfile(suggestion.handle)}
                  className="px-3 py-2 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-900 dark:text-white rounded-lg font-medium transition-colors text-xs"
                >
                  View
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* See All Link */}
      {suggestions.length > 5 && (
        <div className="p-4 border-t border-slate-200 dark:border-slate-700">
          <button className="w-full text-center text-sm text-[#0d59f2] hover:text-[#0d59f2]/80 font-semibold transition-colors">
            See All Suggestions
          </button>
        </div>
      )}
    </div>
  )
}
