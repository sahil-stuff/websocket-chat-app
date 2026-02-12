import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils'
import { useMultipleUsersOnlineStatus, getOnlineStatus } from '../hooks/useOnlineStatus'

export default function Friends() {
  const navigate = useNavigate()
  const { token, user } = useSelector((state) => state.auth)
  const [activeTab, setActiveTab] = useState('all') // all, pending, suggestions
  const [friends, setFriends] = useState([])
  const [requests, setRequests] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  // Real-time online status tracking for all friends
  const allUsers = [...friends, ...requests, ...suggestions]
  const onlineStatusMap = useMultipleUsersOnlineStatus(allUsers)

  useEffect(() => {
    loadFriends()
  }, [token, activeTab])

  // Real-time WebSocket event listeners for friend requests
  useEffect(() => {
    const handleFriendRequestReceived = (event) => {
      console.log('[Friends] Friend request received event:', event.detail)
      // Reload requests if on pending tab
      if (activeTab === 'pending') {
        loadFriends()
      }
    }

    const handleFriendRequestAccepted = (event) => {
      console.log('[Friends] Friend request accepted event:', event.detail)
      // Reload friends list
      loadFriends()
    }

    const handleFriendRemoved = (event) => {
      console.log('[Friends] Friend removed event:', event.detail)
      // Reload friends list
      loadFriends()
    }

    // Listen to custom events dispatched by socketService
    window.addEventListener('friend:request-received', handleFriendRequestReceived)
    window.addEventListener('friend:request-accepted', handleFriendRequestAccepted)
    window.addEventListener('friend:removed', handleFriendRemoved)

    return () => {
      window.removeEventListener('friend:request-received', handleFriendRequestReceived)
      window.removeEventListener('friend:request-accepted', handleFriendRequestAccepted)
      window.removeEventListener('friend:removed', handleFriendRemoved)
    }
  }, [activeTab])

  const loadFriends = async () => {
    try {
      if (activeTab === 'all') {
        const response = await api.get('/friends')
        console.log('[Friends] API response:', response)
        if (response.success) {
          // Backend returns array directly in response.data
          const friendsData = Array.isArray(response.data) ? response.data : (response.data?.friends || response.friends || [])
          console.log('[Friends] Setting friends:', friendsData)
          setFriends(friendsData)
        }
      } else if (activeTab === 'pending') {
        const response = await api.get('/friends/requests')
        console.log('[Friends] Requests response:', response)
        if (response.success) {
          // Backend returns array directly in response.data
          const requestsData = Array.isArray(response.data) ? response.data : (response.data?.requests || response.requests || [])
          console.log('[Friends] Setting requests:', requestsData)
          setRequests(requestsData)
        }
      } else if (activeTab === 'suggestions') {
        const response = await api.get('/friends/suggestions')
        if (response.success) {
          const suggestionsData = Array.isArray(response.data) ? response.data : (response.data?.suggestions || response.suggestions || [])
          setSuggestions(suggestionsData)
        }
      }
    } catch (error) {
      console.error('Failed to load friends:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSendRequest = async (userHandle) => {
    try {
      await api.post('/friends/request', { to: userHandle })
      loadFriends()
    } catch (error) {
      console.error('Failed to send friend request:', error)
    }
  }

  const handleAcceptRequest = async (fromHandle) => {
    try {
      await api.post('/friends/accept', { from: fromHandle })
      loadFriends()
    } catch (error) {
      console.error('Failed to accept request:', error)
    }
  }

  const handleRejectRequest = async (fromHandle) => {
    try {
      await api.post('/friends/reject', { from: fromHandle })
      loadFriends()
    } catch (error) {
      console.error('Failed to reject request:', error)
    }
  }

  const handleUnfriend = async (friendHandle) => {
    if (confirm('Are you sure you want to unfriend this user?')) {
      try {
        await api.post('/friends/remove', { friendHandle })
        loadFriends()
      } catch (error) {
        console.error('Failed to unfriend:', error)
      }
    }
  }

  const handleMessageFriend = async (friendUserId) => {
    try {
      // Create or get existing individual chat
      const response = await api.post('/chats/individual', { userId: friendUserId })
      if (response.success) {
        const chatId = response.data?.chat?._id || response.chat?._id
        navigate(`/chat/${chatId}`)
      }
    } catch (error) {
      console.error('Failed to create chat:', error)
      alert('Failed to open chat. Please try again.')
    }
  }

  const filteredData = () => {
    let data = []
    if (activeTab === 'all') data = friends
    else if (activeTab === 'pending') data = requests
    else if (activeTab === 'suggestions') data = suggestions

    if (!searchQuery) return data

    return data.filter(item => {
      const u = item.from || item
      return u.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
             u.handle?.toLowerCase().includes(searchQuery.toLowerCase())
    })
  }

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Friends</h1>
          <p className="text-slate-600 dark:text-slate-400">Manage your connections</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
            {[
              { id: 'all', label: 'All Friends', count: friends.length },
              { id: 'pending', label: 'Requests', count: requests.length },
              { id: 'suggestions', label: 'Suggestions', count: suggestions.length }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-3 rounded-full font-semibold transition-colors flex items-center gap-2 ${
                  activeTab === tab.id
                    ? 'bg-[#0d59f2] text-white'
                    : 'bg-white/10 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/20 dark:hover:bg-white/10'
                }`}
              >
                {tab.label}
                {tab.count > 0 && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    activeTab === tab.id ? 'bg-white/20' : 'bg-[#0d59f2] text-white'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
        </div>

        {/* Search */}
        <div className="mb-6">
            <div className="flex w-full max-w-md h-12 rounded-full">
              <div className="text-slate-500 dark:text-slate-400 flex bg-slate-200/60 dark:bg-background-dark items-center justify-center pl-4 rounded-l-full">
                <span className="material-symbols-outlined text-2xl">search</span>
              </div>
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex w-full resize-none overflow-hidden rounded-r-full text-slate-900 dark:text-white focus:outline-0 focus:ring-0 border-none bg-slate-200/60 dark:bg-background-dark h-full placeholder:text-slate-500 dark:placeholder:text-slate-400 px-4 text-base"
                placeholder="Search friends..."
              />
            </div>
        </div>

        {/* Friends List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
          </div>
        ) : filteredData().length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-[#0d59f2]/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-[#0d59f2] text-5xl">group</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">No {activeTab === 'all' ? 'friends' : activeTab} found</h2>
            <p className="text-slate-600 dark:text-slate-400">
              {activeTab === 'suggestions' ? 'Check back later for friend suggestions' : 'Your list is empty'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredData().map((item) => {
                const person = item.from || item
                const isRequest = activeTab === 'pending'
                const isSuggestion = activeTab === 'suggestions'

                return (
                  <div
                    key={person._id || person.handle}
                    className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10"
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <div className="relative">
                        <img
                          src={getAvatarUrl(person) || getFallbackAvatarUrl(person)}
                          alt={person.name}
                          className="w-16 h-16 rounded-full object-cover cursor-pointer"
                          onClick={() => navigate(`/profile/${person.handle}`)}
                        />
                        {/* Online status indicator */}
                        {getOnlineStatus(onlineStatusMap, person._id, person.isOnline) && (
                          <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full ring-2 ring-white dark:ring-slate-700" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3
                          className="font-bold text-slate-900 dark:text-white text-lg truncate cursor-pointer hover:text-[#0d59f2]"
                          onClick={() => navigate(`/profile/${person.handle}`)}
                        >
                          {person.name}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 truncate">@{person.handle}</p>
                        {/* Online status text */}
                        {getOnlineStatus(onlineStatusMap, person._id, person.isOnline) && (
                          <p className="text-xs text-green-500 font-medium mt-1">● Online</p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {isRequest ? (
                        <>
                          <button
                            onClick={() => handleAcceptRequest(person.handle)}
                            className="flex-1 px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleRejectRequest(person.handle)}
                            className="flex-1 px-4 py-2 bg-white/10 dark:bg-white/5 hover:bg-white/20 dark:hover:bg-white/10 text-slate-900 dark:text-white rounded-lg font-semibold transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      ) : isSuggestion ? (
                        <button
                          onClick={() => handleSendRequest(person.handle)}
                          className="w-full px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                        >
                          <span className="material-symbols-outlined text-xl">person_add</span>
                          Add Friend
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => handleMessageFriend(person._id)}
                            className="flex-1 px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                          >
                            <span className="material-symbols-outlined text-xl">chat</span>
                            Message
                          </button>
                          <button
                            onClick={() => handleUnfriend(person.handle)}
                            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-500 rounded-lg font-semibold transition-colors"
                          >
                            <span className="material-symbols-outlined text-xl">person_remove</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )
              })}
          </div>
        )}
      </div>
    </div>
  )
}
