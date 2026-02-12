/**
 * Participant Tile Component
 * 
 * Displays individual participant in voice channel
 * Enterprise-level participant view with admin controls
 */

import { useState } from 'react';
import {
  MicrophoneIcon,
  VideoCameraIcon,
  ComputerDesktopIcon,
  HandRaisedIcon,
  EllipsisVerticalIcon,
  UserMinusIcon,
  NoSymbolIcon,
  SpeakerXMarkIcon as MuteIcon,
  ShieldCheckIcon,
  SignalIcon
} from '@heroicons/react/24/solid';
import { getAvatarUrl } from '../../utils/avatarUtils';

const ParticipantTile = ({
  participant,
  isCurrentUser = false,
  isAdmin = false,
  onKick,
  onMute,
  onPromote,
  onDemote,
  videoStream = null,
  audioLevel = 0
}) => {
  const [showMenu, setShowMenu] = useState(false);

  const getConnectionQualityColor = (quality) => {
    switch (quality) {
      case 'excellent':
        return 'text-green-400';
      case 'good':
        return 'text-blue-400';
      case 'fair':
        return 'text-yellow-400';
      case 'poor':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  const getConnectionQualityBars = (quality) => {
    switch (quality) {
      case 'excellent':
        return 4;
      case 'good':
        return 3;
      case 'fair':
        return 2;
      case 'poor':
        return 1;
      default:
        return 0;
    }
  };

  return (
    <div
      className={`relative aspect-video bg-gray-900 rounded-xl overflow-hidden group ${
        isCurrentUser ? 'ring-2 ring-green-400' : ''
      } ${audioLevel > 0.1 && !participant.isMuted ? 'ring-4 ring-green-400 ring-opacity-75' : ''}`}
    >
      {/* Video or Avatar */}
      {videoStream && participant.videoEnabled ? (
        <video
          autoPlay
          playsInline
          muted={isCurrentUser}
          className="w-full h-full object-cover"
          ref={(video) => {
            if (video && videoStream) {
              video.srcObject = videoStream;
            }
          }}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-600 to-purple-700">
          {participant.avatar ? (
            <img
              src={getAvatarUrl(participant.avatar)}
              alt={participant.displayName}
              className="w-24 h-24 rounded-full object-cover"
            />
          ) : (
            <div className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center">
              <span className="text-4xl font-bold text-white">
                {participant.displayName?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Speaking Indicator (Animated Border) */}
      {!participant.isMuted && audioLevel > 0.1 && (
        <>
          <div className="absolute inset-0 border-4 border-green-400 rounded-xl animate-pulse pointer-events-none" />
          <div className="absolute inset-0 border-2 border-green-300 rounded-xl animate-ping pointer-events-none" />
        </>
      )}

      {/* Top Overlay - Connection Quality */}
      <div className="absolute top-2 left-2 flex items-center space-x-1">
        <div className={`flex items-center space-x-0.5 ${getConnectionQualityColor(participant.connectionQuality || 'good')}`}>
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className={`w-1 rounded-full transition-all ${
                i < getConnectionQualityBars(participant.connectionQuality || 'good')
                  ? 'bg-current h-3'
                  : 'bg-white/30 h-2'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Top Right - Badges */}
      <div className="absolute top-2 right-2 flex items-center space-x-1">
        {participant.role === 'owner' && (
          <div className="px-2 py-1 bg-yellow-500 text-yellow-900 text-xs font-bold rounded">
            Owner
          </div>
        )}
        {participant.role === 'moderator' && (
          <div className="px-2 py-1 bg-blue-500 text-white text-xs font-bold rounded flex items-center space-x-1">
            <ShieldCheckIcon className="w-3 h-3" />
            <span>Mod</span>
          </div>
        )}
        {isCurrentUser && (
          <div className="px-2 py-1 bg-green-500 text-white text-xs font-bold rounded">
            You
          </div>
        )}
      </div>

      {/* Bottom Overlay - Name and Status */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
        <div className="flex items-center justify-between">
          <div className="flex-1 min-w-0">
            <p className="text-white font-medium truncate">
              {participant.displayName}
            </p>
            {participant.handle && (
              <p className="text-white/60 text-xs truncate">
                @{participant.handle}
              </p>
            )}
          </div>

          <div className="flex items-center space-x-2 ml-2">
            {/* Screen Sharing Icon */}
            {participant.screenSharing && (
              <div className="p-1.5 bg-blue-500 rounded-full">
                <ComputerDesktopIcon className="w-4 h-4 text-white" />
              </div>
            )}

            {/* Hand Raised Icon */}
            {participant.isHandRaised && (
              <div className="p-1.5 bg-yellow-500 rounded-full animate-bounce">
                <HandRaisedIcon className="w-4 h-4 text-white" />
              </div>
            )}

            {/* Muted Icon */}
            {participant.isMuted ? (
              <div className="p-1.5 bg-red-500 rounded-full">
                <MuteIcon className="w-4 h-4 text-white" />
              </div>
            ) : (
              <div className="p-1.5 bg-green-500 rounded-full">
                <MicrophoneIcon className="w-4 h-4 text-white" />
              </div>
            )}

            {/* Video Status */}
            {!participant.videoEnabled && (
              <div className="p-1.5 bg-gray-600 rounded-full">
                <VideoCameraIcon className="w-4 h-4 text-white opacity-50" />
              </div>
            )}
          </div>
        </div>

        {/* Audio Level Bar */}
        {!participant.isMuted && (
          <div className="mt-2 h-1 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-100"
              style={{ width: `${audioLevel * 100}%` }}
            />
          </div>
        )}
      </div>

      {/* Admin Controls (Hover Menu) */}
      {isAdmin && !isCurrentUser && participant.role !== 'owner' && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 bg-black/50 hover:bg-black/70 rounded-lg backdrop-blur-sm transition-all"
            >
              <EllipsisVerticalIcon className="w-5 h-5 text-white" />
            </button>

            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-gray-900 rounded-lg shadow-xl border border-white/10 z-50 overflow-hidden">
                <button
                  onClick={() => {
                    onMute(participant.id);
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-orange-500/20 flex items-center space-x-2 transition-colors"
                >
                  <MuteIcon className="w-4 h-4" />
                  <span>Mute</span>
                </button>

                {participant.role === 'moderator' ? (
                  <button
                    onClick={() => {
                      onDemote(participant.id);
                      setShowMenu(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-blue-500/20 flex items-center space-x-2 transition-colors"
                  >
                    <ShieldCheckIcon className="w-4 h-4" />
                    <span>Demote</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      onPromote(participant.id);
                      setShowMenu(false);
                    }}
                    className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-blue-500/20 flex items-center space-x-2 transition-colors"
                  >
                    <ShieldCheckIcon className="w-4 h-4" />
                    <span>Promote to Mod</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    onKick(participant.id);
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-red-500/20 flex items-center space-x-2 transition-colors border-t border-white/10"
                >
                  <UserMinusIcon className="w-4 h-4" />
                  <span>Kick</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Click outside to close menu */}
      {showMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowMenu(false)}
        />
      )}
    </div>
  );
};

export default ParticipantTile;
