import { useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function ConnectionsTab({ friends, currentUser }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('name') // name, recent, online

  // Filter and sort friends
  const filteredFriends = friends
    .filter(friend => 
      friend.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      friend.handle?.toLowerCase().includes(searchQuery.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === 'name') {
        return (a.name || '').localeCompare(b.name || '')
      } else if (sortBy === 'online') {
        return (b.isOnline ? 1 : 0) - (a.isOnline ? 1 : 0)
      }
      return 0
    })

  const getTimeAgo = (lastSeen) => {
    if (!lastSeen) return 'Offline'
    const diff = Date.now() - new Date(lastSeen).getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm">
      {/* Header with Search and Sort */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-700">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Connections ({friends.length})
          </h2>
          
          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg border-0 focus:ring-2 focus:ring-[#0d59f2] transition-colors"
          >
            <option value="name">Sort by Name</option>
            <option value="recent">Recently Active</option>
            <option value="online">Online First</option>
          </select>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search friends..."
            className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg border-0 focus:ring-2 focus:ring-[#0d59f2] transition-colors"
          />
        </div>
      </div>

      {/* Friends Grid */}
      {filteredFriends.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <span className="material-symbols-outlined text-slate-400 text-5xl">
              {searchQuery ? 'search_off' : 'group'}
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {searchQuery ? 'No friends found' : 'No connections yet'}
          </h3>
          <p className="text-slate-600 dark:text-slate-400">
            {searchQuery ? 'Try a different search term' : 'Start connecting with people!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
          {filteredFriends.map((friend) => (
            <div
              key={friend._id}
              className="bg-slate-50 dark:bg-slate-700/50 rounded-xl p-4 hover:shadow-lg transition-all border border-transparent hover:border-[#0d59f2]/20"
            >
              {/* Friend Avatar and Info */}
              <div className="flex items-start gap-3 mb-4">
                <div className="relative flex-shrink-0">
                  <div
                    className="w-16 h-16 rounded-full bg-cover bg-center ring-2 ring-slate-200 dark:ring-slate-600"
                    style={{
                      backgroundImage: friend.avatar
                        ? `url(${API_URL}/${friend.avatar})`
                        : `url(https://ui-avatars.com/api/?name=${encodeURIComponent(friend.name || 'User')}&size=64&background=0d59f2&color=fff)`
                    }}
                  />
                  {/* Online Status Indicator */}
                  {friend.isOnline && (
                    <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full ring-2 ring-white dark:ring-slate-700" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-slate-900 dark:text-white truncate">
                    {friend.name || 'User'}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 truncate">
                    @{friend.handle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-500 mt-1">
                    {friend.isOnline ? (
                      <span className="text-green-500 font-medium">● Online</span>
                    ) : (
                      getTimeAgo(friend.lastSeen)
                    )}
                  </p>
                </div>
              </div>

              {/* Mutual Friends Count */}
              {friend.mutualFriendsCount > 0 && (
                <div className="text-xs text-slate-600 dark:text-slate-400 mb-4 flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">people</span>
                  <span>{friend.mutualFriendsCount} mutual friends</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2">
                <button className="flex-1 px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-medium transition-colors text-sm flex items-center justify-center gap-1">
                  <span className="material-symbols-outlined text-sm">send</span>
                  Message
                </button>
                <button className="px-4 py-2 bg-slate-200 dark:bg-slate-600 hover:bg-slate-300 dark:hover:bg-slate-500 text-slate-900 dark:text-white rounded-lg font-medium transition-colors text-sm flex items-center justify-center">
                  <span className="material-symbols-outlined text-sm">person</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
