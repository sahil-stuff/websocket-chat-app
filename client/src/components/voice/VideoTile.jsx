/**
 * VideoTile Component
 * 
 * Displays participant video stream or avatar placeholder
 * 
 * @module components/voice/VideoTile
 */

import { useRef, useEffect } from 'react';
import { getAvatarUrl } from '../../utils/avatarUtils';

const VideoTile = ({ 
  stream, 
  participant, 
  isMuted, 
  isSpeaking, 
  isVideoEnabled,
  className = ''
}) => {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream && isVideoEnabled) {
      videoRef.current.srcObject = stream;
    }
  }, [stream, isVideoEnabled]);

  return (
    <div className={`relative w-full h-full bg-gray-900 rounded-lg overflow-hidden ${className}`}>
      {isVideoEnabled && stream ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted={participant.isMe}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-600 to-purple-700">
          {participant.avatar ? (
            <img
              src={getAvatarUrl(participant.avatar)}
              alt={participant.name}
              className="w-24 h-24 rounded-full object-cover"
            />
          ) : (
            <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center">
              <span className="text-4xl font-bold text-white">
                {participant.name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Speaking Indicator */}
      {isSpeaking && !isMuted && (
        <div className="absolute inset-0 border-4 border-green-400 rounded-lg animate-pulse pointer-events-none" />
      )}

      {/* Name Overlay */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3">
        <div className="flex items-center justify-between">
          <span className="text-white font-medium text-sm truncate">
            {participant.isMe ? 'You' : participant.name}
          </span>
          <div className="flex items-center space-x-1">
            {isMuted && (
              <span className="text-red-400">
                🔇
              </span>
            )}
            {!isVideoEnabled && (
              <span className="text-gray-400">
                📹
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoTile;
