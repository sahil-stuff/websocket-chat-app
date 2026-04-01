/**
 * WhiteboardToolbar - Main Tool Selection Toolbar
 * Provides access to all whiteboard tools
 */

import { useState } from 'react';
import PropTypes from 'prop-types';
import useWhiteboardStore from '../store/whiteboardStore';
import ConfirmModal from '../../components/common/ConfirmModal';

const WhiteboardToolbar = () => {
  const { tool, setTool, clearElements } = useWhiteboardStore();
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });
  const [showShapePicker, setShowShapePicker] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const tools = [
    { id: 'select', icon: 'near_me', label: 'Select', color: 'blue' },
    { id: 'pan', icon: 'pan_tool', label: 'Pan (Move Objects)', color: 'blue' },
    { id: 'pen', icon: 'edit', label: 'Pen', color: 'purple' },
    { id: 'text', icon: 'text_fields', label: 'Text', color: 'purple' },
    { id: 'shapes', icon: 'category', label: 'Shapes', color: 'green' },
    { id: 'sticky', icon: 'sticky_note_2', label: 'Sticky Note', color: 'yellow' },
    { id: 'eraser', icon: 'ink_eraser', label: 'Eraser', color: 'red' },
  ];

  const shapes = [
    { id: 'rectangle', icon: 'rectangle', label: 'Rectangle' },
    { id: 'circle', icon: 'circle', label: 'Circle' },
    { id: 'triangle', icon: 'change_history', label: 'Triangle' },
    { id: 'arrow', icon: 'arrow_forward', label: 'Arrow' },
    { id: 'line', icon: 'horizontal_rule', label: 'Line' },
    { id: 'star', icon: 'star', label: 'Star' },
  ];

  const handleToolClick = (toolId) => {
    if (toolId === 'shapes') {
      setShowShapePicker(!showShapePicker);
    } else {
      setTool(toolId);
      setShowShapePicker(false);
    }
  };

  const handleShapeClick = (shapeId) => {
    setTool(shapeId);
    setShowShapePicker(false);
  };

  const handleClear = () => {
    setConfirmModal({
      isOpen: true,
      title: 'Clear Whiteboard',
      message: 'Are you sure you want to clear all elements? This cannot be undone.',
      confirmText: 'Clear All',
      cancelText: 'Cancel',
      confirmButtonClass: 'bg-red-500 hover:bg-red-600',
      onConfirm: () => {
        clearElements();
        setConfirmModal({ ...confirmModal, isOpen: false });
      },
    });
  };

  const handleDelete = () => {
    // Trigger delete via custom event that WhiteboardCanvas will handle
    window.dispatchEvent(new CustomEvent('whiteboard:delete-selected'));
  };

  const handleUndo = () => {
    // Trigger undo via custom event that WhiteboardCanvas will handle
    window.dispatchEvent(new CustomEvent('whiteboard:undo'));
  };

  const handleRedo = () => {
    // Trigger redo via custom event that WhiteboardCanvas will handle
    window.dispatchEvent(new CustomEvent('whiteboard:redo'));
  };

  const isShapeTool = ['rectangle', 'circle', 'triangle', 'arrow', 'line', 'star'].includes(tool);

  return (
    <div className="fixed left-6 top-1/2 -translate-y-1/2 z-50">
      <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl p-3">
        {/* Tools */}
        <div className="space-y-2 mb-3">
          {tools.map((t) => (
            <button
              key={t.id}
              onClick={() => handleToolClick(t.id)}
              className={`
                w-12 h-12 rounded-lg flex items-center justify-center transition-all relative
                ${
                  tool === t.id || (t.id === 'shapes' && isShapeTool)
                    ? t.color === 'blue'
                      ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/50'
                      : t.color === 'purple'
                      ? 'bg-purple-500 text-white shadow-lg shadow-purple-500/50'
                      : t.color === 'green'
                      ? 'bg-green-500 text-white shadow-lg shadow-green-500/50'
                      : t.color === 'yellow'
                      ? 'bg-yellow-500 text-white shadow-lg shadow-yellow-500/50'
                      : 'bg-red-500 text-white shadow-lg shadow-red-500/50'
                    : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                }
              `}
              title={t.label}
            >
              <span className="material-symbols-outlined text-xl">{t.icon}</span>
            </button>
          ))}
        </div>

        {/* Divider */}
        <div className="h-px bg-white/10 my-3"></div>

        {/* Actions */}
        <div className="space-y-2">
          {/* Settings */}
          <button
            onClick={() => {
              setShowSettings(!showSettings);
              window.dispatchEvent(new CustomEvent('whiteboard:toggle-settings'));
            }}
            className={`
              w-12 h-12 rounded-lg flex items-center justify-center transition-all
              ${showSettings 
                ? 'bg-primary text-white shadow-lg shadow-primary/50' 
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
              }
            `}
            title="Background & Grid Settings"
          >
            <span className="material-symbols-outlined text-xl">settings</span>
          </button>

          {/* Divider */}
          <div className="h-px bg-white/10 my-2"></div>

          {/* Delete Selected */}
          <button
            onClick={handleDelete}
            className="w-12 h-12 rounded-lg flex items-center justify-center bg-white/5 text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-all"
            title="Delete Selected (Del)"
          >
            <span className="material-symbols-outlined text-xl">delete</span>
          </button>

          {/* Undo */}
          <button
            onClick={handleUndo}
            className="w-12 h-12 rounded-lg flex items-center justify-center bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-all"
            title="Undo (Ctrl+Z)"
          >
            <span className="material-symbols-outlined text-xl">undo</span>
          </button>

          {/* Redo */}
          <button
            onClick={handleRedo}
            className="w-12 h-12 rounded-lg flex items-center justify-center bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition-all"
            title="Redo (Ctrl+Shift+Z)"
          >
            <span className="material-symbols-outlined text-xl">redo</span>
          </button>

          {/* Clear */}
          <button
            onClick={handleClear}
            className="w-12 h-12 rounded-lg flex items-center justify-center bg-white/5 text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-all"
            title="Clear All"
          >
            <span className="material-symbols-outlined text-xl">delete_sweep</span>
          </button>
        </div>
      </div>

      {/* Shape Picker Popup */}
      {showShapePicker && (
        <div className="absolute left-full ml-3 top-0 backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl p-3">
          <p className="text-xs text-slate-400 mb-2 px-2">Select Shape</p>
          <div className="space-y-2">
            {shapes.map((shape) => (
              <button
                key={shape.id}
                onClick={() => handleShapeClick(shape.id)}
                className={`
                  w-12 h-12 rounded-lg flex items-center justify-center transition-all
                  ${
                    tool === shape.id
                      ? 'bg-green-500 text-white shadow-lg shadow-green-500/50'
                      : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
                  }
                `}
                title={shape.label}
              >
                <span className="material-symbols-outlined text-xl">{shape.icon}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tool Hint */}
      <div className="mt-4 backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl p-3 text-center">
        <p className="text-xs text-slate-400 mb-1">Current Tool</p>
        <p className="text-sm text-white font-semibold">
          {tools.find((t) => t.id === tool)?.label || 
           shapes.find((s) => s.id === tool)?.label || 
           'Select'}
        </p>
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        cancelText={confirmModal.cancelText}
        confirmButtonClass={confirmModal.confirmButtonClass}
      />
    </div>
  );
};

export default WhiteboardToolbar;
