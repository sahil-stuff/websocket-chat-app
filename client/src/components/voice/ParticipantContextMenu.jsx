import React, { useState } from 'react';
import { voiceChannelAPI } from '../../services/api';
import { toast } from 'react-hot-toast';

/**
 * ParticipantContextMenu Component
 * 
 * Context menu for moderation actions on voice channel participants
 */
const ParticipantContextMenu = ({ 
  participant, 
  channel, 
  currentUser, 
  position, 
  onClose, 
  onUpdate 
}) => {
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [actionType, setActionType] = useState(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  // Get current user's role
  const currentParticipant = channel.participants?.find(
    p => p.user._id === currentUser._id
  );
  const userRole = currentParticipant?.role || 'member';
  const isModerator = userRole === 'moderator' || userRole === 'owner';
  const isOwner = userRole === 'owner';

  // Get target participant's role
  const targetRole = participant.role || 'member';

  // Check if can moderate this user
  const roleHierarchy = { owner: 3, moderator: 2, member: 1 };
  const canModerate = isModerator && 
    roleHierarchy[userRole] > roleHierarchy[targetRole] &&
    participant.user._id !== currentUser._id;

  // Moderation actions
  const handleMute = async () => {
    if (!canModerate) return;
    
    setLoading(true);
    try {
      await voiceChannelAPI.muteUser(channel._id, participant.user._id);
      toast.success(`${participant.user.name || participant.user.handle} has been muted`);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to mute user:', error);
      toast.error(error.response?.data?.error || 'Failed to mute user');
    } finally {
      setLoading(false);
    }
  };

  const handleUnmute = async () => {
    if (!canModerate) return;
    
    setLoading(true);
    try {
      await voiceChannelAPI.unmuteUser(channel._id, participant.user._id);
      toast.success(`${participant.user.name || participant.user.handle} has been unmuted`);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to unmute user:', error);
      toast.error(error.response?.data?.error || 'Failed to unmute user');
    } finally {
      setLoading(false);
    }
  };

  const handleKick = async (reasonText) => {
    if (!canModerate) return;
    
    setLoading(true);
    try {
      await voiceChannelAPI.kickUser(channel._id, participant.user._id, reasonText);
      toast.success(`${participant.user.name || participant.user.handle} has been kicked`);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to kick user:', error);
      toast.error(error.response?.data?.error || 'Failed to kick user');
    } finally {
      setLoading(false);
    }
  };

  const handleBan = async (reasonText) => {
    if (!canModerate) return;
    
    setLoading(true);
    try {
      await voiceChannelAPI.banUser(channel._id, participant.user._id, reasonText);
      toast.success(`${participant.user.name || participant.user.handle} has been banned`);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to ban user:', error);
      toast.error(error.response?.data?.error || 'Failed to ban user');
    } finally {
      setLoading(false);
    }
  };

  const handlePromote = async () => {
    if (!isOwner) return;
    
    setLoading(true);
    try {
      await voiceChannelAPI.promoteToModerator(channel._id, participant.user._id);
      toast.success(`${participant.user.name || participant.user.handle} promoted to moderator`);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to promote user:', error);
      toast.error(error.response?.data?.error || 'Failed to promote user');
    } finally {
      setLoading(false);
    }
  };

  const handleDemote = async () => {
    if (!isOwner) return;
    
    setLoading(true);
    try {
      await voiceChannelAPI.demoteToMember(channel._id, participant.user._id);
      toast.success(`${participant.user.name || participant.user.handle} demoted to member`);
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Failed to demote user:', error);
      toast.error(error.response?.data?.error || 'Failed to demote user');
    } finally {
      setLoading(false);
    }
  };

  const openReasonModal = (type) => {
    setActionType(type);
    setShowReasonModal(true);
  };

  const submitWithReason = () => {
    if (actionType === 'kick') {
      handleKick(reason);
    } else if (actionType === 'ban') {
      handleBan(reason);
    }
    setShowReasonModal(false);
    setReason('');
  };

  if (!canModerate && !isOwner) {
    return null;
  }

  return (
    <>
      {/* Context Menu */}
      <div
        className="fixed bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 py-2 z-50 min-w-[200px]"
        style={{ top: position.y, left: position.x }}
      >
        <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">
            {participant.user.name || participant.user.handle}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
            {targetRole}
          </p>
        </div>

        {canModerate && (
          <>
            {/* Mute/Unmute */}
            {participant.isMuted ? (
              <button
                onClick={handleUnmute}
                disabled={loading}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-sm">volume_up</span>
                Unmute
              </button>
            ) : (
              <button
                onClick={handleMute}
                disabled={loading}
                className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-sm">volume_off</span>
                Mute
              </button>
            )}

            {/* Kick */}
            <button
              onClick={() => openReasonModal('kick')}
              disabled={loading}
              className="w-full px-4 py-2 text-left text-sm text-orange-600 dark:text-orange-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-sm">logout</span>
              Kick
            </button>

            {/* Ban */}
            <button
              onClick={() => openReasonModal('ban')}
              disabled={loading}
              className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-sm">block</span>
              Ban
            </button>
          </>
        )}

        {/* Role Management (Owner only) */}
        {isOwner && targetRole !== 'owner' && (
          <>
            <div className="border-t border-gray-200 dark:border-gray-700 my-2"></div>
            {targetRole === 'member' ? (
              <button
                onClick={handlePromote}
                disabled={loading}
                className="w-full px-4 py-2 text-left text-sm text-purple-600 dark:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-sm">arrow_upward</span>
                Promote to Moderator
              </button>
            ) : (
              <button
                onClick={handleDemote}
                disabled={loading}
                className="w-full px-4 py-2 text-left text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-sm">arrow_downward</span>
                Demote to Member
              </button>
            )}
          </>
        )}

        <div className="border-t border-gray-200 dark:border-gray-700 mt-2"></div>
        <button
          onClick={onClose}
          className="w-full px-4 py-2 text-left text-sm text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          Cancel
        </button>
      </div>

      {/* Reason Modal */}
      {showReasonModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              {actionType === 'kick' ? 'Kick User' : 'Ban User'}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
              Provide a reason for this action (optional):
            </p>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason..."
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
              rows="3"
              maxLength="200"
            />
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => {
                  setShowReasonModal(false);
                  setReason('');
                }}
                className="flex-1 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitWithReason}
                disabled={loading}
                className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Backdrop to close menu */}
      <div
        className="fixed inset-0 z-40"
        onClick={onClose}
      />
    </>
  );
};

export default ParticipantContextMenu;
