import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import MainLayout from '../components/layouts/MainLayout'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function Friends() {
  const navigate = useNavigate()
  const { token, user } = useSelector((state) => state.auth)
  const [activeTab, setActiveTab] = useState('all') // all, pending, suggestions
  const [friends, setFriends] = useState([])
  const [requests, setRequests] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadFriends()
  }, [token, activeTab])

  const loadFriends = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      if (activeTab === 'all') {
        const response = await axios.get(`${API_URL}/api/users/${user._id}/friends`, { headers })
        if (response.data.success) {
          setFriends(response.data.friends || [])
        }
      } else if (activeTab === 'pending') {
        const response = await axios.get(`${API_URL}/api/friends/requests`, { headers })
        if (response.data.success) {
          setRequests(response.data.requests || [])
        }
      } else if (activeTab === 'suggestions') {
        const response = await axios.get(`${API_URL}/api/friends/suggestions`, { headers })
        if (response.data.success) {
          setSuggestions(response.data.suggestions || [])
        }
      }
    } catch (error) {
      console.error('Failed to load friends:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSendRequest = async (userId) => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      await axios.post(`${API_URL}/api/friends/request`, { receiverId: userId }, { headers })
      loadFriends()
    } catch (error) {
      console.error('Failed to send friend request:', error)
    }
  }

  const handleAcceptRequest = async (requestId) => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      await axios.post(`${API_URL}/api/friends/accept`, { requestId }, { headers })
      loadFriends()
    } catch (error) {
      console.error('Failed to accept request:', error)
    }
  }

  const handleRejectRequest = async (requestId) => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      await axios.post(`${API_URL}/api/friends/reject`, { requestId }, { headers })
      loadFriends()
    } catch (error) {
      console.error('Failed to reject request:', error)
    }
  }

  const handleUnfriend = async (friendId) => {
    if (confirm('Are you sure you want to unfriend this user?')) {
      try {
        const headers = { Authorization: `Bearer ${token}` }
        await axios.delete(`${API_URL}/api/friends/${friendId}`, { headers })
        loadFriends()
      } catch (error) {
        console.error('Failed to unfriend:', error)
      }
    }
  }

  const filteredData = () => {
    let data = []
    if (activeTab === 'all') data = friends
    else if (activeTab === 'pending') data = requests
    else if (activeTab === 'suggestions') data = suggestions

    if (!searchQuery) return data

    return data.filter(item => {
      const u = item.sender || item.receiver || item
      return u.fullName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
             u.username?.toLowerCase().includes(searchQuery.toLowerCase())
    })
  }

  return (
    <MainLayout>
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredData().map((item) => {
                const person = item.sender || item.receiver || item
                const isRequest = activeTab === 'pending'
                const isSuggestion = activeTab === 'suggestions'

                return (
                  <div
                    key={person._id}
                    className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10"
                  >
                    <div className="flex items-center gap-4 mb-4">
                      <img
                        src={person.avatar || `https://ui-avatars.com/api/?name=${person.fullName}`}
                        alt={person.fullName}
                        className="w-16 h-16 rounded-full object-cover cursor-pointer"
                        onClick={() => navigate(`/profile/${person._id}`)}
                      />
                      <div className="flex-1 min-w-0">
                        <h3
                          className="font-bold text-slate-900 dark:text-white text-lg truncate cursor-pointer hover:text-[#0d59f2]"
                          onClick={() => navigate(`/profile/${person._id}`)}
                        >
                          {person.fullName}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400 truncate">@{person.username}</p>
                        {person.mutualFriends && (
                          <p className="text-xs text-slate-500 dark:text-slate-500">{person.mutualFriends} mutual friends</p>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {isRequest ? (
                        <>
                          <button
                            onClick={() => handleAcceptRequest(item._id)}
                            className="flex-1 px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleRejectRequest(item._id)}
                            className="flex-1 px-4 py-2 bg-white/10 dark:bg-white/5 hover:bg-white/20 dark:hover:bg-white/10 text-slate-900 dark:text-white rounded-lg font-semibold transition-colors"
                          >
                            Reject
                          </button>
                        </>
                      ) : isSuggestion ? (
                        <button
                          onClick={() => handleSendRequest(person._id)}
                          className="w-full px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                        >
                          <span className="material-symbols-outlined text-xl">person_add</span>
                          Add Friend
                        </button>
                      ) : (
                        <>
                          <button
                            onClick={() => navigate(`/chat/${person._id}`)}
                            className="flex-1 px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors flex items-center justify-center gap-2"
                          >
                            <span className="material-symbols-outlined text-xl">chat</span>
                            Message
                          </button>
                          <button
                            onClick={() => handleUnfriend(person._id)}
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
    </MainLayout>
  )
}
