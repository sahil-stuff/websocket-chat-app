/**
 * ShapeToolbar - Shape Styling Controls
 * Appears when a shape is selected
 */

import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';

const ShapeToolbar = ({ shape, onStyleChange, position }) => {
  const [fillColor, setFillColor] = useState(shape?.fill || '#3b82f6');
  const [strokeColor, setStrokeColor] = useState(shape?.stroke || '#3b82f6');
  const [strokeWidth, setStrokeWidth] = useState(shape?.strokeWidth || 2);
  const [opacity, setOpacity] = useState(shape?.opacity || 1);
  const [showEffects, setShowEffects] = useState(false);

  useEffect(() => {
    if (shape) {
      setFillColor(shape.fill || '#3b82f6');
      setStrokeColor(shape.stroke || '#3b82f6');
      setStrokeWidth(shape.strokeWidth || 2);
      setOpacity(shape.opacity || 1);
    }
  }, [shape]);

  const handleFillChange = (e) => {
    const color = e.target.value;
    setFillColor(color);
    onStyleChange('fill', color);
  };

  const handleStrokeChange = (e) => {
    const color = e.target.value;
    setStrokeColor(color);
    onStyleChange('stroke', color);
  };

  const handleStrokeWidthChange = (e) => {
    const width = parseInt(e.target.value);
    setStrokeWidth(width);
    onStyleChange('strokeWidth', width);
  };

  const handleOpacityChange = (e) => {
    const value = parseFloat(e.target.value);
    setOpacity(value);
    onStyleChange('opacity', value);
  };

  const applyEffect = (effect) => {
    switch (effect) {
      case 'shadow':
        onStyleChange('effect', {
          type: 'shadow',
          color: 'rgba(0, 0, 0, 0.5)',
          blur: 10,
          offsetX: 5,
          offsetY: 5,
        });
        break;
      case 'glow':
        onStyleChange('effect', {
          type: 'glow',
          color: strokeColor,
          blur: 20,
        });
        break;
      case 'dashed':
        onStyleChange('strokeDashArray', [10, 5]);
        break;
      case 'solid':
        onStyleChange('strokeDashArray', null);
        break;
      default:
        break;
    }
  };

  return (
    <div
      className="fixed z-[60] backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl p-4"
      style={{
        left: position?.x || '50%',
        top: position?.y || 100,
        transform: position?.x ? 'translateX(0)' : 'translateX(-50%)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">Shape Properties</h3>
        <button
          onClick={() => setShowEffects(!showEffects)}
          className="text-xs text-slate-400 hover:text-white transition-colors"
        >
          {showEffects ? 'Hide' : 'Show'} Effects
        </button>
      </div>

      {/* Color Controls */}
      <div className="space-y-3 mb-4">
        {/* Fill Color */}
        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-300 w-16">Fill</label>
          <input
            type="color"
            value={fillColor}
            onChange={handleFillChange}
            className="w-10 h-10 rounded cursor-pointer border border-white/10"
          />
          <input
            type="text"
            value={fillColor}
            onChange={handleFillChange}
            className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1 text-xs text-white"
          />
        </div>

        {/* Stroke Color */}
        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-300 w-16">Stroke</label>
          <input
            type="color"
            value={strokeColor}
            onChange={handleStrokeChange}
            className="w-10 h-10 rounded cursor-pointer border border-white/10"
          />
          <input
            type="text"
            value={strokeColor}
            onChange={handleStrokeChange}
            className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1 text-xs text-white"
          />
        </div>

        {/* Stroke Width */}
        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-300 w-16">Width</label>
          <input
            type="range"
            min="1"
            max="20"
            value={strokeWidth}
            onChange={handleStrokeWidthChange}
            className="flex-1"
          />
          <span className="text-xs text-white w-8 text-right">{strokeWidth}px</span>
        </div>

        {/* Opacity */}
        <div className="flex items-center gap-3">
          <label className="text-xs text-slate-300 w-16">Opacity</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={opacity}
            onChange={handleOpacityChange}
            className="flex-1"
          />
          <span className="text-xs text-white w-8 text-right">{Math.round(opacity * 100)}%</span>
        </div>
      </div>

      {/* Effects */}
      {showEffects && (
        <div className="space-y-2 pt-4 border-t border-white/10">
          <p className="text-xs text-slate-400 mb-2">Effects</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => applyEffect('shadow')}
              className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-white transition-colors"
            >
              Shadow
            </button>
            <button
              onClick={() => applyEffect('glow')}
              className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-white transition-colors"
            >
              Glow
            </button>
            <button
              onClick={() => applyEffect('dashed')}
              className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-white transition-colors"
            >
              Dashed
            </button>
            <button
              onClick={() => applyEffect('solid')}
              className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-white transition-colors"
            >
              Solid
            </button>
          </div>
        </div>
      )}

      {/* Hint */}
      <div className="mt-4 pt-4 border-t border-white/10">
        <p className="text-xs text-slate-400 text-center">
          Press <kbd className="px-1 py-0.5 bg-white/10 rounded text-white">Delete</kbd> to remove
        </p>
      </div>
    </div>
  );
};

ShapeToolbar.propTypes = {
  shape: PropTypes.object,
  onStyleChange: PropTypes.func.isRequired,
  position: PropTypes.shape({
    x: PropTypes.number,
    y: PropTypes.number,
  }),
};

export default ShapeToolbar;
