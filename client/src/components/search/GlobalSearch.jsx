import { useState, useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { userAPI } from '../../services/api'
import { UserIdentity } from '../common/UserIdentity'
import { useUserProfileNavigation } from '../../hooks/useUserProfileNavigation'

export default function GlobalSearch({ isOpen, onClose }) {
  const { navigateToProfile } = useUserProfileNavigation()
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
  
  const abortControllerRef = useRef(null)
  const debounceTimeoutRef = useRef(null)
  const lastCompletedRequestIdRef = useRef(0)

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [isOpen])

  useEffect(() => {
    if (query.trim().length > 1) {
      performSearch(query)
    } else {
      setResults({ users: [], posts: [], communities: [], hashtags: [] })
      setLoading(false)
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current)
      }
    }
    
    return () => {
      if (debounceTimeoutRef.current) clearTimeout(debounceTimeoutRef.current)
    }
  }, [query])

  const performSearch = (searchQuery) => {
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current)
    }
    
    debounceTimeoutRef.current = setTimeout(async () => {
      setLoading(true)
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
      
      abortControllerRef.current = new AbortController()
      
      const currentRequestId = Date.now()
      
      try {
        const response = await userAPI.searchUsers(searchQuery, { 
          signal: abortControllerRef.current.signal 
        })
        
        // Stale-response protection
        if (currentRequestId > lastCompletedRequestIdRef.current) {
          lastCompletedRequestIdRef.current = currentRequestId
          if (response.success) {
            setResults(prev => ({
              ...prev,
              users: response.data.users
            }))
          }
        }
      } catch (error) {
        if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
          console.error('Search failed:', error)
        }
      } finally {
        if (currentRequestId >= lastCompletedRequestIdRef.current) {
          setLoading(false)
        }
      }
    }, 300)
  }

  const handleUserClick = (user) => {
    navigateToProfile(user)
    if (onClose) onClose()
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
    return { [activeTab]: results[activeTab] || [] }
  }

  const tabs = [
    { id: 'all', label: 'All', count: Object.values(results).reduce((sum, arr) => sum + (arr?.length || 0), 0) },
    { id: 'users', label: 'Users', count: results.users?.length || 0 },
    { id: 'posts', label: 'Posts', count: results.posts?.length || 0 },
    { id: 'communities', label: 'Communities', count: results.communities?.length || 0 },
    { id: 'hashtags', label: 'Hashtags', count: results.hashtags?.length || 0 }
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
                placeholder="Search for users..."
                className="flex-1 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 outline-none text-lg"
              />
              {query && (
                <button onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                  <span className="material-symbols-outlined">close</span>
                </button>
              )}
            </div>
          </div>

          {query.trim().length > 0 && query.trim().length < 2 && (
            <div className="p-8 text-center text-slate-400">
              Type at least 2 characters to search
            </div>
          )}

          {query.trim().length >= 2 && (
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
                              key={user._id || user.id}
                              onClick={() => handleUserClick(user)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  handleUserClick(user)
                                }
                              }}
                              role="button"
                              tabIndex={0}
                              className="p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer w-full flex items-center"
                            >
                              <UserIdentity 
                                user={user}
                                showHandle={true}
                                showName={true}
                                showAvatar={true}
                                size="md"
                                clickable={false}
                                disableNavigation={true}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* No Results */}
                    {!loading && Object.values(getFilteredResults()).every(arr => !arr || arr.length === 0) && (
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
