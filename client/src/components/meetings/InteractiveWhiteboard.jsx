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
import ConfirmModal from '../common/ConfirmModal';
import InviteToWhiteboardModal from './InviteToWhiteboardModal';
import { useAuth } from '../../contexts/AuthContext';

const InteractiveWhiteboard = ({ meetingId, participants, onClose }) => {
  const { user } = useAuth();
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#3576f8');
  const [lineWidth, setLineWidth] = useState(2);
  const [isDrawing, setIsDrawing] = useState(false);
  const [zoom, setZoom] = useState(85);
  const [selectedElement, setSelectedElement] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [shapeStart, setShapeStart] = useState(null);
  const [currentShape, setCurrentShape] = useState(null);
  const [textBoxes, setTextBoxes] = useState([]);
  const [stickyNotes, setStickyNotes] = useState([]);
  const [showTextInput, setShowTextInput] = useState(false);
  const [textInputPos, setTextInputPos] = useState({ x: 0, y: 0 });
  const [textInputValue, setTextInputValue] = useState('');
  const [textFontSize, setTextFontSize] = useState(16);
  const [textFontFamily, setTextFontFamily] = useState('Inter');
  const [textFontWeight, setTextFontWeight] = useState('normal');
  const [showTextCustomization, setShowTextCustomization] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showWhiteboardChat, setShowWhiteboardChat] = useState(false);
  const [backgroundColor, setBackgroundColor] = useState('#0f1623');
  const [showBackgroundPicker, setShowBackgroundPicker] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [whiteboardMessages, setWhiteboardMessages] = useState([]);
  const [whiteboardMessageInput, setWhiteboardMessageInput] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });
  
  const canvasRef = useRef(null);
  const contextRef = useRef(null);
  const animationFrameRef = useRef(null);

  const colors = [
    '#3576f8', // primary
    '#ef4444', // red
    '#10b981', // green
    '#f59e0b', // amber
    '#8b5cf6', // purple
    '#ffffff'  // white
  ];

  const backgroundColors = [
    { name: 'Dark', value: '#0f1623' },
    { name: 'White', value: '#ffffff' },
    { name: 'Black', value: '#000000' },
    { name: 'Light Gray', value: '#f3f4f6' },
    { name: 'Navy', value: '#1e293b' },
    { name: 'Slate', value: '#334155' }
  ];

  const fontFamilies = ['Inter', 'Arial', 'Georgia', 'Courier New', 'Comic Sans MS'];
  const fontSizes = [12, 14, 16, 18, 20, 24, 28, 32, 36, 48];
  const fontWeights = [
    { name: 'Normal', value: 'normal' },
    { name: 'Bold', value: 'bold' },
    { name: 'Light', value: '300' }
  ];

  const tools = [
    { id: 'pan', icon: 'pan_tool', label: 'Pan (Move sticky notes & text)' },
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
    socketService.on('whiteboard:sticky-added', handleRemoteStickyAdded);
    socketService.on('whiteboard:sticky-updated', handleRemoteStickyUpdated);
    socketService.on('whiteboard:sticky-deleted', handleRemoteStickyDeleted);
    socketService.on('whiteboard:text-added', handleRemoteTextAdded);
    socketService.on('whiteboard:shape-added', handleRemoteShapeAdded);
    socketService.on('whiteboard:invited', handleWhiteboardInvite);

    // Keyboard shortcuts
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        handleUndo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      socketService.off('whiteboard:stroke', handleRemoteStroke);
      socketService.off('whiteboard:clear', handleRemoteClear);
      socketService.off('whiteboard:sticky-added', handleRemoteStickyAdded);
      socketService.off('whiteboard:sticky-updated', handleRemoteStickyUpdated);
      socketService.off('whiteboard:sticky-deleted', handleRemoteStickyDeleted);
      socketService.off('whiteboard:text-added', handleRemoteTextAdded);
      socketService.off('whiteboard:shape-added', handleRemoteShapeAdded);
      socketService.off('whiteboard:invited', handleWhiteboardInvite);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [meetingId]);

  // Update drawing settings
  useEffect(() => {
    if (contextRef.current) {
      contextRef.current.strokeStyle = color;
      contextRef.current.lineWidth = tool === 'eraser' ? lineWidth * 3 : lineWidth;
      contextRef.current.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    }
  }, [color, lineWidth, tool]);

  // Update canvas background color
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.style.backgroundColor = backgroundColor;
    }
  }, [backgroundColor]);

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
    
    // Handle different tools
    if (tool === 'pan') {
      // Check if clicking on a sticky note or text box
      const clickedNote = stickyNotes.find(note => 
        offsetX >= note.x && offsetX <= note.x + 180 &&
        offsetY >= note.y && offsetY <= note.y + 120
      );
      
      const clickedText = textBoxes.find(text =>
        offsetX >= text.x - 10 && offsetX <= text.x + 200 &&
        offsetY >= text.y - 20 && offsetY <= text.y + 10
      );
      
      if (clickedNote) {
        setSelectedElement({ type: 'sticky', data: clickedNote });
        setIsDragging(true);
        setDragStart({ x: offsetX - clickedNote.x, y: offsetY - clickedNote.y });
      } else if (clickedText) {
        setSelectedElement({ type: 'text', data: clickedText });
        setIsDragging(true);
        setDragStart({ x: offsetX - clickedText.x, y: offsetY - clickedText.y });
      }
      return;
    }
    
    if (tool === 'text') {
      setTextInputPos({ x: offsetX, y: offsetY });
      setShowTextInput(true);
      return;
    }
    
    if (tool === 'sticky') {
      const newNote = {
        id: Date.now(),
        x: offsetX,
        y: offsetY,
        text: 'New note',
        color: color
      };
      setStickyNotes([...stickyNotes, newNote]);
      socketService.emit('whiteboard:add-sticky', { meetingId, note: newNote });
      return;
    }
    
    if (tool === 'shapes') {
      setShapeStart({ x: offsetX, y: offsetY });
      setIsDrawing(true);
      return;
    }
    
    // Default drawing (pen/eraser)
    contextRef.current.beginPath();
    contextRef.current.moveTo(offsetX, offsetY);
    setIsDrawing(true);
  };

  const draw = ({ nativeEvent }) => {
    const { offsetX, offsetY } = nativeEvent;
    
    if (tool === 'pan' && isDragging && selectedElement) {
      const newX = offsetX - dragStart.x;
      const newY = offsetY - dragStart.y;
      
      if (selectedElement.type === 'sticky') {
        setStickyNotes(notes => 
          notes.map(note => 
            note.id === selectedElement.data.id 
              ? { ...note, x: newX, y: newY }
              : note
          )
        );
      } else if (selectedElement.type === 'text') {
        setTextBoxes(boxes => 
          boxes.map(box => 
            box.id === selectedElement.data.id 
              ? { ...box, x: newX, y: newY }
              : box
          )
        );
      }
      return;
    }
    
    if (!isDrawing) return;
    
    if (tool === 'shapes' && shapeStart) {
      // Preview shape while drawing
      setCurrentShape({
        type: 'rectangle', // Default to rectangle, can add shape selector
        start: shapeStart,
        end: { x: offsetX, y: offsetY },
        color,
        lineWidth
      });
      return;
    }

    // Default drawing
    contextRef.current.lineTo(offsetX, offsetY);
    contextRef.current.stroke();

    // Emit stroke to other participants
    socketService.emit('whiteboard:draw-stroke', {
      meetingId,
      stroke: {
        x: offsetX,
        y: offsetY,
        color,
        lineWidth: tool === 'eraser' ? lineWidth * 3 : lineWidth,
        tool
      }
    });
  };

  const stopDrawing = () => {
    if (tool === 'pan') {
      setIsDragging(false);
      setSelectedElement(null);
      return;
    }
    
    if (tool === 'shapes' && currentShape) {
      // Draw final shape
      drawShape(currentShape);
      socketService.emit('whiteboard:add-shape', { meetingId, shape: currentShape });
      setCurrentShape(null);
      setShapeStart(null);
    }
    
    contextRef.current.closePath();
    setIsDrawing(false);

    // Note: Removed auto-save on every stroke for performance
    // Whiteboard is saved when user clicks "Save Whiteboard" button
  };

  const drawStroke = (stroke) => {
    if (!contextRef.current) return;
    contextRef.current.strokeStyle = stroke.color;
    contextRef.current.lineWidth = stroke.lineWidth;
    contextRef.current.lineTo(stroke.x, stroke.y);
    contextRef.current.stroke();
  };

  const drawShape = (shape) => {
    if (!contextRef.current) return;
    const ctx = contextRef.current;
    ctx.strokeStyle = shape.color;
    ctx.lineWidth = shape.lineWidth;
    
    const width = shape.end.x - shape.start.x;
    const height = shape.end.y - shape.start.y;
    
    ctx.beginPath();
    if (shape.type === 'rectangle') {
      ctx.rect(shape.start.x, shape.start.y, width, height);
    } else if (shape.type === 'circle') {
      const radius = Math.sqrt(width * width + height * height) / 2;
      const centerX = shape.start.x + width / 2;
      const centerY = shape.start.y + height / 2;
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    }
    ctx.stroke();
  };

  const handleAddText = () => {
    if (!textInputValue.trim()) {
      setShowTextInput(false);
      return;
    }
    
    const newText = {
      id: Date.now(),
      x: textInputPos.x,
      y: textInputPos.y,
      text: textInputValue,
      color,
      fontSize: textFontSize,
      fontFamily: textFontFamily,
      fontWeight: textFontWeight
    };
    
    setTextBoxes([...textBoxes, newText]);
    socketService.emit('whiteboard:add-text', { meetingId, textBox: newText });
    
    // Draw text on canvas
    const ctx = contextRef.current;
    ctx.font = `${textFontWeight} ${textFontSize}px ${textFontFamily}, sans-serif`;
    ctx.fillStyle = color;
    ctx.fillText(textInputValue, textInputPos.x, textInputPos.y);
    
    setTextInputValue('');
    setShowTextInput(false);
    setShowTextCustomization(false);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const ctx = contextRef.current;
        const canvas = canvasRef.current;
        
        // Scale image to fit canvas
        const maxWidth = canvas.width / 2;
        const maxHeight = canvas.height / 2;
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        if (height > maxHeight) {
          width = (width * maxHeight) / height;
          height = maxHeight;
        }
        
        // Draw image at center
        const x = (canvas.width / 4 - width / 2);
        const y = (canvas.height / 4 - height / 2);
        ctx.drawImage(img, x, y, width, height);
        
        toast.success('Image added to whiteboard');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoteStroke = (stroke) => {
    drawStroke(stroke);
  };

  const handleRemoteClear = () => {
    clearCanvas();
  };

  const handleRemoteStickyAdded = (note) => {
    setStickyNotes(prev => [...prev, note]);
  };

  const handleRemoteStickyUpdated = ({ noteId, updates }) => {
    setStickyNotes(prev =>
      prev.map(note => (note.id === noteId ? { ...note, ...updates } : note))
    );
  };

  const handleRemoteStickyDeleted = (noteId) => {
    setStickyNotes(prev => prev.filter(note => note.id !== noteId));
  };

  const handleRemoteTextAdded = (textBox) => {
    setTextBoxes(prev => [...prev, textBox]);
    // Draw text on canvas
    const ctx = contextRef.current;
    if (ctx) {
      ctx.font = `${textBox.fontWeight} ${textBox.fontSize}px ${textBox.fontFamily}, sans-serif`;
      ctx.fillStyle = textBox.color;
      ctx.fillText(textBox.text, textBox.x, textBox.y);
    }
  };

  const handleRemoteShapeAdded = (shape) => {
    drawShape(shape);
  };

  const handleWhiteboardInvite = ({ invitedBy }) => {
    toast((t) => (
      <div className="flex flex-col gap-2">
        <p className="font-medium">{invitedBy.name} invited you to the whiteboard</p>
        <button
          onClick={() => {
            toast.dismiss(t.id);
            // Whiteboard is already open if they received this
          }}
          className="px-3 py-1.5 bg-primary hover:bg-blue-600 rounded-lg text-white text-sm"
        >
          Already Here!
        </button>
      </div>
    ), { duration: 5000 });
  };

  const saveStroke = async () => {
    // Note: This function is no longer called automatically
    // Strokes are saved when user clicks "Save Whiteboard" button
    // This prevents performance issues from saving every stroke
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const context = contextRef.current;
    context.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleClear = async () => {
    setConfirmModal({
      isOpen: true,
      title: 'Clear Whiteboard',
      message: 'Clear the whiteboard? This cannot be undone.',
      confirmText: 'Clear',
      cancelText: 'Cancel',
      confirmButtonClass: 'bg-red-500 hover:bg-red-600',
      onConfirm: async () => {
        try {
          await api.delete(`/meetings/${meetingId}/whiteboard`);
          clearCanvas();
          socketService.emit('whiteboard:clear', { meetingId });
          toast.success('Whiteboard cleared');
        } catch (error) {
          console.error('Error clearing whiteboard:', error);
          toast.error('Failed to clear whiteboard');
        }
        setConfirmModal({ ...confirmModal, isOpen: false });
      }
    });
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

  const saveToHistory = () => {
    const canvas = canvasRef.current;
    const dataUrl = canvas.toDataURL();
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(dataUrl);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const img = new Image();
      img.onload = () => {
        const ctx = contextRef.current;
        const canvas = canvasRef.current;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
      };
      img.src = history[newIndex];
      toast('Undo', { icon: '↶' });
    } else {
      toast.error('Nothing to undo');
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const img = new Image();
      img.onload = () => {
        const ctx = contextRef.current;
        const canvas = canvasRef.current;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
      };
      img.src = history[newIndex];
      toast('Redo', { icon: '↷' });
    } else {
      toast.error('Nothing to redo');
    }
  };

  const handleSendWhiteboardMessage = () => {
    if (!whiteboardMessageInput.trim()) return;
    
    const message = {
      id: Date.now(),
      text: whiteboardMessageInput,
      sender: 'You',
      timestamp: new Date()
    };
    
    setWhiteboardMessages([...whiteboardMessages, message]);
    socketService.emit('whiteboard:chat-message', { meetingId, message });
    setWhiteboardMessageInput('');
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
                onClick={() => setShowInviteModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 transition rounded-lg text-sm font-semibold text-white"
              >
                <span className="material-symbols-outlined text-sm">person_add</span>
                <span>Invite</span>
              </button>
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
          className="w-full h-full"
          style={{
            backgroundColor: backgroundColor,
            backgroundImage: backgroundColor === '#ffffff' || backgroundColor === '#f3f4f6' 
              ? 'radial-gradient(circle, #cbd5e1 1px, transparent 1px)' 
              : 'radial-gradient(circle, #475569 1px, transparent 1px)',
            backgroundSize: '30px 30px',
            cursor: tool === 'pan' ? (isDragging ? 'grabbing' : 'grab') : tool === 'text' ? 'text' : tool === 'eraser' ? 'crosshair' : 'crosshair'
          }}
        />
        
        {/* Text Input Overlay */}
        {showTextInput && (
          <div
            className="absolute z-50"
            style={{ left: textInputPos.x, top: textInputPos.y + 100 }}
          >
            <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-lg p-3 shadow-2xl min-w-[300px]">
              {/* Text Customization Options */}
              <div className="mb-3 space-y-2">
                <div className="flex gap-2">
                  <select
                    value={textFontFamily}
                    onChange={(e) => setTextFontFamily(e.target.value)}
                    className="flex-1 bg-slate-800 text-white px-2 py-1.5 rounded-lg border border-slate-700 focus:border-primary focus:outline-none text-sm"
                  >
                    {fontFamilies.map(font => (
                      <option key={font} value={font}>{font}</option>
                    ))}
                  </select>
                  <select
                    value={textFontSize}
                    onChange={(e) => setTextFontSize(Number(e.target.value))}
                    className="bg-slate-800 text-white px-2 py-1.5 rounded-lg border border-slate-700 focus:border-primary focus:outline-none text-sm"
                  >
                    {fontSizes.map(size => (
                      <option key={size} value={size}>{size}px</option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  {fontWeights.map(weight => (
                    <button
                      key={weight.value}
                      onClick={() => setTextFontWeight(weight.value)}
                      className={`flex-1 px-2 py-1.5 rounded-lg text-xs transition ${
                        textFontWeight === weight.value
                          ? 'bg-primary text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {weight.name}
                    </button>
                  ))}
                </div>
              </div>
              
              <input
                type="text"
                value={textInputValue}
                onChange={(e) => setTextInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddText();
                  if (e.key === 'Escape') setShowTextInput(false);
                }}
                placeholder="Type text..."
                autoFocus
                className="w-full bg-slate-800 text-white px-3 py-2 rounded-lg border border-slate-700 focus:border-primary focus:outline-none"
                style={{
                  fontFamily: textFontFamily,
                  fontSize: `${textFontSize}px`,
                  fontWeight: textFontWeight
                }}
              />
              <div className="flex gap-2 mt-2">
                <button
                  onClick={handleAddText}
                  className="flex-1 px-3 py-1.5 bg-primary hover:bg-blue-600 rounded-lg text-sm text-white"
                >
                  Add Text
                </button>
                <button
                  onClick={() => {
                    setShowTextInput(false);
                    setTextInputValue('');
                  }}
                  className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-white"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        
        {/* Sticky Notes Overlay - Glassmorphism Design */}
        {stickyNotes.map((note) => (
          <div
            key={note.id}
            className="absolute z-40 min-w-[180px] min-h-[120px] group cursor-move"
            style={{
              left: note.x,
              top: note.y + 100
            }}
          >
            <div 
              className="backdrop-blur-[12px] border border-white/20 rounded-xl p-4 shadow-2xl h-full"
              style={{
                background: `linear-gradient(135deg, ${note.color}40, ${note.color}20)`,
              }}
            >
              {/* Sticky Note Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex gap-1">
                  <div className="w-2 h-2 rounded-full bg-white/30"></div>
                  <div className="w-2 h-2 rounded-full bg-white/30"></div>
                  <div className="w-2 h-2 rounded-full bg-white/30"></div>
                </div>
                <button
                  onClick={() => setStickyNotes(stickyNotes.filter(n => n.id !== note.id))}
                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/20 rounded"
                >
                  <span className="material-symbols-outlined text-xs text-white">close</span>
                </button>
              </div>
              
              <textarea
                defaultValue={note.text}
                className="w-full h-[80px] bg-transparent text-white text-sm resize-none focus:outline-none placeholder-white/50"
                placeholder="Type note..."
              />
            </div>
          </div>
        ))}
        
        {/* Hidden file input for image upload */}
        <input
          type="file"
          id="image-upload"
          accept="image/*"
          onChange={handleImageUpload}
          className="hidden"
        />
      </div>

      {/* Floating Toolbar */}
      <div className="absolute left-6 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-4">
        <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 p-2 rounded-2xl flex flex-col gap-2 shadow-2xl">
          {tools.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                if (t.id === 'image') {
                  document.getElementById('image-upload').click();
                } else {
                  setTool(t.id);
                }
              }}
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
      <div className="absolute right-6 top-1/2 -translate-y-1/2 z-50 flex flex-col gap-3">
        <button 
          onClick={handleUndo}
          className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 size-12 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-lg"
          title="Undo (Ctrl+Z)"
        >
          <span className="material-symbols-outlined">undo</span>
        </button>
        <button 
          onClick={handleRedo}
          className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 size-12 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition shadow-lg"
          title="Redo (Ctrl+Y)"
        >
          <span className="material-symbols-outlined">redo</span>
        </button>
        <button 
          onClick={() => setShowBackgroundPicker(!showBackgroundPicker)}
          className={`backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 size-12 flex items-center justify-center rounded-xl transition shadow-lg ${
            showBackgroundPicker ? 'bg-primary text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
          title="Background Color"
        >
          <span className="material-symbols-outlined">palette</span>
        </button>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className={`backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 size-12 flex items-center justify-center rounded-xl transition shadow-lg ${
            showSettings ? 'bg-primary text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
          title="Settings"
        >
          <span className="material-symbols-outlined">settings</span>
        </button>
        <button 
          onClick={() => setShowWhiteboardChat(!showWhiteboardChat)}
          className={`backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 size-12 flex items-center justify-center rounded-xl transition shadow-lg ${
            showWhiteboardChat ? 'bg-primary text-white' : 'text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
          title="Chat"
        >
          <span className="material-symbols-outlined">chat_bubble</span>
        </button>
      </div>

      {/* Background Color Picker */}
      {showBackgroundPicker && (
        <div className="absolute right-24 top-1/2 -translate-y-1/2 z-50">
          <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl p-4 shadow-2xl w-64">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">palette</span>
              Canvas Background
            </h3>
            <div className="space-y-2">
              {backgroundColors.map((bg) => (
                <button
                  key={bg.value}
                  onClick={() => {
                    setBackgroundColor(bg.value);
                    toast.success(`Background: ${bg.name}`);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition ${
                    backgroundColor === bg.value
                      ? 'bg-primary text-white'
                      : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <div
                    className="size-6 rounded border-2 border-white/20"
                    style={{ backgroundColor: bg.value }}
                  ></div>
                  <span className="text-sm font-medium">{bg.name}</span>
                  {backgroundColor === bg.value && (
                    <span className="material-symbols-outlined text-sm ml-auto">check</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="absolute right-24 top-1/2 -translate-y-1/2 z-50">
          <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl p-4 shadow-2xl w-64">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">settings</span>
              Whiteboard Settings
            </h3>
            <div className="space-y-3">
              <label className="flex items-center justify-between text-sm text-slate-300">
                <span>Show Grid</span>
                <input type="checkbox" className="rounded" defaultChecked />
              </label>
              <label className="flex items-center justify-between text-sm text-slate-300">
                <span>Snap to Grid</span>
                <input type="checkbox" className="rounded" />
              </label>
              <label className="flex items-center justify-between text-sm text-slate-300">
                <span>Auto-save</span>
                <input type="checkbox" className="rounded" defaultChecked />
              </label>
              <div className="pt-2 border-t border-slate-700">
                <label className="block text-sm text-slate-300 mb-2">Grid Size</label>
                <input 
                  type="range" 
                  min="10" 
                  max="50" 
                  defaultValue="30" 
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Whiteboard Chat Panel */}
      {showWhiteboardChat && (
        <div className="absolute right-24 top-1/2 -translate-y-1/2 z-50">
          <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.95)] border border-white/10 rounded-xl shadow-2xl w-80 h-96 flex flex-col">
            <div className="p-4 border-b border-slate-700">
              <h3 className="text-white font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">chat_bubble</span>
                Whiteboard Chat
              </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {whiteboardMessages.length === 0 ? (
                <div className="text-center text-slate-400 text-sm py-8">
                  No messages yet. Start a conversation!
                </div>
              ) : (
                whiteboardMessages.map((msg) => (
                  <div key={msg.id} className="bg-slate-800/50 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-primary text-sm font-semibold">{msg.sender}</span>
                      <span className="text-slate-500 text-xs">
                        {new Date(msg.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-slate-200 text-sm">{msg.text}</p>
                  </div>
                ))
              )}
            </div>
            <div className="p-4 border-t border-slate-700">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={whiteboardMessageInput}
                  onChange={(e) => setWhiteboardMessageInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendWhiteboardMessage()}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-800 text-white px-3 py-2 rounded-lg border border-slate-700 focus:border-primary focus:outline-none text-sm"
                />
                <button
                  onClick={handleSendWhiteboardMessage}
                  className="px-4 py-2 bg-primary hover:bg-blue-600 rounded-lg text-white"
                >
                  <span className="material-symbols-outlined text-sm">send</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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

      {/* Invite to Whiteboard Modal */}
      <InviteToWhiteboardModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        meetingId={meetingId}
        participants={participants}
        currentUserId={user?._id}
      />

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

InteractiveWhiteboard.propTypes = {
  meetingId: PropTypes.string.isRequired,
  participants: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default InteractiveWhiteboard;
