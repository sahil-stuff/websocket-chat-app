/**
 * Pre-Join Screen Component
 * 
 * Allows users to set display name and preview audio/video before joining
 * Enterprise-level pre-join experience
 */

import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  MicrophoneIcon,
  VideoCameraIcon,
  Cog6ToothIcon,
  ArrowRightIcon,
  SpeakerWaveIcon
} from '@heroicons/react/24/solid';
import {
  MicrophoneIcon as MicrophoneIconOutline,
  VideoCameraIcon as VideoCameraIconOutline,
  SpeakerWaveIcon as SpeakerWaveIconOutline
} from '@heroicons/react/24/outline';
import toast from 'react-hot-toast';

const PreJoinScreen = ({ channel, onJoin, onCancel }) => {
  const { user } = useSelector((state) => state.auth);
  const [useProfileName, setUseProfileName] = useState(true);
  const [displayName, setDisplayName] = useState(user?.name || user?.handle || '');
  const [customAlias, setCustomAlias] = useState('');
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(false);
  const [audioDevices, setAudioDevices] = useState([]);
  const [videoDevices, setVideoDevices] = useState([]);
  const [speakerDevices, setSpeakerDevices] = useState([]);
  const [selectedAudioDevice, setSelectedAudioDevice] = useState('');
  const [selectedVideoDevice, setSelectedVideoDevice] = useState('');
  const [selectedSpeaker, setSelectedSpeaker] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  
  const videoRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);

  // Update display name when toggle changes
  useEffect(() => {
    if (useProfileName) {
      setDisplayName(user?.name || user?.handle || '');
    } else {
      setDisplayName(customAlias);
    }
  }, [useProfileName, customAlias, user]);

  // Get available devices
  useEffect(() => {
    getDevices();
  }, []);

  // Setup media preview
  useEffect(() => {
    if (audioEnabled || videoEnabled) {
      setupMediaPreview();
    } else {
      stopMediaPreview();
    }

    return () => stopMediaPreview();
  }, [audioEnabled, videoEnabled, selectedAudioDevice, selectedVideoDevice]);

  const getDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      
      const audio = devices.filter(d => d.kind === 'audioinput');
      const video = devices.filter(d => d.kind === 'videoinput');
      const speakers = devices.filter(d => d.kind === 'audiooutput');

      setAudioDevices(audio);
      setVideoDevices(video);
      setSpeakerDevices(speakers);

      if (audio.length > 0 && !selectedAudioDevice) {
        setSelectedAudioDevice(audio[0].deviceId);
      }
      if (video.length > 0 && !selectedVideoDevice) {
        setSelectedVideoDevice(video[0].deviceId);
      }
      if (speakers.length > 0 && !selectedSpeaker) {
        setSelectedSpeaker(speakers[0].deviceId);
      }
    } catch (error) {
      console.error('Error getting devices:', error);
      toast.error('Failed to get media devices');
    }
  };

  const setupMediaPreview = async () => {
    try {
      const constraints = {
        audio: audioEnabled ? { deviceId: selectedAudioDevice || undefined } : false,
        video: videoEnabled ? { deviceId: selectedVideoDevice || undefined } : false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      // Setup video preview
      if (videoEnabled && videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      // Setup audio level monitoring
      if (audioEnabled) {
        setupAudioMonitoring(stream);
      }
    } catch (error) {
      console.error('Error setting up media preview:', error);
      toast.error('Failed to access camera/microphone');
    }
  };

  const setupAudioMonitoring = (stream) => {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioContext.createAnalyser();
    const source = audioContext.createMediaStreamSource(stream);
    
    source.connect(analyser);
    analyser.fftSize = 256;

    audioContextRef.current = audioContext;
    analyserRef.current = analyser;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const updateLevel = () => {
      if (!analyserRef.current) return;
      
      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      setAudioLevel(average / 255);

      requestAnimationFrame(updateLevel);
    };

    updateLevel();
  };

  const stopMediaPreview = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setAudioLevel(0);
  };

  const handleJoin = async () => {
    const finalDisplayName = useProfileName ? (user?.name || user?.handle || '') : customAlias.trim();
    
    if (!finalDisplayName) {
      toast.error('Please enter a display name');
      return;
    }

    setIsLoading(true);

    try {
      await onJoin({
        displayName: finalDisplayName,
        audioEnabled,
        videoEnabled,
        audioDeviceId: selectedAudioDevice,
        videoDeviceId: selectedVideoDevice,
        speakerDeviceId: selectedSpeaker
      });
    } catch (error) {
      console.error('Error joining channel:', error);
      toast.error('Failed to join channel');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-600 via-purple-600 to-indigo-700 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        {/* Main Card */}
        <div className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-black/20 px-6 py-4 border-b border-white/10">
            <h2 className="text-2xl font-bold text-white">Ready to join?</h2>
            <p className="text-white/70 text-sm mt-1">{channel?.name}</p>
          </div>

          <div className="p-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Left: Preview */}
              <div>
                {/* Video/Avatar Preview */}
                <div className="relative aspect-video bg-gray-900 rounded-xl overflow-hidden mb-4">
                  {videoEnabled ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-center">
                        <div className="w-24 h-24 bg-gradient-to-br from-violet-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
                          <span className="text-4xl font-bold text-white">
                            {displayName?.[0]?.toUpperCase() || 'U'}
                          </span>
                        </div>
                        <p className="text-white/70 text-sm">Camera is off</p>
                      </div>
                    </div>
                  )}

                  {/* Audio Level Indicator */}
                  {audioEnabled && (
                    <div className="absolute bottom-4 left-4 right-4">
                      <div className="bg-black/50 backdrop-blur-sm rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-100"
                          style={{ width: `${audioLevel * 100}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Controls */}
                <div className="flex items-center justify-center space-x-3">
                  <button
                    onClick={() => setAudioEnabled(!audioEnabled)}
                    className={`p-4 rounded-xl transition-all ${
                      audioEnabled
                        ? 'bg-white/20 hover:bg-white/30 text-white'
                        : 'bg-red-500 hover:bg-red-600 text-white'
                    }`}
                    title={audioEnabled ? 'Mute' : 'Unmute'}
                  >
                    {audioEnabled ? (
                      <MicrophoneIcon className="w-6 h-6" />
                    ) : (
                      <MicrophoneIconOutline className="w-6 h-6" />
                    )}
                  </button>

                  <button
                    onClick={() => setVideoEnabled(!videoEnabled)}
                    className={`p-4 rounded-xl transition-all ${
                      videoEnabled
                        ? 'bg-white/20 hover:bg-white/30 text-white'
                        : 'bg-red-500 hover:bg-red-600 text-white'
                    }`}
                    title={videoEnabled ? 'Turn off camera' : 'Turn on camera'}
                  >
                    {videoEnabled ? (
                      <VideoCameraIcon className="w-6 h-6" />
                    ) : (
                      <VideoCameraIconOutline className="w-6 h-6" />
                    )}
                  </button>

                  <button
                    onClick={() => setShowSettings(!showSettings)}
                    className="p-4 rounded-xl bg-white/20 hover:bg-white/30 text-white transition-all"
                    title="Settings"
                  >
                    <Cog6ToothIcon className="w-6 h-6" />
                  </button>
                </div>
              </div>

              {/* Right: Settings */}
              <div className="space-y-4">
                {/* Name Selection Toggle */}
                <div className="bg-black/20 rounded-xl p-4">
                  <label className="block text-white font-medium mb-3">
                    How do you want to appear?
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="radio"
                        checked={useProfileName}
                        onChange={() => setUseProfileName(true)}
                        className="w-4 h-4 text-violet-500"
                      />
                      <span className="text-white">Use my profile name</span>
                      <span className="text-white/70 text-sm">({user?.name || user?.handle})</span>
                    </label>
                    <label className="flex items-center space-x-3 cursor-pointer">
                      <input
                        type="radio"
                        checked={!useProfileName}
                        onChange={() => setUseProfileName(false)}
                        className="w-4 h-4 text-violet-500"
                      />
                      <span className="text-white">Enter a custom alias</span>
                    </label>
                  </div>
                </div>

                {/* Display Name Input */}
                {!useProfileName && (
                  <div>
                    <label className="block text-white font-medium mb-2">
                      Custom Alias
                    </label>
                    <input
                      type="text"
                      value={customAlias}
                      onChange={(e) => setCustomAlias(e.target.value)}
                      placeholder="Enter your alias"
                      maxLength={50}
                      className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                    <p className="text-white/50 text-xs mt-1">
                      This is how others will see you
                    </p>
                  </div>
                )}

                {useProfileName && (
                  <div className="bg-green-500/20 border border-green-500/30 rounded-xl p-3">
                    <p className="text-green-200 text-sm flex items-center space-x-2">
                      <span>✓</span>
                      <span>Joining as: <strong>{user?.name || user?.handle}</strong></span>
                    </p>
                  </div>
                )}

                {/* Device Settings */}
                {showSettings && (
                  <div className="space-y-3 bg-black/20 rounded-xl p-4">
                    <h3 className="text-white font-medium flex items-center space-x-2">
                      <Cog6ToothIcon className="w-5 h-5" />
                      <span>Device Settings</span>
                    </h3>

                    {/* Microphone */}
                    <div>
                      <label className="block text-white/70 text-sm mb-1">
                        Microphone
                      </label>
                      <select
                        value={selectedAudioDevice}
                        onChange={(e) => setSelectedAudioDevice(e.target.value)}
                        className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        {audioDevices.map((device) => (
                          <option key={device.deviceId} value={device.deviceId}>
                            {device.label || `Microphone ${device.deviceId.slice(0, 5)}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Camera */}
                    <div>
                      <label className="block text-white/70 text-sm mb-1">
                        Camera
                      </label>
                      <select
                        value={selectedVideoDevice}
                        onChange={(e) => setSelectedVideoDevice(e.target.value)}
                        className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        {videoDevices.map((device) => (
                          <option key={device.deviceId} value={device.deviceId}>
                            {device.label || `Camera ${device.deviceId.slice(0, 5)}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Speaker */}
                    <div>
                      <label className="block text-white/70 text-sm mb-1">
                        Speaker
                      </label>
                      <select
                        value={selectedSpeaker}
                        onChange={(e) => setSelectedSpeaker(e.target.value)}
                        className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        {speakerDevices.map((device) => (
                          <option key={device.deviceId} value={device.deviceId}>
                            {device.label || `Speaker ${device.deviceId.slice(0, 5)}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Channel Info */}
                <div className="bg-black/20 rounded-xl p-4">
                  <h3 className="text-white font-medium mb-2">Channel Info</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between text-white/70">
                      <span>Participants:</span>
                      <span className="text-white">{channel?.memberCount || 0}/{channel?.maxParticipants || 100}</span>
                    </div>
                    <div className="flex justify-between text-white/70">
                      <span>Category:</span>
                      <span className="text-white">{channel?.category || 'General'}</span>
                    </div>
                    {channel?.isLocked && (
                      <div className="flex items-center space-x-2 text-yellow-400">
                        <span>🔒</span>
                        <span>Channel is locked</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex space-x-3 pt-4">
                  <button
                    onClick={onCancel}
                    className="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-medium transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleJoin}
                    disabled={isLoading || (!useProfileName && !customAlias.trim())}
                    className="flex-1 px-6 py-3 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 text-white rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                  >
                    {isLoading ? (
                      <span>Joining...</span>
                    ) : (
                      <>
                        <span>Join Now</span>
                        <ArrowRightIcon className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PreJoinScreen;
