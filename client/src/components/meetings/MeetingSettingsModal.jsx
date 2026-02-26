/**
 * MeetingSettingsModal Component
 * 
 * Settings modal for meetings - audio, video, general preferences
 * Matches Google Stitch Meetings design system
 */

import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import GlassModal from '../ui/GlassModal';
import toast from 'react-hot-toast';

const MeetingSettingsModal = ({ isOpen, onClose, currentSettings, onSave }) => {
  const [activeTab, setActiveTab] = useState('video');
  const [settings, setSettings] = useState({
    video: {
      camera: '',
      quality: 'hd',
      noiseSuppress: true
    },
    audio: {
      microphone: '',
      speaker: '',
      micLevel: 0
    },
    general: {
      displayName: '',
      notifications: true
    }
  });
  const [devices, setDevices] = useState({ audio: [], video: [], speaker: [] });
  const [audioLevel, setAudioLevel] = useState(0);
  const [isTesting, setIsTesting] = useState(false);
  
  const videoRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);

  // Load current settings
  useEffect(() => {
    if (currentSettings) {
      setSettings(currentSettings);
    }
  }, [currentSettings]);

  // Get available devices
  useEffect(() => {
    const getDevices = async () => {
      try {
        const deviceList = await navigator.mediaDevices.enumerateDevices();
        setDevices({
          audio: deviceList.filter(d => d.kind === 'audioinput'),
          video: deviceList.filter(d => d.kind === 'videoinput'),
          speaker: deviceList.filter(d => d.kind === 'audiooutput')
        });
      } catch (error) {
        console.error('Error getting devices:', error);
        toast.error('Failed to get media devices');
      }
    };
    if (isOpen) {
      getDevices();
    }
  }, [isOpen]);

  // Setup video preview
  useEffect(() => {
    if (!isOpen || activeTab !== 'video') return;

    const setupVideo = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: settings.video.camera || undefined }
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        return () => {
          stream.getTracks().forEach(track => track.stop());
        };
      } catch (error) {
        console.error('Error setting up video:', error);
      }
    };

    setupVideo();
  }, [isOpen, activeTab, settings.video.camera]);

  const handleTestMicrophone = async () => {
    setIsTesting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { deviceId: settings.audio.microphone || undefined }
      });

      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;

      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const checkLevel = () => {
        if (!isTesting) return;
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setAudioLevel(average / 255);
        requestAnimationFrame(checkLevel);
      };
      checkLevel();

      setTimeout(() => {
        setIsTesting(false);
        stream.getTracks().forEach(track => track.stop());
        audioContext.close();
      }, 5000);
    } catch (error) {
      console.error('Error testing microphone:', error);
      toast.error('Failed to test microphone');
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    onSave(settings);
    toast.success('Settings saved successfully');
    onClose();
  };

  const handleReset = () => {
    setSettings({
      video: { camera: '', quality: 'hd', noiseSuppress: true },
      audio: { microphone: '', speaker: '', micLevel: 0 },
      general: { displayName: '', notifications: true }
    });
    toast.success('Settings reset to defaults');
  };

  const tabs = [
    { id: 'video', label: 'Video', icon: 'videocam' },
    { id: 'audio', label: 'Audio', icon: 'mic' },
    { id: 'general', label: 'General', icon: 'person' },
    { id: 'privacy', label: 'Privacy', icon: 'shield' }
  ];

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Meeting Settings"
      size="2xl"
    >
      <div className="flex gap-6 min-h-[500px]">
        {/* Sidebar Navigation */}
        <aside className="w-48 flex flex-col gap-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                activeTab === tab.id
                  ? 'bg-primary text-white'
                  : 'hover:bg-white/5 text-slate-400 hover:text-slate-100'
              }`}
            >
              <span className="material-symbols-outlined">{tab.icon}</span>
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}

          {/* Network Status */}
          <div className="mt-auto p-4 bg-primary/10 rounded-lg border border-primary/20">
            <p className="text-xs text-primary font-semibold uppercase tracking-wider mb-2">
              Network Status
            </p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-sm font-medium text-white">Excellent</span>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1">
          {/* Video Tab */}
          {activeTab === 'video' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-1 text-white">Video Configuration</h2>
                <p className="text-slate-400 text-sm">Adjust your camera settings and preview your feed</p>
              </div>

              {/* Camera Preview */}
              <div className="relative aspect-video w-full bg-slate-800 rounded-xl overflow-hidden border border-white/10 shadow-lg">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-black/40 backdrop-blur-md rounded-lg border border-white/10">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  <span className="text-xs font-medium text-white uppercase tracking-widest">Live Preview</span>
                </div>
              </div>

              {/* Video Controls */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300">Camera Source</label>
                  <div className="relative">
                    <select
                      value={settings.video.camera}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        video: { ...prev.video, camera: e.target.value }
                      }))}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white appearance-none focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                    >
                      <option value="">Default Camera</option>
                      {devices.video.map(device => (
                        <option key={device.deviceId} value={device.deviceId}>
                          {device.label || `Camera ${device.deviceId.slice(0, 5)}`}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-3 top-3 pointer-events-none text-slate-500">
                      expand_more
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300">Video Quality</label>
                  <div className="pt-4 px-2">
                    <input
                      type="range"
                      min="0"
                      max="2"
                      value={settings.video.quality === '360p' ? 0 : settings.video.quality === 'hd' ? 1 : 2}
                      onChange={(e) => {
                        const qualities = ['360p', 'hd', '1080p'];
                        setSettings(prev => ({
                          ...prev,
                          video: { ...prev.video, quality: qualities[e.target.value] }
                        }));
                      }}
                      className="w-full h-2 bg-white/10 rounded-full appearance-none cursor-pointer accent-primary"
                    />
                    <div className="flex justify-between mt-3 text-[10px] text-slate-500 font-bold uppercase">
                      <span>360p</span>
                      <span>720p (HD)</span>
                      <span className="text-primary">1080p (FHD)</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Advanced Settings */}
              <div className="pt-6 border-t border-white/10">
                <h3 className="text-lg font-semibold mb-4 text-white">Advanced Video Settings</h3>
                <div className="flex items-center justify-between p-4 rounded-lg bg-white/5 border border-white/5">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-primary/20 rounded-lg">
                      <span className="material-symbols-outlined text-primary">noise_control_off</span>
                    </div>
                    <div>
                      <p className="font-medium text-white">AI Noise Suppression</p>
                      <p className="text-xs text-slate-500">Remove background noise automatically</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSettings(prev => ({
                      ...prev,
                      video: { ...prev.video, noiseSuppress: !prev.video.noiseSuppress }
                    }))}
                    className={`w-12 h-6 rounded-full relative transition-colors ${
                      settings.video.noiseSuppress ? 'bg-primary' : 'bg-slate-700'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                      settings.video.noiseSuppress ? 'right-1' : 'left-1'
                    }`}></div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Audio Tab */}
          {activeTab === 'audio' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-1 text-white">Audio Configuration</h2>
                <p className="text-slate-400 text-sm">Configure your microphone and speaker settings</p>
              </div>

              {/* Audio Device Selection */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300">Microphone</label>
                  <div className="relative">
                    <select
                      value={settings.audio.microphone}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        audio: { ...prev.audio, microphone: e.target.value }
                      }))}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white appearance-none focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                    >
                      <option value="">Default Microphone</option>
                      {devices.audio.map(device => (
                        <option key={device.deviceId} value={device.deviceId}>
                          {device.label || `Microphone ${device.deviceId.slice(0, 5)}`}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-3 top-3 pointer-events-none text-slate-500">
                      expand_more
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300">Speaker</label>
                  <div className="relative">
                    <select
                      value={settings.audio.speaker}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        audio: { ...prev.audio, speaker: e.target.value }
                      }))}
                      className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white appearance-none focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
                    >
                      <option value="">Default Speaker</option>
                      {devices.speaker.map(device => (
                        <option key={device.deviceId} value={device.deviceId}>
                          {device.label || `Speaker ${device.deviceId.slice(0, 5)}`}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-3 top-3 pointer-events-none text-slate-500">
                      expand_more
                    </span>
                  </div>
                </div>
              </div>

              {/* Audio Test */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-white/5 border border-white/5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">Microphone Level</span>
                    <span className="text-xs text-emerald-400 font-mono">
                      {Math.round(audioLevel * 100)}%
                    </span>
                  </div>
                  <div className="flex gap-1 h-4">
                    {[...Array(10)].map((_, i) => (
                      <div
                        key={i}
                        className={`flex-1 rounded-sm transition-colors ${
                          i < audioLevel * 10 ? 'bg-emerald-500/80' : 'bg-white/10'
                        }`}
                      ></div>
                    ))}
                  </div>
                  <button
                    onClick={handleTestMicrophone}
                    disabled={isTesting}
                    className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors border border-white/5 disabled:opacity-50"
                  >
                    {isTesting ? 'Testing...' : 'Test Microphone'}
                  </button>
                </div>

                <div className="p-4 rounded-lg bg-white/5 border border-white/5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-white">Speaker Test</span>
                    <span className="material-symbols-outlined text-sm text-slate-500">volume_up</span>
                  </div>
                  <div className="flex-1 flex items-center justify-center">
                    <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-primary w-[45%]"></div>
                    </div>
                  </div>
                  <button className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors border border-white/5">
                    Test Speaker
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* General Tab */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-1 text-white">General Preferences</h2>
                <p className="text-slate-400 text-sm">Customize your meeting experience</p>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-300">Display Name</label>
                  <input
                    type="text"
                    value={settings.general.displayName}
                    onChange={(e) => setSettings(prev => ({
                      ...prev,
                      general: { ...prev.general, displayName: e.target.value }
                    }))}
                    placeholder="Enter your display name"
                    className="w-full bg-white/5 border border-white/10 rounded-lg py-3 px-4 text-white outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-lg bg-white/5 border border-white/5">
                  <div>
                    <p className="font-medium text-white">Enable Notifications</p>
                    <p className="text-xs text-slate-500">Receive notifications for meeting events</p>
                  </div>
                  <button
                    onClick={() => setSettings(prev => ({
                      ...prev,
                      general: { ...prev.general, notifications: !prev.general.notifications }
                    }))}
                    className={`w-12 h-6 rounded-full relative transition-colors ${
                      settings.general.notifications ? 'bg-primary' : 'bg-slate-700'
                    }`}
                  >
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${
                      settings.general.notifications ? 'right-1' : 'left-1'
                    }`}></div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Privacy Tab */}
          {activeTab === 'privacy' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-1 text-white">Privacy Settings</h2>
                <p className="text-slate-400 text-sm">Control your privacy and security preferences</p>
              </div>
              <p className="text-slate-500 text-sm">Privacy settings coming soon...</p>
            </div>
          )}
        </main>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between mt-6 pt-6 border-t border-white/10">
        <p className="text-xs text-slate-500 italic">Settings are saved locally for future meetings</p>
        <div className="flex gap-3">
          <button
            onClick={handleReset}
            className="px-6 py-2.5 rounded-lg border border-white/10 hover:bg-white/5 font-semibold text-sm text-white transition-all"
          >
            Reset Defaults
          </button>
          <button
            onClick={handleSave}
            className="px-8 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-white font-bold text-sm shadow-lg shadow-primary/20 transition-all"
          >
            Save Changes
          </button>
        </div>
      </div>
    </GlassModal>
  );
};

MeetingSettingsModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  currentSettings: PropTypes.object,
  onSave: PropTypes.func.isRequired,
};

export default MeetingSettingsModal;
