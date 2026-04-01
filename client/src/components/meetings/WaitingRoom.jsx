/**
 * WaitingRoom Component
 * 
 * Pre-join lobby for meetings - Zoom/Google Meet style
 * Allows users to test camera/mic before joining
 * Redesigned to match Google Stitch Meetings design system
 */

import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';

const WaitingRoom = ({ roomInfo, onJoin, onCancel }) => {
  const [isMicEnabled, setIsMicEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [audioLevel, setAudioLevel] = useState(0);
  const [devices, setDevices] = useState({ audio: [], video: [], speaker: [] });
  const [selectedDevices, setSelectedDevices] = useState({
    audio: '',
    video: '',
    speaker: ''
  });
  const [showSettings, setShowSettings] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const videoRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const streamRef = useRef(null);

  // Get available devices
  useEffect(() => {
    const getDevices = async () => {
      try {
        const deviceList = await navigator.mediaDevices.enumerateDevices();
        const audioDevices = deviceList.filter(d => d.kind === 'audioinput');
        const videoDevices = deviceList.filter(d => d.kind === 'videoinput');
        const speakerDevices = deviceList.filter(d => d.kind === 'audiooutput');
        
        setDevices({
          audio: audioDevices,
          video: videoDevices,
          speaker: speakerDevices
        });

        // Set default devices
        if (audioDevices.length > 0 && !selectedDevices.audio) {
          setSelectedDevices(prev => ({ ...prev, audio: audioDevices[0].deviceId }));
        }
        if (videoDevices.length > 0 && !selectedDevices.video) {
          setSelectedDevices(prev => ({ ...prev, video: videoDevices[0].deviceId }));
        }
        if (speakerDevices.length > 0 && !selectedDevices.speaker) {
          setSelectedDevices(prev => ({ ...prev, speaker: speakerDevices[0].deviceId }));
        }
      } catch (error) {
        console.error('Error getting devices:', error);
        toast.error('Failed to get media devices');
      } finally {
        setIsLoading(false);
      }
    };
    getDevices();
  }, []);

  // Setup media stream
  useEffect(() => {
    const setupStream = async () => {
      try {
        const constraints = {
          audio: isMicEnabled ? (selectedDevices.audio ? { deviceId: selectedDevices.audio } : true) : false,
          video: isVideoEnabled ? (selectedDevices.video ? { deviceId: selectedDevices.video } : true) : false
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        streamRef.current = stream;

        // Setup video
        if (isVideoEnabled && videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        // Setup audio level monitoring
        if (isMicEnabled) {
          const audioContext = new (window.AudioContext || window.webkitAudioContext)();
          const analyser = audioContext.createAnalyser();
          const source = audioContext.createMediaStreamSource(stream);
          source.connect(analyser);
          analyser.fftSize = 256;

          audioContextRef.current = audioContext;
          analyserRef.current = analyser;

          // Monitor audio level
          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const checkLevel = () => {
            analyser.getByteFrequencyData(dataArray);
            const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
            setAudioLevel(average / 255);
            requestAnimationFrame(checkLevel);
          };
          checkLevel();
        }
      } catch (error) {
        console.error('Error setting up stream:', error);
        toast.error('Failed to access camera/microphone');
      }
    };

    setupStream();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [isMicEnabled, isVideoEnabled, selectedDevices]);

  const handleJoin = () => {
    onJoin({
      isMicEnabled,
      isVideoEnabled,
      stream: streamRef.current
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-white/20 border-t-[#4913ec]"></div>
          <p className="text-white/70 mt-4">Setting up devices...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 flex items-center justify-center p-4">
      {/* Background Decoration */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/20 blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-primary/10 blur-[120px]"></div>
      </div>

      {/* Main Container */}
      <div className="relative z-10 w-full max-w-5xl backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-8 py-6 border-b border-white/10">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">
                {roomInfo?.name || 'Join Meeting'}
              </h1>
              <div className="flex items-center gap-4 mt-2 text-sm text-slate-400">
                <span className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">groups</span>
                  {roomInfo?.memberCount || 0} participants
                </span>
                {roomInfo?.category && (
                  <span className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">category</span>
                    {roomInfo.category}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={onCancel}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <span className="material-symbols-outlined text-white/70">close</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Video Preview - Takes 2 columns */}
            <div className="lg:col-span-2">
              <div className="relative aspect-video bg-slate-800 rounded-xl overflow-hidden border border-white/10 shadow-lg">
                {isVideoEnabled ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                    <div className="text-center">
                      <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
                        <span className="material-symbols-outlined text-5xl text-primary">person</span>
                      </div>
                      <p className="text-white/70">Camera is off</p>
                    </div>
                  </div>
                )}
                
                {/* Live Preview Badge */}
                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-black/40 backdrop-blur-md rounded-lg border border-white/10">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  <span className="text-xs font-medium text-white uppercase tracking-widest">Preview</span>
                </div>

                {/* Audio Level Indicator */}
                {isMicEnabled && (
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="flex items-center gap-3 px-4 py-2 bg-black/40 backdrop-blur-md rounded-lg border border-white/10">
                      <span className="material-symbols-outlined text-sm text-white">mic</span>
                      <div className="flex-1 h-2 bg-white/20 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 transition-all duration-100"
                          style={{ width: `${audioLevel * 100}%` }}
                        />
                      </div>
                      <span className="text-xs text-white/70 font-mono">{Math.round(audioLevel * 100)}%</span>
                    </div>
                  </div>
                )}

                {/* Controls Overlay */}
                <div className="absolute bottom-4 right-4 flex gap-2">
                  <button
                    onClick={() => setIsMicEnabled(!isMicEnabled)}
                    className={`p-3 rounded-lg backdrop-blur-md border transition-all ${
                      isMicEnabled
                        ? 'bg-white/10 border-white/20 hover:bg-white/20'
                        : 'bg-red-500/90 border-red-500 hover:bg-red-600'
                    }`}
                  >
                    <span className="material-symbols-outlined text-white">
                      {isMicEnabled ? 'mic' : 'mic_off'}
                    </span>
                  </button>
                  <button
                    onClick={() => setIsVideoEnabled(!isVideoEnabled)}
                    className={`p-3 rounded-lg backdrop-blur-md border transition-all ${
                      isVideoEnabled
                        ? 'bg-white/10 border-white/20 hover:bg-white/20'
                        : 'bg-red-500/90 border-red-500 hover:bg-red-600'
                    }`}
                  >
                    <span className="material-symbols-outlined text-white">
                      {isVideoEnabled ? 'videocam' : 'videocam_off'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Settings Panel - Takes 1 column */}
            <div className="space-y-4">
              <div className="backdrop-blur-[12px] bg-white/5 border border-white/10 rounded-xl p-6">
                <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary">settings</span>
                  Device Settings
                </h3>
                
                <div className="space-y-4">
                  {/* Microphone Selection */}
                  <div>
                    <label className="text-sm font-medium text-slate-300 mb-2 block">Microphone</label>
                    <div className="relative">
                      <select
                        value={selectedDevices.audio}
                        onChange={(e) => setSelectedDevices(prev => ({ ...prev, audio: e.target.value }))}
                        className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-3 text-white text-sm appearance-none focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                      >
                        {devices.audio.map(device => (
                          <option key={device.deviceId} value={device.deviceId} className="bg-slate-800">
                            {device.label || `Microphone ${device.deviceId.slice(0, 5)}`}
                          </option>
                        ))}
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-slate-500 text-sm">
                        expand_more
                      </span>
                    </div>
                  </div>

                  {/* Camera Selection */}
                  <div>
                    <label className="text-sm font-medium text-slate-300 mb-2 block">Camera</label>
                    <div className="relative">
                      <select
                        value={selectedDevices.video}
                        onChange={(e) => setSelectedDevices(prev => ({ ...prev, video: e.target.value }))}
                        className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-3 text-white text-sm appearance-none focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                      >
                        {devices.video.map(device => (
                          <option key={device.deviceId} value={device.deviceId} className="bg-slate-800">
                            {device.label || `Camera ${device.deviceId.slice(0, 5)}`}
                          </option>
                        ))}
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-slate-500 text-sm">
                        expand_more
                      </span>
                    </div>
                  </div>

                  {/* Speaker Selection */}
                  <div>
                    <label className="text-sm font-medium text-slate-300 mb-2 block">Speaker</label>
                    <div className="relative">
                      <select
                        value={selectedDevices.speaker}
                        onChange={(e) => setSelectedDevices(prev => ({ ...prev, speaker: e.target.value }))}
                        className="w-full bg-white/5 border border-white/10 rounded-lg py-2.5 px-3 text-white text-sm appearance-none focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                      >
                        {devices.speaker.map(device => (
                          <option key={device.deviceId} value={device.deviceId} className="bg-slate-800">
                            {device.label || `Speaker ${device.deviceId.slice(0, 5)}`}
                          </option>
                        ))}
                      </select>
                      <span className="material-symbols-outlined absolute right-3 top-2.5 pointer-events-none text-slate-500 text-sm">
                        expand_more
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Connection Quality */}
              <div className="backdrop-blur-[12px] bg-primary/10 border border-primary/20 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                  <div>
                    <p className="text-xs text-primary font-semibold uppercase tracking-wider">Network Status</p>
                    <p className="text-sm font-medium text-white">Excellent Connection</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 py-6 border-t border-white/10 bg-white/5 flex items-center justify-between">
          <p className="text-xs text-slate-500 italic">
            Your camera and microphone will be {isMicEnabled ? 'on' : 'off'} when you join
          </p>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              className="px-6 py-2.5 rounded-lg border border-white/10 hover:bg-white/5 font-semibold text-sm text-white transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handleJoin}
              className="px-8 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-white font-bold text-sm shadow-lg shadow-primary/20 transition-all"
            >
              Join Meeting
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

WaitingRoom.propTypes = {
  roomInfo: PropTypes.object,
  onJoin: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default WaitingRoom;
