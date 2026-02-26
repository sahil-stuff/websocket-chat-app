/**
 * Audio Settings Tab Component
 */

import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';

const AudioSettings = ({ settings, onChange }) => {
  const [audioDevices, setAudioDevices] = useState({ microphones: [], speakers: [] });
  const [testingMic, setTestingMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  useEffect(() => {
    loadAudioDevices();
  }, []);

  const loadAudioDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const microphones = devices.filter(d => d.kind === 'audioinput');
      const speakers = devices.filter(d => d.kind === 'audiooutput');
      setAudioDevices({ microphones, speakers });
    } catch (error) {
      console.error('Error loading audio devices:', error);
      toast.error('Failed to load audio devices');
    }
  };

  const testMicrophone = async () => {
    setTestingMic(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const microphone = audioContext.createMediaStreamSource(stream);
      microphone.connect(analyser);
      analyser.fftSize = 256;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const checkLevel = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setMicLevel(Math.min(100, average * 2));
      };

      const interval = setInterval(checkLevel, 100);

      setTimeout(() => {
        clearInterval(interval);
        stream.getTracks().forEach(track => track.stop());
        audioContext.close();
        setTestingMic(false);
        setMicLevel(0);
      }, 5000);

      toast.success('Speak now to test your microphone');
    } catch (error) {
      console.error('Error testing microphone:', error);
      toast.error('Failed to test microphone');
      setTestingMic(false);
    }
  };

  const testSpeaker = () => {
    const audio = new Audio('/sounds/test-sound.mp3');
    audio.volume = settings.micVolume / 100;
    audio.play().catch(() => {
      toast.error('Failed to play test sound');
    });
    toast.success('Playing test sound');
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Audio Settings</h3>
        <p className="text-sm text-slate-400 mb-6">
          Configure your microphone and speaker settings
        </p>
      </div>

      {/* Microphone Selection */}
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Microphone
        </label>
        <select
          value={settings.microphone}
          onChange={(e) => onChange('microphone', e.target.value)}
          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary transition-colors"
        >
          <option value="default">Default Microphone</option>
          {audioDevices.microphones.map(device => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Microphone ${device.deviceId.slice(0, 8)}`}
            </option>
          ))}
        </select>
      </div>

      {/* Microphone Test */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="block text-sm font-medium text-slate-300">
            Test Microphone
          </label>
          <button
            onClick={testMicrophone}
            disabled={testingMic}
            className="px-3 py-1.5 bg-primary/20 text-primary border border-primary/30 rounded-lg text-xs font-medium hover:bg-primary/30 transition-colors disabled:opacity-50"
          >
            {testingMic ? 'Testing...' : 'Test'}
          </button>
        </div>
        <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-green-500 to-primary transition-all duration-100"
            style={{ width: `${micLevel}%` }}
          />
        </div>
      </div>

      {/* Microphone Volume */}
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Microphone Volume: {settings.micVolume}%
        </label>
        <input
          type="range"
          min="0"
          max="100"
          value={settings.micVolume}
          onChange={(e) => onChange('micVolume', parseInt(e.target.value))}
          className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer slider"
        />
      </div>

      {/* Speaker Selection */}
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Speaker
        </label>
        <select
          value={settings.speaker}
          onChange={(e) => onChange('speaker', e.target.value)}
          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary transition-colors"
        >
          <option value="default">Default Speaker</option>
          {audioDevices.speakers.map(device => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Speaker ${device.deviceId.slice(0, 8)}`}
            </option>
          ))}
        </select>
        <button
          onClick={testSpeaker}
          className="mt-2 px-3 py-1.5 bg-primary/20 text-primary border border-primary/30 rounded-lg text-xs font-medium hover:bg-primary/30 transition-colors"
        >
          Test Speaker
        </button>
      </div>

      {/* Advanced Audio Settings */}
      <div className="pt-4 border-t border-slate-700/50">
        <h4 className="text-sm font-semibold text-white mb-4">Advanced Settings</h4>
        
        <div className="space-y-3">
          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Echo Cancellation
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Reduce echo and feedback</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.echoCancellation}
                onChange={(e) => onChange('echoCancellation', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Noise Suppression
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Filter background noise</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.noiseSuppression}
                onChange={(e) => onChange('noiseSuppression', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>

          <label className="flex items-center justify-between cursor-pointer group">
            <div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
                Auto Gain Control
              </span>
              <p className="text-xs text-slate-500 mt-0.5">Automatically adjust volume</p>
            </div>
            <div className="relative">
              <input
                type="checkbox"
                checked={settings.autoGainControl}
                onChange={(e) => onChange('autoGainControl', e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
};

AudioSettings.propTypes = {
  settings: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired
};

export default AudioSettings;
