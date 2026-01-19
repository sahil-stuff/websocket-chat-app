import React, { useState, useRef, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import messageService from '../../services/messageService';

const VoiceRecorder = ({ chatId, onSendAudio, onCancel, className = '' }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioURL, setAudioURL] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerIntervalRef = useRef(null);
  const streamRef = useRef(null);

  const MAX_DURATION = 300; // 5 minutes in seconds

  // Format time as MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Start recording timer
  const startTimer = () => {
    timerIntervalRef.current = setInterval(() => {
      setRecordingTime((prevTime) => {
        const newTime = prevTime + 1;
        if (newTime >= MAX_DURATION) {
          stopRecording();
          toast.success('Maximum recording time reached (5 minutes)');
        }
        return newTime;
      });
    }, 1000);
  };

  // Stop recording timer
  const stopTimer = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  };

  // Check browser support
  const checkBrowserSupport = () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast.error('Your browser does not support audio recording');
      return false;
    }
    if (!window.MediaRecorder) {
      toast.error('MediaRecorder API is not supported in your browser');
      return false;
    }
    return true;
  };

  // Get supported audio format
  const getSupportedMimeType = () => {
    const types = [
      'audio/webm',
      'audio/webm;codecs=opus',
      'audio/ogg;codecs=opus',
      'audio/mp4',
      'audio/mpeg',
    ];

    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return 'audio/webm'; // fallback
  };

  // Start recording
  const startRecording = async () => {
    if (!checkBrowserSupport()) return;

    try {
      // Request microphone permission
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        } 
      });

      streamRef.current = stream;

      const mimeType = getSupportedMimeType();
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const audioUrl = URL.createObjectURL(audioBlob);
        setAudioBlob(audioBlob);
        setAudioURL(audioUrl);
        setShowPreview(true);
        
        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          streamRef.current = null;
        }
      };

      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        toast.error('Recording error occurred');
        handleCancel();
      };

      mediaRecorder.start(100); // Collect data every 100ms
      setIsRecording(true);
      setRecordingTime(0);
      startTimer();
      toast.success('Recording started');

    } catch (error) {
      console.error('Error starting recording:', error);
      
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        toast.error('Microphone permission denied. Please allow microphone access.');
      } else if (error.name === 'NotFoundError') {
        toast.error('No microphone found. Please connect a microphone.');
      } else {
        toast.error('Failed to start recording. Please try again.');
      }
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      stopTimer();
    }
  };

  // Pause recording
  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      stopTimer();
      toast('Recording paused', { icon: '⏸️' });
    }
  };

  // Resume recording
  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      startTimer();
      toast('Recording resumed', { icon: '▶️' });
    }
  };

  // Handle cancel
  const handleCancel = () => {
    stopTimer();
    
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (audioURL) {
      URL.revokeObjectURL(audioURL);
    }
    
    setIsRecording(false);
    setIsPaused(false);
    setRecordingTime(0);
    setAudioBlob(null);
    setAudioURL(null);
    setShowPreview(false);
    audioChunksRef.current = [];
    
    if (onCancel) {
      onCancel();
    }
  };

  // Handle send
  const handleSend = async () => {
    if (!audioBlob) {
      toast.error('No audio to send');
      return;
    }

    try {
      setIsUploading(true);

      // Create a File object from the Blob
      const fileName = `voice-message-${Date.now()}.${audioBlob.type.split('/')[1].split(';')[0]}`;
      const audioFile = new File([audioBlob], fileName, { type: audioBlob.type });

      // Upload audio using messageService
      const response = await messageService.uploadAudio(audioFile);

      if (response.success && response.data) {
        // Call the onSendAudio callback with the audio data
        if (onSendAudio) {
          await onSendAudio({
            audioUrl: response.data.url || response.data.audioUrl,
            duration: recordingTime,
            fileSize: audioBlob.size,
            mimeType: audioBlob.type,
          });
        }

        toast.success('Voice message sent!');
        handleCancel(); // Reset the recorder
      } else {
        throw new Error(response.message || 'Upload failed');
      }

    } catch (error) {
      console.error('Error uploading audio:', error);
      toast.error('Failed to send voice message. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTimer();
      
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      if (audioURL) {
        URL.revokeObjectURL(audioURL);
      }
    };
  }, []);

  // Auto-start recording when component mounts (optional)
  // Uncomment if you want auto-start behavior
  // useEffect(() => {
  //   if (!isRecording && !showPreview) {
  //     startRecording();
  //   }
  // }, []);

  return (
    <div className={`voice-recorder ${className}`}>
      {/* Recording Interface */}
      {!showPreview && (
        <div className="voice-recorder-container">
          {!isRecording ? (
            <button
              onClick={startRecording}
              className="btn-start-recording"
              aria-label="Start recording"
            >
              <svg className="icon-mic" viewBox="0 0 24 24" width="24" height="24">
                <path fill="currentColor" d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path fill="currentColor" d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
              </svg>
              <span>Start Recording</span>
            </button>
          ) : (
            <div className="recording-active">
              {/* Modal Overlay */}
              <div className="recording-overlay">
                <div className="recording-modal">
                  {/* Recording Indicator */}
                  <div className="recording-indicator">
                    <span className="recording-dot"></span>
                    <span className="recording-text">
                      {isPaused ? 'Paused' : 'Recording'}
                    </span>
                  </div>

                  {/* Timer */}
                  <div className="recording-timer">
                    {formatTime(recordingTime)}
                    <span className="timer-max">/ {formatTime(MAX_DURATION)}</span>
                  </div>

                  {/* Waveform Animation */}
                  <div className="waveform-container">
                    <div className="waveform">
                      {[...Array(20)].map((_, i) => (
                        <div 
                          key={i} 
                          className="waveform-bar"
                          style={{ animationDelay: `${i * 0.05}s` }}
                        ></div>
                      ))}
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="recording-controls">
                    <button
                      onClick={handleCancel}
                      className="btn-cancel"
                      aria-label="Cancel recording"
                    >
                      <svg viewBox="0 0 24 24" width="24" height="24">
                        <path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                      </svg>
                      <span>Cancel</span>
                    </button>

                    {!isPaused ? (
                      <button
                        onClick={pauseRecording}
                        className="btn-pause"
                        aria-label="Pause recording"
                      >
                        <svg viewBox="0 0 24 24" width="24" height="24">
                          <path fill="currentColor" d="M6 4h4v16H6V4zm8 0h4v16h-4V4z"/>
                        </svg>
                        <span>Pause</span>
                      </button>
                    ) : (
                      <button
                        onClick={resumeRecording}
                        className="btn-resume"
                        aria-label="Resume recording"
                      >
                        <svg viewBox="0 0 24 24" width="24" height="24">
                          <path fill="currentColor" d="M8 5v14l11-7z"/>
                        </svg>
                        <span>Resume</span>
                      </button>
                    )}

                    <button
                      onClick={stopRecording}
                      className="btn-stop"
                      aria-label="Stop recording"
                    >
                      <svg viewBox="0 0 24 24" width="24" height="24">
                        <path fill="currentColor" d="M6 6h12v12H6z"/>
                      </svg>
                      <span>Stop</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Audio Preview */}
      {showPreview && audioURL && (
        <div className="audio-preview-container">
          <div className="audio-preview-modal">
            <h3 className="preview-title">Preview Voice Message</h3>
            
            <div className="preview-info">
              <span className="preview-duration">Duration: {formatTime(recordingTime)}</span>
              <span className="preview-size">Size: {(audioBlob.size / 1024).toFixed(1)} KB</span>
            </div>

            <audio 
              src={audioURL} 
              controls 
              className="audio-player"
              preload="metadata"
            />

            <div className="preview-controls">
              <button
                onClick={handleCancel}
                className="btn-cancel"
                disabled={isUploading}
              >
                <svg viewBox="0 0 24 24" width="20" height="20">
                  <path fill="currentColor" d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
                </svg>
                <span>Discard</span>
              </button>

              <button
                onClick={handleSend}
                className="btn-send"
                disabled={isUploading}
              >
                {isUploading ? (
                  <>
                    <div className="spinner"></div>
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <svg viewBox="0 0 24 24" width="20" height="20">
                      <path fill="currentColor" d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
                    </svg>
                    <span>Send</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .voice-recorder {
          position: relative;
        }

        .voice-recorder-container {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .btn-start-recording {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 20px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 24px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
        }

        .btn-start-recording:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(102, 126, 234, 0.5);
        }

        .btn-start-recording:active {
          transform: translateY(0);
        }

        .icon-mic {
          width: 20px;
          height: 20px;
        }

        /* Recording Overlay */
        .recording-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.85);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .recording-modal {
          background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
          border-radius: 24px;
          padding: 40px;
          max-width: 500px;
          width: 90%;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          animation: slideUp 0.4s ease;
        }

        @keyframes slideUp {
          from {
            transform: translateY(30px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }

        /* Recording Indicator */
        .recording-indicator {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-bottom: 24px;
        }

        .recording-dot {
          width: 12px;
          height: 12px;
          background: #ef4444;
          border-radius: 50%;
          animation: pulse 1.5s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.3);
            opacity: 0.7;
          }
        }

        .recording-text {
          color: #ef4444;
          font-weight: 600;
          font-size: 16px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        /* Timer */
        .recording-timer {
          text-align: center;
          font-size: 48px;
          font-weight: 700;
          color: #ffffff;
          margin-bottom: 32px;
          font-family: 'Courier New', monospace;
          letter-spacing: 2px;
        }

        .timer-max {
          font-size: 16px;
          color: #94a3b8;
          margin-left: 8px;
        }

        /* Waveform */
        .waveform-container {
          margin-bottom: 32px;
        }

        .waveform {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          height: 80px;
          padding: 0 20px;
        }

        .waveform-bar {
          width: 4px;
          background: linear-gradient(to top, #667eea, #764ba2);
          border-radius: 4px;
          animation: waveform 1s ease-in-out infinite;
          opacity: 0.7;
        }

        @keyframes waveform {
          0%, 100% {
            height: 20px;
          }
          50% {
            height: 60px;
          }
        }

        .waveform-bar:nth-child(odd) {
          animation-direction: alternate-reverse;
        }

        /* Controls */
        .recording-controls {
          display: flex;
          gap: 12px;
          justify-content: center;
          flex-wrap: wrap;
        }

        .recording-controls button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          border: none;
          border-radius: 12px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          min-width: 120px;
          justify-content: center;
        }

        .btn-cancel {
          background: #ef4444;
          color: white;
        }

        .btn-cancel:hover {
          background: #dc2626;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
        }

        .btn-pause,
        .btn-resume {
          background: #f59e0b;
          color: white;
        }

        .btn-pause:hover,
        .btn-resume:hover {
          background: #d97706;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(245, 158, 11, 0.4);
        }

        .btn-stop {
          background: #10b981;
          color: white;
        }

        .btn-stop:hover {
          background: #059669;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
        }

        .recording-controls button svg {
          width: 20px;
          height: 20px;
        }

        /* Audio Preview */
        .audio-preview-container {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.85);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 9999;
          animation: fadeIn 0.3s ease;
        }

        .audio-preview-modal {
          background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
          border-radius: 24px;
          padding: 32px;
          max-width: 500px;
          width: 90%;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
          animation: slideUp 0.4s ease;
        }

        .preview-title {
          color: #ffffff;
          font-size: 24px;
          font-weight: 700;
          margin-bottom: 20px;
          text-align: center;
        }

        .preview-info {
          display: flex;
          justify-content: space-around;
          margin-bottom: 20px;
          padding: 12px;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
        }

        .preview-duration,
        .preview-size {
          color: #94a3b8;
          font-size: 14px;
          font-weight: 500;
        }

        .audio-player {
          width: 100%;
          margin-bottom: 24px;
          border-radius: 8px;
          outline: none;
        }

        .audio-player::-webkit-media-controls-panel {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }

        .preview-controls {
          display: flex;
          gap: 12px;
          justify-content: center;
        }

        .preview-controls button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 28px;
          border: none;
          border-radius: 12px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
          flex: 1;
          justify-content: center;
        }

        .preview-controls .btn-cancel {
          background: #64748b;
          color: white;
        }

        .preview-controls .btn-cancel:hover:not(:disabled) {
          background: #475569;
          transform: translateY(-2px);
        }

        .preview-controls .btn-send {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .preview-controls .btn-send:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 16px rgba(102, 126, 234, 0.5);
        }

        .preview-controls button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .preview-controls button svg {
          width: 20px;
          height: 20px;
        }

        .spinner {
          width: 16px;
          height: 16px;
          border: 2px solid rgba(255, 255, 255, 0.3);
          border-top-color: white;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        /* Mobile Responsive */
        @media (max-width: 640px) {
          .recording-modal,
          .audio-preview-modal {
            padding: 24px;
            width: 95%;
          }

          .recording-timer {
            font-size: 36px;
          }

          .preview-title {
            font-size: 20px;
          }

          .recording-controls,
          .preview-controls {
            flex-direction: column;
          }

          .recording-controls button,
          .preview-controls button {
            width: 100%;
          }

          .waveform {
            height: 60px;
          }

          .waveform-bar {
            width: 3px;
          }
        }
      `}</style>
    </div>
  );
};

export default VoiceRecorder;
