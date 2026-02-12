/**
 * Activity Log Component
 * 
 * Displays recent activity events for a voice channel
 * - User joins/leaves
 * - Kicks and bans
 * - Mutes and unmutes
 * - Auto-refresh
 * 
 * @module components/voice/ActivityLog
 */

import { useState, useEffect } from 'react';
import { voiceChannelAPI } from '../../services/api';
import { getAvatarUrl } from '../../utils/avatarUtils';

/**
 * Format timestamp to relative time
 * @param {string} timestamp - ISO timestamp
 * @returns {string} Relative time string
 */
const formatRelativeTime = (timestamp) => {
  const now = new Date();
  const time = new Date(timestamp);
  const diffMs = now - time;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return time.toLocaleDateString();
};

/**
 * Get icon for activity type
 * @param {string} action - Activity action type
 * @returns {string} Icon name
 */
const getActivityIcon = (action) => {
  const icons = {
    joined: 'login',
    left: 'logout',
    kicked: 'person_remove',
    banned: 'block',
    unbanned: 'check_circle',
    muted: 'mic_off',
    unmuted: 'mic',
    role_changed: 'admin_panel_settings'
  };
  return icons[action] || 'info';
};

/**
 * Get color for activity type
 * @param {string} action - Activity action type
 * @returns {string} Tailwind color class
 */
const getActivityColor = (action) => {
  const colors = {
    joined: 'text-green-500',
    left: 'text-gray-500',
    kicked: 'text-orange-500',
    banned: 'text-red-500',
    unbanned: 'text-green-500',
    muted: 'text-orange-500',
    unmuted: 'text-green-500',
    role_changed: 'text-blue-500'
  };
  return colors[action] || 'text-gray-500';
};

/**
 * Format activity message
 * @param {Object} activity - Activity object
 * @returns {string} Formatted message
 */
const formatActivityMessage = (activity) => {
  const userName = activity.user?.name || activity.user?.handle || 'Unknown User';
  const targetName = activity.targetUser?.name || activity.targetUser?.handle || 'Unknown User';
  const moderatorName = activity.moderator?.name || activity.moderator?.handle || 'Moderator';

  switch (activity.action) {
    case 'joined':
      return `${userName} joined the channel`;
    case 'left':
      return `${userName} left the channel`;
    case 'kicked':
      return `${targetName} was kicked by ${moderatorName}`;
    case 'banned':
      return `${targetName} was banned by ${moderatorName}`;
    case 'unbanned':
      return `${targetName} was unbanned by ${moderatorName}`;
    case 'muted':
      return `${targetName} was muted by ${moderatorName}`;
    case 'unmuted':
      return `${targetName} was unmuted by ${moderatorName}`;
    case 'role_changed':
      return `${targetName}'s role was changed to ${activity.details?.newRole || 'member'}`;
    default:
      return `${userName} performed an action`;
  }
};

/**
 * Activity Log Component
 * 
 * @param {Object} props - Component props
 * @param {string} props.channelId - Voice channel ID
 * @param {number} props.limit - Number of activities to show (default: 20)
 * @param {number} props.refreshInterval - Auto-refresh interval in ms (default: 30000)
 */
const ActivityLog = ({ channelId, limit = 20, refreshInterval = 30000 }) => {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Load activity logs
   */
  const loadActivities = async () => {
    try {
      setError(null);
      const response = await voiceChannelAPI.getActivityLogs(channelId, limit);
      
      if (response.success) {
        setActivities(response.data.logs || []);
      }
    } catch (err) {
      console.error('[ActivityLog] Error loading activities:', err);
      setError('Failed to load activity log');
    } finally {
      setLoading(false);
    }
  };

  // Load activities on mount and when channelId changes
  useEffect(() => {
    if (channelId) {
      loadActivities();
    }
  }, [channelId, limit]);

  // Auto-refresh
  useEffect(() => {
    if (!channelId || !refreshInterval) return;

    const interval = setInterval(() => {
      loadActivities();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [channelId, refreshInterval]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex flex-col items-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading activity...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <span className="material-symbols-outlined text-red-500 text-4xl mb-2">error</span>
          <p className="text-sm text-red-500">{error}</p>
          <button
            onClick={loadActivities}
            className="mt-3 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <span className="material-symbols-outlined text-gray-400 text-4xl mb-2">history</span>
          <p className="text-sm text-gray-500 dark:text-gray-400">No activity yet</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center space-x-2">
          <span className="material-symbols-outlined text-indigo-500">history</span>
          <span>Recent Activity</span>
        </h3>
        <button
          onClick={loadActivities}
          className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          title="Refresh"
        >
          <span className="material-symbols-outlined text-sm">refresh</span>
        </button>
      </div>

      {/* Activity List */}
      <div className="space-y-2 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
        {activities.map((activity, index) => (
          <div
            key={activity._id || index}
            className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            {/* Icon */}
            <div className={`flex-shrink-0 ${getActivityColor(activity.action)}`}>
              <span className="material-symbols-outlined text-xl">
                {getActivityIcon(activity.action)}
              </span>
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-900 dark:text-white">
                {formatActivityMessage(activity)}
              </p>
              {activity.details?.reason && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Reason: {activity.details.reason}
                </p>
              )}
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                {formatRelativeTime(activity.timestamp)}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="text-center pt-2 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          Showing {activities.length} recent {activities.length === 1 ? 'activity' : 'activities'}
        </p>
      </div>
    </div>
  );
};

export default ActivityLog;
