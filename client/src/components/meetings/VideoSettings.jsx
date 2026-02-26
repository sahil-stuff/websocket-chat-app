/**
 * Video Settings Tab Component
 */

import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';

const VideoSettings = ({ settings, onChange }) => {
  const [cameras, setCameras] = useState([]);
  const [previewStream, setPreviewStream] = useState(null);
  const videoRef = useRef(null);

  useEffect(() => {
    loadCameras();
    startPreview();
    return () => stopPreview();
  }, []);

  useEffect(() => {
    if (videoRef.current && previewStream) {
      videoRef.current.srcObject = previewStream;
    }
  }, [previewStream]);

  const loadCameras = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(d => d.kind === 'videoinput');
      setCameras(videoDevices);
    } catch (error) {
      console.error('Error loading cameras:', error);
      toast.error('Failed to load cameras');
    }
  };

  const startPreview = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          deviceId: settings.camera !== 'default' ? { exact: settings.camera } : undefined,
          width: { ideal: settings.resolution === '1080p' ? 1920 : 1280 },
          height: { ideal: settings.resolution === '1080p' ? 1080 : 720 },
          frameRate: { ideal: settings.frameRate }
        }
      });
      setPreviewStream(stream);
    } catch (error) {
      console.error('Error starting preview:', error);
      toast.error('Failed to start camera preview');
    }
  };

  const stopPreview = () => {
    if (previewStream) {
      previewStream.getTracks().forEach(track => track.stop());
      setPreviewStream(null);
    }
  };

  const handleCameraChange = (deviceId) => {
    onChange('camera', deviceId);
    stopPreview();
    setTimeout(startPreview, 100);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-white mb-4">Video Settings</h3>
        <p className="text-sm text-slate-400 mb-6">
          Configure your camera and video quality settings
        </p>
      </div>

      {/* Camera Preview */}
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Camera Preview
        </label>
        <div className="relative aspect-video bg-slate-900 rounded-lg overflow-hidden border border-slate-700">
          {previewStream ? (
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
                <span className="material-symbols-outlined text-5xl text-slate-600 mb-2 block">
                  videocam_off
                </span>
                <p className="text-sm text-slate-500">Camera preview unavailable</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Camera Selection */}
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Camera
        </label>
        <select
          value={settings.camera}
          onChange={(e) => handleCameraChange(e.target.value)}
          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary transition-colors"
        >
          <option value="default">Default Camera</option>
          {cameras.map(device => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Camera ${device.deviceId.slice(0, 8)}`}
            </option>
          ))}
        </select>
      </div>

      {/* Video Quality */}
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Video Quality
        </label>
        <select
          value={settings.resolution}
          onChange={(e) => onChange('resolution', e.target.value)}
          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary transition-colors"
        >
          <option value="720p">HD (720p)</option>
          <option value="1080p">Full HD (1080p)</option>
        </select>
        <p className="text-xs text-slate-500 mt-1">
          Higher quality requires more bandwidth
        </p>
      </div>

      {/* Frame Rate */}
      <div>
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Frame Rate
        </label>
        <select
          value={settings.frameRate}
          onChange={(e) => onChange('frameRate', parseInt(e.target.value))}
          className="w-full bg-slate-800/50 border border-slate-700 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-primary transition-colors"
        >
          <option value={15}>15 FPS (Low bandwidth)</option>
          <option value={30}>30 FPS (Recommended)</option>
        </select>
      </div>

      {/* Background Effects */}
      <div className="pt-4 border-t border-slate-700/50">
        <h4 className="text-sm font-semibold text-white mb-4">Background Effects</h4>
        
        <label className="flex items-center justify-between cursor-pointer group">
          <div>
            <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors">
              Background Blur
            </span>
            <p className="text-xs text-slate-500 mt-0.5">Blur your background (experimental)</p>
          </div>
          <div className="relative">
            <input
              type="checkbox"
              checked={settings.backgroundBlur}
              onChange={(e) => onChange('backgroundBlur', e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
          </div>
        </label>
      </div>
    </div>
  );
};

VideoSettings.propTypes = {
  settings: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired
};

export default VideoSettings;
