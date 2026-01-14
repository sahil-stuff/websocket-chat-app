import { useState, useRef, useEffect } from 'react';
import {
  MicrophoneIcon,
  StopIcon,
  PaperAirplaneIcon,
  XMarkIcon,
  PlayIcon,
  PauseIcon
} from '@heroicons/react/24/solid';

const VoiceRecorder = ({ onSend, onCancel }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const mediaRecorder = useRef(null);
  const audioChunks = useRef([]);
  const timerInterval = useRef(null);
  const audioRef = useRef(null);

  useEffect(() => {
    return () => {
      stopRecording();
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    };
  }, []);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      mediaRecorder.current = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      
      audioChunks.current = [];

      mediaRecorder.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunks.current.push(event.data);
        }
      };

      mediaRecorder.current.onstop = () => {
        const blob = new Blob(audioChunks.current, { type: 'audio/webm;codecs=opus' });
        setAudioBlob(blob);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.current.start();
      setIsRecording(true);

      // Start timer
      timerInterval.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
      
    } catch (error) {
      console.error('Error accessing microphone:', error);
      alert('Failed to access microphone. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorder.current && mediaRecorder.current.state !== 'inactive') {
      mediaRecorder.current.stop();
      setIsRecording(false);
      
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    }
  };

  const pauseRecording = () => {
    if (mediaRecorder.current && mediaRecorder.current.state === 'recording') {
      mediaRecorder.current.pause();
      setIsPaused(true);
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    }
  };

  const resumeRecording = () => {
    if (mediaRecorder.current && mediaRecorder.current.state === 'paused') {
      mediaRecorder.current.resume();
      setIsPaused(false);
      
      timerInterval.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    }
  };

  const playAudio = () => {
    if (audioRef.current) {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const pauseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleSend = () => {
    if (audioBlob) {
      onSend(audioBlob, recordingTime);
    }
  };

  const handleCancel = () => {
    stopRecording();
    setAudioBlob(null);
    setRecordingTime(0);
    onCancel();
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    startRecording();
  }, []);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full border dark:border-gray-700">
        <div className="text-center mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {audioBlob ? 'Preview Recording' : 'Recording Voice Message'}
          </h3>
          <p className="text-3xl font-mono text-blue-600 dark:text-blue-400">
            {formatTime(recordingTime)}
          </p>
        </div>

        {/* Waveform Visualization (Placeholder) */}
        <div className="mb-6 h-20 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
          {isRecording && !isPaused ? (
            <div className="flex items-center gap-1">
              {[...Array(20)].map((_, i) => (
                <div
                  key={i}
                  className="w-1 bg-blue-500 dark:bg-blue-400 rounded-full animate-pulse"
                  style={{
                    height: `${Math.random() * 60 + 20}px`,
                    animationDelay: `${i * 0.1}s`
                  }}
                />
              ))}
            </div>
          ) : audioBlob ? (
            <audio
              ref={audioRef}
              src={URL.createObjectURL(audioBlob)}
              onEnded={() => setIsPlaying(false)}
              className="w-full"
            />
          ) : (
            <div className="text-gray-400 dark:text-gray-500 text-sm">Recording paused</div>
          )}
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-4 mb-4">
          {!audioBlob ? (
            <>
              {/* Pause/Resume */}
              {isRecording && (
                <button
                  onClick={isPaused ? resumeRecording : pauseRecording}
                  className="p-4 rounded-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
                  title={isPaused ? 'Resume' : 'Pause'}
                >
                  {isPaused ? (
                    <PlayIcon className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                  ) : (
                    <PauseIcon className="w-6 h-6 text-gray-700 dark:text-gray-300" />
                  )}
                </button>
              )}

              {/* Stop */}
              <button
                onClick={stopRecording}
                className="p-6 rounded-full bg-red-500 hover:bg-red-600 transition-colors"
                title="Stop Recording"
              >
                <StopIcon className="w-8 h-8 text-white" />
              </button>
            </>
          ) : (
            <>
              {/* Play/Pause Preview */}
              <button
                onClick={isPlaying ? pauseAudio : playAudio}
                className="p-4 rounded-full bg-blue-500 hover:bg-blue-600 transition-colors"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <PauseIcon className="w-6 h-6 text-white" />
                ) : (
                  <PlayIcon className="w-6 h-6 text-white" />
                )}
              </button>
            </>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={handleCancel}
            className="btn-secondary flex-1 flex items-center justify-center gap-2"
          >
            <XMarkIcon className="w-5 h-5" />
            Cancel
          </button>
          
          {audioBlob && (
            <button
              onClick={handleSend}
              className="btn-primary flex-1 flex items-center justify-center gap-2"
            >
              <PaperAirplaneIcon className="w-5 h-5" />
              Send
            </button>
          )}
        </div>

        {/* Instructions */}
        {!audioBlob && (
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center mt-4">
            {isRecording
              ? 'Click stop when you\'re done recording'
              : 'Recording will start automatically'}
          </p>
        )}
      </div>
    </div>
  );
};

export default VoiceRecorder;
