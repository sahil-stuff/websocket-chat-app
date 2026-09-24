import { useState, useEffect, lazy, Suspense } from 'react'
import { useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import MainLayout from '../components/layouts/MainLayout'
import UserProfile from '../components/common/UserProfile'
import CreatePostModal from '../components/posts/CreatePostModal'
import PostCard from '../components/posts/PostCard'
import OnlineUsersModal from '../components/users/OnlineUsersModal'
import StoryRing from '../components/stories/StoryRing'
import StoryViewer from '../components/stories/StoryViewer'
const EnhancedStoryCreator = lazy(() => import('../components/stories/EnhancedStoryCreator'))
import api from '../services/api'
import { storyService } from '../services'
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils'
import { useMultipleUsersOnlineStatus } from '../hooks/useOnlineStatus'
import { PostCardSkeleton, StoryRingSkeleton, UserCardSkeleton } from '../components/common/SkeletonLoader'

export default function Home() {
  const { user, isAuthenticated, token } = useSelector((state) => state.auth)
  const navigate = useNavigate()
  
  const [stats, setStats] = useState({
    users: 0,
    communities: 0,
    channels: 0,
    videos: 0
  })
  
  const [onlineUsers, setOnlineUsers] = useState([])
  const [trendingPosts, setTrendingPosts] = useState([])
  const [activeCommunities, setActiveCommunities] = useState([])
  const [loading, setLoading] = useState(true)
  const [contactModalOpen, setContactModalOpen] = useState(false)
  const [helpModalOpen, setHelpModalOpen] = useState(false)
  
  // Post creation modal state
  const [createPostModalOpen, setCreatePostModalOpen] = useState(false)
  
  // Online users modal state
  const [onlineUsersModalOpen, setOnlineUsersModalOpen] = useState(false)
  
  // Stories state
  const [stories, setStories] = useState([])
  const [storyViewerOpen, setStoryViewerOpen] = useState(false)
  const [storyCreatorOpen, setStoryCreatorOpen] = useState(false)
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0)

  // Real-time online status tracking
  const onlineStatusMap = useMultipleUsersOnlineStatus(onlineUsers)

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
        // Load stats in parallel using api instance
        const [onlineUsersRes, communitiesRes, vlogsRes, postsRes, trendingRes, storiesRes] = await Promise.allSettled([
          api.get('/online-users'),
          api.get('/communities/discover'),
          api.get('/vlogs/discover'),
          api.get('/posts/feed'),
          api.get('/trending-posts'),
          storyService.getStories()
        ])

        // Debug API responses
        console.log('API Responses:', {
          onlineUsers: onlineUsersRes,
          communities: communitiesRes,
          vlogs: vlogsRes,
          posts: postsRes,
          trending: trendingRes,
          stories: storiesRes
        })

        // Filter and set online users (exclude current user)
        const filteredOnlineUsers = onlineUsersRes.status === 'fulfilled' && onlineUsersRes.value.success
          ? (onlineUsersRes.value.users || []).filter(u => u._id !== user._id)
          : []
        
        setOnlineUsers(filteredOnlineUsers)

        setStats({
          users: filteredOnlineUsers.length,
          communities: communitiesRes.status === 'fulfilled' && communitiesRes.value.success ? communitiesRes.value.communities.length : 0,
          channels: 0, // Removed voice channels from home
          videos: vlogsRes.status === 'fulfilled' && vlogsRes.value.success ? vlogsRes.value.vlogs.length : 0
        })

        // Set trending posts from multiple sources
        const trendingContent = []
        if (trendingRes.status === 'fulfilled' && trendingRes.value.success) {
          console.log('Trending posts loaded:', trendingRes.value.posts)
          trendingContent.push(...trendingRes.value.posts) // Show all trending posts
        }
        if (vlogsRes.status === 'fulfilled' && vlogsRes.value.success) {
          console.log('Vlogs loaded:', vlogsRes.value.vlogs)
          trendingContent.push(...vlogsRes.value.vlogs) // Show all vlogs
        }
        if (postsRes.status === 'fulfilled' && postsRes.value.success) {
          console.log('Posts feed loaded:', postsRes.value.posts)
          const posts = postsRes.value.posts || []
          trendingContent.push(...posts) // Show all posts
        }
        setTrendingPosts(trendingContent) // No limit - show all posts
        
        // Debug: Log the trending content
        console.log('Final trending content:', trendingContent)

        // Set active communities
        if (communitiesRes.status === 'fulfilled' && communitiesRes.value.success) {
          setActiveCommunities(communitiesRes.value.communities.slice(0, 6))
        }

        // Load and group stories
        if (storiesRes.status === 'fulfilled' && storiesRes.value.success) {
          const storiesData = storiesRes.value.data?.stories || []
          const storyGroups = groupStoriesByUser(storiesData)
          setStories(storyGroups)
        }

      } catch (error) {
        console.error('Failed to load dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadDashboardData()
    
    // Refresh every 120 seconds if active tab
    const interval = setInterval(() => {
      if (!document.hidden) {
        loadDashboardData()
      }
    }, 120000)
    return () => clearInterval(interval)
  }, [token])

  // Listen for real-time online/offline events to update the list
  useEffect(() => {
    const handleUserOnline = (event) => {
      const { userId } = event.detail
      // Add user to online list if not already there and not current user
      if (userId !== user._id) {
        setOnlineUsers(prev => {
          // Check if user already in list
          if (prev.some(u => u._id === userId)) {
            return prev
          }
          // Fetch user data and add to list
          api.get(`/users/${userId}`).then(res => {
            if (res.success && res.user) {
              setOnlineUsers(prevUsers => {
                if (prevUsers.some(u => u._id === userId)) return prevUsers
                return [...prevUsers, { ...res.user, isOnline: true }]
              })
            }
          }).catch(err => console.error('Failed to fetch user:', err))
          return prev
        })
      }
    }

    const handleUserOffline = (event) => {
      const { userId } = event.detail
      // Remove user from online list
      setOnlineUsers(prev => prev.filter(u => u._id !== userId))
    }

    window.addEventListener('user:online', handleUserOnline)
    window.addEventListener('user:offline', handleUserOffline)

    return () => {
      window.removeEventListener('user:online', handleUserOnline)
      window.removeEventListener('user:offline', handleUserOffline)
    }
  }, [user._id])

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

  const groupStoriesByUser = (storiesArray) => {
    const grouped = {}
    const userStory = []

    storiesArray.forEach(story => {
      if (!story || !story.user) return
      
      const userId = story.user?._id || story.user
      const storyUser = typeof story.user === 'object' ? story.user : { _id: story.user }
      
      if (String(userId) === String(user._id)) {
        userStory.push(story)
      } else {
        if (!grouped[userId]) {
          grouped[userId] = {
            user: storyUser,
            stories: [],
            hasUnviewed: false
          }
        }
        grouped[userId].stories.push(story)
        // Check if any story is unviewed
        if (!story.viewedBy?.some(v => String(v.user) === String(user._id))) {
          grouped[userId].hasUnviewed = true
        }
      }
    })

    const result = []
    
    // Add user's own story first if exists
    if (userStory.length > 0) {
      result.push({
        user: user,
        stories: userStory,
        hasUnviewed: false,
        isOwn: true
      })
    }

    // Add other users' stories, sorted by unviewed first
    Object.values(grouped)
      .sort((a, b) => b.hasUnviewed - a.hasUnviewed)
      .forEach(group => result.push(group))

    return result
  }

  const handleStoryClick = (index) => {
    setSelectedStoryIndex(index)
    setStoryViewerOpen(true)
  }

  const handleCreateStory = () => {
    setStoryCreatorOpen(false)
    // Reload stories
    const loadStories = async () => {
      try {
        const response = await storyService.getStories()
        if (response.success) {
          const storiesData = response.data?.stories || []
          const storyGroups = groupStoriesByUser(storiesData)
          setStories(storyGroups)
        }
      } catch (error) {
        console.error('Failed to reload stories:', error)
      }
    }
    loadStories()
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

  // Handle post creation with new modal
  const handleCreatePost = async (formData) => {
    try {
      const response = await storyService.createPost(formData)
      
      // Fix: Check response.data.success instead of response.success
      if (response.data && response.data.success) {
        // Add new post to the beginning of trending posts
        setTrendingPosts(prev => [response.data.data.post, ...prev])
        
        // Show success message
        console.log('Post created successfully!')
        return true
      } else {
        throw new Error(response.data?.message || 'Failed to create post')
      }
    } catch (error) {
      console.error('Failed to create post:', error)
      throw error
    }
  }

  // Authenticated user dashboard
  return (
    <MainLayout>
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-8 bg-background-light dark:bg-background-dark min-h-screen relative overflow-x-hidden max-w-full">
        {/* Background Gradient */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute bottom-0 left-[-20%] right-0 top-[-10%] h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-[#0d59f2]/30 to-[#0d59f2]/10 blur-3xl"></div>
          <div className="absolute bottom-[-10%] right-[-20%] top-0 h-[500px] w-[500px] rounded-full bg-gradient-to-tr from-[#0d59f2]/10 to-[#0d59f2]/5 blur-3xl"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full">
          {/* Stories Section - Instagram Style */}
          <section className="card-animate">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-pink-500">auto_awesome</span>
                Stories
              </h2>
              <Link to="/stories" className="text-sm text-pink-500 hover:text-pink-500/80 transition-colors">
                View All
              </Link>
            </div>
            
            <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10">
              <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
                {/* Create Story Button */}
                <div
                  onClick={() => setStoryCreatorOpen(true)}
                  className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group"
                >
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 p-[2px]">
                    <div className="w-full h-full bg-white dark:bg-slate-800 rounded-full p-[2px] flex items-center justify-center">
                      <div className="w-full h-full rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center relative overflow-hidden">
                        {user?.avatar ? (
                          <img
                            src={getAvatarUrl(user)}
                            alt={user.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="material-symbols-outlined text-slate-400 text-2xl">person</span>
                        )}
                        <div className="absolute bottom-0 right-0 w-6 h-6 bg-[#0d59f2] rounded-full flex items-center justify-center border-2 border-white dark:border-slate-800">
                          <span className="material-symbols-outlined text-white text-sm">add</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-900 dark:text-white font-medium max-w-[80px] truncate text-center">
                    Your Story
                  </span>
                </div>

                {/* Story Rings */}
                {loading ? (
                  <>
                    <StoryRingSkeleton />
                    <StoryRingSkeleton />
                    <StoryRingSkeleton />
                  </>
                ) : (
                  stories.map((storyGroup, index) => (
                    <StoryRing
                      key={storyGroup.user._id}
                      storyGroup={storyGroup}
                      onClick={() => handleStoryClick(index)}
                    />
                  ))
                )}

                {/* Empty State */}
                {!loading && stories.length === 0 && (
                  <div className="flex-1 flex items-center justify-center py-8">
                    <p className="text-slate-400 text-sm">No stories yet. Be the first to share!</p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Platform Stats */}
          <section className="card-animate">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Active Users Card with Preview */}
              <div className="lg:col-span-2 stats-card rounded-2xl p-4 border border-white/10 bg-gradient-to-br from-[#0d59f2]/10 to-purple-500/10">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Active Users</p>
                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                      {loading ? '...' : stats.users}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-green-500 text-2xl">group</span>
                </div>
                {/* User Preview List */}
                {!loading && stats.users > 0 && (
                  <div className="mt-3 space-y-2">
                    {/* Show max 5 users */}
                    {onlineUsers.slice(0, 5).map((user) => (
                      <div
                        key={user._id}
                        onClick={() => navigate(`/profile/${user.handle}`)}
                        className="flex items-center gap-2 p-2 hover:bg-white/10 rounded-lg cursor-pointer transition-colors"
                      >
                        <div className="relative">
                          <div
                            className="w-8 h-8 rounded-full bg-cover bg-center"
                            style={{ backgroundImage: `url(${getAvatarUrl(user) || getFallbackAvatarUrl(user)})` }}
                          />
                          <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 border-2 border-white dark:border-slate-800 rounded-full"></div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                            {user.name}
                          </p>
                        </div>
                      </div>
                    ))}
                    {/* See More Button */}
                    {stats.users > 5 && (
                      <button
                        onClick={() => setOnlineUsersModalOpen(true)}
                        className="w-full text-sm text-[#0d59f2] hover:text-[#0d59f2]/80 font-medium py-2 transition-colors"
                      >
                        See more (+{stats.users - 5})
                      </button>
                    )}
                    {/* View All Button if 5 or less */}
                    {stats.users > 0 && stats.users <= 5 && (
                      <button
                        onClick={() => setOnlineUsersModalOpen(true)}
                        className="w-full text-sm text-[#0d59f2] hover:text-[#0d59f2]/80 font-medium py-2 transition-colors"
                      >
                        View all
                      </button>
                    )}
                  </div>
                )}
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
              <div 
                onClick={() => navigate('/meetings/discover')}
                className="stats-card rounded-2xl p-4 border border-white/10 bg-gradient-to-br from-purple-500/20 to-blue-500/20 cursor-pointer hover:scale-105 transition-transform"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-600 dark:text-slate-400">Meetings</p>
                    <p className="text-lg font-semibold text-purple-500">
                      Browse →
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-purple-500 text-2xl">videocam</span>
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
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {/* Sorted by priority/popularity - highest first */}
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-pink-500 to-rose-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #technology
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #gaming
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #lifestyle
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #fitness
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #travel
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #food
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-yellow-500 to-orange-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #photography
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #music
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-teal-500 to-green-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #art
                </div>
                <div className="flex-shrink-0 px-4 py-2 bg-gradient-to-r from-slate-500 to-gray-500 text-white rounded-full text-sm font-medium cursor-pointer hover:shadow-lg hover:scale-105 transition-all">
                  #business
                </div>
              </div>
            </div>

            {/* Trending Posts/Videos - Scrollable Container */}
            <div className="max-h-[600px] overflow-y-auto pr-2 space-y-4 scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:hover:scrollbar-thumb-slate-600">
              {loading ? (
                <div className="space-y-4">
                  <PostCardSkeleton />
                  <PostCardSkeleton />
                  <PostCardSkeleton />
                </div>
              ) : trendingPosts.length > 0 ? (
                trendingPosts.map(item => {
                  // Check if it's a vlog or post
                  const isVlog = item.creator !== undefined
                  const isPost = item.author !== undefined
                  
                  if (isPost) {
                    // Use PostCard for posts with full interactions
                    return <PostCard key={item._id} post={item} onPostUpdate={() => {}} />
                  } else if (isVlog) {
                    // Keep simple card for vlogs
                    return (
                      <div key={item._id} className="trending-card bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-slate-200/50 dark:border-white/10 cursor-pointer hover:translate-y-[-2px] transition-transform">
                        <div className="mb-3">
                          <UserProfile
                            user={item.creator}
                            size="sm"
                            showName={true}
                            showHandle={false}
                            showAvatar={true}
                            clickable={true}
                            nameClassName="text-slate-900 dark:text-white"
                          />
                          <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">{formatTimeAgo(item.createdAt)}</p>
                        </div>
                        <p className="text-slate-900 dark:text-white text-sm mb-2">{item.title}</p>
                        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
                          <span>👁️ {item.views || 0}</span>
                          <span>❤️ {item.likes || 0}</span>
                          <span>📹 Vlog</span>
                        </div>
                      </div>
                    )
                  }
                  return null
                })
              ) : (
                <div className="text-center py-8">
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

          {/* Meetings & Webinars CTA */}
          <section className="card-animate">
            <div className="bg-gradient-to-r from-purple-500 to-blue-500 rounded-2xl p-8 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
                    <span className="material-symbols-outlined text-3xl">videocam</span>
                    Meetings & Webinars
                  </h2>
                  <p className="text-white/90 mb-4">
                    Host professional meetings, webinars, and virtual events with HD video
                  </p>
                  <button 
                    onClick={() => navigate('/meetings/discover')}
                    className="px-6 py-3 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white rounded-xl font-semibold transition-colors flex items-center gap-2"
                  >
                    <span className="material-symbols-outlined">explore</span>
                    Browse Meetings
                  </button>
                </div>
                <div className="hidden lg:block">
                  <div className="w-32 h-32 rounded-full bg-white/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-6xl">groups</span>
                  </div>
                </div>
              </div>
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
              <div onClick={() => navigate('/location')} className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all cursor-pointer">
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
              <div onClick={() => navigate('/location')} className="feature-card group block hover:translate-y-[-4px] hover:scale-[1.02] transition-all cursor-pointer">
                <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-slate-200/50 dark:border-white/10 hover:border-yellow-500/50 dark:hover:border-yellow-500/50 hover:shadow-2xl hover:shadow-yellow-500/10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center mx-auto mb-3">
                    <span className="material-symbols-outlined text-yellow-500 text-2xl">map</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Location</h3>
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

      {/* Create Post Modal - New Comprehensive Version */}
      <CreatePostModal
        isOpen={createPostModalOpen}
        onClose={() => setCreatePostModalOpen(false)}
        onPostCreated={handleCreatePost}
      />
      
      {/* Online Users Modal */}
      <OnlineUsersModal
        isOpen={onlineUsersModalOpen}
        onClose={() => setOnlineUsersModalOpen(false)}
      />

      {/* Story Viewer Modal */}
      {storyViewerOpen && stories.length > 0 && (
        <StoryViewer
          storyGroups={stories}
          initialGroupIndex={selectedStoryIndex}
          onClose={() => {
            setStoryViewerOpen(false)
            // Reload stories to update view counts
            handleCreateStory()
          }}
        />
      )}

      {/* Story Creator Modal */}
      {storyCreatorOpen && (
        <Suspense fallback={null}>
          <EnhancedStoryCreator
            onClose={() => setStoryCreatorOpen(false)}
            onCreate={handleCreateStory}
          />
        </Suspense>
      )}
    </MainLayout>
  )
}
