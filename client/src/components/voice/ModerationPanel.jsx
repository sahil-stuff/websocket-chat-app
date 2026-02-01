import React, { useState, useEffect } from 'react';
import { voiceChannelAPI } from '../../services/api';
import { toast } from 'react-hot-toast';

/**
 * ModerationPanel Component
 * 
 * Displays moderation controls and logs for voice channel moderators/owners
 */
const ModerationPanel = ({ channel, currentUser, onUpdate }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showLogs, setShowLogs] = useState(false);

  // Check if current user is moderator or owner
  const currentParticipant = channel.participants?.find(
    p => p.user._id === currentUser._id
  );
  const userRole = currentParticipant?.role || 'member';
  const isModerator = userRole === 'moderator' || userRole === 'owner';
  const isOwner = userRole === 'owner';

  // Fetch moderation logs
  const fetchLogs = async () => {
    if (!isModerator) return;
    
    setLoading(true);
    try {
      const response = await voiceChannelAPI.getModerationLogs(channel._id);
      setLogs(response.data.logs || []);
    } catch (error) {
      console.error('Failed to fetch moderation logs:', error);
      toast.error('Failed to load moderation logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (showLogs && isModerator) {
      fetchLogs();
    }
  }, [showLogs, isModerator]);

  // Don't render if user is not a moderator
  if (!isModerator) {
    return null;
  }

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'mute':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'unmute':
        return 'text-green-600 dark:text-green-400';
      case 'kick':
        return 'text-orange-600 dark:text-orange-400';
      case 'ban':
        return 'text-red-600 dark:text-red-400';
      case 'unban':
        return 'text-blue-600 dark:text-blue-400';
      case 'promote':
        return 'text-purple-600 dark:text-purple-400';
      case 'demote':
        return 'text-gray-600 dark:text-gray-400';
      default:
        return 'text-gray-600 dark:text-gray-400';
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 mb-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-blue-500">
            shield
          </span>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Moderation Panel
          </h3>
          {isOwner && (
            <span className="px-2 py-1 bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 rounded-full text-xs font-medium">
              Owner
            </span>
          )}
          {!isOwner && isModerator && (
            <span className="px-2 py-1 bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-full text-xs font-medium">
              Moderator
            </span>
          )}
        </div>
        <button
          onClick={() => setShowLogs(!showLogs)}
          className="text-sm text-blue-500 hover:text-blue-600 transition-colors"
        >
          {showLogs ? 'Hide Logs' : 'View Logs'}
        </button>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-300 mb-4">
        <p>Right-click on participants to access moderation options.</p>
        {isOwner && (
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            As owner, you can promote members to moderators and manage all moderation actions.
          </p>
        )}
      </div>

      {/* Moderation Logs */}
      {showLogs && (
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
            Recent Actions
          </h4>
          
          {loading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
            </div>
          ) : logs.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
              No moderation actions yet
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {logs.map((log) => (
                <div
                  key={log._id}
                  className="flex items-start gap-3 p-2 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                >
                  <span className="material-symbols-outlined text-sm text-gray-400">
                    history
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {log.moderator?.name || log.moderator?.handle}
                      </span>
                      <span className={`text-sm font-semibold ${getActionColor(log.action)}`}>
                        {log.action}
                      </span>
                      <span className="text-sm text-gray-600 dark:text-gray-300">
                        {log.targetUser?.name || log.targetUser?.handle}
                      </span>
                    </div>
                    {log.reason && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Reason: {log.reason}
                      </p>
                    )}
                    <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                      {formatTimestamp(log.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ModerationPanel;
