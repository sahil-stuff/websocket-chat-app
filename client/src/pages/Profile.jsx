import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useSelector } from 'react-redux'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function Profile() {
  const { userId } = useParams()
  const { user: currentUser, token } = useSelector((state) => state.auth)
  const [profile, setProfile] = useState(null)
  const [posts, setPosts] = useState([])
  const [friends, setFriends] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('posts') // posts, friends, photos

  const isOwn = !userId || userId === currentUser.handle

  useEffect(() => {
    loadProfile()
  }, [userId, token])

  const loadProfile = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` }
      const targetHandle = userId || currentUser.handle
      
      console.log('=== Profile Loading Debug ===')
      console.log('Current user:', currentUser)
      console.log('Target handle:', targetHandle)
      console.log('User ID from params:', userId)

      // Backend uses handle-based routes, not ID-based
      const [profileRes, postsRes, friendsRes] = await Promise.allSettled([
        axios.get(`${API_URL}/api/profile/${targetHandle}`, { headers }),
        axios.get(`${API_URL}/api/posts/${targetHandle}`, { headers }),
        axios.get(`${API_URL}/api/friends`, { headers })
      ])

      console.log('Profile response:', profileRes)
      console.log('Posts response:', postsRes)
      console.log('Friends response:', friendsRes)

      if (profileRes.status === 'fulfilled' && profileRes.value.data.success) {
        const user = profileRes.value.data.user
        console.log('Profile user:', user)
        setProfile(user)
      }
      
      if (postsRes.status === 'fulfilled' && postsRes.value.data.success) {
        const postsData = postsRes.value.data.posts || []
        console.log('Posts data:', postsData)
        console.log('Number of posts:', postsData.length)
        setPosts(postsData)
      }
      
      if (friendsRes.status === 'fulfilled' && friendsRes.value.data.success) {
        const friendsData = friendsRes.value.data.friends || []
        console.log('Friends data:', friendsData)
        console.log('Number of friends:', friendsData.length)
        // Filter friends to show only the target user's friends
        // Note: /api/friends returns current user's friends, need different logic for other users
        if (userId && userId !== currentUser.handle) {
          // For other users, we need a different approach or accept showing empty for now
          setFriends([])
        } else {
          setFriends(friendsData)
        }
      }
      
      console.log('=== Profile Loading Complete ===')
    } catch (error) {
      console.error('Failed to load profile:', error)
      console.error('Error details:', error.response?.data)
    } finally {
      setLoading(false)
    }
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
                  backgroundImage: profileData?.photo
                    ? `url(${API_URL}/${profileData.photo})`
                    : `url(https://ui-avatars.com/api/?name=${encodeURIComponent(profileData?.name || 'User')}&size=128)`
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
                  <button className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors">
                    Edit Profile
                  </button>
                ) : (
                  <>
                    <button className="px-6 py-2 bg-[#0d59f2] hover:bg-[#0d59f2]/90 text-white rounded-full font-semibold transition-colors">
                      Add Friend
                    </button>
                    <button className="px-6 py-2 bg-white/10 hover:bg-white/20 text-slate-900 dark:text-white rounded-full font-semibold transition-colors">
                      Message
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mt-6 border-b border-white/10">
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

          {/* Content */}
          <div className="mt-6 pb-12">
            {activeTab === 'posts' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {posts.length === 0 ? (
                  <div className="col-span-full text-center py-20">
                    <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-500/20 flex items-center justify-center">
                      <span className="material-symbols-outlined text-slate-400 text-5xl">post_add</span>
                    </div>
                    <p className="text-slate-400">No posts yet</p>
                  </div>
                ) : (
                  posts.map((post) => (
                    <div key={post._id} className="aspect-square rounded-2xl bg-white/70 dark:bg-white/5 backdrop-blur-lg border border-white/10 p-4">
                      <p className="text-slate-900 dark:text-white">{post.content}</p>
                    </div>
                  ))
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
                          backgroundImage: friend.photo
                            ? `url(${API_URL}/${friend.photo})`
                            : `url(https://ui-avatars.com/api/?name=${encodeURIComponent(friend.name || 'User')})`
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
  )
}
