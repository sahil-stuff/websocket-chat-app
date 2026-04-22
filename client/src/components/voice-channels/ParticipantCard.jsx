import { useState } from 'react';
import GlassCard from '../ui/GlassCard';
import Avatar from '../common/Avatar';

/**
 * ParticipantCard Component
 * 
 * Individual participant display with glassmorphism styling
 * Features:
 * - Avatar with speaking animation (pulsing ring)
 * - Name and role badge
 * - Audio level bars (5 bars)
 * - Status icons (muted, video, screen share)
 * - Moderation buttons (if user can moderate)
 * - Smooth animations
 * 
 * @param {Object} participant - Participant data
 * @param {boolean} isSpeaking - Whether participant is currently speaking
 * @param {number} audioLevel - Audio level (0-1)
 * @param {boolean} canModerate - Whether current user can moderate
 * @param {Function} onMute - Mute participant callback
 * @param {Function} onKick - Kick participant callback
 * @param {Function} onPromote - Promote to moderator callback
 */
export default function ParticipantCard({
  participant,
  isSpeaking = false,
  audioLevel = 0,
  canModerate = false,
  onMute,
  onKick,
  onPromote
}) {
  const [showMenu, setShowMenu] = useState(false);

  // Calculate audio level bars (5 bars)
  const getAudioBars = () => {
    const bars = 5;
    const activeBars = Math.ceil(audioLevel * bars);
    return Array.from({ length: bars }, (_, i) => i < activeBars);
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'owner':
        return {
          text: 'Owner',
          bgClass: 'bg-yellow-500/20',
          textClass: 'text-yellow-600 dark:text-yellow-400',
          icon: 'crown'
        };
      case 'moderator':
        return {
          text: 'Mod',
          bgClass: 'bg-blue-500/20',
          textClass: 'text-blue-600 dark:text-blue-400',
          icon: 'shield'
        };
      default:
        return null;
    }
  };

  const roleBadge = getRoleBadge(participant.role);

  return (
    <GlassCard className="p-4 relative group" hover={false}>
      {/* Speaking Animation - Pulsing Ring */}
      {isSpeaking && (
        <>
          <div className="absolute inset-0 rounded-[20px] border-2 border-green-500 animate-pulse pointer-events-none" />
          <div className="absolute inset-0 rounded-[20px] border-2 border-green-400 animate-ping pointer-events-none opacity-75" />
        </>
      )}

      <div className="flex items-center gap-4">
        {/* Avatar with Speaking Ring */}
        <div className="relative flex-shrink-0">
          <div className={`absolute inset-0 rounded-full ${isSpeaking ? 'ring-4 ring-green-500 ring-opacity-50 animate-pulse' : ''}`} />
          <Avatar 
            user={participant} 
            size="lg" 
            showOnlineStatus={true}
          />
        </div>

        {/* Participant Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="text-base font-semibold text-slate-900 dark:text-white truncate">
              {participant.name || participant.handle}
            </h4>
            {roleBadge && (
              <span className={`px-2 py-0.5 rounded-full ${roleBadge.bgClass} ${roleBadge.textClass} text-xs font-medium flex items-center gap-1`}>
                <span className="material-symbols-outlined text-xs">{roleBadge.icon}</span>
                {roleBadge.text}
              </span>
            )}
          </div>

          {/* Audio Level Bars */}
          <div className="flex items-center gap-1 mb-2">
            {getAudioBars().map((active, index) => (
              <div
                key={index}
                className={`w-1 rounded-full transition-all duration-150 ${
                  active 
                    ? 'bg-green-500 h-3' 
                    : 'bg-slate-300 dark:bg-slate-600 h-2'
                }`}
              />
            ))}
          </div>

          {/* Status Icons */}
          <div className="flex items-center gap-2">
            {/* Muted Status */}
            {participant.isMuted ? (
              <div className="flex items-center gap-1 text-red-500" title="Muted">
                <span className="material-symbols-outlined text-sm">mic_off</span>
                <span className="text-xs">Muted</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-green-500" title="Unmuted">
                <span className="material-symbols-outlined text-sm">mic</span>
                <span className="text-xs">Active</span>
              </div>
            )}

            {/* Video Status */}
            {participant.videoEnabled && (
              <div className="flex items-center gap-1 text-blue-500" title="Video on">
                <span className="material-symbols-outlined text-sm">videocam</span>
              </div>
            )}

            {/* Screen Share Status */}
            {participant.screenSharing && (
              <div className="flex items-center gap-1 text-purple-500" title="Sharing screen">
                <span className="material-symbols-outlined text-sm">screen_share</span>
              </div>
            )}

            {/* Hand Raised */}
            {participant.isHandRaised && (
              <div className="flex items-center gap-1 text-yellow-500 animate-bounce" title="Hand raised">
                <span className="material-symbols-outlined text-sm">pan_tool</span>
              </div>
            )}
          </div>
        </div>

        {/* Moderation Buttons */}
        {canModerate && participant.role !== 'owner' && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 rounded-xl bg-white/20 dark:bg-white/10 hover:bg-white/30 dark:hover:bg-white/20 transition-all duration-300"
              title="More options"
            >
              <span className="material-symbols-outlined text-slate-700 dark:text-slate-300">
                more_vert
              </span>
            </button>

            {/* Dropdown Menu */}
            {showMenu && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-48 backdrop-blur-xl bg-white/90 dark:bg-black/90 border border-white/20 dark:border-white/10 rounded-xl shadow-glass z-50 overflow-hidden">
                  {!participant.isMuted && onMute && (
                    <button
                      onClick={() => {
                        onMute(participant._id);
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-3 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-orange-500/20 transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base">mic_off</span>
                      Mute
                    </button>
                  )}

                  {participant.role !== 'moderator' && onPromote && (
                    <button
                      onClick={() => {
                        onPromote(participant._id);
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-3 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-blue-500/20 transition-colors flex items-center gap-2"
                    >
                      <span className="material-symbols-outlined text-base">shield</span>
                      Promote to Mod
                    </button>
                  )}

                  {onKick && (
                    <button
                      onClick={() => {
                        onKick(participant._id);
                        setShowMenu(false);
                      }}
                      className="w-full px-4 py-3 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-500/20 transition-colors flex items-center gap-2 border-t border-white/20 dark:border-white/10"
                    >
                      <span className="material-symbols-outlined text-base">person_remove</span>
                      Kick
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </GlassCard>
  );
}
