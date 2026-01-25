import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'

export default function MentionPicker({ onSelect, onClose }) {
  const { user } = useSelector((state) => state.auth)
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Load friends on mount
  useEffect(() => {
    loadFriends()
  }, [])

  const loadFriends = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/users/friends', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      })

      if (!response.ok) {
        throw new Error('Failed to load friends')
      }

      const data = await response.json()
      setUsers(data.friends || [])
    } catch (err) {
      console.error('Error loading friends:', err)
      setError('Failed to load friends')
    }

    setLoading(false)
  }

  const searchUsers = async () => {
    if (!searchQuery.trim()) {
      loadFriends()
      return
    }

    setLoading(true)
    setError(null)

    try {
      const response = await fetch(
        `/api/users/search?q=${encodeURIComponent(searchQuery)}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        }
      )

      if (!response.ok) {
        throw new Error('Failed to search users')
      }

      const data = await response.json()
      setUsers(data.users || [])
    } catch (err) {
      console.error('Error searching users:', err)
      setError('Failed to search users')
    }

    setLoading(false)
  }

  const handleUserSelect = (selectedUser) => {
    onSelect({
      id: selectedUser._id,
      username: selectedUser.username,
      handle: selectedUser.handle || selectedUser.username,
      profilePicture: selectedUser.profilePicture
    })
    onClose()
  }

  const filteredUsers = users.filter(u =>
    u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.handle?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="fixed inset-0 bg-black/95 backdrop-blur-sm flex flex-col" style={{ zIndex: 10050 }}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <h2 className="text-white text-xl font-semibold">Mention Someone</h2>
        <button
          onClick={onClose}
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
        >
          <span className="material-symbols-outlined text-white">close</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="p-4 border-b border-white/10">
        <div className="flex gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && searchUsers()}
            placeholder="Search for friends..."
            className="flex-1 px-4 py-2 bg-white/10 text-white rounded-full border border-white/20 focus:outline-none focus:border-[#0d59f2] placeholder-white/50"
            autoFocus
          />
          <button
            onClick={searchUsers}
            disabled={loading}
            className="px-6 py-2 bg-[#0d59f2] text-white rounded-full font-medium hover:bg-[#0d59f2]/90 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {/* User List */}
      <div className="flex-1 overflow-y-auto p-4">
        {error ? (
          <div className="flex flex-col items-center justify-center h-full">
            <span className="material-symbols-outlined text-red-400 text-6xl mb-4">error</span>
            <p className="text-red-400 text-center mb-4">{error}</p>
            <button
              onClick={searchQuery ? searchUsers : loadFriends}
              className="px-6 py-2 bg-[#0d59f2] text-white rounded-full font-medium hover:bg-[#0d59f2]/90"
            >
              Try Again
            </button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-full">
            <span className="material-symbols-outlined text-white text-6xl animate-spin">refresh</span>
          </div>
        ) : filteredUsers.length > 0 ? (
          <div className="space-y-2">
            {filteredUsers.map((u) => (
              <button
                key={u._id}
                onClick={() => handleUserSelect(u)}
                className="w-full flex items-center gap-3 p-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-left"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold overflow-hidden flex-shrink-0">
                  {u.profilePicture ? (
                    <img src={u.profilePicture} alt={u.username} className="w-full h-full object-cover" />
                  ) : (
                    u.username?.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium truncate">{u.username}</p>
                  {u.handle && (
                    <p className="text-white/60 text-sm truncate">@{u.handle}</p>
                  )}
                </div>
                <span className="material-symbols-outlined text-white/60">chevron_right</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-white/50">
            <span className="material-symbols-outlined text-6xl mb-4">person_search</span>
            <p>{searchQuery ? 'No users found' : 'No friends to mention'}</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-white/10 text-center">
        <p className="text-white/60 text-sm">
          {searchQuery ? `Searching for "${searchQuery}"` : 'Showing your friends'}
        </p>
      </div>
    </div>
  )
}
