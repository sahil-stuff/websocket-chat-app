/**
 * ScreenShareView Component
 * 
 * Full-screen presentation mode for screen sharing
 * Shows presenter's screen with participant thumbnails
 */

import { useState } from 'react';
import PropTypes from 'prop-types';
import { 
  XMarkIcon, 
  MicrophoneIcon,
  VideoCameraIcon,
  StopIcon,
  PencilIcon,
  ArrowsPointingOutIcon,
  ArrowsPointingInIcon
} from '@heroicons/react/24/solid';
import GlassPanel from './GlassPanel';
import { getAvatarUrl } from '../../utils/avatarUtils';

const ScreenShareView = ({ 
  screenStream, 
  presenter,
  participants,
  onStopSharing,
  onClose,
  isPresenter 
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAnnotations, setShowAnnotations] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-10 backdrop-blur-xl bg-black/50 border-b border-white/10">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-white font-semibold">
                {isPresenter ? 'You are presenting' : `${presenter?.name} is presenting`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Annotation Toggle */}
            <button
              onClick={() => setShowAnnotations(!showAnnotations)}
              className={`p-2 rounded-lg transition-all ${
                showAnnotations
                  ? 'bg-[#4913ec] text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title="Annotations"
            >
              <PencilIcon className="w-5 h-5" />
            </button>

            {/* Fullscreen Toggle */}
            <button
              onClick={toggleFullscreen}
              className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
              title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? (
                <ArrowsPointingInIcon className="w-5 h-5" />
              ) : (
                <ArrowsPointingOutIcon className="w-5 h-5" />
              )}
            </button>

            {/* Stop Sharing (Presenter Only) */}
            {isPresenter && (
              <button
                onClick={onStopSharing}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg font-semibold transition-all flex items-center gap-2"
              >
                <StopIcon className="w-5 h-5" />
                Stop Sharing
              </button>
            )}

            {/* Close */}
            <button
              onClick={onClose}
              className="p-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all"
              title="Exit Presentation View"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Screen Share Display */}
      <div className="absolute inset-0 flex items-center justify-center pt-16 pb-32">
        <div className="w-full h-full flex items-center justify-center p-4">
          {screenStream ? (
            <video
              autoPlay
              playsInline
              ref={(video) => {
                if (video && screenStream && video.srcObject !== screenStream) {
                  video.srcObject = screenStream;
                }
              }}
              className="max-w-full max-h-full rounded-lg shadow-2xl"
            />
          ) : (
            <div className="text-center">
              <div className="text-6xl mb-4">🖥️</div>
              <p className="text-white/70 text-lg">Waiting for screen share...</p>
            </div>
          )}
        </div>

        {/* Annotation Overlay */}
        {showAnnotations && (
          <div className="absolute inset-0 pointer-events-none">
            <canvas className="w-full h-full" />
          </div>
        )}
      </div>

      {/* Participant Thumbnails (Bottom) */}
      <div className="absolute bottom-0 left-0 right-0 backdrop-blur-xl bg-black/50 border-t border-white/10">
        <div className="px-4 py-3">
          <div className="flex items-center gap-3 overflow-x-auto">
            {participants.map((participant) => (
              <GlassPanel
                key={participant.id}
                className="flex-shrink-0 w-32 h-24 relative"
                padding="0"
              >
                {/* Video or Avatar */}
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-purple-900/50 to-indigo-900/50 rounded-xl overflow-hidden">
                  {participant.avatar ? (
                    <img
                      src={getAvatarUrl(participant.avatar)}
                      alt={participant.name}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#4913ec] to-purple-600 flex items-center justify-center text-2xl font-bold text-white">
                      {participant.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                  )}
                </div>

                {/* Name and Status */}
                <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                  <div className="flex items-center justify-between">
                    <p className="text-white text-xs font-semibold truncate flex-1">
                      {participant.isMe ? 'You' : participant.name}
                    </p>
                    <div className="flex items-center gap-1">
                      {!participant.isMuted && (
                        <MicrophoneIcon className="w-3 h-3 text-green-400" />
                      )}
                      {participant.isVideoEnabled && (
                        <VideoCameraIcon className="w-3 h-3 text-blue-400" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Speaking Indicator */}
                {!participant.isMuted && participant.audioLevel > 0.1 && (
                  <div className="absolute inset-0 ring-2 ring-[#39ff14] rounded-xl animate-pulse" />
                )}
              </GlassPanel>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

ScreenShareView.propTypes = {
  screenStream: PropTypes.object,
  presenter: PropTypes.object,
  participants: PropTypes.array.isRequired,
  onStopSharing: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  isPresenter: PropTypes.bool
};

export default ScreenShareView;
