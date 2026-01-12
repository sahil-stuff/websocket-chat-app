import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import axios from 'axios'
import VlogCard from '../components/vlogs/VlogCard'
import VlogGrid from '../components/vlogs/VlogGrid'
import VlogPlayer from '../components/vlogs/VlogPlayer'
import VlogCreator from '../components/vlogs/VlogCreator'

const CATEGORIES = [
  'All',
  'Technology',
  'Gaming',
  'Art & Design',
  'Music',
  'Sports',
  'Education',
  'Cooking',
  'Travel',
  'Lifestyle',
  'Comedy',
  'News',
  'Other',
]

const SORT_OPTIONS = [
  { value: 'recent', label: 'Most Recent' },
  { value: 'views', label: 'Most Viewed' },
  { value: 'trending', label: 'Trending' },
]

export default function Vlogging() {
  const { token, user } = useSelector((state) => state.auth)
  const [searchParams, setSearchParams] = useSearchParams()
  
  // State
  const [activeTab, setActiveTab] = useState('discover') // 'discover' or 'my-vlogs'
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [sortBy, setSortBy] = useState('recent')
  const [searchQuery, setSearchQuery] = useState('')
  const [vlogs, setVlogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [page, setPage] = useState(1)
  
  // Modals
  const [showCreator, setShowCreator] = useState(false)
  const [selectedVlog, setSelectedVlog] = useState(null)
  const [showPlayer, setShowPlayer] = useState(false)

  // Load vlog from URL if present (e.g., ?v=vlogId)
  useEffect(() => {
    const vlogId = searchParams.get('v')
    if (vlogId) {
      loadVlogById(vlogId)
    }
  }, [searchParams])

  // Load vlogs when filters change
  useEffect(() => {
    setVlogs([])
    setPage(1)
    setHasMore(true)
    loadVlogs(true)
  }, [activeTab, selectedCategory, sortBy, searchQuery])

  const loadVlogById = async (vlogId) => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/vlogs/${vlogId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setSelectedVlog(response.data.vlog)
      setShowPlayer(true)
    } catch (err) {
      console.error('Failed to load vlog:', err)
      alert('Vlog not found')
      setSearchParams({})
    }
  }

  const loadVlogs = async (reset = false) => {
    if (loading) return
    
    setLoading(true)
    try {
      const currentPage = reset ? 1 : page
      const endpoint = activeTab === 'my-vlogs' 
        ? `/api/vlogs/my-vlogs/${user.handle}`
        : '/api/vlogs/discover'
      
      const params = {
        page: currentPage,
        limit: 12,
        sort: sortBy,
      }
      
      if (selectedCategory !== 'All') {
        params.category = selectedCategory
      }
      
      if (searchQuery) {
        params.search = searchQuery
      }

      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}${endpoint}`,
        { 
          params,
          headers: { Authorization: `Bearer ${token}` } 
        }
      )

      const newVlogs = response.data.vlogs || []
      
      if (reset) {
        setVlogs(newVlogs)
      } else {
        setVlogs([...vlogs, ...newVlogs])
      }
      
      setHasMore(newVlogs.length === params.limit)
      setPage(currentPage + 1)
    } catch (err) {
      console.error('Failed to load vlogs:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleVlogCreated = (newVlog) => {
    if (activeTab === 'my-vlogs') {
      setVlogs([newVlog, ...vlogs])
    }
  }

  const handleVlogDeleted = async (vlogId) => {
    try {
      await axios.delete(
        `${import.meta.env.VITE_API_URL}/api/vlogs/${vlogId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )
      setVlogs(vlogs.filter(v => v._id !== vlogId))
    } catch (err) {
      console.error('Failed to delete vlog:', err)
      alert('Failed to delete vlog')
    }
  }

  const handlePlayVlog = (vlog) => {
    setSelectedVlog(vlog)
    setShowPlayer(true)
    setSearchParams({ v: vlog._id })
  }

  const handleClosePlayer = () => {
    setShowPlayer(false)
    setSelectedVlog(null)
    setSearchParams({})
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-red-500 text-2xl">
                  video_library
                </span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Vlogging</h1>
            </div>
            
            <button
              onClick={() => setShowCreator(true)}
              className="flex items-center gap-2 px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-full font-semibold transition-colors"
            >
              <span className="material-symbols-outlined">add</span>
              <span>Create Vlog</span>
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-6 mt-6 border-b border-slate-200 dark:border-white/10">
            <button
              onClick={() => setActiveTab('discover')}
              className={`pb-3 px-1 font-semibold transition-colors relative ${
                activeTab === 'discover'
                  ? 'text-[#0d59f2]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Discover Vlogs
              {activeTab === 'discover' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0d59f2]" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('my-vlogs')}
              className={`pb-3 px-1 font-semibold transition-colors relative ${
                activeTab === 'my-vlogs'
                  ? 'text-[#0d59f2]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              My Vlogs
              {activeTab === 'my-vlogs' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#0d59f2]" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex-shrink-0 border-b border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          {/* Search Bar */}
          <div className="mb-4">
            <div className="relative">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vlogs..."
                className="w-full pl-10 pr-4 py-2.5 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0d59f2]"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`px-4 py-2 rounded-full font-medium text-sm whitespace-nowrap transition-colors ${
                  selectedCategory === category
                    ? 'bg-[#0d59f2] text-white'
                    : 'bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Sort Options */}
          <div className="flex items-center gap-2 mt-4">
            <span className="text-sm text-slate-600 dark:text-slate-400">Sort by:</span>
            {SORT_OPTIONS.map((option) => (
              <button
                key={option.value}
                onClick={() => setSortBy(option.value)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                  sortBy === option.value
                    ? 'bg-[#0d59f2]/20 text-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <VlogGrid
            vlogs={vlogs}
            onLoadMore={() => loadVlogs(false)}
            hasMore={hasMore}
            loading={loading}
          >
            {vlogs.map((vlog) => (
              <VlogCard
                key={vlog._id}
                vlog={vlog}
                onPlay={() => handlePlayVlog(vlog)}
                onEdit={() => {
                  // TODO: Implement edit functionality
                  alert('Edit feature coming soon!')
                }}
                onDelete={() => handleVlogDeleted(vlog._id)}
              />
            ))}
          </VlogGrid>
        </div>
      </div>

      {/* Modals */}
      <VlogCreator
        isOpen={showCreator}
        onClose={() => setShowCreator(false)}
        onVlogCreated={handleVlogCreated}
      />

      <VlogPlayer
        vlog={selectedVlog}
        isOpen={showPlayer}
        onClose={handleClosePlayer}
        onDelete={handleVlogDeleted}
      />
    </div>
  )
}
