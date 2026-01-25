import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import api from '../services/api'
import PostCard from '../components/posts/PostCard'
import PostCreator from '../components/posts/PostCreator'
import StoryRing from '../components/stories/StoryRing'
import StoryViewer from '../components/stories/StoryViewer'
import EnhancedStoryCreator from '../components/stories/EnhancedStoryCreator'
import { storyService } from '../services'
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export default function Profile() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { user: currentUser, token } = useSelector((state) => state.auth)
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [friends, setFriends] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('posts') // posts, friends, photos
  const [viewMode, setViewMode] = useState('list') // list or grid
  
  // Stories state
  const [stories, setStories] = useState([])
  const [storyViewerOpen, setStoryViewerOpen] = useState(false)
  const [storyCreatorOpen, setStoryCreatorOpen] = useState(false)
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0)
  
  // Friend request state
  const [friendRequestLoading, setFriendRequestLoading] = useState(false)
  const [friendRequestSent, setFriendRequestSent] = useState(false)
  const [isFriend, setIsFriend] = useState(false)

  const isOwn = !userId || userId === currentUser.handle

  useEffect(() => {
    loadProfile()
    loadStories()
  }, [userId, token])

  const loadStories = async () => {
    try {
      const response = await storyService.getStories()
      if (response.data.success) {
        // Filter stories for this profile user
        const targetHandle = userId || currentUser.handle
        const userStories = response.data.stories.filter(
          story => story.user.handle === targetHandle
        )
        
        if (userStories.length > 0) {
          setStories([{
            user: userStories[0].user,
            stories: userStories,
            hasUnviewed: false,
            isOwn: isOwn
          }])
        } else {
          setStories([])
        }
      }
    } catch (error) {
      console.error('Failed to load stories:', error)
    }
  }

  const loadProfile = async () => {
    try {
      const targetHandle = userId || currentUser.handle

      // Use api instance which has interceptors configured
      const [profileRes, postsRes, friendsRes] = await Promise.allSettled([
        api.get(`/users/${targetHandle}`),
        api.get(`/posts/${targetHandle}`),
        api.get('/friends')
      ])

      console.log('[Profile] API responses:', { profileRes, postsRes, friendsRes });

      if (profileRes.status === 'fulfilled' && profileRes.value.success) {
        const user = profileRes.value.data.user
        console.log('[Profile] User data:', user);
        setProfile(user)
      }
      
      if (postsRes.status === 'fulfilled' && postsRes.value.success) {
        const postsData = postsRes.value.data.posts || postsRes.value.posts || []
        console.log('[Profile] Posts data:', postsData);
        setPosts(postsData)
      }
      
      if (friendsRes.status === 'fulfilled' && friendsRes.value.success) {
        const friendsData = friendsRes.value.data || friendsRes.value.friends || []
        // Filter friends to show only the target user's friends
        // Note: /api/friends returns current user's friends, need different logic for other users
        if (userId && userId !== currentUser.handle) {
          // For other users, we need a different approach or accept showing empty for now
          setFriends([])
        } else {
          setFriends(friendsData)
        }
      }
    } catch (error) {
      console.error('Failed to load profile:', error)
      console.error('Error details:', error.response?.data)
    } finally {
      setLoading(false)
    }
  }

  // Handle post creation
  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts])
  }

  // Handle post delete
  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return
    
    try {
      await storyService.deletePost(postId)
      setPosts(posts.filter(p => p._id !== postId))
    } catch (error) {
      console.error('Failed to delete post:', error)
      alert('Failed to delete post. Please try again.')
    }
  }

  // Handle post like
  const handleLikePost = async (postId) => {
    try {
      await storyService.likePost(postId)
      // Refresh posts to get updated like count
      loadProfile()
    } catch (error) {
      console.error('Failed to like post:', error)
    }
  }

  // Handle post edit
  const handleEditPost = async (postId, newContent) => {
    try {
      // TODO: Add edit endpoint to storyService
      // For now, just update locally
      setPosts(posts.map(p => 
        p._id === postId ? { ...p, content: newContent } : p
      ))
    } catch (error) {
      console.error('Failed to edit post:', error)
    }
  }

  // Handle send friend request
  const handleAddFriend = async () => {
    if (friendRequestLoading) return
    
    // Check if profile is loaded
    if (!profile || !profile.handle) {
      alert('⚠️ Profile not loaded yet. Please wait...')
      return
    }
    
    setFriendRequestLoading(true)
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const response = await axios.post(
        `${API_URL}/api/friends/request`,
        { to: profile.handle }, // Backend expects 'to' field
        { headers }
      )
      
      if (response.data.success) {
        setFriendRequestSent(true)
        // Show success message with nice styling
        const successDiv = document.createElement('div')
        successDiv.innerHTML = `
          <div style="position: fixed; top: 20px; right: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 16px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); z-index: 10000; animation: slideIn 0.3s ease-out;">
            <div style="display: flex; align-items: center; gap: 12px;">
              <span style="font-size: 24px;">✓</span>
              <div>
                <div style="font-weight: 600; font-size: 16px;">Friend Request Sent!</div>
                <div style="font-size: 14px; opacity: 0.9;">Waiting for ${profile.name || profile.handle} to accept</div>
              </div>
            </div>
          </div>
        `
        document.body.appendChild(successDiv)
        setTimeout(() => successDiv.remove(), 3000)
      }
    } catch (error) {
      console.error('Failed to send friend request:', error)
      const errorMessage = error.response?.data?.message || 'Failed to send friend request'
      
      // Show error message with nice styling
      const errorDiv = document.createElement('div')
      let icon = '⚠️'
      let title = 'Cannot Send Friend Request'
      
      // Customize message based on error
      if (errorMessage.includes('already sent')) {
        icon = 'ℹ️'
        title = 'Request Already Sent'
      } else if (errorMessage.includes('Already friends')) {
        icon = '👥'
        title = 'Already Friends'
      } else if (errorMessage.includes('blocked')) {
        icon = '🚫'
        title = 'User Blocked'
      }
      
      errorDiv.innerHTML = `
        <div style="position: fixed; top: 20px; right: 20px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 16px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); z-index: 10000; animation: slideIn 0.3s ease-out;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <span style="font-size: 24px;">${icon}</span>
            <div>
              <div style="font-weight: 600; font-size: 16px;">${title}</div>
              <div style="font-size: 14px; opacity: 0.9;">${errorMessage}</div>
            </div>
          </div>
        </div>
      `
      document.body.appendChild(errorDiv)
      setTimeout(() => errorDiv.remove(), 4000)
    } finally {
      setFriendRequestLoading(false)
    }
  }

  // Handle message user
  const handleMessage = async () => {
    // Check if profile is loaded
    if (!profile || !profile.handle) {
      const errorDiv = document.createElement('div')
      errorDiv.innerHTML = `
        <div style="position: fixed; top: 20px; right: 20px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 16px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); z-index: 10000;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <span style="font-size: 24px;">⚠️</span>
            <div>
              <div style="font-weight: 600; font-size: 16px;">Cannot Send Message</div>
              <div style="font-size: 14px; opacity: 0.9;">Profile not loaded yet. Please wait...</div>
            </div>
          </div>
        </div>
      `
      document.body.appendChild(errorDiv)
      setTimeout(() => errorDiv.remove(), 3000)
      return
    }
    
    try {
      const headers = { Authorization: `Bearer ${token}` }
      
      // Check if chat exists
      const chatsResponse = await axios.get(`${API_URL}/api/chats`, { headers })
      
      if (chatsResponse.data.success) {
        const existingChat = chatsResponse.data.chats.find(chat => 
          chat.participants.some(p => p.handle === profile.handle)
        )
        
        if (existingChat) {
          // Navigate to existing chat
          navigate(`/chats/${existingChat._id}`)
        } else {
          // Create new chat
          const createResponse = await axios.post(
            `${API_URL}/api/chats`,
            { participantHandle: profile.handle },
            { headers }
          )
          
          if (createResponse.data.success) {
            navigate(`/chats/${createResponse.data.chat._id}`)
          }
        }
      }
    } catch (error) {
      console.error('Failed to open chat:', error)
      const errorMessage = error.response?.data?.message || 'Failed to open chat'
      
      // Show error with nice styling
      const errorDiv = document.createElement('div')
      let icon = '⚠️'
      let title = 'Cannot Send Message'
      
      if (errorMessage.includes('blocked')) {
        icon = '🚫'
        title = 'User Blocked'
      }
      
      errorDiv.innerHTML = `
        <div style="position: fixed; top: 20px; right: 20px; background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 16px 24px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); z-index: 10000;">
          <div style="display: flex; align-items: center; gap: 12px;">
            <span style="font-size: 24px;">${icon}</span>
            <div>
              <div style="font-weight: 600; font-size: 16px;">${title}</div>
              <div style="font-size: 14px; opacity: 0.9;">${errorMessage}</div>
            </div>
          </div>
        </div>
      `
      document.body.appendChild(errorDiv)
      setTimeout(() => errorDiv.remove(), 4000)
    }
  }

  const handleStoryClick = (index) => {
    setSelectedStoryIndex(index)
    setStoryViewerOpen(true)
  }

  const handleCreateStory = () => {
    setStoryCreatorOpen(false)
    loadStories()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
      </div>
    )
  }

  const profileData = isOwn ? currentUser : profile

  return (
    <div className="min-h-screen bg-background-light dark:bg-background-dark">
      {/* Cover Photo */}
      <div className="h-64 bg-gradient-to-r from-[#667eea] to-[#764ba2] relative">
        <div className="absolute inset-0 bg-black/20" />
      </div>

      {/* Profile Header */}
      <div className="max-w-7xl mx-auto px-8 -mt-24 relative z-10">
        <div className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10">
          <div className="flex flex-col md:flex-row items-center md:items-end gap-6">
            {/* Avatar */}
            <div className="w-32 h-32 rounded-full bg-cover bg-center ring-4 ring-white dark:ring-background-dark"
                style={{
                  backgroundImage: `url(${getAvatarUrl(profileData) || getFallbackAvatarUrl(profileData)})`
                }}
            />

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
                <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-1">
                  {profileData?.name || 'User'}
                </h1>
                <p className="text-slate-600 dark:text-slate-400 mb-3">@{profileData?.handle || 'user'}</p>
                <div className="flex flex-wrap justify-center md:justify-start gap-6 text-sm">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{posts.length}</span>
                    <span className="text-slate-600 dark:text-slate-400 ml-1">Posts</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{friends.length}</span>
                    <span className="text-slate-600 dark:text-slate-400 ml-1">Friends</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">0</span>
                    <span className="text-slate-600 dark:text-slate-400 ml-1">Followers</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                {isOwn ? (
                  <button 
                    onClick={() => navigate('/profile/edit')}
                    className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <>
                    <button 
                      onClick={handleAddFriend}
                      disabled={friendRequestLoading || friendRequestSent || isFriend}
                      className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {friendRequestLoading ? (
                        <>
                          <span className="material-symbols-outlined animate-spin text-sm">refresh</span>
                          Sending...
                        </>
                      ) : friendRequestSent ? (
                        <>
                          <span className="material-symbols-outlined text-sm">check</span>
                          Request Sent
                        </>
                      ) : isFriend ? (
                        <>
                          <span className="material-symbols-outlined text-sm">check_circle</span>
                          Friends
                        </>
                      ) : (
                        <>
                          <span className="material-symbols-outlined text-sm">person_add</span>
                          Add Friend
                        </>
                      )}
                    </button>
                    <button 
                      onClick={handleMessage}
                      className="px-6 py-2 bg-white/10 hover:bg-white/20 text-slate-900 dark:text-white rounded-full font-semibold transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-sm">chat</span>
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>

          {/* Stories Section */}
          {(isOwn || stories.length > 0) && (
            <div className="mt-6 pb-4 border-b border-white/10">
              <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide">
                {/* Create Story (only for own profile) */}
                {isOwn && (
                  <div
                    onClick={() => setStoryCreatorOpen(true)}
                    className="flex flex-col items-center gap-2 cursor-pointer flex-shrink-0 group"
                  >
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 p-[2px]">
                      <div className="w-full h-full bg-white dark:bg-slate-800 rounded-full p-[2px] flex items-center justify-center">
                        <div className="w-full h-full rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center relative overflow-hidden">
                          {profileData?.avatar ? (
                            <img
                              src={getAvatarUrl(profileData)}
                              alt={profileData.name}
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
                      Add Story
                    </span>
                  </div>
                )}

                {/* Existing Stories */}
                {stories.map((storyGroup, index) => (
                  <StoryRing
                    key={storyGroup.user._id}
                    storyGroup={storyGroup}
                    onClick={() => handleStoryClick(index)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-2 mt-6 border-b border-white/10">
            <div className="flex-1 flex gap-2">
              {['posts', 'friends', 'photos'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-6 py-3 font-semibold capitalize transition-colors ${
                    activeTab === tab
                      ? 'text-[#0d59f2] border-b-2 border-[#0d59f2]'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            
            {/* View Mode Toggle (only for posts tab) */}
            {activeTab === 'posts' && posts.length > 0 && (
              <div className="flex gap-2 items-center">
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2 rounded-lg transition-colors ${
                    viewMode === 'list'
                      ? 'bg-[#0d59f2] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-white/10'
                  }`}
                  title="List view"
                >
                  <span className="material-symbols-outlined">view_agenda</span>
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2 rounded-lg transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-[#0d59f2] text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-white/10'
                  }`}
                  title="Grid view"
                >
                  <span className="material-symbols-outlined">grid_view</span>
                </button>
              </div>
            )}
          </div>

          {/* Content */}
          <div className="mt-6 pb-12">
            {activeTab === 'posts' && (
              <div className="space-y-6">
                {/* Post Creator (only for own profile) */}
                {isOwn && (
                  <PostCreator onPostCreated={handlePostCreated} />
                )}

                {/* Posts Display */}
                {posts.length === 0 ? (
                  <div className="text-center py-20">
                    <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-500/20 flex items-center justify-center">
                      <span className="material-symbols-outlined text-slate-400 text-5xl">post_add</span>
                    </div>
                    <p className="text-slate-400 mb-4">No posts yet</p>
                    {isOwn && (
                      <p className="text-slate-500 text-sm">Share your first post above!</p>
                    )}
                  </div>
                ) : viewMode === 'list' ? (
                  // List View - Instagram/Facebook style
                  <div className="max-w-2xl mx-auto space-y-6">
                    {posts.map((post) => (
                      <PostCard
                        key={post._id}
                        post={post}
                        currentUser={currentUser}
                        onDelete={handleDeletePost}
                        onLike={handleLikePost}
                        onEdit={handleEditPost}
                      />
                    ))}
                  </div>
                ) : (
                  // Grid View - Compact
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {posts.map((post) => (
                      <div
                        key={post._id}
                        className="aspect-square rounded-2xl bg-white/70 dark:bg-white/5 backdrop-blur-lg border border-white/10 p-4 hover:border-[#0d59f2]/50 transition-colors cursor-pointer"
                        onClick={() => setViewMode('list')}
                      >
                        {post.media?.path && (
                          <div
                            className="w-full h-32 mb-3 rounded-lg bg-cover bg-center"
                            style={{
                              backgroundImage: `url(${API_URL}/${post.media.path})`
                            }}
                          />
                        )}
                        <p className="text-slate-900 dark:text-white line-clamp-3">{post.content}</p>
                        <div className="mt-2 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                          <span>❤️ {post.likes?.length || 0}</span>
                          <span>💬 {post.comments?.length || 0}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'friends' && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {friends.length === 0 ? (
                  <div className="col-span-full text-center py-20">
                    <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-500/20 flex items-center justify-center">
                      <span className="material-symbols-outlined text-slate-400 text-5xl">group</span>
                    </div>
                    <p className="text-slate-400">No friends yet</p>
                  </div>
                ) : (
                  friends.map((friend) => (
                    <div key={friend._id} className="bg-white/70 dark:bg-white/5 backdrop-blur-lg rounded-2xl p-4 border border-white/10 text-center">
                      <div
                        className="w-20 h-20 mx-auto mb-3 rounded-full bg-cover bg-center"
                        style={{
                          backgroundImage: `url(${getAvatarUrl(friend) || getFallbackAvatarUrl(friend)})`
                        }}
                      />
                      <h3 className="font-semibold text-slate-900 dark:text-white">{friend.name}</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400">@{friend.handle}</p>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'photos' && (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                <div className="col-span-full text-center py-20">
                  <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-500/20 flex items-center justify-center">
                    <span className="material-symbols-outlined text-slate-400 text-5xl">photo_library</span>
                  </div>
                  <p className="text-slate-400">No photos yet</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Story Viewer Modal */}
      {storyViewerOpen && stories.length > 0 && (
        <StoryViewer
          storyGroups={stories}
          initialGroupIndex={selectedStoryIndex}
          onClose={() => {
            setStoryViewerOpen(false)
            loadStories()
          }}
        />
      )}

      {/* Story Creator Modal */}
      {storyCreatorOpen && (
        <EnhancedStoryCreator
          onClose={() => setStoryCreatorOpen(false)}
          onCreate={handleCreateStory}
        />
      )}
    </div>
  )
}
