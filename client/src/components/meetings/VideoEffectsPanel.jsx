/**
 * Video Effects Panel Component
 * 
 * UI for controlling video effects (background blur, virtual backgrounds, AR filters)
 * 
 * @module components/meetings/VideoEffectsPanel
 */

import { useState } from 'react';
import GlassModal from '../ui/GlassModal';

const VideoEffectsPanel = ({ 
  isOpen, 
  onClose, 
  onEnableBlur, 
  onDisableBlur, 
  onSetBlurIntensity,
  isBlurActive,
  currentBlurIntensity = 10
}) => {
  const [blurIntensity, setBlurIntensity] = useState(currentBlurIntensity);
  const [activeTab, setActiveTab] = useState('background'); // 'background', 'filters', 'enhancements'

  const handleBlurToggle = () => {
    if (isBlurActive) {
      onDisableBlur();
    } else {
      onEnableBlur(blurIntensity);
    }
  };

  const handleIntensityChange = (e) => {
    const value = parseInt(e.target.value);
    setBlurIntensity(value);
    if (isBlurActive) {
      onSetBlurIntensity(value);
    }
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onClose}
      title="Video Effects"
      size="md"
    >
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-700 pb-2">
          <button
            onClick={() => setActiveTab('background')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'background'
                ? 'bg-primary text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            Background
          </button>
          <button
            onClick={() => setActiveTab('filters')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'filters'
                ? 'bg-primary text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            disabled
          >
            Filters
            <span className="ml-2 text-xs bg-slate-700 px-2 py-0.5 rounded">Coming Soon</span>
          </button>
          <button
            onClick={() => setActiveTab('enhancements')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'enhancements'
                ? 'bg-primary text-white'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            disabled
          >
            Enhancements
            <span className="ml-2 text-xs bg-slate-700 px-2 py-0.5 rounded">Coming Soon</span>
          </button>
        </div>

        {/* Background Tab */}
        {activeTab === 'background' && (
          <div className="space-y-4">
            {/* Background Blur */}
            <div className="p-4 rounded-lg bg-slate-800/50 border border-slate-700">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    isBlurActive ? 'bg-primary/20 text-primary' : 'bg-slate-700 text-slate-400'
                  }`}>
                    <span className="material-symbols-outlined">blur_on</span>
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">Background Blur</h3>
                    <p className="text-xs text-slate-400">Blur your background</p>
                  </div>
                </div>
                <button
                  onClick={handleBlurToggle}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    isBlurActive ? 'bg-primary' : 'bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      isBlurActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Blur Intensity Slider */}
              {isBlurActive && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Intensity</span>
                    <span className="text-white font-medium">{blurIntensity}</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="20"
                    value={blurIntensity}
                    onChange={handleIntensityChange}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500">
                    <span>Light</span>
                    <span>Heavy</span>
                  </div>
                </div>
              )}
            </div>

            {/* Virtual Backgrounds - Coming Soon */}
            <div className="p-4 rounded-lg bg-slate-800/30 border border-slate-700/50 opacity-50">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-lg bg-slate-700 flex items-center justify-center text-slate-400">
                  <span className="material-symbols-outlined">image</span>
                </div>
                <div>
                  <h3 className="font-semibold text-white">Virtual Backgrounds</h3>
                  <p className="text-xs text-slate-400">Replace your background</p>
                </div>
                <span className="ml-auto text-xs bg-slate-700 px-2 py-1 rounded">Coming Soon</span>
              </div>
            </div>

            {/* Info Box */}
            <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30">
              <div className="flex gap-2">
                <span className="material-symbols-outlined text-blue-400 text-sm">info</span>
                <div className="flex-1">
                  <p className="text-xs text-blue-300">
                    Background blur uses AI to detect you and blur everything else. 
                    This feature works best with good lighting and a clear background.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Filters Tab - Coming Soon */}
        {activeTab === 'filters' && (
          <div className="py-8 text-center text-slate-400">
            <span className="material-symbols-outlined text-5xl mb-2 block">filter_vintage</span>
            <p className="text-sm">AR Filters coming soon!</p>
          </div>
        )}

        {/* Enhancements Tab - Coming Soon */}
        {activeTab === 'enhancements' && (
          <div className="py-8 text-center text-slate-400">
            <span className="material-symbols-outlined text-5xl mb-2 block">auto_fix_high</span>
            <p className="text-sm">Video Enhancements coming soon!</p>
          </div>
        )}
      </div>
    </GlassModal>
  );
};

export default VideoEffectsPanel;
