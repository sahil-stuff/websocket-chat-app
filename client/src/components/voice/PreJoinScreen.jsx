import { useState, useEffect, useRef } from 'react';
import { VideoCameraIcon, MicrophoneIcon, SpeakerWaveIcon } from '@heroicons/react/24/solid';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { getAvatarUrl } from '../../utils/avatarUtils';

const PreJoinScreen = ({ user, channelInfo, onJoin, onCancel }) => {
  const [alias, setAlias] = useState(user?.name || user?.handle || '');
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [isCameraEnabled, setIsCameraEnabled] = useState(false);
  const [audioStream, setAudioStream] = useState(null);
  const [videoStream, setVideoStream] = useState(null);
  const [audioLevel, setAudioLevel] = useState(0);
  
  const videoRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);

  // Initialize media streams
  useEffect(() => {
    initializeMedia();
    return () => {
      cleanup();
    };
  }, []);

  // Update video display
  useEffect(() => {
    if (videoRef.current && videoStream) {
      videoRef.current.srcObject = videoStream;
    }
  }, [videoStream]);

  // Monitor audio level
  useEffect(() => {
    if (audioStream && isMicEnabled) {
      startAudioMonitoring();
    } else {
      stopAudioMonitoring();
    }
    return () => stopAudioMonitoring();
  }, [audioStream, isMicEnabled]);

  const initializeMedia = async () => {
    try {
      // Get audio stream
      const audio = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });
      setAudioStream(audio);
    } catch (error) {
      console.error('Error accessing microphone:', error);
    }
  };

  const startAudioMonitoring = () => {
    if (!audioStream) return;

    try {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContextRef.current.createMediaStreamSource(audioStream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      source.connect(analyserRef.current);

      const checkAudioLevel = () => {
        if (!analyserRef.current) return;

        const bufferLength = analyserRef.current.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyserRef.current.getByteFrequencyData(dataArray);

        const average = dataArray.reduce((a, b) => a + b) / bufferLength / 255;
        setAudioLevel(average);

        animationFrameRef.current = requestAnimationFrame(checkAudioLevel);
      };

      checkAudioLevel();
    } catch (error) {
      console.error('Error monitoring audio:', error);
    }
  };

  const stopAudioMonitoring = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  };

  const toggleMicrophone = () => {
    if (audioStream) {
      const audioTrack = audioStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMicEnabled(audioTrack.enabled);
      }
    }
  };

  const toggleCamera = async () => {
    if (isCameraEnabled) {
      // Turn off camera
      if (videoStream) {
        videoStream.getTracks().forEach(track => track.stop());
        setVideoStream(null);
      }
      setIsCameraEnabled(false);
    } else {
      // Turn on camera
      try {
        const video = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 }
          },
          audio: false
        });
        setVideoStream(video);
        setIsCameraEnabled(true);
      } catch (error) {
        console.error('Error accessing camera:', error);
      }
    }
  };

  const cleanup = () => {
    stopAudioMonitoring();
    if (audioStream) {
      audioStream.getTracks().forEach(track => track.stop());
    }
    if (videoStream) {
      videoStream.getTracks().forEach(track => track.stop());
    }
  };

  const handleJoin = () => {
    // Don't cleanup streams - pass them to the room
    onJoin({
      alias: alias.trim() || user?.name || user?.handle || 'Guest',
      audioStream,
      videoStream,
      isMicEnabled,
      isCameraEnabled
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-8 shadow-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            Join Voice Channel
          </h1>
          <p className="text-white/70">
            {channelInfo?.name || 'Voice Room'}
          </p>
        </div>

        {/* Video Preview */}
        <div className="mb-6 relative">
          <div className="aspect-video bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl overflow-hidden relative">
            {isCameraEnabled && videoStream ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                {user?.avatar ? (
                  <img
                    src={getAvatarUrl(user.avatar)}
                    alt={alias}
                    className="w-32 h-32 rounded-full object-cover border-4 border-white/20"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-full bg-gradient-to-br from-[#0d59f2] to-purple-600 flex items-center justify-center text-5xl font-bold text-white border-4 border-white/20">
                    {alias?.[0]?.toUpperCase() || 'U'}
                  </div>
                )}
              </div>
            )}

            {/* Audio Level Indicator */}
            {isMicEnabled && audioLevel > 0.02 && (
              <div className="absolute bottom-4 left-4 right-4">
                <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-100"
                    style={{ width: `${Math.min(audioLevel * 100, 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Muted Indicator */}
            {!isMicEnabled && (
              <div className="absolute top-4 right-4 px-3 py-1.5 bg-red-500/90 rounded-lg text-white text-sm font-medium flex items-center gap-2">
                <span>🔇</span>
                <span>Muted</span>
              </div>
            )}
          </div>
        </div>

        {/* Alias Input */}
        <div className="mb-6">
          <label className="block text-white font-medium mb-2">
            Display Name
          </label>
          <Input
            type="text"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            placeholder="Enter your name"
            className="w-full"
          />
          <p className="text-white/60 text-sm mt-2">
            This is how others will see you in the voice channel
          </p>
        </div>

        {/* Media Controls */}
        <div className="flex items-center justify-center gap-4 mb-8">
          <button
            onClick={toggleMicrophone}
            className={`p-4 rounded-full transition-all transform hover:scale-105 ${
              isMicEnabled
                ? 'bg-white/20 hover:bg-white/30 text-white'
                : 'bg-red-500 hover:bg-red-600 text-white'
            }`}
            title={isMicEnabled ? 'Mute Microphone' : 'Unmute Microphone'}
          >
            <MicrophoneIcon className="w-6 h-6" />
          </button>

          <button
            onClick={toggleCamera}
            className={`p-4 rounded-full transition-all transform hover:scale-105 ${
              isCameraEnabled
                ? 'bg-[#0d59f2] hover:bg-[#0d59f2]/80 text-white'
                : 'bg-white/20 hover:bg-white/30 text-white'
            }`}
            title={isCameraEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
          >
            <VideoCameraIcon className="w-6 h-6" />
          </button>

          <button
            className="p-4 rounded-full bg-white/20 hover:bg-white/30 text-white transition-all transform hover:scale-105"
            title="Speaker Settings"
          >
            <SpeakerWaveIcon className="w-6 h-6" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          <Button
            variant="secondary"
            onClick={onCancel}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleJoin}
            disabled={!alias.trim()}
            className="flex-1"
          >
            Join Now
          </Button>
        </div>

        {/* Info */}
        <div className="mt-6 text-center text-white/60 text-sm">
          <p>Make sure your microphone and camera are working properly</p>
        </div>
      </div>
    </div>
  );
};

export default PreJoinScreen;
