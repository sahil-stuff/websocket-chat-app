import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import MainLayout from '../components/layouts/MainLayout'
import axios from 'axios'
import storyService from '../services/storyService'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function Home() {
  const { user, isAuthenticated, token } = useSelector((state) => state.auth)
  const navigate = useNavigate()
  
  const [stats, setStats] = useState({
    users: 0,
    communities: 0,
    channels: 0,
    videos: 0
  })
  
  const [trendingPosts, setTrendingPosts] = useState([])
  const [activeCommunities, setActiveCommunities] = useState([])
  const [liveChannels, setLiveChannels] = useState([])
  const [loading, setLoading] = useState(true)
  const [contactModalOpen, setContactModalOpen] = useState(false)
  const [helpModalOpen, setHelpModalOpen] = useState(false)
  
  // Post creation modal state
  const [createPostModalOpen, setCreatePostModalOpen] = useState(false)
  const [postContent, setPostContent] = useState('')
  const [postImage, setPostImage] = useState(null)
  const [postImagePreview, setPostImagePreview] = useState(null)
  const [creatingPost, setCreatingPost] = useState(false)
  const [postError, setPostError] = useState(null)

  // Public landing page for non-authenticated users
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background-light dark:bg-background-dark relative overflow-x-hidden">
        {/* Background Gradient */}
        <div className="absolute inset-0 z-0">
          <div className="absolute bottom-0 left-[-20%] right-0 top-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-[#0d59f2]/30 to-[#0d59f2]/10 blur-3xl"></div>
          <div className="absolute bottom-[-10%] right-[-20%] top-0 h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-[#0d59f2]/10 to-[#0d59f2]/5 blur-3xl"></div>
        </div>

        <div className="relative z-10">
          {/* Header */}
          <header className="flex h-20 items-center justify-between px-8 border-b border-white/10">
            <a className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white" href="/">
              <span className="material-symbols-outlined text-[#0d59f2] text-3xl">chat_bubble</span>
              <span className="font-display">ChatApp</span>
            </a>
            <div className="flex items-center gap-4">
              <Link 
                to="/login" 
                className="px-6 py-2 text-slate-600 dark:text-slate-400 hover:text-[#0d59f2] font-medium transition-colors"
              >
                Login
              </Link>
              <Link 
                to="/register" 
                className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-medium transition-all"
              >
                Create Account
              </Link>
            </div>
          </header>

          {/* Hero Section */}
          <main className="px-8 py-12">
            <section className="bg-gradient-to-r from-[#667eea] to-[#764ba2] rounded-3xl p-8 text-white mb-8 slide-animate">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="font-display text-4xl font-black leading-tight tracking-tight mb-2">
                    Welcome to ChatApp
                  </h1>
                  <p className="text-xl font-normal leading-normal opacity-90 mb-6">
                    Your complete social communication platform
                  </p>
                  <div className="flex items-center gap-4">
                    <button onClick={() => navigate('/register')} className="px-6 py-3 bg-white/20 hover:bg-white/30 rounded-xl font-semibold transition-colors">
                      Start Chatting
                    </button>
                    <button onClick={() => navigate('/register')} className="px-6 py-3 bg-transparent border-2 border-white/30 hover:border-white/50 rounded-xl font-semibold transition-colors">
                      Explore Communities
                    </button>
                  </div>
                </div>
                <div className="hidden lg:block">
                  <div className="w-32 h-32 rounded-full bg-white/20 flex items-center justify-center float-animate">
                    <span className="material-symbols-outlined text-6xl">diversity_3</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Features Section */}
            <section className="text-center py-12">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-8">
                Everything you need to stay connected
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 rounded-2xl bg-white/70 dark:bg-white/5 border border-slate-200/50 dark:border-white/10">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#0d59f2]/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#0d59f2] text-3xl">chat</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Real-time Messaging</h3>
                  <p className="text-slate-600 dark:text-slate-400">Chat with friends instantly with WebSocket technology</p>
                </div>
                <div className="p-6 rounded-2xl bg-white/70 dark:bg-white/5 border border-slate-200/50 dark:border-white/10">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-purple-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-purple-500 text-3xl">diversity_3</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Communities</h3>
                  <p className="text-slate-600 dark:text-slate-400">Join groups and connect with like-minded people</p>
                </div>
                <div className="p-6 rounded-2xl bg-white/70 dark:bg-white/5 border border-slate-200/50 dark:border-white/10">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-green-500 text-3xl">videocam</span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Video Calls</h3>
                  <p className="text-slate-600 dark:text-slate-400">High-quality voice and video calling</p>
                </div>
              </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-white/10 py-6 mt-12">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <span className="font-display text-slate-500 dark:text-slate-400 text-sm">© 2026 ChatApp. All rights reserved.</span>
                <div className="flex items-center gap-6">
                  <a href="#" className="text-slate-500 dark:text-slate-400 hover:text-[#0d59f2] transition-colors text-sm">Privacy</a>
                  <a href="#" className="text-slate-500 dark:text-slate-400 hover:text-[#0d59f2] transition-colors text-sm">Terms</a>
                  <a href="#" className="text-slate-500 dark:text-slate-400 hover:text-[#0d59f2] transition-colors text-sm">About</a>
                </div>
              </div>
            </footer>
          </main>
        </div>
      </div>
    )
  }

  // Load all dashboard data
  useEffect(() => {
    const loadDashboardData = async () => {
      if (!token) return
      
      setLoading(true)
      try {
        const headers = { Authorization: `Bearer ${token}` }

        // Load stats in parallel
        const [usersRes, communitiesRes, channelsRes, vlogsRes] = await Promise.allSettled([
          axios.get(`${API_URL}/api/online-users`, { headers }),
          axios.get(`${API_URL}/api/communities/discover`, { headers }),
          axios.get(`${API_URL}/api/voice-channels`, { headers }),
          axios.get(`${API_URL}/api/vlogs/discover`, { headers })
        ])

        setStats({
          users: usersRes.status === 'fulfilled' && usersRes.value.data.success ? usersRes.value.data.users.length : 0,
          communities: communitiesRes.status === 'fulfilled' && communitiesRes.value.data.success ? communitiesRes.value.data.communities.length : 0,
          channels: channelsRes.status === 'fulfilled' && channelsRes.value.data.success ? channelsRes.value.data.channels.length : 0,
          videos: vlogsRes.status === 'fulfilled' && vlogsRes.value.data.success ? vlogsRes.value.data.vlogs.length : 0
        })

        // Set trending posts (vlogs)
        if (vlogsRes.status === 'fulfilled' && vlogsRes.value.data.success) {
          setTrendingPosts(vlogsRes.value.data.vlogs.slice(0, 6))
        }

        // Set active communities
        if (communitiesRes.status === 'fulfilled' && communitiesRes.value.data.success) {
          setActiveCommunities(communitiesRes.value.data.communities.slice(0, 6))
        }

        // Set live channels
        if (channelsRes.status === 'fulfilled' && channelsRes.value.data.success) {
          setLiveChannels(channelsRes.value.data.channels.slice(0, 4))
        }

      } catch (error) {
        console.error('Failed to load dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
    
    // Refresh every 30 seconds
    const interval = setInterval(loadDashboardData, 30000)
    return () => clearInterval(interval)
  }, [token])

  const formatTimeAgo = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now - date
    const diffMinutes = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffMinutes < 1) return 'just now'
    if (diffMinutes < 60) return `${diffMinutes}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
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

  // Handle image selection
  const handleImageSelect = (e) => {
    const file = e.target.files[0]
    if (file) {
      setPostImage(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setPostImagePreview(reader.result)
      }
      reader.readAsDataURL(file)
    }
  }

  // Handle post creation
  const handleCreatePost = async () => {
    if (!postContent.trim()) {
      setPostError('Please enter some content for your post')
      return
    }

    setCreatingPost(true)
    setPostError(null)

    try {
      const formData = new FormData()
      formData.append('content', postContent)
      if (postImage) {
        formData.append('media', postImage)
      }

      const response = await storyService.createPost(formData)
      
      if (response.data.success) {
        // Add new post to the beginning of trending posts
        setTrendingPosts(prev => [response.data.post, ...prev])
        
        // Reset form
        setPostContent('')
        setPostImage(null)
        setPostImagePreview(null)
        setCreatePostModalOpen(false)
        
        // Show success message (optional)
        alert('Post created successfully!')
      }
    } catch (error) {
      console.error('Failed to create post:', error)
      setPostError(error.response?.data?.error || 'Failed to create post. Please try again.')
    } finally {
      setCreatingPost(false)
    }
  }

  // Handle cancel post creation
  const handleCancelPost = () => {
    setCreatePostModalOpen(false)
    setPostContent('')
    setPostImage(null)
    setPostImagePreview(null)
    setPostError(null)
  }

  // Authenticated user dashboard
  return (
    <MainLayout>
      <div className="px-8 py-6 space-y-8 bg-background-light dark:bg-background-dark min-h-screen relative">
        {/* Background Gradient */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute bottom-0 left-[-20%] right-0 top-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-[#0d59f2]/30 to-[#0d59f2]/10 blur-3xl"></div>
          <div className="absolute bottom-[-10%] right-[-20%] top-0 h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-[#0d59f2]/10 to-[#0d59f2]/5 blur-3xl"></div>
        </div>

        <div className="relative z-10">
          {/* Hero Section */}
          <section className="bg-gradient-to-r from-[#667eea] to-[#764ba2] rounded-3xl p-8 text-white card-animate">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="font-display text-4xl font-black leading-tight tracking-tight mb-2">
                  Welcome to ChatApp
                </h1>
                <p className="text-xl font-normal leading-normal opacity-90 mb-6">
                  Your complete social communication platform
                </p>
                <div className="flex items-center gap-4">
                  <button onClick={() => navigate('/chat')} className="px-6 py-3 bg-white/20 hover:bg-white/30 rounded-xl font-semibold transition-colors">
                    Start Chatting
                  </button>
                  <button onClick={() => navigate('/communities')} className="px-6 py-3 bg-transparent border-2 border-white/30 hover:border-white/50 rounded-xl font-semibold transition-colors">
                    Explore Communities
                  </button>
                </div>
              </div>
              <div className="hidden lg:block">
                <div className="w-32 h-32 rounded-full bg-white/20 flex items-center justify-center float-animate">
                  <span className="material-symbols-outlined text-6xl">diversity_3</span>
                </div>
              </div>
            </div>
          </section>

          {/* Platform Stats */}
          <section className="card-animate">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="stats-card rounded-2xl p-4 border border-white/10 bg-gradient-to-br from-[#0d59f2]/10 to-purple-500/10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Active Users</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {loading ? '...' : stats.users}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-green-500 text-2xl">group</span>
                </div>
              </div>
              <div className="stats-card rounded-2xl p-4 border border-white/10 bg-gradient-to-br from-[#0d59f2]/10 to-purple-500/10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Communities</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {loading ? '...' : stats.communities}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-emerald-500 text-2xl">diversity_3</span>
                </div>
              </div>
              <div className="stats-card rounded-2xl p-4 border border-white/10 bg-gradient-to-br from-[#0d59f2]/10 to-purple-500/10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Voice Channels</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {loading ? '...' : stats.channels}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-blue-500 text-2xl">call</span>
                </div>
              </div>
              <div className="stats-card rounded-2xl p-4 border border-white/10 bg-gradient-to-br from-[#0d59f2]/10 to-purple-500/10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Videos Shared</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {loading ? '...' : stats.videos}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-red-500 text-2xl">video_camera_front</span>
                </div>
              </div>
            </div>
          </section>

          {/* Trending Section */}
          <section className="card-animate">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-orange-500">trending_up</span>
                Trending Now
              </h2>
              <button 
                onClick={() => setCreatePostModalOpen(true)}
                className="px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
              >
                <span className="material-symbols-outlined">add</span>
                Create Post
              </button>
            </div>
            
            {/* Trending Hashtags */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined text-pink-500">tag</span>
                Trending Hashtags
              </h3>
              <div className="flex gap-3 overflow-x-auto pb-2 scroll-container">
                <div className="flex-shrink-0 px-4 py-2 bg-pink-500/20 text-pink-500 rounded-full text-sm font-medium cursor-pointer hover:bg-pink-500/30 transition-colors">
                  #technology
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-pink-500/20 text-pink-500 rounded-full text-sm font-medium cursor-pointer hover:bg-pink-500/30 transition-colors">
                  #gaming
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-pink-500/20 text-pink-500 rounded-full text-sm font-medium cursor-pointer hover:bg-pink-500/30 transition-colors">
                  #lifestyle
                </div>
              </div>
            </div>

            {/* Trending Posts/Videos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                <div className="col-span-full text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#0d59f2]/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#0d59f2] text-2xl animate-spin">refresh</span>
                  </div>
                  <p className="text-slate-400">Loading trending content...</p>
                </div>
              ) : trendingPosts.length > 0 ? (
                trendingPosts.map(vlog => (
                  <div key={vlog._id} className="trending-card bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10 cursor-pointer hover:translate-y-[-2px] transition-transform">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                        <span className="material-symbols-outlined text-red-500">video_camera_front</span>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white text-sm">@{vlog.creator}</p>
                        <p className="text-slate-600 dark:text-slate-400 text-xs">{formatTimeAgo(vlog.createdAt)}</p>
                      </div>
                    </div>
                    <p className="text-slate-900 dark:text-white text-sm mb-2">{vlog.title}</p>
                    <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                      <span>👁️ {vlog.views || 0}</span>
                      <span>❤️ {vlog.likes || 0}</span>
                      <span>📹 Video</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-slate-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-slate-400 text-2xl">video_camera_front</span>
                  </div>
                  <p className="text-slate-400">No trending posts yet. Be the first to share content!</p>
                </div>
              )}
            </div>
          </section>

          {/* Active Communities */}
          <section className="card-animate">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-emerald-500">diversity_3</span>
                Most Active Communities
              </h2>
              <Link to="/communities" className="text-sm text-emerald-500 hover:text-emerald-500/80 transition-colors">Browse All</Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                <div className="col-span-full text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-emerald-400 text-2xl animate-spin">refresh</span>
                  </div>
                  <p className="text-slate-400">Loading communities...</p>
                </div>
              ) : activeCommunities.length > 0 ? (
                activeCommunities.map(community => {
                  const icon = categoryIcons[community.category] || 'diversity_3'
                  const color = categoryColors[community.category] || 'blue-500'
                  
                  return (
                    <div key={community._id} className="trending-card bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10 cursor-pointer hover:translate-y-[-2px] transition-transform" onClick={() => navigate(`/communities/${community._id}`)}>
                      <div className="flex items-center gap-3 mb-3">
                        <div className={`w-12 h-12 rounded-xl bg-${color}/20 flex items-center justify-center`}>
                          <span className={`material-symbols-outlined text-${color}`}>{icon}</span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900 dark:text-white">{community.name}</h3>
                          <p className="text-slate-600 dark:text-slate-400 text-sm">{community.memberCount || 0} members</p>
                        </div>
                      </div>
                      <p className="text-slate-600 dark:text-slate-400 text-sm">{community.description}</p>
                    </div>
                  )
                })
              ) : (
                <div className="col-span-full text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-emerald-400 text-2xl">diversity_3</span>
                  </div>
                  <p className="text-slate-400">No communities yet. Create the first one!</p>
                  <button onClick={() => navigate('/communities')} className="mt-4 px-4 py-2 bg-emerald-500 hover:bg-emerald-500/90 text-white rounded-lg font-semibold transition-colors">
                    Create Community
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Live Voice Channels */}
          <section className="card-animate">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-blue-500">call</span>
                Live Voice Channels
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {loading ? (
                <div className="col-span-full text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-blue-400 text-2xl animate-spin">refresh</span>
                  </div>
                  <p className="text-slate-400">Loading voice channels...</p>
                </div>
              ) : liveChannels.length > 0 ? (
                liveChannels.map(channel => (
                  <div key={channel._id} className="trending-card bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10 cursor-pointer hover:translate-y-[-2px] transition-transform">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                          <span className="material-symbols-outlined text-blue-500">call</span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900 dark:text-white">{channel.name}</h3>
                          <p className="text-slate-600 dark:text-slate-400 text-sm">{channel.participants ? channel.participants.length : 0} participants</p>
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded-full bg-green-500/20 text-green-500 text-xs font-medium pulse-animate">LIVE</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400 text-sm">{channel.description || 'Voice conversation'}</p>
                  </div>
                ))
              ) : (
                <div className="col-span-full text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-blue-400 text-2xl">call</span>
                  </div>
                  <p className="text-slate-400">No active voice channels. Create one to get started!</p>
                </div>
              )}
            </div>
          </section>

          {/* Quick Access Features */}
          <section className="card-animate">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-[#0d59f2]">dashboard</span>
                Quick Access
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
              <Link to="/chat" className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all">
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:border-[#0d59f2]/50 dark:hover:border-[#0d59f2]/50 hover:shadow-2xl hover:shadow-[#0d59f2]/10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-[#0d59f2]/20 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-[#0d59f2] text-2xl">chat</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Messages</h3>
                </div>
              </Link>
              <div onClick={() => navigate('/communities')} className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all cursor-pointer">
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:border-purple-500/50 dark:hover:border-purple-500/50 hover:shadow-2xl hover:shadow-purple-500/10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-purple-500 text-2xl">groups</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Groups</h3>
                </div>
              </div>
              <div onClick={() => navigate('/vlogging')} className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all cursor-pointer">
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:border-red-500/50 dark:hover:border-red-500/50 hover:shadow-2xl hover:shadow-red-500/10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-red-500 text-2xl">video_library</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Vlogging</h3>
                </div>
              </div>
              <div onClick={() => alert('🗺️ Location sharing feature coming soon!')} className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all cursor-pointer">
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:border-cyan-500/50 dark:hover:border-cyan-500/50 hover:shadow-2xl hover:shadow-cyan-500/10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-cyan-500 text-2xl">location_on</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Location</h3>
                </div>
              </div>
              <Link to="/profile" className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all">
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:border-orange-500/50 dark:hover:border-orange-500/50 hover:shadow-2xl hover:shadow-orange-500/10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-orange-500 text-2xl">person</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Profile</h3>
                </div>
              </Link>
              <Link to="/settings" className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all">
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:border-slate-500/50 dark:hover:border-slate-500/50 hover:shadow-2xl hover:shadow-slate-500/10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-slate-500/20 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-slate-500 text-2xl">settings</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Settings</h3>
                </div>
              </Link>
              <div onClick={() => alert('🗺️ Snap Map feature coming soon!')} className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all cursor-pointer">
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:border-yellow-500/50 dark:hover:border-yellow-500/50 hover:shadow-2xl hover:shadow-yellow-500/10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-yellow-500 text-2xl">map</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Snap Map</h3>
                </div>
              </div>
            </div>
          </section>

          {/* Help & Support */}
          <section className="card-animate">
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-8 border border-slate-200/50 dark:border-white/10">
              <div className="text-center">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-4 flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-indigo-500">help</span>
                  Need Help?
                </h2>
                <p className="text-slate-600 dark:text-slate-400 mb-6">
                  Get support, learn about features, or contact our team
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <button className="px-6 py-3 bg-indigo-500/20 text-indigo-500 hover:bg-indigo-500/30 rounded-xl font-semibold transition-colors">
                    About ChatApp
                  </button>
                  <button onClick={() => setContactModalOpen(true)} className="px-6 py-3 bg-green-500/20 text-green-500 hover:bg-green-500/30 rounded-xl font-semibold transition-colors">
                    Contact Support
                  </button>
                  <button onClick={() => setHelpModalOpen(true)} className="px-6 py-3 bg-blue-500/20 text-blue-500 hover:bg-blue-500/30 rounded-xl font-semibold transition-colors">
                    Help Center
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Contact Modal */}
      {contactModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setContactModalOpen(false)}>
          <div className="bg-white dark:bg-[#101622] rounded-2xl p-6 max-w-md w-full mx-4 border border-slate-200 dark:border-white/10" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Contact Support</h3>
              <button onClick={() => setContactModalOpen(false)} className="text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Email</label>
                <input type="email" className="w-full px-4 py-2 rounded-lg bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]" placeholder="your@email.com" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Message</label>
                <textarea rows="4" className="w-full px-4 py-2 rounded-lg bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0d59f2]" placeholder="How can we help you?"></textarea>
              </div>
              <button className="w-full px-4 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors">
                Send Message
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {helpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setHelpModalOpen(false)}>
          <div className="bg-white dark:bg-[#101622] rounded-2xl p-6 max-w-2xl w-full mx-4 border border-slate-200 dark:border-white/10 max-h-[80vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Help Center</h3>
              <button onClick={() => setHelpModalOpen(false)} className="text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                  <h4 className="font-semibold text-slate-900 dark:text-white mb-2">Getting Started</h4>
                  <p className="text-slate-600 dark:text-slate-400 text-sm">Learn the basics of ChatApp</p>
                </div>
                <div className="p-4 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                  <h4 className="font-semibold text-slate-900 dark:text-white mb-2">Video Calls</h4>
                  <p className="text-slate-600 dark:text-slate-400 text-sm">How to make video and voice calls</p>
                </div>
                <div className="p-4 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                  <h4 className="font-semibold text-slate-900 dark:text-white mb-2">Communities</h4>
                  <p className="text-slate-600 dark:text-slate-400 text-sm">Join and create communities</p>
                </div>
                <div className="p-4 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                  <h4 className="font-semibold text-slate-900 dark:text-white mb-2">Privacy & Security</h4>
                  <p className="text-slate-600 dark:text-slate-400 text-sm">Keep your account secure</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create Post Modal */}
      {createPostModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={handleCancelPost}>
          <div className="bg-white dark:bg-[#101622] rounded-2xl p-6 max-w-lg w-full mx-4 border border-slate-200 dark:border-white/10" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-[#0d59f2]">add_circle</span>
                Create New Post
              </h3>
              <button onClick={handleCancelPost} className="text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {postError && (
              <div className="mb-4 p-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-400 text-sm">
                {postError}
              </div>
            )}

            <div className="space-y-4">
              {/* Post Content */}
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">What's on your mind?</label>
                <textarea 
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  rows="4" 
                  className="w-full px-4 py-3 rounded-lg bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-[#0d59f2] focus:ring-2 focus:ring-[#0d59f2]/20 transition-all resize-none" 
                  placeholder="Share your thoughts, ideas, or updates..."
                  disabled={creatingPost}
                />
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{postContent.length} characters</p>
              </div>

              {/* Image Upload */}
              <div>
                <label className="block text-sm font-medium text-slate-900 dark:text-white mb-2">Add Image (Optional)</label>
                <div className="relative">
                  <input 
                    type="file" 
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden" 
                    id="post-image-upload"
                    disabled={creatingPost}
                  />
                  <label 
                    htmlFor="post-image-upload" 
                    className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-lg bg-slate-100 dark:bg-white/5 border-2 border-dashed border-slate-300 dark:border-white/20 hover:border-[#0d59f2]/50 text-slate-900 dark:text-white cursor-pointer transition-all"
                  >
                    <span className="material-symbols-outlined">add_photo_alternate</span>
                    <span className="text-sm">{postImage ? postImage.name : 'Choose an image'}</span>
                  </label>
                </div>

                {/* Image Preview */}
                {postImagePreview && (
                  <div className="mt-3 relative">
                    <img 
                      src={postImagePreview} 
                      alt="Preview" 
                      className="w-full h-48 object-cover rounded-lg border border-slate-200 dark:border-white/10"
                    />
                    <button 
                      onClick={() => {
                        setPostImage(null)
                        setPostImagePreview(null)
                      }}
                      className="absolute top-2 right-2 p-2 bg-red-500 hover:bg-red-600 rounded-full text-white transition-colors"
                      disabled={creatingPost}
                    >
                      <span className="material-symbols-outlined text-sm">close</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button 
                  onClick={handleCancelPost}
                  className="flex-1 px-4 py-3 bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-900 dark:text-white rounded-lg font-semibold transition-colors border border-slate-300 dark:border-white/10"
                  disabled={creatingPost}
                >
                  Cancel
                </button>
                <button 
                  onClick={handleCreatePost}
                  className="flex-1 px-4 py-3 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  disabled={creatingPost || !postContent.trim()}
                >
                  {creatingPost ? (
                    <>
                      <span className="material-symbols-outlined animate-spin">refresh</span>
                      Posting...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined">send</span>
                      Post
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </MainLayout>
  )
}
