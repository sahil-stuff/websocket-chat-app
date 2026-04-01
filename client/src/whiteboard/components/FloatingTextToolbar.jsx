/**
 * FloatingTextToolbar - Real-time Text Styling Toolbar
 * Appears near text cursor during editing
 */

import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import useWhiteboardStore from '../store/whiteboardStore';

const FloatingTextToolbar = ({ textBox, onStyleChange }) => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const toolbarRef = useRef(null);
  
  const { toolOptions, setToolOption } = useWhiteboardStore();

  // Font families
  const fontFamilies = [
    'Inter',
    'Arial',
    'Georgia',
    'Courier New',
    'Comic Sans MS',
    'Times New Roman',
  ];

  // Font sizes
  const fontSizes = [12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64];

  // Font weights
  const fontWeights = [
    { name: 'Light', value: '300' },
    { name: 'Normal', value: 'normal' },
    { name: 'Bold', value: 'bold' },
  ];

  // Calculate toolbar position
  useEffect(() => {
    if (!textBox || !toolbarRef.current) return;

    const toolbarHeight = toolbarRef.current.offsetHeight;
    const margin = 20;

    // Position above text with margin
    const x = textBox.position.x;
    const y = textBox.position.y - toolbarHeight - margin;

    setPosition({ x, y: Math.max(margin, y) });
  }, [textBox]);

  // Handle style change
  const handleStyleChange = (property, value) => {
    // Update tool options for future text
    setToolOption(property, value);
    
    // Update current text
    if (onStyleChange) {
      onStyleChange(property, value);
    }
  };

  if (!textBox) return null;

  return (
    <div
      ref={toolbarRef}
      className="fixed z-[60] animate-in fade-in slide-in-from-top-2 duration-200"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
      }}
    >
      <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl p-3">
        <div className="flex items-center gap-3">
          {/* Font Family */}
          <select
            value={textBox.fontFamily || toolOptions.fontFamily}
            onChange={(e) => handleStyleChange('fontFamily', e.target.value)}
            className="bg-slate-800 text-white px-3 py-2 rounded-lg border border-slate-700 focus:border-primary focus:outline-none text-sm min-w-[140px]"
          >
            {fontFamilies.map((font) => (
              <option key={font} value={font}>
                {font}
              </option>
            ))}
          </select>

          {/* Font Size */}
          <select
            value={textBox.fontSize || toolOptions.fontSize}
            onChange={(e) => handleStyleChange('fontSize', e.target.value)}
            className="bg-slate-800 text-white px-3 py-2 rounded-lg border border-slate-700 focus:border-primary focus:outline-none text-sm"
          >
            {fontSizes.map((size) => (
              <option key={size} value={size}>
                {size}px
              </option>
            ))}
          </select>

          <div className="w-px h-8 bg-slate-700"></div>

          {/* Font Weight */}
          <div className="flex gap-1">
            {fontWeights.map((weight) => (
              <button
                key={weight.value}
                onClick={() => handleStyleChange('fontWeight', weight.value)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  (textBox.fontWeight || toolOptions.fontWeight) === weight.value
                    ? 'bg-primary text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {weight.name}
              </button>
            ))}
          </div>

          <div className="w-px h-8 bg-slate-700"></div>

          {/* Text Align */}
          <div className="flex gap-1">
            {['left', 'center', 'right'].map((align) => (
              <button
                key={align}
                onClick={() => handleStyleChange('textAlign', align)}
                className={`p-2 rounded-lg transition ${
                  (textBox.textAlign || 'left') === align
                    ? 'bg-primary text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
                title={`Align ${align}`}
              >
                <span className="material-symbols-outlined text-sm">
                  format_align_{align}
                </span>
              </button>
            ))}
          </div>

          <div className="w-px h-8 bg-slate-700"></div>

          {/* Color Picker */}
          <div className="relative">
            <input
              type="color"
              value={textBox.color || toolOptions.color}
              onChange={(e) => handleStyleChange('color', e.target.value)}
              className="w-10 h-10 rounded-lg cursor-pointer border-2 border-slate-700 hover:border-primary transition"
              title="Text color"
            />
          </div>

          <div className="w-px h-8 bg-slate-700"></div>

          {/* Text Decorations */}
          <div className="flex gap-1">
            <button
              onClick={() => handleStyleChange('underline', !textBox.underline)}
              className={`p-2 rounded-lg transition ${
                textBox.underline
                  ? 'bg-primary text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="Underline"
            >
              <span className="material-symbols-outlined text-sm">format_underlined</span>
            </button>
            
            <button
              onClick={() => handleStyleChange('italic', !textBox.italic)}
              className={`p-2 rounded-lg transition ${
                textBox.italic
                  ? 'bg-primary text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="Italic"
            >
              <span className="material-symbols-outlined text-sm">format_italic</span>
            </button>
            
            <button
              onClick={() => handleStyleChange('linethrough', !textBox.linethrough)}
              className={`p-2 rounded-lg transition ${
                textBox.linethrough
                  ? 'bg-primary text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
              title="Strikethrough"
            >
              <span className="material-symbols-outlined text-sm">strikethrough_s</span>
            </button>
          </div>
        </div>

        {/* Hint */}
        <div className="mt-2 pt-2 border-t border-slate-700">
          <p className="text-xs text-slate-400 text-center">
            Click outside or press <kbd className="px-1.5 py-0.5 bg-slate-800 rounded text-slate-300">Esc</kbd> to finish
          </p>
        </div>
      </div>
    </div>
  );
};

FloatingTextToolbar.propTypes = {
  textBox: PropTypes.shape({
    id: PropTypes.string,
    position: PropTypes.shape({
      x: PropTypes.number,
      y: PropTypes.number,
    }),
    text: PropTypes.string,
    fontFamily: PropTypes.string,
    fontSize: PropTypes.number,
    fontWeight: PropTypes.string,
    color: PropTypes.string,
    textAlign: PropTypes.string,
    underline: PropTypes.bool,
    italic: PropTypes.bool,
    linethrough: PropTypes.bool,
  }),
  onStyleChange: PropTypes.func.isRequired,
};

export default FloatingTextToolbar;
