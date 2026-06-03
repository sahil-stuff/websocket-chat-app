/**
 * NotificationItem Component
 * 
 * Individual notification item with Instagram-style design
 * 
 * Features:
 * - User avatar (if sender exists)
 * - Notification icon based on type
 * - Title and message
 * - Relative timestamp
 * - Action buttons (Accept/Decline for friend requests, View for others)
 * - Unread indicator (blue dot or background)
 * - Click to mark as read
 * - Delete button
 */

import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { markAsRead, deleteNotification } from '../../store/slices/notificationSlice';
import Avatar from '../common/Avatar';
import toast from 'react-hot-toast';
import api from '../../utils/api';

export default function NotificationItem({ notification, onClose }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Get notification icon based on type
  const getNotificationIcon = (type) => {
    const icons = {
      friend_request: 'person_add',
      friend_accepted: 'person_check',
      post_like: 'favorite',
      comment: 'chat_bubble',
      story_post: 'auto_awesome',
      mention: 'alternate_email',
      voice_channel_join: 'mic',
      message: 'chat',
      reminder: 'notifications',
      alert: 'warning'
    };
    return icons[type] || 'notifications';
  };

  // Get notification icon color based on type
  const getIconColor = (type) => {
    const colors = {
      friend_request: 'text-blue-500',
      friend_accepted: 'text-green-500',
      post_like: 'text-red-500',
      comment: 'text-purple-500',
      story_post: 'text-orange-500',
      mention: 'text-yellow-500',
      voice_channel_join: 'text-cyan-500',
      message: 'text-blue-400',
      reminder: 'text-indigo-500',
      alert: 'text-red-600'
    };
    return colors[type] || 'text-slate-500';
  };

  // Get notification background color based on type
  const getIconBgColor = (type) => {
    const colors = {
      friend_request: 'bg-blue-500/20',
      friend_accepted: 'bg-green-500/20',
      post_like: 'bg-red-500/20',
      comment: 'bg-purple-500/20',
      story_post: 'bg-orange-500/20',
      mention: 'bg-yellow-500/20',
      voice_channel_join: 'bg-cyan-500/20',
      message: 'bg-blue-400/20',
      reminder: 'bg-indigo-500/20',
      alert: 'bg-red-600/20'
    };
    return colors[type] || 'bg-slate-500/20';
  };

  // Handle notification click
  const handleClick = async () => {
    // Mark as read (check both 'read' and 'isRead' fields)
    const isUnread = notification.isRead === false || notification.read === false;
    if (isUnread) {
      dispatch(markAsRead(notification._id));
      
      try {
        await api.put(`/notifications/${notification._id}/read`);
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    }

    // Navigate based on notification type
    if (notification.actionUrl) {
      navigate(notification.actionUrl);
      onClose();
      return;
    }

    switch (notification.type) {
      case 'friend_request':
      case 'friend_accepted':
        navigate('/friends');
        break;
      case 'post_like':
      case 'comment':
        if (notification.data?.postId) {
          navigate(`/post/${notification.data.postId}`);
        }
        break;
      case 'story_post':
        navigate('/stories');
        break;
      case 'voice_channel_join':
        if (notification.data?.channelId) {
          navigate(`/voice/${notification.data.channelId}`);
        }
        break;
      case 'message':
        if (notification.data?.chatId) {
          navigate(`/chat/${notification.data.chatId}`);
        }
        break;
      default:
        break;
    }

    onClose();
  };

  // Handle delete notification
  const handleDelete = async (e) => {
    e.stopPropagation();
    
    try {
      await api.del(`/notifications/${notification._id}`);
      dispatch(deleteNotification(notification._id));
      toast.success('Notification deleted');
    } catch (error) {
      console.error('Error deleting notification:', error);
      toast.error('Failed to delete notification');
    }
  };

  // Handle friend request actions
  const handleAcceptFriend = async (e) => {
    e.stopPropagation();
    
    try {
      // Get sender handle from notification
      const senderHandle = notification.sender?.handle;
      if (!senderHandle) {
        toast.error('Sender information not found');
        return;
      }

      // Use the correct API endpoint: POST /api/friends/accept with { from: handle }
      await api.post('/friends/accept', { from: senderHandle });
      toast.success('Friend request accepted!');
      
      // Mark notification as read and delete
      dispatch(markAsRead(notification._id));
      dispatch(deleteNotification(notification._id));
      
      onClose();
    } catch (error) {
      console.error('Error accepting friend request:', error);
      toast.error(error.message || 'Failed to accept friend request');
    }
  };

  const handleDeclineFriend = async (e) => {
    e.stopPropagation();
    
    try {
      // Get sender handle from notification
      const senderHandle = notification.sender?.handle;
      if (!senderHandle) {
        toast.error('Sender information not found');
        return;
      }

      // Use the correct API endpoint: POST /api/friends/reject with { from: handle }
      await api.post('/friends/reject', { from: senderHandle });
      toast.success('Friend request declined');
      
      // Delete notification
      dispatch(deleteNotification(notification._id));
      
      onClose();
    } catch (error) {
      console.error('Error declining friend request:', error);
      toast.error(error.message || 'Failed to decline friend request');
    }
  };

  const icon = getNotificationIcon(notification.type);
  const iconColor = getIconColor(notification.type);
  const iconBgColor = getIconBgColor(notification.type);
  
  // Check if notification is unread (handle both 'read' and 'isRead' fields)
  const isUnread = notification.isRead === false || notification.read === false;

  return (
    <div
      onClick={handleClick}
      className={`group relative p-4 cursor-pointer transition-all duration-200 hover:bg-slate-100/50 dark:hover:bg-white/5 ${
        isUnread ? 'bg-blue-50/50 dark:bg-blue-500/10' : ''
      }`}
    >
      <div className="flex gap-3">
        {/* Avatar or Icon */}
        <div className="flex-shrink-0">
          {notification.sender?.avatar ? (
            <Avatar 
              user={notification.sender} 
              size="md" 
              showOnlineStatus={false}
            />
          ) : (
            <div className={`w-12 h-12 rounded-full ${iconBgColor} flex items-center justify-center`}>
              <span className={`material-symbols-outlined ${iconColor}`}>
                {icon}
              </span>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 pr-2">
          {/* Message with rich text for usernames */}
          <p className="text-sm text-slate-900 dark:text-white mb-1 leading-snug">
            {/* If sender exists, bold their handle in the message */}
            {notification.sender?.handle && notification.message.startsWith(notification.sender.handle) ? (
              <>
                <span className="font-bold">{notification.sender.handle}</span>
                {notification.message.substring(notification.sender.handle.length)}
              </>
            ) : notification.sender?.handle && notification.message.startsWith('@' + notification.sender.handle) ? (
              <>
                <span className="font-bold">{notification.sender.handle}</span>
                {notification.message.substring(notification.sender.handle.length + 1)}
              </>
            ) : (
              notification.message
            )}
          </p>

          {/* Timestamp */}
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
          </p>

          {/* Action Buttons for Friend Requests */}
          {notification.type === 'friend_request' && isUnread && (
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleAcceptFriend}
                className="px-4 py-1.5 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-colors flex-1"
              >
                Confirm
              </button>
              <button
                onClick={handleDeclineFriend}
                className="px-4 py-1.5 bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg transition-colors flex-1"
              >
                Delete
              </button>
            </div>
          )}
        </div>

        {/* Right side: Thumbnail or Follow Back button */}
        <div className="flex-shrink-0 flex items-center justify-end ml-2">
          {/* Post/Story Thumbnail */}
          {(notification.type === 'post_like' || notification.type === 'comment' || notification.type === 'story_like' || notification.image) && notification.image ? (
            <img 
              src={notification.image} 
              alt="Reference" 
              className="w-10 h-10 object-cover rounded-md border border-slate-200 dark:border-slate-800"
            />
          ) : notification.type === 'friend_accepted' || notification.type === 'follow' ? (
            <button 
              onClick={(e) => { e.stopPropagation(); navigate(`/profile/${notification.sender?.handle}`); }}
              className="px-4 py-1.5 bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-900 dark:text-white text-xs font-semibold rounded-lg transition-colors"
            >
              Following
            </button>
          ) : null}
        </div>

        {/* Unread Indicator & Delete Button */}
        <div className="flex flex-col items-end gap-2">
          {isUnread && (
            <div className="w-2 h-2 rounded-full bg-blue-500" />
          )}
          
          <button
            onClick={handleDelete}
            className="opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-red-500/20 transition-all duration-200"
            aria-label="Delete notification"
          >
            <span className="material-symbols-outlined text-red-500 text-lg">
              close
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
