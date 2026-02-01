/**
 * ActivityFeed Component
 * 
 * Displays channel activity history
 * Shows join/leave events, moderation actions, and settings changes
 * 
 * @module components/voice/ActivityFeed
 */

import { useState, useEffect } from 'react';
import { formatDistanceToNow } from 'date-fns';
import api from '../../services/api';

export default function ActivityFeed({ channelId, isOpen, onClose }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (isOpen && channelId) {
      fetchActivities();
    }
  }, [isOpen, channelId, page, filter]);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 20 };
      if (filter !== 'all') {
        params.type = filter;
      }

      const response = await api.get(`/api/voice-channels/${channelId}/activity`, { params });
      const { activities: newActivities, pagination } = response.data.data;

      if (page === 1) {
        setActivities(newActivities);
      } else {
        setActivities(prev => [...prev, ...newActivities]);
      }

      setHasMore(pagination.page < pagination.pages);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMore = () => {
    if (!loading && hasMore) {
      setPage(prev => prev + 1);
    }
  };

  const getActivityIcon = (type) => {
    const icons = {
      user_joined: 'login',
      user_left: 'logout',
      user_kicked: 'person_remove',
      user_banned: 'block',
      user_unbanned: 'check_circle',
      user_muted: 'mic_off',
      user_unmuted: 'mic',
      user_promoted: 'arrow_upward',
      user_demoted: 'arrow_downward',
      channel_created: 'add_circle',
      channel_updated: 'edit',
      channel_deleted: 'delete',
      settings_changed: 'settings'
    };
    return icons[type] || 'info';
  };

  const getActivityColor = (type) => {
    const colors = {
      user_joined: 'text-green-500',
      user_left: 'text-gray-500',
      user_kicked: 'text-orange-500',
      user_banned: 'text-red-500',
      user_unbanned: 'text-green-500',
      user_muted: 'text-yellow-500',
      user_unmuted: 'text-green-500',
      user_promoted: 'text-blue-500',
      user_demoted: 'text-gray-500',
      channel_created: 'text-green-500',
      channel_updated: 'text-blue-500',
      channel_deleted: 'text-red-500',
      settings_changed: 'text-blue-500'
    };
    return colors[type] || 'text-gray-500';
  };

  const getActivityDescription = (activity) => {
    const descriptions = {
      user_joined: 'joined the channel',
      user_left: 'left the channel',
      user_kicked: 'was kicked from the channel',
      user_banned: 'was banned from the channel',
      user_unbanned: 'was unbanned',
      user_muted: 'was muted',
      user_unmuted: 'was unmuted',
      user_promoted: 'was promoted to moderator',
      user_demoted: 'was demoted to member',
      channel_created: 'created the channel',
      channel_updated: 'updated channel settings',
      channel_deleted: 'deleted the channel',
      settings_changed: 'changed channel settings'
    };
    return descriptions[activity.activityType] || 'performed an action';
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed top-0 right-0 h-full w-full max-w-md z-50 bg-white dark:bg-gray-800 shadow-2xl border-l border-gray-200 dark:border-gray-700 flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Activity Feed
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
            >
              <span className="material-symbols-outlined text-3xl">close</span>
            </button>
          </div>

          {/* Filters */}
          <div className="flex gap-2 overflow-x-auto">
            <button
              onClick={() => {
                setFilter('all');
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === 'all'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              All
            </button>
            <button
              onClick={() => {
                setFilter('user_joined');
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === 'user_joined'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              Joins
            </button>
            <button
              onClick={() => {
                setFilter('user_left');
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === 'user_left'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              Leaves
            </button>
            <button
              onClick={() => {
                setFilter('user_kicked');
                setPage(1);
              }}
              className={`px-3 py-1 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                filter === 'user_kicked'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
              }`}
            >
              Moderation
            </button>
          </div>
        </div>

        {/* Activity List */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading && activities.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
            </div>
          ) : activities.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <span className="material-symbols-outlined text-6xl text-gray-400 dark:text-gray-600 mb-4">
                history
              </span>
              <p className="text-gray-600 dark:text-gray-400">No activity yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => (
                <div
                  key={activity._id}
                  className="flex gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl"
                >
                  <div className={`flex-shrink-0 ${getActivityColor(activity.activityType)}`}>
                    <span className="material-symbols-outlined text-2xl">
                      {getActivityIcon(activity.activityType)}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      {activity.user?.avatar ? (
                        <img
                          src={activity.user.avatar}
                          alt={activity.user.name}
                          className="w-6 h-6 rounded-full"
                        />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-gray-300 dark:bg-gray-600" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm text-gray-900 dark:text-white">
                          <span className="font-semibold">
                            {activity.user?.name || activity.user?.handle || 'Unknown'}
                          </span>{' '}
                          {getActivityDescription(activity)}
                        </p>
                        {activity.targetUser && (
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                            Target: {activity.targetUser.name || activity.targetUser.handle}
                          </p>
                        )}
                        {activity.metadata?.reason && (
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                            Reason: {activity.metadata.reason}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">
                          {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {hasMore && (
                <button
                  onClick={loadMore}
                  disabled={loading}
                  className="w-full py-2 text-sm text-blue-500 hover:text-blue-600 disabled:text-gray-400 transition-colors"
                >
                  {loading ? 'Loading...' : 'Load More'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
