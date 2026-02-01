/**
 * NotificationManager Component
 * 
 * Handles browser push notifications and in-app notifications
 * Requests permission and displays notifications for various events
 * 
 * @module components/notifications/NotificationManager
 */

import { useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import socketService from '../../services/socketService';

export default function NotificationManager() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const notificationSettings = useSelector((state) => state.settings?.notifications || {});

  /**
   * Request browser notification permission
   */
  const requestNotificationPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }

    return false;
  }, []);

  /**
   * Show browser notification
   */
  const showBrowserNotification = useCallback((title, options = {}) => {
    if (Notification.permission === 'granted') {
      const notification = new Notification(title, {
        icon: '/logo192.png',
        badge: '/logo192.png',
        ...options
      });

      // Handle notification click
      notification.onclick = () => {
        window.focus();
        if (options.data?.url) {
          navigate(options.data.url);
        }
        notification.close();
      };

      return notification;
    }
    return null;
  }, [navigate]);

  /**
   * Show in-app toast notification
   */
  const showInAppNotification = useCallback((notification) => {
    const { type, title, body, actionUrl } = notification;

    // Get icon based on type
    const getIcon = () => {
      switch (type) {
        case 'friend_joined_channel':
          return '🎙️';
        case 'friend_request':
          return '👋';
        case 'message':
          return '💬';
        case 'like':
          return '❤️';
        case 'comment':
          return '💭';
        default:
          return '🔔';
      }
    };

    toast.custom(
      (t) => (
        <div
          className={`${
            t.visible ? 'animate-enter' : 'animate-leave'
          } max-w-md w-full bg-white dark:bg-gray-800 shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}
          onClick={() => {
            if (actionUrl) {
              navigate(actionUrl);
            }
            toast.dismiss(t.id);
          }}
        >
          <div className="flex-1 w-0 p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 pt-0.5">
                <span className="text-2xl">{getIcon()}</span>
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {title}
                </p>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {body}
                </p>
              </div>
            </div>
          </div>
          <div className="flex border-l border-gray-200 dark:border-gray-700">
            <button
              onClick={(e) => {
                e.stopPropagation();
                toast.dismiss(t.id);
              }}
              className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-500 dark:hover:text-gray-300 focus:outline-none"
            >
              Close
            </button>
          </div>
        </div>
      ),
      {
        duration: 5000,
        position: 'top-right',
      }
    );
  }, [navigate]);

  /**
   * Handle incoming notification
   */
  const handleNotification = useCallback((notification) => {
    // Check if notifications are enabled for this type
    const settingKey = notification.type.replace(/_/g, '');
    if (notificationSettings[settingKey] === false) {
      return;
    }

    // Show in-app notification
    showInAppNotification(notification);

    // Show browser notification if document is not focused
    if (document.hidden || !document.hasFocus()) {
      showBrowserNotification(notification.title, {
        body: notification.body,
        tag: notification.type,
        data: {
          url: notification.actionUrl,
          ...notification.data
        }
      });
    }
  }, [notificationSettings, showInAppNotification, showBrowserNotification]);

  /**
   * Handle friend joined channel notification
   */
  const handleFriendJoinedChannel = useCallback((data) => {
    const notification = {
      type: 'friend_joined_channel',
      title: 'Friend Joined Voice Channel',
      body: `${data.userName} joined "${data.channelName}"`,
      actionUrl: `/channels/${data.channelId}`,
      data
    };

    handleNotification(notification);
  }, [handleNotification]);

  /**
   * Set up WebSocket listeners
   */
  useEffect(() => {
    if (!user) return;

    // Request notification permission on mount
    requestNotificationPermission();

    // Listen for notifications
    socketService.on('notification', handleNotification);

    // Listen for specific events
    socketService.on('friend:joined-channel', handleFriendJoinedChannel);

    return () => {
      socketService.off('notification', handleNotification);
      socketService.off('friend:joined-channel', handleFriendJoinedChannel);
    };
  }, [user, handleNotification, handleFriendJoinedChannel, requestNotificationPermission]);

  // This component doesn't render anything
  return null;
}
