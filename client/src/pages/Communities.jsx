import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function Communities() {
  const navigate = useNavigate()
  const { token } = useSelector((state) => state.auth)
  const [communities, setCommunities] = useState([])
  const [myCommunities, setMyCommunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('discover') // discover, my
  const [searchQuery, setSearchQuery] = useState('')
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newCommunity, setNewCommunity] = useState({
    name: '',
    description: '',
    category: 'technology'
  })

  useEffect(() => {
    loadCommunities()
  }, [token, activeTab])

  const loadCommunities = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      if (activeTab === 'discover') {
        const response = await axios.get(`${API_URL}/communities/discover`, { headers })
        if (response.data.success) {
          setCommunities(response.data.communities || [])
        }
      } else {
        const response = await axios.get(`${API_URL}/communities/my`, { headers })
        if (response.data.success) {
          setMyCommunities(response.data.communities || [])
        }
      }
    } catch (error) {
      console.error('Failed to load communities:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCommunity = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const response = await axios.post(`${API_URL}/communities`, newCommunity, { headers })
      if (response.data.success) {
        setCreateModalOpen(false)
        setNewCommunity({ name: '', description: '', category: 'technology' })
        loadCommunities()
      }
    } catch (error) {
      console.error('Failed to create community:', error)
    }
  }

  const handleJoinCommunity = async (communityId) => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      await axios.post(`${API_URL}/communities/${communityId}/join`, {}, { headers })
      loadCommunities()
    } catch (error) {
      console.error('Failed to join community:', error)
    }
  }

  const categoryIcons = {
    technology: 'computer',
    gaming: 'sports_esports',
    art: 'palette',
    music: 'music_note',
    sports: 'sports_soccer',
    education: 'school',
    business: 'business',
    lifestyle: 'spa'
  }

  const categoryColors = {
    technology: 'blue-500',
    gaming: 'purple-500',
    art: 'pink-500',
    music: 'green-500',
    sports: 'orange-500',
    education: 'yellow-500',
    business: 'slate-500',
    lifestyle: 'indigo-500'
  }

  const displayCommunities = activeTab === 'discover' ? communities : myCommunities
  const filteredCommunities = displayCommunities.filter(c =>
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <>
      <div className="min-h-screen bg-background-light dark:bg-background-dark p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1 sm:mb-2">Communities</h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">Discover and join communities</p>
          </div>
          <button
              onClick={() => setCreateModalOpen(true)}
              className="px-5 sm:px-6 py-2.5 sm:py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors flex items-center justify-center gap-2 self-start sm:self-auto min-h-[44px]"
            >
              <span className="material-symbols-outlined">add</span>
              Create Community
            </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
            {['discover', 'my'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-6 py-3 rounded-full font-semibold capitalize transition-colors ${
                  activeTab === tab
                    ? 'bg-[#0d59f2] text-white'
                    : 'bg-white/10 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/20 dark:hover:bg-white/10'
                }`}
              >
                {tab === 'my' ? 'My Communities' : 'Discover'}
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
                placeholder="Search communities..."
              />
            </div>
        </div>

        {/* Communities Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
          </div>
        ) : filteredCommunities.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-emerald-500/20 flex items-center justify-center">
              <span className="material-symbols-outlined text-emerald-400 text-5xl">diversity_3</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">No communities found</h2>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              {activeTab === 'my' ? "You haven't joined any communities yet" : 'No communities match your search'}
            </p>
            {activeTab === 'discover' && (
              <button
                onClick={() => setCreateModalOpen(true)}
                className="px-6 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors"
              >
                Create First Community
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {filteredCommunities.map((community) => {
                const icon = categoryIcons[community.category] || 'diversity_3'
                const color = categoryColors[community.category] || 'blue-500'

                return (
                  <div
                    key={community._id}
                    onClick={() => navigate(`/communities/${community._id}`)}
                    className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 cursor-pointer hover:translate-y-[-2px] transition-transform"
                  >
                    <div className="flex items-start gap-4 mb-4">
                      <div className={`w-16 h-16 rounded-xl bg-${color}/20 flex items-center justify-center flex-shrink-0`}>
                        <span className={`material-symbols-outlined text-${color} text-3xl`}>{icon}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-slate-900 dark:text-white text-lg mb-1 truncate">{community.name}</h3>
                        <p className="text-sm text-slate-600 dark:text-slate-400">
                          {community.memberCount || 0} members · {community.category}
                        </p>
                      </div>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-sm mb-4 line-clamp-2">{community.description}</p>
                    {activeTab === 'discover' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          handleJoinCommunity(community._id)
                        }}
                        className="w-full px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors"
                      >
                        Join Community
                      </button>
                    )}
                  </div>
                )
              })}
          </div>
        )}
      </div>
    </div>

    {/* Create Community Modal */}
    {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setCreateModalOpen(false)}>
          <div className="bg-white dark:bg-[#101622] rounded-2xl p-6 max-w-md w-full mx-4 border border-slate-200 dark:border-white/10" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Create Community</h3>
              <button onClick={() => setCreateModalOpen(false)} className="text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Name</label>
                <input
                  type="text"
                  value={newCommunity.name}
                  onChange={(e) => setNewCommunity({ ...newCommunity, name: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]"
                  placeholder="Community name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Description</label>
                <textarea
                  rows="3"
                  value={newCommunity.description}
                  onChange={(e) => setNewCommunity({ ...newCommunity, description: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]"
                  placeholder="Describe your community"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Category</label>
                <select
                  value={newCommunity.category}
                  onChange={(e) => setNewCommunity({ ...newCommunity, category: e.target.value })}
                  className="w-full px-4 py-2 rounded-lg bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-slate-900 dark:text-white focus:outline-none focus:border-[#0d59f2]"
                >
                  {Object.keys(categoryIcons).map((cat) => (
                    <option key={cat} value={cat} className="bg-white dark:bg-[#101622]">
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleCreateCommunity}
                className="w-full px-4 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors"
              >
                Create Community
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
