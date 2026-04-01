/**
 * EraserSizeControl - Eraser Size Adjustment UI
 * Provides preset sizes and slider control
 */

import { useState } from 'react';
import PropTypes from 'prop-types';

const EraserSizeControl = ({ currentSize, onSizeChange }) => {
  const [size, setSize] = useState(currentSize || 20);

  const presetSizes = [
    { label: 'Small', value: 10, icon: '⚫' },
    { label: 'Medium', value: 20, icon: '⚫' },
    { label: 'Large', value: 40, icon: '⚫' },
    { label: 'X-Large', value: 60, icon: '⚫' },
  ];

  const handlePresetClick = (value) => {
    setSize(value);
    onSizeChange(value);
  };

  const handleSliderChange = (e) => {
    const value = parseInt(e.target.value);
    setSize(value);
    onSizeChange(value);
  };

  return (
    <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl p-4 w-64">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-red-400 text-xl">
          ink_eraser
        </span>
        <h3 className="text-sm font-semibold text-white">Eraser Size</h3>
      </div>

      {/* Preset Sizes */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {presetSizes.map((preset) => (
          <button
            key={preset.value}
            onClick={() => handlePresetClick(preset.value)}
            className={`
              flex flex-col items-center justify-center p-3 rounded-lg border transition-all
              ${
                size === preset.value
                  ? 'bg-red-500/20 border-red-500 text-red-400'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:border-white/20'
              }
            `}
          >
            <span
              className="mb-1"
              style={{
                fontSize: `${preset.value / 3}px`,
              }}
            >
              {preset.icon}
            </span>
            <span className="text-xs">{preset.label}</span>
          </button>
        ))}
      </div>

      {/* Slider */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs text-slate-300">Custom Size</label>
          <span className="text-xs text-white font-semibold">{size}px</span>
        </div>
        <input
          type="range"
          min="5"
          max="100"
          value={size}
          onChange={handleSliderChange}
          className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer slider-thumb"
          style={{
            background: `linear-gradient(to right, #ef4444 0%, #ef4444 ${
              ((size - 5) / 95) * 100
            }%, rgba(255,255,255,0.1) ${((size - 5) / 95) * 100}%, rgba(255,255,255,0.1) 100%)`,
          }}
        />
        <div className="flex justify-between text-xs text-slate-400">
          <span>5px</span>
          <span>100px</span>
        </div>
      </div>

      {/* Visual Preview */}
      <div className="mt-4 pt-4 border-t border-white/10">
        <p className="text-xs text-slate-400 mb-3 text-center">Preview</p>
        <div className="flex items-center justify-center h-24 bg-white/5 rounded-lg">
          <div
            className="rounded-full bg-red-500/30 border-2 border-red-500"
            style={{
              width: `${size}px`,
              height: `${size}px`,
            }}
          />
        </div>
      </div>

      {/* Hint */}
      <div className="mt-4 pt-4 border-t border-white/10">
        <p className="text-xs text-slate-400 text-center">
          Click and drag to erase elements
        </p>
      </div>

      <style jsx>{`
        .slider-thumb::-webkit-slider-thumb {
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #ef4444;
          cursor: pointer;
          border: 2px solid white;
        }

        .slider-thumb::-moz-range-thumb {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #ef4444;
          cursor: pointer;
          border: 2px solid white;
        }
      `}</style>
    </div>
  );
};

EraserSizeControl.propTypes = {
  currentSize: PropTypes.number,
  onSizeChange: PropTypes.func.isRequired,
};

export default EraserSizeControl;
