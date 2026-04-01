/**
 * BackgroundSettings - Background customization panel
 * Allows users to change canvas background and grid settings
 */

import { useState } from 'react';
import PropTypes from 'prop-types';

const BackgroundSettings = ({ currentBg, onBackgroundChange, showGrid, onGridToggle }) => {
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [customColor, setCustomColor] = useState('#0f1623');

  const presets = [
    { name: 'Dark', value: '#0f1623', gradient: false },
    { name: 'Light', value: '#ffffff', gradient: false },
    { name: 'Black', value: '#000000', gradient: false },
    { name: 'Navy', value: '#1e293b', gradient: false },
    { name: 'Slate', value: '#334155', gradient: false },
    { 
      name: 'Glassmorphism', 
      value: 'linear-gradient(135deg, rgba(15, 22, 35, 0.95) 0%, rgba(30, 41, 59, 0.95) 100%)',
      gradient: true 
    },
  ];

  const handlePresetClick = (preset) => {
    onBackgroundChange(preset.value, preset.gradient);
  };

  const handleCustomApply = () => {
    onBackgroundChange(customColor, false);
    setShowCustomPicker(false);
  };

  return (
    <div className="fixed top-24 right-6 z-50">
      <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl p-4 w-64">
        <h3 className="text-sm font-semibold text-white mb-3">Background</h3>
        
        {/* Preset Backgrounds */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          {presets.map((preset) => (
            <button
              key={preset.name}
              onClick={() => handlePresetClick(preset)}
              className={`
                h-12 rounded-lg border-2 transition-all relative overflow-hidden
                ${currentBg === preset.value 
                  ? 'border-primary shadow-lg shadow-primary/50' 
                  : 'border-white/10 hover:border-white/30'
                }
              `}
              style={{
                background: preset.gradient ? preset.value : preset.value,
              }}
              title={preset.name}
            >
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-white drop-shadow-lg">
                {preset.name}
              </span>
            </button>
          ))}
        </div>

        {/* Custom Color */}
        <div className="mb-4">
          <button
            onClick={() => setShowCustomPicker(!showCustomPicker)}
            className="w-full px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white text-sm transition-all border border-white/10"
          >
            <span className="material-symbols-outlined text-sm mr-2 align-middle">palette</span>
            Custom Color
          </button>
          
          {showCustomPicker && (
            <div className="mt-2 p-3 rounded-lg bg-white/5 border border-white/10">
              <input
                type="color"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                className="w-full h-10 rounded cursor-pointer"
              />
              <button
                onClick={handleCustomApply}
                className="w-full mt-2 px-3 py-2 rounded-lg bg-primary hover:bg-primary/80 text-white text-sm transition-all"
              >
                Apply
              </button>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="h-px bg-white/10 my-4"></div>

        {/* Grid Toggle */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-300">Show Grid</span>
          <button
            onClick={onGridToggle}
            className={`
              relative w-12 h-6 rounded-full transition-all
              ${showGrid ? 'bg-primary' : 'bg-white/10'}
            `}
          >
            <div
              className={`
                absolute top-1 w-4 h-4 rounded-full bg-white transition-all
                ${showGrid ? 'left-7' : 'left-1'}
              `}
            ></div>
          </button>
        </div>

        {/* Grid Type (if grid is shown) */}
        {showGrid && (
          <div className="mt-3 pt-3 border-t border-white/10">
            <span className="text-xs text-slate-400 mb-2 block">Grid Style</span>
            <div className="flex gap-2">
              <button
                className="flex-1 px-3 py-2 rounded-lg bg-primary/20 text-primary text-xs border border-primary/30"
              >
                Dots
              </button>
              <button
                className="flex-1 px-3 py-2 rounded-lg bg-white/5 text-slate-400 text-xs border border-white/10 hover:bg-white/10"
              >
                Lines
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

BackgroundSettings.propTypes = {
  currentBg: PropTypes.string.isRequired,
  onBackgroundChange: PropTypes.func.isRequired,
  showGrid: PropTypes.bool.isRequired,
  onGridToggle: PropTypes.func.isRequired,
};

export default BackgroundSettings;
