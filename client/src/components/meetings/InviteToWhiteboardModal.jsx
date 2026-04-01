/**
 * InviteToWhiteboardModal Component
 * 
 * Modal for inviting participants to collaborative whiteboard
 */

import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';
import GlassModal from '../ui/GlassModal';
import api from '../../services/api';
import socketService from '../../services/socketService';
import { getAvatarUrl } from '../../utils/avatarUtils';

const InviteToWhiteboardModal = ({ isOpen, onClose, meetingId, participants, currentUserId }) => {
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [sending, setSending] = useState(false);

  // Debug: Log props when modal opens
  useEffect(() => {
    if (isOpen) {
      console.log('[InviteToWhiteboard] Modal opened with props:', {
        meetingId,
        currentUserId,
        participantsCount: participants?.length,
        participants: participants,
        participantsSample: participants?.[0]
      });
    }
  }, [isOpen, meetingId, currentUserId, participants]);

  const toggleUser = (userId) => {
    console.log('[InviteToWhiteboard] Toggling user:', userId);
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const selectAll = () => {
    const allUserIds = participants
      .filter(p => {
        const participantId = p._id || p.id;
        return participantId !== currentUserId;
      })
      .map(p => p._id || p.id);
    setSelectedUsers(allUserIds);
  };

  const deselectAll = () => {
    setSelectedUsers([]);
  };

  const handleSendInvites = async () => {
    if (selectedUsers.length === 0) {
      toast.error('Please select at least one participant');
      return;
    }

    setSending(true);

    try {
      console.log('[InviteToWhiteboard] Emitting whiteboard:invite event:', {
        meetingId,
        invitedUsers: selectedUsers,
        invitedCount: selectedUsers.length
      });

      // Emit WebSocket event for real-time notification
      socketService.emit('whiteboard:invite', {
        meetingId,
        invitedUsers: selectedUsers
      });

      console.log('[InviteToWhiteboard] Event emitted successfully');

      toast.success(`Invited ${selectedUsers.length} participant${selectedUsers.length > 1 ? 's' : ''} to whiteboard`, {
        duration: 3000,
        icon: '🎨'
      });
      
      setSelectedUsers([]);
      onClose();
    } catch (error) {
      console.error('Error sending whiteboard invites:', error);
      toast.error('Failed to send invitations');
    } finally {
      setSending(false);
    }
  };

  // Filter out current user from participants list
  const availableParticipants = participants.filter(p => p._id !== currentUserId);

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Invite to Whiteboard"
      size="md"
    >
      <div className="space-y-4">
        {/* Selection Controls */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-400">
            {selectedUsers.length} of {availableParticipants.length} selected
          </p>
          <div className="flex gap-2">
            <button
              onClick={selectAll}
              className="text-xs text-primary hover:text-blue-400 transition"
            >
              Select All
            </button>
            <span className="text-slate-600">|</span>
            <button
              onClick={deselectAll}
              className="text-xs text-slate-400 hover:text-slate-300 transition"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Participants List */}
        <div className="max-h-96 overflow-y-auto space-y-2">
          {availableParticipants.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <span className="material-symbols-outlined text-4xl mb-2">person_off</span>
              <p>No other participants in this meeting</p>
            </div>
          ) : (
            availableParticipants.map((participant) => {
              const participantId = participant._id || participant.id;
              return (
              <button
                key={participantId}
                onClick={() => toggleUser(participantId)}
                className={`w-full flex items-center gap-3 p-3 rounded-lg transition ${
                  selectedUsers.includes(participantId)
                    ? 'bg-primary/20 border border-primary/30'
                    : 'bg-slate-800/50 hover:bg-slate-700/50 border border-transparent'
                }`}
              >
                {/* Avatar */}
                <div className="relative">
                  {participant.avatar ? (
                    <img
                      src={getAvatarUrl(participant.avatar)}
                      alt={participant.name}
                      className="size-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="size-10 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                      {participant.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                  {/* Online Status - Always show as online if in meeting */}
                  <div className="absolute bottom-0 right-0 size-3 bg-emerald-500 rounded-full border-2 border-[#0f1623]"></div>
                </div>

                {/* User Info */}
                <div className="flex-1 text-left">
                  <p className="text-white font-medium">{participant.name}</p>
                  <p className="text-xs text-slate-400">
                    In Meeting
                  </p>
                </div>

                {/* Checkbox */}
                <div className={`size-5 rounded border-2 flex items-center justify-center transition ${
                  selectedUsers.includes(participantId)
                    ? 'bg-primary border-primary'
                    : 'border-slate-600'
                }`}>
                  {selectedUsers.includes(participantId) && (
                    <span className="material-symbols-outlined text-white text-sm">check</span>
                  )}
                </div>
              </button>
            );
            })
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t border-slate-700">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 rounded-lg text-white transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSendInvites}
            disabled={selectedUsers.length === 0 || sending}
            className="flex-1 px-4 py-2.5 bg-primary hover:bg-blue-600 rounded-lg text-white transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {sending ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                <span>Sending...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm">send</span>
                <span>Send Invites</span>
              </>
            )}
          </button>
        </div>
      </div>
    </GlassModal>
  );
};

InviteToWhiteboardModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  meetingId: PropTypes.string.isRequired,
  participants: PropTypes.array.isRequired,
  currentUserId: PropTypes.string.isRequired,
};

export default InviteToWhiteboardModal;
