/**
 * InteractiveWhiteboard Component
 * 
 * Collaborative whiteboard for meetings with drawing tools
 * Matches Google Stitch Meetings design system
 */

import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';
import socketService from '../../services/socketService';
import api from '../../services/api';

const InteractiveWhiteboard = ({ meetingId, participants, onClose }) => {
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#3576f8');
  const [lineWidth, setLineWidth] = useState(2);
  const [isDrawing, setIsDrawing] = useState(false);
  const [zoom, setZoom] = useState(85);
  
  const canvasRef = useRef(null);
  const contextRef = useRef(null);

  const colors = [
    '#3576f8', // primary
    '#ef4444', // red
    '#10b981', // green
    '#f59e0b', // amber
    '#8b5cf6', // purple
    '#ffffff'  // white
  ];

  const tools = [
    { id: 'pan', icon: 'pan_tool', label: 'Pan' },
    { id: 'pen', icon: 'edit', label: 'Pen' },
    { id: 'eraser', icon: 'ink_eraser', label: 'Eraser' },
    { id: 'shapes', icon: 'category', label: 'Shapes' },
    { id: 'sticky', icon: 'sticky_note_2', label: 'Sticky Note' },
    { id: 'text', icon: 'title', label: 'Text' },
    { id: 'image', icon: 'image', label: 'Image' }
  ];

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = canvas.offsetWidth * 2;
    canvas.height = canvas.offsetHeight * 2;
    canvas.style.width = `${canvas.offsetWidth}px`;
    canvas.style.height = `${canvas.offsetHeight}px`;

    const context = canvas.getContext('2d');
    context.scale(2, 2);
    context.lineCap = 'round';
    context.strokeStyle = color;
    context.lineWidth = lineWidth;
    contextRef.current = context;

    // Load existing whiteboard data
    loadWhiteboardData();

    // Listen for collaborative drawing
    socketService.on('whiteboard:stroke', handleRemoteStroke);
    socketService.on('whiteboard:clear', handleRemoteClear);

    return () => {
      socketService.off('whiteboard:stroke', handleRemoteStroke);
      socketService.off('whiteboard:clear', handleRemoteClear);
    };
  }, [meetingId]);

  // Update drawing settings
  useEffect(() => {
    if (contextRef.current) {
      contextRef.current.strokeStyle = tool === 'eraser' ? '#0f1623' : color;
      contextRef.current.lineWidth = tool === 'eraser' ? lineWidth * 3 : lineWidth;
    }
  }, [color, lineWidth, tool]);

  const loadWhiteboardData = async () => {
    try {
      const response = await api.get(`/meetings/${meetingId}/whiteboard`);
      if (response.data?.success && response.data?.data?.whiteboard?.strokes) {
        // Redraw all strokes
        response.data.data.whiteboard.strokes.forEach(stroke => {
          drawStroke(stroke);
        });
      }
    } catch (error) {
      console.error('Error loading whiteboard:', error);
      toast.error('Failed to load whiteboard data');
    }
  };

  const startDrawing = ({ nativeEvent }) => {
    const { offsetX, offsetY } = nativeEvent;
    contextRef.current.beginPath();
    contextRef.current.moveTo(offsetX, offsetY);
    setIsDrawing(true);
  };

  const draw = ({ nativeEvent }) => {
    if (!isDrawing) return;

    const { offsetX, offsetY } = nativeEvent;
    contextRef.current.lineTo(offsetX, offsetY);
    contextRef.current.stroke();

    // Emit stroke to other participants
    socketService.emit('whiteboard:draw-stroke', {
      meetingId,
      stroke: {
        x: offsetX,
        y: offsetY,
        color: tool === 'eraser' ? '#0f1623' : color,
        lineWidth: tool === 'eraser' ? lineWidth * 3 : lineWidth,
        tool
      }
    });
  };

  const stopDrawing = () => {
    contextRef.current.closePath();
    setIsDrawing(false);

    // Save stroke to backend
    saveStroke();
  };

  const drawStroke = (stroke) => {
    if (!contextRef.current) return;
    contextRef.current.strokeStyle = stroke.color;
    contextRef.current.lineWidth = stroke.lineWidth;
    contextRef.current.lineTo(stroke.x, stroke.y);
    contextRef.current.stroke();
  };

  const handleRemoteStroke = (stroke) => {
    drawStroke(stroke);
  };

  const handleRemoteClear = () => {
    clearCanvas();
  };

  const saveStroke = async () => {
    try {
      await api.post(`/meetings/${meetingId}/whiteboard/strokes`, {
        strokes: [{ color, lineWidth, tool }]
      });
    } catch (error) {
      console.error('Error saving stroke:', error);
      // Don't show error to user, it's background save
    }
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const context = contextRef.current;
    context.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleClear = async () => {
    if (!window.confirm('Clear the whiteboard? This cannot be undone.')) return;

    try {
      await api.delete(`/meetings/${meetingId}/whiteboard`);
      clearCanvas();
      socketService.emit('whiteboard:clear', { meetingId });
      toast.success('Whiteboard cleared');
    } catch (error) {
      console.error('Error clearing whiteboard:', error);
      toast.error('Failed to clear whiteboard');
    }
  };

  const handleSave = async () => {
    const canvas = canvasRef.current;
    const dataUrl = canvas.toDataURL('image/png');
    
    // Create download link
    const link = document.createElement('a');
    link.download = `whiteboard-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    
    toast.success('Whiteboard saved');
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60">
      {/* Top Navigation */}
      <header className="px-6 py-4">
        <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 rounded-xl px-6 py-3 flex items-center justify-between shadow-2xl">
          <div className="flex items-center gap-4">
            <div className="bg-primary p-1.5 rounded-lg flex items-center justify-center">
              <span className="material-symbols-outlined text-white">grid_view</span>
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight text-white">Collaborative Whiteboard</h1>
              <p className="text-xs text-slate-400">Edited just now</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Participant Avatars */}
            <div className="flex -space-x-3">
              {participants.slice(0, 3).map((participant, idx) => (
                <div
                  key={idx}
                  className="size-10 rounded-full border-2 border-[#0f1623] bg-primary flex items-center justify-center text-sm font-bold text-white ring-2 ring-emerald-500"
                >
                  {participant.name?.[0] || 'U'}
                </div>
              ))}
              {participants.length > 3 && (
                <div className="size-10 rounded-full border-2 border-[#0f1623] bg-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                  +{participants.length - 3}
                </div>
              )}
            </div>

            <div className="h-8 w-px bg-slate-700"></div>

            <div className="flex gap-3">
              <button
                onClick={handleClear}
                className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 transition rounded-lg text-sm font-semibold text-white"
              >
                <span className="material-symbols-outlined text-sm">delete</span>
                <span>Clear</span>
              </button>
              <button
                onClick={handleSave}
                className="flex items-center gap-2 px-5 py-2 bg-primary hover:bg-blue-600 transition rounded-lg text-sm font-semibold text-white shadow-lg shadow-primary/20"
              >
                <span className="material-symbols-outlined text-sm">cloud_upload</span>
                <span>Save Whiteboard</span>
              </button>
            </div>

            <button
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <span className="material-symbols-outlined text-white">close</span>
            </button>
          </div>
        </div>
      </header>

      {/* Canvas */}
      <div className="absolute inset-0 top-24">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          className="w-full h-full cursor-crosshair"
          style={{
            backgroundImage: 'radial-gradient(circle, #222f49 1px, transparent 1px)',
            backgroundSize: '30px 30px'
          }}
        />
      </div>

      {/* Floating Toolbar */}
      <div className="absolute left-6 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-4">
        <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 p-2 rounded-2xl flex flex-col gap-2 shadow-2xl">
          {tools.map((t) => (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={`p-3 rounded-xl transition-all flex items-center justify-center ${
                tool === t.id
                  ? 'bg-primary text-white shadow-lg shadow-primary/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
              title={t.label}
            >
              <span className="material-symbols-outlined">{t.icon}</span>
            </button>
          ))}
        </div>

        {/* Color Picker */}
        <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 p-3 rounded-2xl shadow-2xl flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`size-6 rounded-full hover:scale-110 transition ${
                  color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0f1623]' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="h-px w-full bg-slate-700"></div>

          {/* Line Width */}
          <div className="flex flex-col gap-2">
            <div
              onClick={() => setLineWidth(1)}
              className={`h-1 w-full rounded-full cursor-pointer transition ${
                lineWidth === 1 ? 'bg-primary' : 'bg-primary/40'
              }`}
            ></div>
            <div
              onClick={() => setLineWidth(2)}
              className={`h-1.5 w-full rounded-full cursor-pointer transition ${
                lineWidth === 2 ? 'bg-primary' : 'bg-primary/70'
              }`}
            ></div>
            <div
              onClick={() => setLineWidth(4)}
              className={`h-2.5 w-full rounded-full cursor-pointer transition ${
                lineWidth === 4 ? 'bg-primary' : 'bg-primary'
              }`}
            ></div>
          </div>
        </div>
      </div>

      {/* Right Side Utilities */}
      <div className="absolute right-6 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-4">
        <button className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 size-12 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-lg">
          <span className="material-symbols-outlined">history</span>
        </button>
        <button className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 size-12 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-lg">
          <span className="material-symbols-outlined">settings</span>
        </button>
        <button className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 size-12 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-lg">
          <span className="material-symbols-outlined">chat_bubble</span>
        </button>
      </div>

      {/* Zoom Controls */}
      <footer className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50">
        <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 px-4 py-2 rounded-full flex items-center gap-4 shadow-2xl">
          <button
            onClick={() => setZoom(Math.max(25, zoom - 10))}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 transition"
          >
            <span className="material-symbols-outlined">remove</span>
          </button>
          <span className="text-sm font-bold min-w-[3rem] text-center text-white">{zoom}%</span>
          <button
            onClick={() => setZoom(Math.min(200, zoom + 10))}
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 transition"
          >
            <span className="material-symbols-outlined">add</span>
          </button>
          <div className="w-px h-6 bg-slate-700"></div>
          <button className="flex items-center gap-2 px-3 py-1 rounded-lg hover:bg-slate-800 text-slate-300 text-xs transition">
            <span className="material-symbols-outlined text-sm">fullscreen</span>
            <span>Focus Mode</span>
          </button>
        </div>
      </footer>

      {/* Network Status */}
      <div className="absolute bottom-6 right-6 z-50">
        <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 px-4 py-3 rounded-xl flex items-center gap-4 shadow-xl">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Latency</span>
            <span className="text-xs font-mono text-emerald-400">12ms (Good)</span>
          </div>
          <div className="flex flex-col border-l border-slate-700 pl-4">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Collaborators</span>
            <span className="text-xs font-mono text-primary">{participants.length} Active</span>
          </div>
        </div>
      </div>
    </div>
  );
};

InteractiveWhiteboard.propTypes = {
  meetingId: PropTypes.string.isRequired,
  participants: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default InteractiveWhiteboard;
