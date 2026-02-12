/**
 * RecordingControls Component
 * 
 * Controls for starting, pausing, and stopping channel recording
 * Admin/Owner only
 * 
 * @module components/voice/RecordingControls
 */

import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';

const RecordingControls = ({ 
  channelId, 
  isRecording, 
  isPaused,
  recordingDuration,
  onStartRecording,
  onPauseRecording,
  onResumeRecording,
  onStopRecording
}) => {
  const [duration, setDuration] = useState(recordingDuration || 0);

  useEffect(() => {
    if (isRecording && !isPaused) {
      const interval = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [isRecording, isPaused]);

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (!isRecording) {
    return (
      <button
        onClick={onStartRecording}
        className="flex items-center space-x-2 px-3 sm:px-4 py-2.5 sm:py-3 bg-red-500/90 hover:bg-red-600 text-white rounded-lg font-medium transition-all transform hover:scale-105 border border-red-400/50 shadow-lg shadow-red-500/30"
        title="Start Recording"
      >
        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-white rounded-full" />
        <span className="text-sm">Record</span>
      </button>
    );
  }

  return (
    <div className="flex items-center space-x-2 sm:space-x-3 bg-red-500/20 backdrop-blur-md border border-red-500/40 rounded-lg px-3 sm:px-4 py-2">
      {/* Recording Indicator */}
      <div className="flex items-center space-x-1.5 sm:space-x-2">
        <span className="w-2.5 h-2.5 sm:w-3 sm:h-3 bg-red-500 rounded-full animate-pulse shadow-lg shadow-red-500/50" />
        <span className="text-red-400 font-bold text-xs sm:text-sm">REC</span>
      </div>

      {/* Duration */}
      <span className="text-white font-mono font-medium text-xs sm:text-sm">
        {formatDuration(duration)}
      </span>

      {/* Controls */}
      <div className="flex items-center space-x-1.5 sm:space-x-2">
        {isPaused ? (
          <button
            onClick={onResumeRecording}
            className="p-1.5 sm:p-2 bg-green-500/90 hover:bg-green-600 text-white rounded-lg transition-all transform hover:scale-105 border border-green-400/50"
            title="Resume Recording"
          >
            <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
            </svg>
          </button>
        ) : (
          <button
            onClick={onPauseRecording}
            className="p-1.5 sm:p-2 bg-yellow-500/90 hover:bg-yellow-600 text-white rounded-lg transition-all transform hover:scale-105 border border-yellow-400/50"
            title="Pause Recording"
          >
            <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zM12.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
            </svg>
          </button>
        )}

        <button
          onClick={onStopRecording}
          className="p-1.5 sm:p-2 bg-red-600/90 hover:bg-red-700 text-white rounded-lg transition-all transform hover:scale-105 border border-red-500/50"
          title="Stop Recording"
        >
          <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="currentColor" viewBox="0 0 20 20">
            <rect x="5" y="5" width="10" height="10" rx="1" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default RecordingControls;
