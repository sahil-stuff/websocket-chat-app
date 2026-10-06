import { useState, useEffect, lazy, Suspense } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import toast from 'react-hot-toast'
import api, { userAPI } from '../services/api'
import PostCard from '../components/posts/PostCard'
import PostCreator from '../components/posts/PostCreator'
import StoryRing from '../components/stories/StoryRing'
import StoryViewer from '../components/stories/StoryViewer'
const EnhancedStoryCreator = lazy(() => import('../components/stories/EnhancedStoryCreator'))
import { storyService } from '../services'
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export default function Profile() {
  const { userId, handle } = useParams()
  const activeIdentifier = handle || userId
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
  const [friendshipLoading, setFriendshipLoading] = useState(true)
  const [friendshipDate, setFriendshipDate] = useState(null)
  const [hasPendingRequest, setHasPendingRequest] = useState(false)
  
  // Follow/Unfollow state
  const [relationship, setRelationship] = useState(null)
  const [followLoading, setFollowLoading] = useState(false)
  
  // Online status state
  const [isOnline, setIsOnline] = useState(false)
  const [lastSeen, setLastSeen] = useState(null)
  
  const isOwn = !activeIdentifier || activeIdentifier === currentUser?.handle
  
  // Profile data with proper counts
  const profileData = profile || currentUser

  useEffect(() => {
    loadProfile()
    loadStories()
    if (!isOwn && activeIdentifier) {
      checkFriendshipStatus()
      loadRelationshipStatus()
    }
  }, [activeIdentifier, token])
  
  // Real-time presence updates
  useEffect(() => {
    if (!profileData?._id) return
    
    const handleUserOnline = (event) => {
      if (event.detail.userId === profileData._id) {
        setIsOnline(true)
        setLastSeen(null)
      }
    }
    
    const handleUserOffline = (event) => {
      if (event.detail.userId === profileData._id) {
        setIsOnline(false)
        setLastSeen(event.detail.lastSeen)
      }
    }
    
    const handleUserFollowed = (event) => {
      if (event.detail.followedId === profileData._id) {
        // Update follower count
        setProfile(prev => ({
          ...prev,
          followersCount: event.detail.followersCount
        }))
        // Reload relationship status
        loadRelationshipStatus()
      }
    }
    
    const handleUserUnfollowed = (event) => {
      if (event.detail.followedId === profileData._id) {
        // Update follower count
        setProfile(prev => ({
          ...prev,
          followersCount: event.detail.followersCount
        }))
        // Reload relationship status
        loadRelationshipStatus()
      }
    }
    
    window.addEventListener('user:online', handleUserOnline)
    window.addEventListener('user:offline', handleUserOffline)
    window.addEventListener('user:followed', handleUserFollowed)
    window.addEventListener('user:unfollowed', handleUserUnfollowed)
    
    // Set initial online status
    setIsOnline(profileData.isOnline || false)
    setLastSeen(profileData.lastSeen)
    
    return () => {
      window.removeEventListener('user:online', handleUserOnline)
      window.removeEventListener('user:offline', handleUserOffline)
      window.removeEventListener('user:followed', handleUserFollowed)
      window.removeEventListener('user:unfollowed', handleUserUnfollowed)
    }
  }, [profileData?._id])
  
  const loadRelationshipStatus = async () => {
    if (isOwn || !profileData?._id) return
    
    try {
      const response = await userAPI.getRelationshipStatus(profileData._id)
      if (response.success) {
        setRelationship(response.data.relationship)
      }
    } catch (error) {
      console.error('Failed to load relationship status:', error)
    }
  }
  
  const handleFollow = async () => {
    if (!profileData?._id || followLoading) return
    
    setFollowLoading(true)
    try {
      await userAPI.follow(profileData._id)
      toast.success(`You are now following ${profileData.name}`)
      
      // Optimistic update
      setRelationship(prev => ({ ...prev, isFollowing: true }))
      setProfile(prev => ({
        ...prev,
        followersCount: (prev.followersCount || 0) + 1
      }))
      
      // Reload to get accurate data
      await loadRelationshipStatus()
    } catch (error) {
      console.error('Failed to follow user:', error)
      toast.error(error.response?.data?.message || 'Failed to follow user')
      // Reload to revert optimistic update
      await loadRelationshipStatus()
    } finally {
      setFollowLoading(false)
    }
  }
  
  const handleUnfollow = async () => {
    if (!profileData?._id || followLoading) return
    
    // Show confirmation
    if (!window.confirm(`Unfollow ${profileData.name}?`)) {
      return
    }
    
    setFollowLoading(true)
    try {
      await userAPI.unfollow(profileData._id)
      toast.success(`You unfollowed ${profileData.name}`)
      
      // Optimistic update
      setRelationship(prev => ({ ...prev, isFollowing: false }))
      setProfile(prev => ({
        ...prev,
        followersCount: Math.max(0, (prev.followersCount || 0) - 1)
      }))
      
      // Reload to get accurate data
      await loadRelationshipStatus()
    } catch (error) {
      console.error('Failed to unfollow user:', error)
      toast.error(error.response?.data?.message || 'Failed to unfollow user')
      // Reload to revert optimistic update
      await loadRelationshipStatus()
    } finally {
      setFollowLoading(false)
    }
  }

  const loadStories = async () => {
    try {
      const response = await storyService.getStories()
      if (response.success) {
        // Filter stories for this profile user
        const targetHandle = activeIdentifier || currentUser?.handle
        const storiesData = response.data?.stories || []
        const userStories = storiesData.filter(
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

  const checkFriendshipStatus = async () => {
    try {
      setFriendshipLoading(true)
      
      // Check if users are friends
      const friendsResponse = await api.get('/friends')
      
      // api.get() from utils/api.js returns data directly
      // Backend returns { success: true, data: [...friends] }
      if (friendsResponse && friendsResponse.success) {
        const friendsList = friendsResponse.data?.friends || friendsResponse.data || []
        
        // Check if the profile user is in the friends list
        const friendData = friendsList.find(
          friend => friend.handle === activeIdentifier || friend._id === activeIdentifier
        )
        
        if (friendData) {
          setIsFriend(true)
          setHasPendingRequest(false)
          setFriendRequestSent(false)
          // Set friendship date if available
          if (friendData.friendsSince) {
            setFriendshipDate(friendData.friendsSince)
          }
          return // Already friends, no need to check requests
        }
      }
      
      // Not friends, check for pending friend requests
      setIsFriend(false)
      setFriendshipDate(null)
      
      // IMPORTANT: Check received requests FIRST (higher priority)
      // If profile user sent request to current user → Show "Accept Request" button
      const receivedRequestsResponse = await api.get('/friends/requests?type=received')
      if (receivedRequestsResponse && receivedRequestsResponse.success) {
        const receivedRequests = receivedRequestsResponse.data?.requests || receivedRequestsResponse.data || []
        const hasReceivedRequest = receivedRequests.some(
          req => req.sender?.handle === activeIdentifier
        )
        if (hasReceivedRequest) {
          setHasPendingRequest(true)
          setFriendRequestSent(false)
          return // Show "Accept Request" button
        }
      }
      
      // Check sent requests (from current user to profile user)
      // If current user sent request to profile user → Show "Request Sent" button
      const sentRequestsResponse = await api.get('/friends/requests?type=sent')
      if (sentRequestsResponse && sentRequestsResponse.success) {
        const sentRequests = sentRequestsResponse.data?.requests || sentRequestsResponse.data || []
        const hasSentRequest = sentRequests.some(
          req => req.receiver?.handle === activeIdentifier
        )
        if (hasSentRequest) {
          setFriendRequestSent(true)
          setHasPendingRequest(false)
          return // Show "Request Sent" button
        }
      }
      
      // No relationship at all
      setHasPendingRequest(false)
      setFriendRequestSent(false)
      
    } catch (error) {
      console.error('Failed to check friendship status:', error)
      setIsFriend(false)
      setFriendshipDate(null)
      setHasPendingRequest(false)
      setFriendRequestSent(false)
    } finally {
      setFriendshipLoading(false)
    }
  }

  const loadProfile = async () => {
    try {
      const targetHandle = activeIdentifier || currentUser?.handle

      // Use api instance which has interceptors configured
      const [profileRes, postsRes, friendsRes] = await Promise.allSettled([
        api.get(`/users/${targetHandle}`),
        api.get(`/posts/${targetHandle}`),
        api.get('/friends')
      ])

      if (profileRes.status === 'fulfilled' && profileRes.value.success) {
        const user = profileRes.value.data.user
        setProfile(user)
      }
      
      if (postsRes.status === 'fulfilled' && postsRes.value.success) {
        const postsData = postsRes.value.data.posts || postsRes.value.posts || []
        setPosts(postsData)
      }
      
      if (friendsRes.status === 'fulfilled' && friendsRes.value.success) {
        const friendsData = friendsRes.value.data?.friends || friendsRes.value.data || []
        // Filter friends to show only the target user's friends
        // Note: /api/friends returns current user's friends, need different logic for other users
        if (!isOwn) {
          // For other users, we need a different approach or accept showing empty for now
          setFriends([])
        } else {
          setFriends(friendsData)
        }
      }
    } catch (error) {
      console.error('Failed to load profile:', error)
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
      toast.success('Post deleted successfully')
    } catch (error) {
      console.error('Failed to delete post:', error)
      toast.error('Failed to delete post. Please try again.')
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
      toast.warning('Profile not loaded yet. Please wait...')
      return
    }
    
    setFriendRequestLoading(true)
    try {
      // Use 'recipientHandle' parameter as backend expects
      const response = await api.post('/friends/request', { to: profile.handle })
      
      if (response.success) {
        setFriendRequestSent(true)
        toast.success('Friend request sent successfully!')
      }
    } catch (error) {
      console.error('Failed to send friend request:', error)
      const errorMessage = error.message || 'Failed to send friend request'
      toast.error(errorMessage)
    } finally {
      setFriendRequestLoading(false)
    }
  }

  // Handle unfriend
  const handleUnfriend = async () => {
    if (!window.confirm(`Are you sure you want to unfriend ${profile?.name}?`)) {
      return
    }
    
    try {
      const response = await api.delete(`/friends/${profile.handle}`)
      if (response.success) {
        setIsFriend(false)
        setFriendshipDate(null)
        toast.success('Unfriended successfully')
      }
    } catch (error) {
      console.error('Failed to unfriend:', error)
      toast.error('Failed to unfriend. Please try again.')
    }
  }

  // Handle accept friend request
  const handleAcceptRequest = async () => {
    if (!profile || !profile.handle) {
      toast.warning('Profile not loaded yet. Please wait...')
      return
    }
    
    setFriendRequestLoading(true)
    try {
      const response = await api.post('/friends/accept', { from: profile.handle })
      
      if (response.success) {
        setIsFriend(true)
        setHasPendingRequest(false)
        setFriendRequestSent(false)
        toast.success('Friend request accepted!')
        // Reload to get friendship date
        checkFriendshipStatus()
      }
    } catch (error) {
      console.error('Failed to accept friend request:', error)
      const errorMessage = error.message || 'Failed to accept friend request'
      toast.error(errorMessage)
    } finally {
      setFriendRequestLoading(false)
    }
  }

  // Handle decline friend request
  const handleDeclineRequest = async () => {
    if (!profile || !profile.handle) {
      toast.warning('Profile not loaded yet. Please wait...')
      return
    }
    
    try {
      const response = await api.post('/friends/reject', { from: profile.handle })
      
      if (response.success) {
        setHasPendingRequest(false)
        setFriendRequestSent(false)
        toast.success('Friend request declined')
      }
    } catch (error) {
      console.error('Failed to decline friend request:', error)
      toast.error('Failed to decline request. Please try again.')
    }
  }

  // Handle message user
  const handleMessage = async () => {
    // Check if profile is loaded
    if (!profile || !profile._id) {
      toast.warning('Profile not loaded yet. Please wait...')
      return
    }
    
    try {
      // Create or get existing individual chat using userId
      const response = await api.post('/chats/individual', { 
        userId: profile._id 
      })
      
      if (response.success) {
        const chatId = response.data?.chat?._id || response.chat?._id
        if (chatId) {
          navigate(`/chat/${chatId}`)
        } else {
          toast.error('Failed to create chat. Please try again.')
        }
      }
    } catch (error) {
      console.error('Failed to open chat:', error)
      const errorMessage = error.response?.data?.message || 'Failed to open chat'
      toast.error(errorMessage)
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
                <div className="flex items-center justify-center md:justify-start gap-2 mb-1">
                  <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                    {profileData?.name || 'User'}
                  </h1>
                  {/* Online Status Indicator */}
                  {!isOwn && (
                    <div className="flex items-center gap-1">
                      {isOnline ? (
                        <>
                          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                          <span className="text-xs text-green-600 dark:text-green-400 font-medium">Online</span>
                        </>
                      ) : lastSeen ? (
                        <>
                          <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            Last seen {new Date(lastSeen).toLocaleString()}
                          </span>
                        </>
                      ) : (
                        <>
                          <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                          <span className="text-xs text-gray-500 dark:text-gray-400">Offline</span>
                        </>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-slate-600 dark:text-slate-400 mb-3">@{profileData?.handle || 'user'}</p>
                <div className="flex flex-wrap justify-center md:justify-start gap-6 text-sm">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{posts.length}</span>
                    <span className="text-slate-600 dark:text-slate-400 ml-1">Posts</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {isOwn ? friends.length : (profileData?.friends?.length || 0)}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400 ml-1">Friends</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{profileData?.followersCount || 0}</span>
                    <span className="text-slate-600 dark:text-slate-400 ml-1">Followers</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">{profileData?.followingCount || 0}</span>
                    <span className="text-slate-600 dark:text-slate-400 ml-1">Following</span>
                  </div>
                </div>
                
                {/* Friends Since Display */}
                {!isOwn && isFriend && friendshipDate && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                    <span className="material-symbols-outlined text-base">group</span>
                    <span>Friends since {new Date(friendshipDate).toLocaleDateString('en-US', { 
                      month: 'long', 
                      year: 'numeric' 
                    })}</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-3">
                {isOwn ? (
                  <button 
                    onClick={() => navigate('/profile/edit')}
                    className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <>
                    {/* Follow/Unfollow Button */}
                    {relationship && (
                      relationship.isFollowing ? (
                        <button 
                          onClick={handleUnfollow}
                          disabled={followLoading}
                          className="px-6 py-2 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-900 dark:text-white rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                          {followLoading ? (
                            <>
                              <span className="material-symbols-outlined animate-spin text-sm">refresh</span>
                              Unfollowing...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-sm">person_remove</span>
                              Unfollow
                            </>
                          )}
                        </button>
                      ) : (
                        <button 
                          onClick={handleFollow}
                          disabled={followLoading}
                          className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                          {followLoading ? (
                            <>
                              <span className="material-symbols-outlined animate-spin text-sm">refresh</span>
                              Following...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-sm">person_add</span>
                              Follow
                            </>
                          )}
                        </button>
                      )
                    )}
                    
                    {/* Friend Request Buttons */}
                    {friendshipLoading ? (
                      <button 
                        disabled
                        className="px-6 py-2 bg-[#0d59f2]/50 text-white rounded-full font-semibold cursor-not-allowed flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined animate-spin text-sm">refresh</span>
                        Loading...
                      </button>
                    ) : isFriend ? (
                      <>
                        <button 
                          onClick={handleMessage}
                          className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-sm">chat</span>
                          Message
                        </button>
                        <button 
                          onClick={handleUnfriend}
                          className="px-6 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-500 rounded-full font-semibold transition-colors flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-sm">person_remove</span>
                          Unfriend
                        </button>
                      </>
                    ) : hasPendingRequest && !friendRequestSent ? (
                      // Profile user sent request to current user - Show Accept/Decline buttons
                      <div className="flex gap-2">
                        <button 
                          onClick={handleAcceptRequest}
                          disabled={friendRequestLoading}
                          className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                        >
                          {friendRequestLoading ? (
                            <>
                              <span className="material-symbols-outlined animate-spin text-sm">refresh</span>
                              Accepting...
                            </>
                          ) : (
                            <>
                              <span className="material-symbols-outlined text-sm">check</span>
                              Accept Request
                            </>
                          )}
                        </button>
                        <button 
                          onClick={handleDeclineRequest}
                          className="px-6 py-2 bg-red-500/20 hover:bg-red-500/30 text-red-500 rounded-full font-semibold transition-colors flex items-center gap-2"
                        >
                          <span className="material-symbols-outlined text-sm">close</span>
                          Decline
                        </button>
                      </div>
                    ) : friendRequestSent ? (
                      // Current user sent request to profile user - Show disabled "Request Sent"
                      <button 
                        disabled
                        className="px-6 py-2 bg-slate-500/20 text-slate-500 rounded-full font-semibold cursor-not-allowed flex items-center gap-2"
                      >
                        <span className="material-symbols-outlined text-sm">schedule</span>
                        Request Sent
                      </button>
                    ) : (
                      // No relationship - Show "Add Friend"
                      <button 
                        onClick={handleAddFriend}
                        disabled={friendRequestLoading}
                        className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                      >
                        {friendRequestLoading ? (
                          <>
                            <span className="material-symbols-outlined animate-spin text-sm">refresh</span>
                            Sending...
                          </>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-sm">person_add</span>
                            Add Friend
                          </>
                        )}
                      </button>
                    )}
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
                        {post.media && post.media.length > 0 && post.media[0].url && (
                          <div
                            className="w-full h-32 mb-3 rounded-lg bg-cover bg-center"
                            style={{
                              backgroundImage: `url(${API_URL}/${post.media[0].url})`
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
        <Suspense fallback={null}>
          <EnhancedStoryCreator
            onClose={() => setStoryCreatorOpen(false)}
            onCreate={handleCreateStory}
          />
        </Suspense>
      )}
    </div>
  )
}
