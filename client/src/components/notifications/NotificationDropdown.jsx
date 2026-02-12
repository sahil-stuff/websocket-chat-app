/**
 * NotificationDropdown Component
 * 
 * Instagram-style notification dropdown panel
 * Opens below the notification bell icon
 * 
 * Features:
 * - Glassmorphism design (backdrop-blur, gradient)
 * - Header with "Notifications" title and "Mark all as read" button
 * - Scrollable notification list grouped by date
 * - Empty state ("No notifications")
 * - Loading state
 * - Close on outside click (handled by parent)
 */

import { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { 
  fetchNotifications, 
  markAllAsRead, 
  clearAll 
} from '../../store/slices/notificationSlice';
import NotificationGroup from './NotificationGroup';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import { 
  isToday, 
  isThisWeek, 
  startOfWeek, 
  endOfWeek 
} from 'date-fns';

export default function NotificationDropdown({ isOpen, onClose }) {
  const dispatch = useDispatch();
  const { notifications, unreadCount, loading } = useSelector((state) => state.notifications);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);

  // Fetch notifications when dropdown opens
  useEffect(() => {
    if (isOpen) {
      dispatch(fetchNotifications());
    }
  }, [isOpen, dispatch]);

  // Group notifications by date
  const groupNotificationsByDate = (notifications) => {
    const today = [];
    const thisWeek = [];
    const earlier = [];

    notifications.forEach((notification) => {
      const notificationDate = new Date(notification.createdAt);

      if (isToday(notificationDate)) {
        today.push(notification);
      } else if (isThisWeek(notificationDate, { weekStartsOn: 1 })) {
        thisWeek.push(notification);
      } else {
        earlier.push(notification);
      }
    });

    return { today, thisWeek, earlier };
  };

  const { today, thisWeek, earlier } = groupNotificationsByDate(notifications);

  // Handle mark all as read
  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    setIsMarkingAllRead(true);
    try {
      await api.put('/notifications/read-all');
      dispatch(markAllAsRead());
      toast.success('All notifications marked as read');
    } catch (error) {
      console.error('Error marking all as read:', error);
      toast.error('Failed to mark all as read');
    } finally {
      setIsMarkingAllRead(false);
    }
  };

  // Handle clear all notifications
  const handleClearAll = async () => {
    if (notifications.length === 0) return;

    try {
      await api.del('/notifications/clear-all');
      dispatch(clearAll());
      toast.success('All notifications cleared');
    } catch (error) {
      console.error('Error clearing notifications:', error);
      toast.error('Failed to clear notifications');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="absolute top-full right-0 mt-2 w-[400px] max-w-[calc(100vw-2rem)] z-50 animate-slideDown">
      {/* Dropdown Panel */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border border-slate-200/50 dark:border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-200/50 dark:border-white/10 bg-gradient-to-r from-blue-500/5 to-purple-500/5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span className="px-2 py-1 text-xs font-bold bg-blue-500 text-white rounded-full">
                {unreadCount}
              </span>
            )}
          </div>

          {/* Action Buttons */}
          {notifications.length > 0 && (
            <div className="flex gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllAsRead}
                  disabled={isMarkingAllRead}
                  className="flex-1 px-3 py-1.5 text-xs font-semibold bg-blue-500 hover:bg-blue-600 text-white rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isMarkingAllRead ? 'Marking...' : 'Mark all read'}
                </button>
              )}
              <button
                onClick={handleClearAll}
                className="flex-1 px-3 py-1.5 text-xs font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 text-slate-700 dark:text-slate-300 rounded-full transition-colors"
              >
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* Notifications List */}
        <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
          {loading ? (
            // Loading State
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin mb-4" />
              <p className="text-sm text-slate-600 dark:text-slate-400">Loading notifications...</p>
            </div>
          ) : notifications.length === 0 ? (
            // Empty State
            <div className="flex flex-col items-center justify-center py-12 px-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-slate-400 dark:text-slate-600 text-4xl">
                  notifications_none
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                No notifications
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 text-center">
                You're all caught up! 🎉
              </p>
            </div>
          ) : (
            // Grouped Notifications
            <div>
              {today.length > 0 && (
                <NotificationGroup
                  title="Today"
                  notifications={today}
                  onClose={onClose}
                />
              )}
              {thisWeek.length > 0 && (
                <NotificationGroup
                  title="This Week"
                  notifications={thisWeek}
                  onClose={onClose}
                />
              )}
              {earlier.length > 0 && (
                <NotificationGroup
                  title="Earlier"
                  notifications={earlier}
                  onClose={onClose}
                />
              )}
            </div>
          )}
        </div>

        {/* Footer - View All Link */}
        {notifications.length > 0 && (
          <div className="p-3 border-t border-slate-200/50 dark:border-white/10 bg-slate-50/50 dark:bg-white/5">
            <button
              onClick={onClose}
              className="w-full text-center text-sm font-semibold text-blue-500 hover:text-blue-600 transition-colors"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
