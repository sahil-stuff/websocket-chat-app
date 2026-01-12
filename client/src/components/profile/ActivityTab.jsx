import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export default function ActivityTab({ userId, isOwnProfile }) {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all, friends, posts, communities
  const { token } = useSelector((state) => state.auth)

  useEffect(() => {
    loadActivities()
  }, [userId])

  const loadActivities = async () => {
    try {
      // For now, using mock data
      // In production, this would call: /api/profile/:handle/activity
      
      setActivities([
        {
          _id: '1',
          type: 'friend_added',
          user: { name: 'Jane Smith', handle: 'janesmith', photo: null },
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
          description: 'Added a new friend'
        },
        {
          _id: '2',
          type: 'post_liked',
          user: { name: 'John Doe', handle: 'johndoe', photo: null },
          post: { content: 'Amazing sunset today!' },
          timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000), // 5 hours ago
          description: 'Liked a post by'
        },
        {
          _id: '3',
          type: 'post_commented',
          user: { name: 'Sarah Lee', handle: 'sarahlee', photo: null },
          post: { content: 'Check out my new recipe' },
          comment: 'Looks delicious!',
          timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000), // 8 hours ago
          description: 'Commented on a post by'
        },
        {
          _id: '4',
          type: 'community_joined',
          community: { name: 'Gaming Community', icon: 'sports_esports' },
          timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
          description: 'Joined'
        },
        {
          _id: '5',
          type: 'post_created',
          post: { content: 'Just finished an amazing book!', media: null },
          timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          description: 'Created a new post'
        },
        {
          _id: '6',
          type: 'friend_request_sent',
          user: { name: 'Mike Wilson', handle: 'mikew', photo: null },
          timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
          description: 'Sent friend request to'
        }
      ])
    } catch (error) {
      console.error('Failed to load activities:', error)
    } finally {
      setLoading(false)
    }
  }

  const getActivityIcon = (type) => {
    const icons = {
      friend_added: { icon: 'person_add', color: 'text-blue-500' },
      friend_request_sent: { icon: 'send', color: 'text-purple-500' },
      post_liked: { icon: 'favorite', color: 'text-red-500' },
      post_commented: { icon: 'chat_bubble', color: 'text-green-500' },
      post_created: { icon: 'article', color: 'text-orange-500' },
      community_joined: { icon: 'groups', color: 'text-indigo-500' },
      profile_updated: { icon: 'edit', color: 'text-yellow-500' }
    }
    return icons[type] || { icon: 'circle', color: 'text-slate-500' }
  }

  const getTimeAgo = (timestamp) => {
    const diff = Date.now() - new Date(timestamp).getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)
    const weeks = Math.floor(diff / 604800000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`
    if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`
    if (weeks < 4) return `${weeks} week${weeks > 1 ? 's' : ''} ago`
    return new Date(timestamp).toLocaleDateString()
  }

  const filteredActivities = activities.filter(activity => {
    if (filter === 'all') return true
    if (filter === 'friends') return ['friend_added', 'friend_request_sent'].includes(activity.type)
    if (filter === 'posts') return ['post_liked', 'post_commented', 'post_created'].includes(activity.type)
    if (filter === 'communities') return activity.type === 'community_joined'
    return true
  })

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm p-12">
        <div className="flex items-center justify-center">
          <span className="material-symbols-outlined text-[#0d59f2] text-4xl animate-spin">refresh</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm">
      {/* Header with Filters */}
      <div className="p-6 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <span className="material-symbols-outlined">history</span>
          Recent Activity
        </h2>
        
        {/* Filter Buttons */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Activity', icon: 'apps' },
            { id: 'friends', label: 'Friends', icon: 'people' },
            { id: 'posts', label: 'Posts', icon: 'article' },
            { id: 'communities', label: 'Communities', icon: 'groups' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 ${
                filter === tab.id
                  ? 'bg-[#0d59f2] text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-600'
              }`}
            >
              <span className="material-symbols-outlined text-sm">{tab.icon}</span>
              <span className="text-sm">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Activity Feed */}
      {filteredActivities.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center">
            <span className="material-symbols-outlined text-slate-400 text-5xl">inbox</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            No activity yet
          </h3>
          <p className="text-slate-600 dark:text-slate-400">
            {isOwnProfile 
              ? 'Your activity will appear here' 
              : "This user hasn't had any recent activity"}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-700">
          {filteredActivities.map((activity) => {
            const { icon, color } = getActivityIcon(activity.type)
            
            return (
              <div
                key={activity._id}
                className="p-6 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
              >
                <div className="flex gap-4">
                  {/* Activity Icon */}
                  <div className={`w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center flex-shrink-0 ${color}`}>
                    <span className="material-symbols-outlined text-2xl">{icon}</span>
                  </div>

                  {/* Activity Content */}
                  <div className="flex-1 min-w-0">
                    {/* Activity Description */}
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <p className="text-slate-900 dark:text-white">
                        <span className="font-semibold">{activity.description}</span>
                        {activity.user && (
                          <>
                            {' '}
                            <span className="text-[#0d59f2] hover:underline cursor-pointer">
                              {activity.user.name}
                            </span>
                          </>
                        )}
                        {activity.community && (
                          <>
                            {' '}
                            <span className="text-[#0d59f2] hover:underline cursor-pointer">
                              {activity.community.name}
                            </span>
                          </>
                        )}
                      </p>
                      <span className="text-xs text-slate-500 dark:text-slate-500 whitespace-nowrap">
                        {getTimeAgo(activity.timestamp)}
                      </span>
                    </div>

                    {/* Additional Content */}
                    {activity.post && (
                      <div className="mt-2 p-3 bg-slate-100 dark:bg-slate-700 rounded-lg">
                        <p className="text-sm text-slate-700 dark:text-slate-300 line-clamp-2">
                          {activity.post.content}
                        </p>
                      </div>
                    )}

                    {activity.comment && (
                      <div className="mt-2 p-3 bg-slate-100 dark:bg-slate-700 rounded-lg border-l-4 border-[#0d59f2]">
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          "{activity.comment}"
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Load More */}
      {filteredActivities.length > 0 && (
        <div className="p-6 border-t border-slate-200 dark:border-slate-700 text-center">
          <button className="px-6 py-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-900 dark:text-white rounded-lg font-medium transition-colors">
            Load More Activity
          </button>
        </div>
      )}
    </div>
  )
}
