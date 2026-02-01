import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { fetchNotifications, markAsRead, markAllAsRead } from '../../store/slices/notificationSlice'
import { formatDistanceToNow } from 'date-fns'

export default function NotificationsPanel({ isOpen, onClose }) {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { notifications, unreadCount } = useSelector((state) => state.notifications)
  const [filter, setFilter] = useState('all') // all, unread

  useEffect(() => {
    if (isOpen) {
      dispatch(fetchNotifications())
    }
  }, [isOpen, dispatch])

  const handleNotificationClick = (notification) => {
    dispatch(markAsRead(notification._id))
    
    // Navigate based on notification type
    switch (notification.type) {
      case 'friend_request':
        navigate('/friends')
        break
      case 'message':
        navigate(`/chat/${notification.data?.chatId}`)
        break
      case 'comment':
      case 'like':
        navigate(`/post/${notification.data?.postId}`)
        break
      case 'story_view':
        navigate('/stories')
        break
      case 'community_invite':
        navigate(`/communities/${notification.data?.communityId}`)
        break
      case 'friend_joined_channel':
        navigate(`/channels/${notification.data?.channelId}`)
        break
      default:
        if (notification.actionUrl) {
          navigate(notification.actionUrl)
        }
        break
    }
    onClose()
  }

  const handleMarkAllRead = () => {
    dispatch(markAllAsRead())
  }

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'friend_request':
        return 'person_add'
      case 'message':
        return 'chat'
      case 'comment':
        return 'comment'
      case 'like':
        return 'favorite'
      case 'story_view':
        return 'visibility'
      case 'community_invite':
        return 'diversity_3'
      case 'mention':
        return 'alternate_email'
      case 'video_call':
        return 'videocam'
      case 'friend_joined_channel':
        return 'voice_chat'
      default:
        return 'notifications'
    }
  }

  const getNotificationColor = (type) => {
    switch (type) {
      case 'friend_request':
        return 'blue'
      case 'message':
        return 'green'
      case 'comment':
        return 'purple'
      case 'like':
        return 'red'
      case 'story_view':
        return 'orange'
      case 'community_invite':
        return 'indigo'
      case 'mention':
        return 'yellow'
      case 'video_call':
        return 'pink'
      case 'friend_joined_channel':
        return 'cyan'
      default:
        return 'slate'
    }
  }

  const filteredNotifications = filter === 'unread'
    ? notifications.filter(n => !n.read)
    : notifications

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed top-0 right-0 h-full w-full max-w-md z-50 bg-background-light dark:bg-[#101622] shadow-2xl border-l border-slate-200 dark:border-white/10 flex flex-col animate-slideInRight">
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Notifications</h2>
              {unreadCount > 0 && (
                <span className="px-2 py-1 text-xs font-bold bg-[#0d59f2] text-white rounded-full">
                  {unreadCount}
                </span>
              )}
            </div>
            <button
              onClick={onClose}
              className="text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              <span className="material-symbols-outlined text-3xl">close</span>
            </button>
          </div>

          {/* Filters */}
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                filter === 'all'
                  ? 'bg-[#0d59f2] text-white'
                  : 'bg-white/10 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/20 dark:hover:bg-white/10'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('unread')}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                filter === 'unread'
                  ? 'bg-[#0d59f2] text-white'
                  : 'bg-white/10 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/20 dark:hover:bg-white/10'
              }`}
            >
              Unread
            </button>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="ml-auto px-4 py-2 rounded-full text-sm font-semibold bg-white/10 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto">
          {filteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full py-20">
              <div className="w-24 h-24 rounded-full bg-slate-200/60 dark:bg-white/5 flex items-center justify-center mb-6">
                <span className="material-symbols-outlined text-slate-400 dark:text-slate-600 text-5xl">
                  notifications_none
                </span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No notifications</h3>
              <p className="text-slate-600 dark:text-slate-400">You're all caught up!</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-white/10">
              {filteredNotifications.map((notification) => {
                const icon = getNotificationIcon(notification.type)
                const color = getNotificationColor(notification.type)

                return (
                  <div
                    key={notification._id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`p-4 cursor-pointer transition-colors hover:bg-slate-100 dark:hover:bg-white/5 ${
                      !notification.read ? 'bg-[#0d59f2]/10' : ''
                    }`}
                  >
                    <div className="flex gap-4">
                      <div className={`w-12 h-12 rounded-full bg-${color}-500/20 flex items-center justify-center flex-shrink-0`}>
                        {notification.sender?.avatar ? (
                          <img
                            src={notification.sender.avatar}
                            alt={notification.sender.fullName}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <span className={`material-symbols-outlined text-${color}-500`}>{icon}</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-900 dark:text-white text-sm mb-1">
                          {notification.message}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                      {!notification.read && (
                        <div className="w-2 h-2 rounded-full bg-[#0d59f2] flex-shrink-0 mt-2" />
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
