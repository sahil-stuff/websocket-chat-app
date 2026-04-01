/**
 * PenToolbar - Pen Tool Controls
 * Color and brush size selection
 */

import { useState } from 'react';
import PropTypes from 'prop-types';
import useWhiteboardStore from '../store/whiteboardStore';

const PenToolbar = () => {
  const { toolOptions, setToolOption } = useWhiteboardStore();

  const colors = [
    { name: 'Blue', value: '#3576f8' },
    { name: 'Red', value: '#ef4444' },
    { name: 'Green', value: '#10b981' },
    { name: 'Yellow', value: '#f59e0b' },
    { name: 'Purple', value: '#8b5cf6' },
    { name: 'White', value: '#ffffff' },
    { name: 'Black', value: '#000000' },
  ];

  const brushSizes = [
    { label: 'Thin', value: 1 },
    { label: 'Normal', value: 2 },
    { label: 'Thick', value: 4 },
    { label: 'Bold', value: 8 },
  ];

  return (
    <div className="fixed top-24 right-6 z-50 backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl p-4 w-64">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-purple-400 text-xl">
          edit
        </span>
        <h3 className="text-sm font-semibold text-white">Pen Settings</h3>
      </div>

      {/* Color Picker */}
      <div className="mb-4">
        <p className="text-xs text-slate-400 mb-2">Color</p>
        <div className="grid grid-cols-7 gap-2">
          {colors.map((color) => (
            <button
              key={color.value}
              onClick={() => setToolOption('color', color.value)}
              className={`
                w-8 h-8 rounded-lg border-2 transition-all
                ${
                  toolOptions.color === color.value
                    ? 'border-white scale-110'
                    : 'border-white/20 hover:border-white/40'
                }
              `}
              style={{ backgroundColor: color.value }}
              title={color.name}
            />
          ))}
        </div>
      </div>

      {/* Brush Size */}
      <div>
        <p className="text-xs text-slate-400 mb-2">Brush Size</p>
        <div className="grid grid-cols-4 gap-2">
          {brushSizes.map((size) => (
            <button
              key={size.value}
              onClick={() => setToolOption('brushSize', size.value)}
              className={`
                px-3 py-2 rounded-lg border transition-all text-xs
                ${
                  toolOptions.brushSize === size.value
                    ? 'bg-purple-500 border-purple-500 text-white'
                    : 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10 hover:border-white/20'
                }
              `}
            >
              {size.label}
            </button>
          ))}
        </div>
      </div>

      {/* Preview */}
      <div className="mt-4 pt-4 border-t border-white/10">
        <p className="text-xs text-slate-400 mb-3 text-center">Preview</p>
        <div className="flex items-center justify-center h-16 bg-white/5 rounded-lg">
          <div
            className="rounded-full"
            style={{
              width: `${toolOptions.brushSize * 4}px`,
              height: `${toolOptions.brushSize * 4}px`,
              backgroundColor: toolOptions.color,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default PenToolbar;
