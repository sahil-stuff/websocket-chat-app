import React, { useState } from 'react';
import {
  MicrophoneIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  PhoneXMarkIcon,
  ChatBubbleLeftIcon,
  ChevronUpIcon,
  ChevronDownIcon,
  VideoCameraIcon,
  ComputerDesktopIcon,
  StopIcon,
  UserGroupIcon,
  SpeakerXMarkIcon as MuteIcon,
  NoSymbolIcon,
  ViewColumnsIcon,
  SparklesIcon
} from '@heroicons/react/24/solid';
import HandRaiseButton from './HandRaiseButton';
import ReactionsPanel from './ReactionsPanel';
import RecordingControls from './RecordingControls';

/**
 * MobileVoiceControls Component
 * 
 * Touch-first bottom control bar for mobile viewports. Features a 1-tap expandable drawer
 * so mobile users have instant access to all features (Mute, Spatial, Reactions, Hand raise,
 * Video, Screen share, Admin RBAC, etc.) without UI wrapping issues.
 */
export default function MobileVoiceControls({
  isAudioEnabled,
  toggleMute,
  isSpeakerEnabled,
  toggleSpeaker,
  isVideoEnabled,
  onToggleVideo,
  isScreenSharing,
  onStartScreenShare,
  onStopScreenShare,
  isHandRaised,
  onToggleHandRaise,
  onReaction,
  showChat,
  onToggleChat,
  onOpenBottomSheet,
  onLeaveRoom,
  viewMode,
  onToggleViewMode,
  isAdmin,
  onMuteAll,
  onEndChannel,
  channelId,
  isRecording,
  isPaused,
  recordingDuration,
  onStartRecording,
  onPauseRecording,
  onResumeRecording,
  onStopRecording,
  sessionDuration,
  formatDuration
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-slate-950/95 backdrop-blur-2xl border-t border-violet-500/30 shadow-2xl">
      {/* Expandable Top Drawer */}
      {isExpanded && (
        <div className="p-4 border-b border-white/10 bg-slate-900/90 space-y-4 animate-slide-up">
          {/* Section 1: Secondary Media & Features */}
          <div className="grid grid-cols-4 gap-2">
            {/* Camera */}
            <button
              onClick={onToggleVideo}
              className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1 border transition-all min-h-[56px] ${
                isVideoEnabled
                  ? 'bg-blue-600 text-white border-blue-400 shadow-lg'
                  : 'bg-white/10 text-white/80 border-white/10'
              }`}
            >
              <VideoCameraIcon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{isVideoEnabled ? 'Cam On' : 'Cam Off'}</span>
            </button>

            {/* Screen Share */}
            <button
              onClick={isScreenSharing ? onStopScreenShare : onStartScreenShare}
              className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1 border transition-all min-h-[56px] ${
                isScreenSharing
                  ? 'bg-blue-600 text-white border-blue-400 shadow-lg'
                  : 'bg-white/10 text-white/80 border-white/10'
              }`}
            >
              <ComputerDesktopIcon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{isScreenSharing ? 'Sharing' : 'Share'}</span>
            </button>

            {/* View Mode (Grid vs Spatial) */}
            <button
              onClick={() => onToggleViewMode(viewMode === 'grid' ? 'spatial' : 'grid')}
              className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1 border transition-all min-h-[56px] ${
                viewMode === 'spatial'
                  ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg'
                  : 'bg-white/10 text-white/80 border-white/10'
              }`}
            >
              <SparklesIcon className="w-5 h-5 text-amber-300" />
              <span className="text-[10px] font-bold">{viewMode === 'spatial' ? 'Spatial 2D' : 'Grid'}</span>
            </button>

            {/* Play Ludo Launcher */}
            <button
              data-testid="play-ludo-btn"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  window.location.href = `/ludo?channel=${channelId || ''}`;
                }
              }}
              className="p-3 rounded-2xl flex flex-col items-center justify-center gap-1 border transition-all min-h-[56px] bg-gradient-to-br from-amber-500/20 to-red-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30"
            >
              <SparklesIcon className="w-5 h-5 text-amber-400" />
              <span className="text-[10px] font-bold">Play Ludo</span>
            </button>

            {/* Hand Raise */}
            <div className="flex flex-col items-center justify-center bg-white/10 border border-white/10 rounded-2xl p-1 min-h-[56px]">
              <HandRaiseButton isHandRaised={isHandRaised} onToggle={onToggleHandRaise} />
              <span className="text-[10px] font-bold text-white/80 mt-1">Hand</span>
            </div>
          </div>

          {/* Section 2: Reactions */}
          <div className="flex items-center justify-between bg-white/5 p-2 rounded-2xl border border-white/10">
            <span className="text-xs font-bold text-white/70 ml-2">Reactions:</span>
            <ReactionsPanel onReaction={onReaction} />
          </div>

          {/* Section 3: Admin Controls */}
          {isAdmin && (
            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex gap-2">
                <button
                  onClick={onMuteAll}
                  className="flex-1 py-3 px-4 bg-orange-600/90 hover:bg-orange-700 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 border border-orange-400/40 shadow-lg min-h-[48px]"
                >
                  <MuteIcon className="w-4 h-4" />
                  <span>Mute All</span>
                </button>

                <button
                  onClick={onEndChannel}
                  className="flex-1 py-3 px-4 bg-red-700/90 hover:bg-red-800 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 border border-red-500/40 shadow-lg min-h-[48px]"
                >
                  <NoSymbolIcon className="w-4 h-4" />
                  <span>End Channel</span>
                </button>
              </div>

              <div className="bg-white/5 p-2 rounded-2xl border border-white/10 flex justify-center">
                <RecordingControls
                  channelId={channelId}
                  isRecording={isRecording}
                  isPaused={isPaused}
                  recordingDuration={recordingDuration}
                  onStartRecording={onStartRecording}
                  onPauseRecording={onPauseRecording}
                  onResumeRecording={onResumeRecording}
                  onStopRecording={onStopRecording}
                />
              </div>
            </div>
          )}

          {/* Session Timer */}
          <div className="text-center text-xs font-semibold text-white/60">
            Call Duration: {formatDuration(sessionDuration)}
          </div>
        </div>
      )}

      {/* Primary Fixed Controls Bar */}
      <div className="px-3 py-3 flex items-center justify-between gap-2">
        {/* Speaker Toggle */}
        <button
          onClick={toggleSpeaker}
          className={`p-3 rounded-2xl border transition-all min-h-[48px] min-w-[48px] flex items-center justify-center ${
            isSpeakerEnabled
              ? 'bg-white/10 border-white/20 text-white'
              : 'bg-red-500/30 border-red-400/40 text-red-300'
          }`}
          title={isSpeakerEnabled ? 'Mute Speaker' : 'Unmute Speaker'}
        >
          {isSpeakerEnabled ? (
            <SpeakerWaveIcon className="w-5 h-5" />
          ) : (
            <SpeakerXMarkIcon className="w-5 h-5" />
          )}
        </button>

        {/* Primary Mute Toggle (Center & Prominent) */}
        <button
          onClick={toggleMute}
          className={`flex-1 py-3 px-4 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 border shadow-xl transition-all min-h-[48px] ${
            isAudioEnabled
              ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-400 text-white shadow-emerald-500/30'
              : 'bg-red-500 hover:bg-red-600 border-red-400 text-white shadow-red-500/30'
          }`}
        >
          <MicrophoneIcon className="w-5 h-5" />
          <span>{isAudioEnabled ? 'Muted: Off' : 'Muted: ON'}</span>
        </button>

        {/* Chat Toggle */}
        <button
          onClick={onToggleChat}
          className={`p-3 rounded-2xl border transition-all min-h-[48px] min-w-[48px] flex items-center justify-center ${
            showChat
              ? 'bg-violet-600 border-violet-400 text-white shadow-lg'
              : 'bg-white/10 border-white/20 text-white'
          }`}
          title="Toggle Chat"
        >
          <ChatBubbleLeftIcon className="w-5 h-5" />
        </button>

        {/* Participants Sheet */}
        <button
          onClick={onOpenBottomSheet}
          className="p-3 rounded-2xl bg-white/10 border border-white/20 text-white min-h-[48px] min-w-[48px] flex items-center justify-center"
          title="Participants & Log"
        >
          <UserGroupIcon className="w-5 h-5" />
        </button>

        {/* Expand Drawer Toggle */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className={`p-3 rounded-2xl border transition-all min-h-[48px] min-w-[48px] flex items-center justify-center ${
            isExpanded
              ? 'bg-indigo-600 border-indigo-400 text-white'
              : 'bg-white/10 border-white/20 text-white'
          }`}
          title="More options"
        >
          {isExpanded ? (
            <ChevronDownIcon className="w-5 h-5" />
          ) : (
            <ChevronUpIcon className="w-5 h-5" />
          )}
        </button>

        {/* Leave Room */}
        <button
          onClick={onLeaveRoom}
          className="p-3 rounded-2xl bg-red-600/90 border border-red-400/50 text-white font-bold min-h-[48px] min-w-[48px] flex items-center justify-center shadow-lg"
          title="Leave Room"
        >
          <PhoneXMarkIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
