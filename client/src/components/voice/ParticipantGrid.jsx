import { useMemo } from 'react';
import { getAvatarUrl } from '../../utils/avatarUtils';
import ConnectionQualityIndicator from './ConnectionQualityIndicator';

const ParticipantGrid = ({ participants, currentUserId, raisedHands = new Set() }) => {
  // Calculate grid layout based on participant count
  const gridLayout = useMemo(() => {
    const count = participants.length;
    
    if (count === 1) return { cols: 1, rows: 1, class: 'grid-cols-1' };
    if (count === 2) return { cols: 2, rows: 1, class: 'grid-cols-2' };
    if (count <= 4) return { cols: 2, rows: 2, class: 'grid-cols-2' };
    if (count <= 6) return { cols: 3, rows: 2, class: 'grid-cols-3' };
    if (count <= 9) return { cols: 3, rows: 3, class: 'grid-cols-3' };
    if (count <= 12) return { cols: 4, rows: 3, class: 'grid-cols-4' };
    if (count <= 16) return { cols: 4, rows: 4, class: 'grid-cols-4' };
    return { cols: 5, rows: 4, class: 'grid-cols-5' };
  }, [participants.length]);

  return (
    <div className={`grid ${gridLayout.class} gap-3 w-full h-full p-4`}>
      {participants.map((participant) => {
        const isMe = participant.id === currentUserId;
        const hasHandRaised = raisedHands.has(participant.id);
        const isSpeaking = !participant.isMuted && participant.audioLevel > 0.1;

        return (
          <div
            key={participant.id}
            className={`
              relative rounded-xl overflow-hidden bg-gradient-to-br from-gray-800 to-gray-900
              border-4 transition-all duration-200
              ${isSpeaking 
                ? 'border-green-400 shadow-[0_0_30px_rgba(74,222,128,0.6)]' 
                : isMe
                ? 'border-[#0d59f2] shadow-[0_0_20px_rgba(13,89,242,0.4)]'
                : 'border-white/10'
              }
              ${hasHandRaised ? 'ring-4 ring-yellow-400 ring-offset-2 ring-offset-gray-900' : ''}
            `}
          >
            {/* Video or Avatar */}
            <div className="w-full h-full flex items-center justify-center">
              {participant.videoStream ? (
                <video
                  autoPlay
                  playsInline
                  muted={isMe}
                  className="w-full h-full object-cover"
                  ref={(video) => {
                    if (video && participant.videoStream) {
                      video.srcObject = participant.videoStream;
                    }
                  }}
                />
              ) : participant.avatar ? (
                <img
                  src={getAvatarUrl(participant.avatar)}
                  alt={participant.name}
                  className="w-1/2 h-1/2 rounded-full object-cover"
                />
              ) : (
                <div className="w-1/2 h-1/2 rounded-full bg-gradient-to-br from-[#0d59f2] to-purple-600 flex items-center justify-center text-6xl font-bold text-white">
                  {participant.name?.[0]?.toUpperCase() || 'U'}
                </div>
              )}
            </div>

            {/* Speaking Indicator - Animated Border */}
            {isSpeaking && (
              <>
                <div className="absolute inset-0 border-4 border-green-400 rounded-xl animate-pulse pointer-events-none" />
                <div className="absolute inset-0 border-4 border-green-400/50 rounded-xl animate-ping pointer-events-none" />
              </>
            )}

            {/* Hand Raised Indicator */}
            {hasHandRaised && (
              <div className="absolute top-2 right-2 text-4xl animate-bounce z-10">
                ✋
              </div>
            )}

            {/* Name Overlay */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {/* Microphone Status */}
                  <div className={`flex-shrink-0 ${participant.isMuted ? 'text-red-400' : 'text-green-400'}`}>
                    {participant.isMuted ? '🔇' : '🎤'}
                  </div>

                  {/* Name */}
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold truncate text-sm">
                      {isMe ? 'You' : participant.name}
                      {participant.isOwner && (
                        <span className="ml-2 px-1.5 py-0.5 bg-yellow-500 text-yellow-900 text-xs font-bold rounded">
                          Owner
                        </span>
                      )}
                    </p>
                    {!isMe && participant.handle && (
                      <p className="text-white/60 text-xs truncate">
                        @{participant.handle}
                      </p>
                    )}
                  </div>

                  {/* Connection Quality */}
                  <div className="flex-shrink-0">
                    <ConnectionQualityIndicator quality="good" size="sm" />
                  </div>
                </div>
              </div>

              {/* Audio Level Bar */}
              {!participant.isMuted && (
                <div className="mt-2 h-1.5 bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-100"
                    style={{ width: `${Math.min((participant.audioLevel || 0) * 100, 100)}%` }}
                  />
                </div>
              )}
            </div>

            {/* Camera Off Indicator */}
            {!participant.videoStream && (
              <div className="absolute top-2 left-2 px-2 py-1 bg-black/60 rounded text-white/80 text-xs font-medium">
                Camera Off
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default ParticipantGrid;
