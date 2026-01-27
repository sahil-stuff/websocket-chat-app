import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function GlobalSearch({ isOpen, onClose }) {
  const navigate = useNavigate()
  const { token } = useSelector((state) => state.auth)
  const [query, setQuery] = useState('')
  const [activeTab, setActiveTab] = useState('all')
  const [results, setResults] = useState({
    users: [],
    posts: [],
    communities: [],
    hashtags: []
  })
  const [loading, setLoading] = useState(false)
  const searchInputRef = useRef(null)

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [isOpen])

  useEffect(() => {
    if (query.length > 2) {
      performSearch()
    } else {
      setResults({ users: [], posts: [], communities: [], hashtags: [] })
    }
  }, [query])

  const performSearch = async () => {
    setLoading(true)
    try {
      const headers = { Authorization: `Bearer ${token}` }
      // Using users search endpoint - backend doesn't have global /api/search
      const response = await axios.get(`${API_URL}/users/search?q=${encodeURIComponent(query)}`, { headers })
      if (response.data.success) {
        setResults(response.data.results || response.data.users)
      }
    } catch (error) {
      console.error('Search failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleResultClick = (type, id) => {
    switch (type) {
      case 'user':
        navigate(`/profile/${id}`)
        break
      case 'post':
        navigate(`/post/${id}`)
        break
      case 'community':
        navigate(`/communities/${id}`)
        break
      case 'hashtag':
        navigate(`/hashtag/${id}`)
        break
    }
    onClose()
  }

  const getFilteredResults = () => {
    if (activeTab === 'all') {
      return {
        users: results.users.slice(0, 3),
        posts: results.posts.slice(0, 3),
        communities: results.communities.slice(0, 3),
        hashtags: results.hashtags.slice(0, 3)
      }
    }
    return { [activeTab]: results[activeTab] }
  }

  const tabs = [
    { id: 'all', label: 'All', count: Object.values(results).reduce((sum, arr) => sum + arr.length, 0) },
    { id: 'users', label: 'Users', count: results.users.length },
    { id: 'posts', label: 'Posts', count: results.posts.length },
    { id: 'communities', label: 'Communities', count: results.communities.length },
    { id: 'hashtags', label: 'Hashtags', count: results.hashtags.length }
  ]

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Search Modal */}
      <div className="fixed top-20 left-1/2 -translate-x-1/2 w-full max-w-2xl z-50 px-4">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/50 dark:border-white/10 overflow-hidden">
          {/* Search Input */}
          <div className="p-4 border-b border-slate-200/50 dark:border-white/10">
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-slate-400 text-2xl">search</span>
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for users, posts, communities, hashtags..."
                className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 outline-none text-lg"
              />
              {query && (
                <button onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                  <span className="material-symbols-outlined">close</span>
                </button>
              )}
            </div>
          </div>

          {query.length > 0 && query.length <= 2 && (
            <div className="p-8 text-center text-slate-400">
              Type at least 3 characters to search
            </div>
          )}

          {query.length > 2 && (
            <>
              {/* Tabs */}
              <div className="flex gap-2 p-4 border-b border-slate-200/50 dark:border-white/10 overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors ${
                      activeTab === tab.id
                        ? 'bg-[#0d59f2] text-white'
                        : 'bg-white/30 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-white/10 backdrop-blur-sm'
                    }`}
                  >
                    {tab.label} {tab.count > 0 && `(${tab.count})`}
                  </button>
                ))}
              </div>

              {/* Results */}
              <div className="max-h-96 overflow-y-auto">
                {loading ? (
                  <div className="flex items-center justify-center py-20">
                    <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-white/10">
                    {/* Users */}
                    {getFilteredResults().users?.length > 0 && (
                      <div className="p-4">
                        {activeTab === 'all' && <h3 className="text-sm font-semibold text-slate-400 mb-3">USERS</h3>}
                        <div className="space-y-2">
                          {getFilteredResults().users.map((user) => (
                            <div
                              key={user._id}
                              onClick={() => handleResultClick('user', user._id)}
                              className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                            >
                              <img
                                src={user.avatar || `https://ui-avatars.com/api/?name=${user.fullName}`}
                                alt={user.fullName}
                                className="w-12 h-12 rounded-full object-cover"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white truncate">{user.fullName}</p>
                                <p className="text-sm text-slate-400 truncate">@{user.username}</p>
                              </div>
                              <span className="material-symbols-outlined text-slate-400">chevron_right</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Posts */}
                    {getFilteredResults().posts?.length > 0 && (
                      <div className="p-4">
                        {activeTab === 'all' && <h3 className="text-sm font-semibold text-slate-400 mb-3">POSTS</h3>}
                        <div className="space-y-2">
                          {getFilteredResults().posts.map((post) => (
                            <div
                              key={post._id}
                              onClick={() => handleResultClick('post', post._id)}
                              className="flex items-start gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                            >
                              <img
                                src={post.userId?.avatar || `https://ui-avatars.com/api/?name=${post.userId?.fullName}`}
                                alt={post.userId?.fullName}
                                className="w-12 h-12 rounded-full object-cover"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white text-sm mb-1">{post.userId?.fullName}</p>
                                <p className="text-slate-600 dark:text-slate-300 text-sm line-clamp-2">{post.content}</p>
                              </div>
                              {post.media?.[0] && (
                                <img
                                  src={post.media[0].url}
                                  alt="Post"
                                  className="w-16 h-16 rounded-lg object-cover"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Communities */}
                    {getFilteredResults().communities?.length > 0 && (
                      <div className="p-4">
                        {activeTab === 'all' && <h3 className="text-sm font-semibold text-slate-400 mb-3">COMMUNITIES</h3>}
                        <div className="space-y-2">
                          {getFilteredResults().communities.map((community) => (
                            <div
                              key={community._id}
                              onClick={() => handleResultClick('community', community._id)}
                              className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                            >
                              <div className="w-12 h-12 rounded-lg bg-[#0d59f2]/20 flex items-center justify-center">
                                <span className="material-symbols-outlined text-[#0d59f2]">diversity_3</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white truncate">{community.name}</p>
                                <p className="text-sm text-slate-400 truncate">{community.memberCount} members</p>
                              </div>
                              <span className="material-symbols-outlined text-slate-400">chevron_right</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Hashtags */}
                    {getFilteredResults().hashtags?.length > 0 && (
                      <div className="p-4">
                        {activeTab === 'all' && <h3 className="text-sm font-semibold text-slate-400 mb-3">HASHTAGS</h3>}
                        <div className="space-y-2">
                          {getFilteredResults().hashtags.map((hashtag) => (
                            <div
                              key={hashtag._id}
                              onClick={() => handleResultClick('hashtag', hashtag.tag)}
                              className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                            >
                              <div className="w-12 h-12 rounded-lg bg-purple-500/20 flex items-center justify-center">
                                <span className="material-symbols-outlined text-purple-500">tag</span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white truncate">#{hashtag.tag}</p>
                                <p className="text-sm text-slate-400 truncate">{hashtag.count} posts</p>
                              </div>
                              <span className="material-symbols-outlined text-slate-400">chevron_right</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* No Results */}
                    {!loading && Object.values(getFilteredResults()).every(arr => arr?.length === 0) && (
                      <div className="p-8 text-center">
                        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/5 flex items-center justify-center">
                          <span className="material-symbols-outlined text-slate-400 text-4xl">search_off</span>
                        </div>
                        <p className="text-slate-400">No results found for "{query}"</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  )
}
