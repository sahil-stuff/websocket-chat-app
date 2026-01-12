import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axios from 'axios'
import PostCard from '../components/posts/PostCard'
import PostCreator from '../components/posts/PostCreator'
import StoryHighlights from '../components/stories/StoryHighlights'
import ConnectionsTab from '../components/profile/ConnectionsTab'
import MutualFriendsTab from '../components/profile/MutualFriendsTab'
import ActivityTab from '../components/profile/ActivityTab'
import FriendSuggestions from '../components/profile/FriendSuggestions'
import storyService from '../services/storyService'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function SocialProfile() {
  const { userId } = useParams()
  const { user: currentUser, token } = useSelector((state) => state.auth)
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [friends, setFriends] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('posts') // posts, connections, mutualFriends, activity

  const isOwn = !userId || userId === currentUser.handle

  useEffect(() => {
    loadProfile()
  }, [userId, token])

  const loadProfile = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const targetHandle = userId || currentUser.handle

      const [profileRes, postsRes, friendsRes] = await Promise.allSettled([
        axios.get(`${API_URL}/api/profile/${targetHandle}`, { headers }),
        axios.get(`${API_URL}/api/posts/${targetHandle}`, { headers }),
        axios.get(`${API_URL}/api/friends`, { headers })
      ])

      if (profileRes.status === 'fulfilled' && profileRes.value.data.success) {
        setProfile(profileRes.value.data.user)
      }
      
      if (postsRes.status === 'fulfilled' && postsRes.value.data.success) {
        setPosts(postsRes.value.data.posts || [])
      }
      
      if (friendsRes.status === 'fulfilled' && friendsRes.value.data.success) {
        const friendsData = friendsRes.value.data.friends || []
        if (userId && userId !== currentUser.handle) {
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

  const handlePostCreated = (newPost) => {
    setPosts([newPost, ...posts])
  }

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

  const handleLikePost = async (postId) => {
    try {
      await storyService.likePost(postId)
      loadProfile()
    } catch (error) {
      console.error('Failed to like post:', error)
    }
  }

  const handleEditPost = async (postId, newContent) => {
    try {
      console.log('Edit post:', postId, newContent)
      setPosts(posts.map(p => 
        p._id === postId ? { ...p, content: newContent } : p
      ))
    } catch (error) {
      console.error('Failed to edit post:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background-light dark:bg-background-dark">
        <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
      </div>
    )
  }

  const profileData = isOwn ? currentUser : profile
  
  // Censor email for display
  const censorEmail = (email) => {
    if (!email) return 'Not provided'
    const [username, domain] = email.split('@')
    const visibleStart = username.substring(0, 1)
    const visibleEnd = username.substring(username.length - 1)
    return `${visibleStart}${'*'.repeat(Math.max(username.length - 2, 8))}${visibleEnd}@${domain}`
  }

  // Format date
  const formatDate = (date) => {
    if (!date) return 'Not provided'
    return new Date(date).toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    })
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="max-w-7xl mx-auto">
        {/* Cover Photo with Gradient */}
        <div className="h-72 bg-gradient-to-br from-purple-600 via-blue-600 to-pink-500 relative">
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          
          {/* Profile Avatar - Overlapping cover */}
          <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2">
            <div className="w-40 h-40 rounded-full ring-6 ring-white dark:ring-slate-900 bg-cover bg-center shadow-xl"
              style={{
                backgroundImage: profileData?.photo
                  ? `url(${API_URL}/${profileData.photo})`
                  : `url(https://ui-avatars.com/api/?name=${encodeURIComponent(profileData?.name || 'User')}&size=160&background=0d59f2&color=fff)`
              }}
            />
          </div>
        </div>

        {/* Profile Info Section */}
        <div className="bg-white dark:bg-slate-800 px-6 pt-24 pb-6">
          {/* Name and Handle */}
          <div className="text-center mb-6">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
              {profileData?.name || 'User'}
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-400 mb-3">
              @{profileData?.handle || 'user'}
            </p>
            <p className="text-slate-700 dark:text-slate-300 max-w-2xl mx-auto">
              {profileData?.bio || 'No bio yet.'}
            </p>
          </div>

          {/* Additional Info */}
          <div className="max-w-2xl mx-auto mb-6 text-center space-y-2 text-sm">
            <div className="flex items-center justify-center gap-2 text-slate-600 dark:text-slate-400">
              <span className="material-symbols-outlined text-lg">email</span>
              <span>{censorEmail(profileData?.email)}</span>
            </div>
            <div className="flex items-center justify-center gap-2 text-slate-600 dark:text-slate-400">
              <span className="material-symbols-outlined text-lg">phone</span>
              <span>{profileData?.phone || 'Not provided'}</span>
            </div>
            <div className="flex items-center justify-center gap-2 text-slate-600 dark:text-slate-400">
              <span className="material-symbols-outlined text-lg">cake</span>
              <span>{formatDate(profileData?.dateOfBirth)}</span>
            </div>
            <div className="flex items-center justify-center gap-2 text-slate-600 dark:text-slate-400">
              <span className="material-symbols-outlined text-lg">event</span>
              <span>Joined {formatDate(profileData?.createdAt)}</span>
            </div>
          </div>

          {/* Stats */}
          <div className="flex justify-center gap-8 mb-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900 dark:text-white">{posts.length}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Posts</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900 dark:text-white">{friends.length}</div>
              <div className="text-sm text-slate-600 dark:text-slate-400">Friends</div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-center gap-3 mb-6">
            {isOwn ? (
              <>
                <button className="px-6 py-2.5 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors shadow-md flex items-center gap-2">
                  <span className="material-symbols-outlined text-lg">edit</span>
                  Edit Profile
                </button>
                <button className="px-6 py-2.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-white rounded-lg font-semibold transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-lg">settings</span>
                  Settings
                </button>
              </>
            ) : (
              <>
                <button className="px-6 py-2.5 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-lg font-semibold transition-colors shadow-md flex items-center gap-2">
                  <span className="material-symbols-outlined text-lg">person_add</span>
                  Add Friend
                </button>
                <button className="px-6 py-2.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-white rounded-lg font-semibold transition-colors flex items-center gap-2">
                  <span className="material-symbols-outlined text-lg">send</span>
                  Message
                </button>
              </>
            )}
            <button className="px-6 py-2.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-900 dark:text-white rounded-lg font-semibold transition-colors flex items-center gap-2">
              <span className="material-symbols-outlined text-lg">group</span>
              View Friends
            </button>
          </div>

          {/* Story Highlights */}
          <div className="border-t border-slate-200 dark:border-slate-700 pt-6">
            <div className="flex items-center justify-between mb-4 px-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined">auto_stories</span>
                Stories
              </h2>
              {isOwn && (
                <button className="text-[#0d59f2] hover:text-[#0d59f2]/80 font-semibold text-sm flex items-center gap-1">
                  <span className="material-symbols-outlined text-lg">add_circle</span>
                  Add Story
                </button>
              )}
            </div>
            <StoryHighlights 
              userId={profileData?._id || currentUser._id} 
              isOwnProfile={isOwn}
            />
          </div>
        </div>

        {/* Tabs Navigation */}
        <div className="bg-white dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 sticky top-0 z-10 shadow-sm">
          <div className="flex gap-1 px-6">
            {[
              { id: 'posts', label: 'Posts', icon: 'article' },
              { id: 'connections', label: 'Connections', icon: 'group' },
              { id: 'mutualFriends', label: 'Mutual Friends', icon: 'people' },
              { id: 'activity', label: 'Activity', icon: 'history' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-6 py-4 font-semibold transition-colors relative ${
                  activeTab === tab.id
                    ? 'text-[#0d59f2]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-lg">{tab.icon}</span>
                  <span>{tab.label}</span>
                </div>
                {activeTab === tab.id && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#0d59f2] rounded-t" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Area with Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Posts Tab */}
            {activeTab === 'posts' && (
              <>
                {/* Post Creator (only for own profile) */}
                {isOwn && (
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm">
                    <PostCreator onPostCreated={handlePostCreated} />
                  </div>
                )}

                {/* Posts Feed */}
                {posts.length === 0 ? (
                  <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-12 text-center">
                    <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
                      <span className="material-symbols-outlined text-slate-400 text-5xl">post_add</span>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No posts yet</h3>
                    <p className="text-slate-600 dark:text-slate-400">
                      {isOwn ? "Share your first post above!" : "This user hasn't posted anything yet."}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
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
                )}
              </>
            )}

            {/* Connections Tab */}
            {activeTab === 'connections' && (
              <ConnectionsTab friends={friends} currentUser={currentUser} />
            )}

            {/* Mutual Friends Tab */}
            {activeTab === 'mutualFriends' && (
              <MutualFriendsTab 
                profileUserId={profileData?._id || currentUser._id}
                currentUserId={currentUser._id}
              />
            )}

            {/* Activity Tab */}
            {activeTab === 'activity' && (
              <ActivityTab 
                userId={profileData?._id || currentUser._id}
                isOwnProfile={isOwn}
              />
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1">
            <FriendSuggestions currentUserId={currentUser._id} />
          </div>
        </div>
      </div>
    </div>
  )
}
