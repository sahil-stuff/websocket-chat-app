/**
 * ParticipantDrawer Component
 * 
 * Slide-up drawer showing participant list with actions
 */

import { useState } from 'react';
import PropTypes from 'prop-types';
import { 
  XMarkIcon, 
  UserPlusIcon,
  MagnifyingGlassIcon,
  EllipsisVerticalIcon,
  UserMinusIcon,
  NoSymbolIcon,
  SpeakerXMarkIcon as MuteIcon
} from '@heroicons/react/24/solid';
import GlassPanel from './GlassPanel';
import { getAvatarUrl } from '../../utils/avatarUtils';

const ParticipantDrawer = ({ 
  isOpen, 
  onClose, 
  participants, 
  roomInfo,
  isAdmin,
  onKickUser,
  onMuteUser,
  onBanUser,
  onInvite
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showModMenu, setShowModMenu] = useState(null);

  const filteredParticipants = participants.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.handle?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="fixed inset-x-0 bottom-0 z-50 transform transition-transform duration-300 ease-out">
        <GlassPanel className="rounded-t-3xl max-h-[80vh] overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/10">
            <div>
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <span>👥</span>
                <span>Participants ({participants.length})</span>
              </h2>
              <p className="text-white/70 text-sm mt-1">{roomInfo?.name}</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-all"
            >
              <XMarkIcon className="w-6 h-6 text-white" />
            </button>
          </div>

          {/* Search and Invite */}
          <div className="p-4 space-y-3 border-b border-white/10">
            {/* Search */}
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
              <input
                type="text"
                placeholder="Search participants..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-[#4913ec]/50"
              />
            </div>

            {/* Invite Button */}
            {isAdmin && (
              <button
                onClick={onInvite}
                className="w-full py-2 bg-[#4913ec] hover:bg-[#4913ec]/90 text-white font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
              >
                <UserPlusIcon className="w-5 h-5" />
                Invite Members
              </button>
            )}
          </div>

          {/* Participant List */}
          <div className="overflow-y-auto max-h-96 p-4">
            <div className="space-y-2">
              {filteredParticipants.map((participant) => {
                const creatorId = roomInfo?.creator?._id || roomInfo?.creator;
                const isRoomOwner = creatorId === participant.id;
                
                return (
                  <div
                    key={participant.id}
                    className="p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div className="relative">
                        {participant.avatar ? (
                          <img
                            src={getAvatarUrl(participant.avatar)}
                            alt={participant.name}
                            className="w-12 h-12 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#4913ec] to-purple-600 flex items-center justify-center text-xl font-bold text-white">
                            {participant.name?.[0]?.toUpperCase() || 'U'}
                          </div>
                        )}
                        {/* Speaking Indicator */}
                        {!participant.isMuted && participant.audioLevel > 0.1 && (
                          <div className="absolute -inset-1 rounded-full border-2 border-[#39ff14] animate-pulse" />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-white truncate">
                            {participant.isMe ? 'You' : participant.name}
                          </p>
                          {isRoomOwner && (
                            <span className="px-2 py-0.5 bg-yellow-500/90 text-yellow-900 text-xs font-bold rounded">
                              Host
                            </span>
                          )}
                        </div>
                        {!participant.isMe && participant.handle && (
                          <p className="text-xs text-white/60">@{participant.handle}</p>
                        )}
                        <p className={`text-xs font-medium mt-1 ${participant.isMuted ? 'text-red-300' : 'text-green-300'}`}>
                          {participant.isMuted ? '🔇 Muted' : '🎤 Active'}
                        </p>
                      </div>

                      {/* Actions */}
                      {isAdmin && !participant.isMe && !isRoomOwner && (
                        <div className="relative">
                          <button
                            onClick={() => setShowModMenu(showModMenu === participant.id ? null : participant.id)}
                            className="p-2 hover:bg-white/10 rounded-lg transition-all"
                          >
                            <EllipsisVerticalIcon className="w-5 h-5 text-white" />
                          </button>

                          {/* Mod Menu */}
                          {showModMenu === participant.id && (
                            <div className="absolute right-0 top-full mt-1 w-48 backdrop-blur-xl bg-gray-900/95 rounded-lg shadow-2xl border border-white/20 z-50 overflow-hidden">
                              <button
                                onClick={() => {
                                  onMuteUser(participant.id, participant.name);
                                  setShowModMenu(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-orange-500/30 flex items-center gap-2 transition-all"
                              >
                                <MuteIcon className="w-4 h-4" />
                                Mute User
                              </button>
                              <button
                                onClick={() => {
                                  onKickUser(participant.id, participant.name);
                                  setShowModMenu(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-red-500/30 flex items-center gap-2 transition-all"
                              >
                                <UserMinusIcon className="w-4 h-4" />
                                Kick User
                              </button>
                              <button
                                onClick={() => {
                                  onBanUser(participant.id, participant.name);
                                  setShowModMenu(null);
                                }}
                                className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-red-600/30 flex items-center gap-2 transition-all border-t border-white/10"
                              >
                                <NoSymbolIcon className="w-4 h-4" />
                                Ban User
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredParticipants.length === 0 && (
              <div className="text-center py-8">
                <p className="text-white/70">No participants found</p>
              </div>
            )}
          </div>
        </GlassPanel>
      </div>
    </>
  );
};

ParticipantDrawer.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  participants: PropTypes.array.isRequired,
  roomInfo: PropTypes.object,
  isAdmin: PropTypes.bool,
  onKickUser: PropTypes.func,
  onMuteUser: PropTypes.func,
  onBanUser: PropTypes.func,
  onInvite: PropTypes.func,
};

export default ParticipantDrawer;
