/**
 * WhiteboardCanvas - Main Whiteboard Component
 * Integrates all whiteboard modules and provides the canvas interface
 */

import { useEffect, useRef, useState, useCallback } from 'react';
import PropTypes from 'prop-types';
import { useSelector } from 'react-redux';
import * as fabric from 'fabric';
import CanvasEngine from '../core/CanvasEngine';
import InteractionEngine from '../core/InteractionEngine';
import TextEngine from '../tools/TextEngine';
import ShapeEngine from '../tools/ShapeEngine';
import EraserTool from '../tools/EraserTool';
import PenTool from '../tools/PenTool';
import StickyNoteTool from '../tools/StickyNoteTool';
import PanTool from '../tools/PanTool';
import TicTacToeMasterAgent from '../games/tictactoe/TicTacToeMasterAgent';
import WinnerModal from '../games/tictactoe/components/WinnerModal';
import TicTacToeGrid from '../games/tictactoe/components/TicTacToeGrid';
import ConfirmModal from '../../components/common/ConfirmModal';
import InviteToWhiteboardModal from '../../components/meetings/InviteToWhiteboardModal';
import FloatingTextToolbar from './FloatingTextToolbar';
import ShapeToolbar from './ShapeToolbar';
import EraserSizeControl from './EraserSizeControl';
import PenToolbar from './PenToolbar';
import WhiteboardToolbar from './WhiteboardToolbar';
import BackgroundSettings from './BackgroundSettings';
import useWhiteboardStore from '../store/whiteboardStore';
import collaborationService from '../services/CollaborationService';
import colorTeamService, { AVAILABLE_COLORS } from '../services/ColorTeamService';
import toast from 'react-hot-toast';

const WhiteboardCanvas = ({ meetingId, participants, onClose }) => {
  const user = useSelector((state) => state.auth.user);
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const interactionEngineRef = useRef(null);
  const textEngineRef = useRef(null);
  const shapeEngineRef = useRef(null);
  const eraserToolRef = useRef(null);
  const penToolRef = useRef(null);
  const stickyNoteToolRef = useRef(null);
  const panToolRef = useRef(null);
  const ticTacToeAgentRef = useRef(null);
  
  const [isReady, setIsReady] = useState(false);
  const [userColor, setUserColor] = useState(null);
  const hasShownColorNotification = useRef(false);
  const [winnerModal, setWinnerModal] = useState({
    isOpen: false,
    winner: null,
    winType: null,
    gridId: null
  });
  const [editingText, setEditingText] = useState(null);
  const [selectedShape, setSelectedShape] = useState(null);
  const [showEraserControl, setShowEraserControl] = useState(false);
  const [showBackgroundSettings, setShowBackgroundSettings] = useState(false);
  const [currentBackground, setCurrentBackground] = useState('#0f1623');
  const [showGrid, setShowGrid] = useState(false); // Grid hidden by default
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });
  
  // Zustand store
  const { canvas, setCanvasConfig, tool, toolOptions, setToolOption } = useWhiteboardStore();

  // Remote action handlers for collaboration
  const handleRemoteDraw = useCallback((action, data) => {
    const fabricCanvas = engineRef.current?.canvas;
    if (!fabricCanvas) return;
    
    console.log('[WhiteboardCanvas] Handling remote draw:', action, data);
    
    // Set flag to prevent re-emitting
    fabricCanvas.__isRemoteAction = true;
    
    try {
      if (action === 'path:created') {
        // Deserialize and add path
        const path = new fabric.Path(data.path, {
          stroke: data.stroke,
          strokeWidth: data.strokeWidth,
          fill: '',
          selectable: true,
          id: data.id || `path_${Date.now()}_${Math.random()}`
        });
        fabricCanvas.add(path);
        fabricCanvas.renderAll();
      }
    } catch (error) {
      console.error('[WhiteboardCanvas] Error handling remote draw:', error);
    } finally {
      fabricCanvas.__isRemoteAction = false;
    }
  }, []);

  const handleRemoteModify = useCallback((objectId, changes) => {
    const fabricCanvas = engineRef.current?.canvas;
    if (!fabricCanvas) return;
    
    console.log('[WhiteboardCanvas] Handling remote modify:', objectId, changes);
    
    fabricCanvas.__isRemoteAction = true;
    
    try {
      const obj = fabricCanvas.getObjects().find(o => o.id === objectId);
      if (obj) {
        obj.set(changes);
        fabricCanvas.renderAll();
      }
    } catch (error) {
      console.error('[WhiteboardCanvas] Error handling remote modify:', error);
    } finally {
      fabricCanvas.__isRemoteAction = false;
    }
  }, []);

  const handleRemoteDelete = useCallback((objectId) => {
    const fabricCanvas = engineRef.current?.canvas;
    if (!fabricCanvas) return;
    
    console.log('[WhiteboardCanvas] Handling remote delete:', objectId);
    
    fabricCanvas.__isRemoteAction = true;
    
    try {
      const obj = fabricCanvas.getObjects().find(o => o.id === objectId);
      if (obj) {
        fabricCanvas.remove(obj);
        fabricCanvas.renderAll();
      }
    } catch (error) {
      console.error('[WhiteboardCanvas] Error handling remote delete:', error);
    } finally {
      fabricCanvas.__isRemoteAction = false;
    }
  }, []);

  const handleRemoteClear = useCallback(() => {
    const fabricCanvas = engineRef.current?.canvas;
    if (!fabricCanvas) return;
    
    console.log('[WhiteboardCanvas] Handling remote clear');
    
    fabricCanvas.__isRemoteAction = true;
    
    try {
      fabricCanvas.clear();
      fabricCanvas.renderAll();
      toast('Canvas cleared by another user', { icon: '🧹', duration: 2000 });
    } catch (error) {
      console.error('[WhiteboardCanvas] Error handling remote clear:', error);
    } finally {
      fabricCanvas.__isRemoteAction = false;
    }
  }, []);

  // Initialize canvas engine
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    try {
      // Create canvas engine
      const engine = new CanvasEngine();
      
      // Initialize with options (grid hidden by default)
      const fabricCanvas = engine.initialize(canvasRef.current, containerRef.current, {
        showGrid: false,
      });
      
      engineRef.current = engine;
      
      // Initialize Interaction Engine
      const interactionEngine = new InteractionEngine(fabricCanvas, useWhiteboardStore);
      interactionEngine.initialize();
      interactionEngineRef.current = interactionEngine;
      
      // Initialize Text Engine
      const textEngine = new TextEngine(fabricCanvas, useWhiteboardStore);
      textEngine.initialize();
      textEngineRef.current = textEngine;
      
      // Initialize Shape Engine
      const shapeEngine = new ShapeEngine(fabricCanvas, useWhiteboardStore);
      shapeEngine.initialize();
      shapeEngineRef.current = shapeEngine;
      
      // Initialize Eraser Tool
      const eraserTool = new EraserTool(fabricCanvas, useWhiteboardStore);
      eraserTool.initialize();
      eraserToolRef.current = eraserTool;
      
      // Initialize Pen Tool
      const penTool = new PenTool(fabricCanvas, useWhiteboardStore);
      penTool.initialize();
      penToolRef.current = penTool;
      
      // Initialize Sticky Note Tool
      const stickyNoteTool = new StickyNoteTool(fabricCanvas, useWhiteboardStore);
      stickyNoteTool.initialize();
      stickyNoteToolRef.current = stickyNoteTool;
      
      // Initialize Pan Tool
      const panTool = new PanTool(fabricCanvas, useWhiteboardStore);
      panTool.initialize();
      panToolRef.current = panTool;
      
      // Initialize Tic-Tac-Toe Detection
      const ticTacToeAgent = new TicTacToeMasterAgent(fabricCanvas, useWhiteboardStore);
      ticTacToeAgent.initialize();
      ticTacToeAgentRef.current = ticTacToeAgent;
      
      // Hook up collaboration events
      // Path created (pen drawing)
      fabricCanvas.on('path:created', (e) => {
        if (fabricCanvas.__isRemoteAction) return;
        
        const path = e.path;
        const pathData = {
          path: path.path,
          stroke: path.stroke,
          strokeWidth: path.strokeWidth,
          id: path.id || `path_${Date.now()}_${Math.random()}`
        };
        
        // Assign ID to path for future reference
        path.id = pathData.id;
        
        console.log('[WhiteboardCanvas] Emitting path:created', pathData);
        collaborationService.emitDraw('path:created', pathData);
      });
      
      // Object modified (moved, scaled, rotated)
      fabricCanvas.on('object:modified', (e) => {
        if (fabricCanvas.__isRemoteAction) return;
        
        const obj = e.target;
        if (!obj.id) {
          obj.id = `obj_${Date.now()}_${Math.random()}`;
        }
        
        const changes = {
          left: obj.left,
          top: obj.top,
          scaleX: obj.scaleX,
          scaleY: obj.scaleY,
          angle: obj.angle
        };
        
        console.log('[WhiteboardCanvas] Emitting object:modified', obj.id, changes);
        collaborationService.emitModify(obj.id, changes);
      });
      
      // Object removed (deleted)
      fabricCanvas.on('object:removed', (e) => {
        if (fabricCanvas.__isRemoteAction) return;
        
        const obj = e.target;
        if (obj.id) {
          console.log('[WhiteboardCanvas] Emitting object:removed', obj.id);
          collaborationService.emitDelete(obj.id);
        }
      });
      
      // Update store with canvas dimensions
      setCanvasConfig({
        width: fabricCanvas.width,
        height: fabricCanvas.height,
      });
      
      setIsReady(true);
      toast.success('Whiteboard ready', { duration: 2000 });
      
      console.log('[WhiteboardCanvas] Initialized successfully');
    } catch (error) {
      console.error('[WhiteboardCanvas] Initialization error:', error);
      toast.error('Failed to initialize whiteboard');
    }

    // Cleanup on unmount
    return () => {
      if (ticTacToeAgentRef.current) {
        ticTacToeAgentRef.current.destroy();
        ticTacToeAgentRef.current = null;
      }
      if (panToolRef.current) {
        panToolRef.current.destroy();
        panToolRef.current = null;
      }
      if (stickyNoteToolRef.current) {
        stickyNoteToolRef.current.destroy();
        stickyNoteToolRef.current = null;
      }
      if (penToolRef.current) {
        penToolRef.current.destroy();
        penToolRef.current = null;
      }
      if (eraserToolRef.current) {
        eraserToolRef.current.destroy();
        eraserToolRef.current = null;
      }
      if (shapeEngineRef.current) {
        shapeEngineRef.current.destroy();
        shapeEngineRef.current = null;
      }
      if (textEngineRef.current) {
        textEngineRef.current.destroy();
        textEngineRef.current = null;
      }
      if (interactionEngineRef.current) {
        interactionEngineRef.current.destroy();
        interactionEngineRef.current = null;
      }
      if (engineRef.current) {
        engineRef.current.destroy();
        engineRef.current = null;
      }
    };
  }, [setCanvasConfig]);

  // Join collaboration session when whiteboard is ready
  useEffect(() => {
    if (!isReady || !meetingId || !user) return;
    
    console.log('[WhiteboardCanvas] Joining collaboration session', {
      meetingId,
      userId: user._id,
      userName: user.name || user.handle
    });
    
    // Listen for join confirmation with assigned color
    collaborationService.on('whiteboard:joined', ({ assignedColor }) => {
      if (assignedColor) {
        setUserColor(assignedColor);
        // Update pen color in store
        useWhiteboardStore.getState().setToolOption('color', assignedColor.color);
        console.log('[WhiteboardCanvas] Color assigned by server:', assignedColor.colorName, assignedColor.color);
        
        // Show notification only once
        if (!hasShownColorNotification.current) {
          toast(`You are ${assignedColor.emoji} ${assignedColor.colorName} Team`, { 
            icon: assignedColor.emoji, 
            duration: 3000 
          });
          hasShownColorNotification.current = true;
        }
      }
    });
    
    // Join the session (color will be assigned by backend)
    collaborationService.join(meetingId, user._id, user.name || user.handle);
    
    // Listen for remote events - NO JOIN/LEAVE NOTIFICATIONS
    // Removed join/leave notifications to prevent spam
    
    collaborationService.on('whiteboard:remote-draw', ({ userId, action, data }) => {
      handleRemoteDraw(action, data);
    });
    
    collaborationService.on('whiteboard:remote-modify', ({ userId, objectId, changes }) => {
      handleRemoteModify(objectId, changes);
    });
    
    collaborationService.on('whiteboard:remote-delete', ({ userId, objectId }) => {
      handleRemoteDelete(objectId);
    });
    
    collaborationService.on('whiteboard:remote-clear', () => {
      handleRemoteClear();
    });
    
    collaborationService.on('whiteboard:session-ended', () => {
      toast.error('Host ended the whiteboard session', { id: 'session-ended' });
      setTimeout(() => onClose(), 2000);
    });
    
    return () => {
      console.log('[WhiteboardCanvas] Leaving collaboration session');
      collaborationService.leave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, meetingId, user, onClose]);

  // Listen for text editing events
  useEffect(() => {
    const handleTextEditing = (e) => {
      setEditingText(e.detail.textBox);
    };

    window.addEventListener('whiteboard:text-editing', handleTextEditing);
    return () => window.removeEventListener('whiteboard:text-editing', handleTextEditing);
  }, []);

  // Listen for settings toggle from toolbar
  useEffect(() => {
    const handleSettingsToggle = () => {
      setShowBackgroundSettings(prev => !prev);
    };
    
    window.addEventListener('whiteboard:toggle-settings', handleSettingsToggle);
    return () => window.removeEventListener('whiteboard:toggle-settings', handleSettingsToggle);
  }, []);

  // Listen for Tic-Tac-Toe winner events
  useEffect(() => {
    const handleWinner = (e) => {
      const { winner, winType, gridId } = e.detail;
      
      // Winner is now a color hex value (e.g., "#FF4444")
      // Find the color name and emoji from ColorTeamService
      const allColors = colorTeamService.getAllUserColors();
      let winnerColorData = allColors.find(c => c.color === winner);
      
      // If not found in user colors, try to match from available colors
      if (!winnerColorData) {
        const colorInfo = AVAILABLE_COLORS.find(c => c.value === winner);
        if (colorInfo) {
          winnerColorData = {
            colorName: colorInfo.name,
            emoji: colorInfo.emoji,
            color: colorInfo.value
          };
        }
      }
      
      const winnerDisplay = winnerColorData 
        ? `${winnerColorData.emoji} ${winnerColorData.colorName} Team`
        : winner; // Fallback to color hex
      
      setWinnerModal({
        isOpen: true,
        winner: winnerDisplay,
        winType,
        gridId,
        winnerColor: winnerColorData
      });
      
      // Broadcast to mobile users
      if (meetingId) {
        socketService.emit('tictactoe:broadcast-winner', {
          meetingId,
          winner: winnerDisplay,
          winType,
          gridId
        });
      }
    };
    
    window.addEventListener('tictactoe:winner', handleWinner);
    return () => window.removeEventListener('tictactoe:winner', handleWinner);
  }, []);

  // Handle text style changes from toolbar
  const handleTextStyleChange = (property, value) => {
    if (textEngineRef.current) {
      textEngineRef.current.updateTextStyle(property, value);
    }
  };

  // Handle shape style changes from toolbar
  const handleShapeStyleChange = (property, value) => {
    if (!selectedShape || !shapeEngineRef.current) return;
    
    if (property === 'effect') {
      // Apply effect
      if (value.type === 'shadow') {
        shapeEngineRef.current.applyShadow(selectedShape, value);
      } else if (value.type === 'glow') {
        shapeEngineRef.current.applyGlow(selectedShape, value);
      }
    } else {
      // Update property
      shapeEngineRef.current.updateShapeProperties(selectedShape, { [property]: value });
    }
  };

  // Handle eraser size change
  const handleEraserSizeChange = (size) => {
    setToolOption('eraserSize', size);
    if (eraserToolRef.current) {
      eraserToolRef.current.setEraserSize(size);
    }
  };

  // Listen for shape selection
  useEffect(() => {
    if (!engineRef.current) return;
    
    const handleSelection = (e) => {
      const activeObject = e.selected?.[0];
      if (activeObject && activeObject.type !== 'i-text') {
        setSelectedShape(activeObject);
      } else {
        setSelectedShape(null);
      }
    };
    
    const handleDeselection = () => {
      setSelectedShape(null);
    };
    
    const fabricCanvas = engineRef.current.canvas;
    fabricCanvas.on('selection:created', handleSelection);
    fabricCanvas.on('selection:updated', handleSelection);
    fabricCanvas.on('selection:cleared', handleDeselection);
    
    return () => {
      fabricCanvas.off('selection:created', handleSelection);
      fabricCanvas.off('selection:updated', handleSelection);
      fabricCanvas.off('selection:cleared', handleDeselection);
    };
  }, []);

  // Show/hide eraser control based on tool AND activate/deactivate tools
  useEffect(() => {
    setShowEraserControl(tool === 'eraser');
    
    if (!engineRef.current) return;
    
    // Deactivate all tools first
    if (interactionEngineRef.current) interactionEngineRef.current.deactivate();
    if (penToolRef.current) penToolRef.current.deactivate();
    if (shapeEngineRef.current) shapeEngineRef.current.deactivate();
    if (textEngineRef.current) textEngineRef.current.deactivate();
    if (stickyNoteToolRef.current) stickyNoteToolRef.current.deactivate();
    if (eraserToolRef.current) eraserToolRef.current.deactivate();
    if (panToolRef.current) panToolRef.current.deactivate();
    
    // Activate current tool
    console.log('[WhiteboardCanvas] Activating tool:', tool);
    
    switch (tool) {
      case 'pen':
        penToolRef.current?.activate();
        break;
      case 'text':
        textEngineRef.current?.activate();
        break;
      case 'sticky':
        stickyNoteToolRef.current?.activate();
        break;
      case 'eraser':
        eraserToolRef.current?.activate();
        break;
      case 'pan':
        panToolRef.current?.activate();
        break;
      case 'rectangle':
      case 'circle':
      case 'triangle':
      case 'arrow':
      case 'line':
      case 'star':
        shapeEngineRef.current?.activate(tool);
        break;
      case 'select':
      default:
        // Enable selection mode
        interactionEngineRef.current?.activate();
        break;
    }
  }, [tool]);

  // Update background color when changed
  useEffect(() => {
    if (engineRef.current && canvas.backgroundColor) {
      engineRef.current.setBackgroundColor(canvas.backgroundColor);
    }
  }, [canvas.backgroundColor]);

  // Handle background change from settings
  const handleBackgroundChange = (value, isGradient) => {
    setCurrentBackground(value);
    
    if (!engineRef.current || !containerRef.current) return;
    
    if (isGradient) {
      // Apply gradient to container
      containerRef.current.style.background = value;
      // Set canvas to transparent to show gradient
      engineRef.current.canvas.backgroundColor = 'transparent';
      engineRef.current.canvas.renderAll();
    } else {
      // Remove container gradient
      containerRef.current.style.background = '';
      // Set solid color on canvas
      engineRef.current.setBackgroundColor(value);
    }
  };

  // Handle grid toggle
  useEffect(() => {
    if (!engineRef.current) return;
    
    if (showGrid) {
      engineRef.current.drawGrid();
    } else {
      engineRef.current.canvas.backgroundImage = null;
      engineRef.current.canvas.renderAll();
    }
  }, [showGrid]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl/Cmd + Z = Undo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
      
      // Ctrl/Cmd + Shift + Z = Redo
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) {
        e.preventDefault();
        handleRedo();
      }
      
      // Delete/Backspace = Delete selected
      if ((e.key === 'Delete' || e.key === 'Backspace') && !e.target.closest('input, textarea')) {
        e.preventDefault();
        handleDeleteSelected();
      }
      
      // Escape = Clear selection
      if (e.key === 'Escape') {
        if (engineRef.current?.canvas) {
          engineRef.current.canvas.discardActiveObject();
          engineRef.current.canvas.renderAll();
        }
      }
    };

    const handleDeleteEvent = () => {
      handleDeleteSelected();
    };

    const handleUndoEvent = () => {
      handleUndo();
    };

    const handleRedoEvent = () => {
      handleRedo();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('whiteboard:delete-selected', handleDeleteEvent);
    window.addEventListener('whiteboard:undo', handleUndoEvent);
    window.addEventListener('whiteboard:redo', handleRedoEvent);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('whiteboard:delete-selected', handleDeleteEvent);
      window.removeEventListener('whiteboard:undo', handleUndoEvent);
      window.removeEventListener('whiteboard:redo', handleRedoEvent);
    };
  }, []);

  // Handle undo with canvas sync
  const handleUndo = () => {
    if (!engineRef.current?.canvas) return;
    
    const store = useWhiteboardStore.getState();
    
    if (store.history.past.length === 0) {
      toast.error('Nothing to undo');
      return;
    }
    
    // Save current state before undo (for redo)
    const currentState = engineRef.current.canvas.toJSON();
    
    // Call store undo - returns previous state
    const previousState = store.undo();
    
    if (previousState) {
      // Restore canvas from previous state
      engineRef.current.canvas.loadFromJSON(previousState, () => {
        engineRef.current.canvas.renderAll();
        console.log('[WhiteboardCanvas] Undo: Canvas restored');
      });
    }
    
    toast('Undo', { icon: '↶', duration: 1000 });
  };

  // Handle redo with canvas sync
  const handleRedo = () => {
    if (!engineRef.current?.canvas) return;
    
    const store = useWhiteboardStore.getState();
    
    if (store.history.future.length === 0) {
      toast.error('Nothing to redo');
      return;
    }
    
    // Call store redo - returns next state
    const nextState = store.redo();
    
    if (nextState) {
      // Restore canvas from next state
      engineRef.current.canvas.loadFromJSON(nextState, () => {
        engineRef.current.canvas.renderAll();
        console.log('[WhiteboardCanvas] Redo: Canvas restored');
      });
    }
    
    toast('Redo', { icon: '↷', duration: 1000 });
  };

  // Save canvas state to history (call this after each drawing action)
  const saveCanvasState = () => {
    if (!engineRef.current?.canvas) return;
    
    const canvasJSON = engineRef.current.canvas.toJSON();
    useWhiteboardStore.getState().saveHistory(canvasJSON);
    
    console.log('[WhiteboardCanvas] Canvas state saved to history');
  };

  // Listen for canvas modifications to save history
  useEffect(() => {
    if (!engineRef.current?.canvas) return;
    
    const canvas = engineRef.current.canvas;
    
    // Save state after object is added
    const handleObjectAdded = () => {
      // Debounce to avoid saving too frequently
      setTimeout(() => saveCanvasState(), 100);
    };
    
    // Save state after object is modified
    const handleObjectModified = () => {
      setTimeout(() => saveCanvasState(), 100);
    };
    
    // Save state after object is removed
    const handleObjectRemoved = () => {
      setTimeout(() => saveCanvasState(), 100);
    };
    
    canvas.on('object:added', handleObjectAdded);
    canvas.on('object:modified', handleObjectModified);
    canvas.on('object:removed', handleObjectRemoved);
    
    return () => {
      canvas.off('object:added', handleObjectAdded);
      canvas.off('object:modified', handleObjectModified);
      canvas.off('object:removed', handleObjectRemoved);
    };
  }, [isReady]);

  // Handle delete selected elements
  const handleDeleteSelected = () => {
    if (!engineRef.current?.canvas) return;
    
    const activeObjects = engineRef.current.canvas.getActiveObjects();
    if (activeObjects.length === 0) {
      toast.error('No objects selected');
      return;
    }
    
    setConfirmModal({
      isOpen: true,
      title: 'Delete Selected',
      message: `Are you sure you want to delete ${activeObjects.length} element(s)? This cannot be undone.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      confirmButtonClass: 'bg-red-500 hover:bg-red-600',
      onConfirm: () => {
        activeObjects.forEach(obj => {
          engineRef.current.canvas.remove(obj);
          if (obj.id) {
            useWhiteboardStore.getState().deleteElement(obj.id);
          }
        });
        engineRef.current.canvas.discardActiveObject();
        engineRef.current.canvas.renderAll();
        toast.success(`Deleted ${activeObjects.length} element(s)`);
        setConfirmModal({ ...confirmModal, isOpen: false });
      },
    });
  };

  // Handle Tic-Tac-Toe play again
  const handlePlayAgain = () => {
    const { gridId } = winnerModal;
    
    // Dispatch reset event
    window.dispatchEvent(new CustomEvent('tictactoe:play-again', {
      detail: { gridId }
    }));
    
    // Close modal
    setWinnerModal({
      isOpen: false,
      winner: null,
      winType: null,
      gridId: null
    });
    
    toast.success('Ready for a new game!');
  };

  // Handle grid created
  const handleGridCreated = (gridInfo) => {
    console.log('[WhiteboardCanvas] Tic-Tac-Toe grid created:', gridInfo);
    
    // Trigger analysis after grid is created
    if (ticTacToeAgentRef.current) {
      setTimeout(() => {
        ticTacToeAgentRef.current.triggerAnalysis();
      }, 500);
    }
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
              <h1 className="text-lg font-bold leading-tight text-white">
                Production Whiteboard
              </h1>
              <p className="text-xs text-slate-400">
                {isReady ? 'Ready' : 'Initializing...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowInviteModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 transition rounded-lg text-sm font-semibold text-white"
            >
              <span className="material-symbols-outlined text-sm">person_add</span>
              <span>Invite</span>
            </button>
            
            <button
              onClick={() => {
                setConfirmModal({
                  isOpen: true,
                  title: 'End Whiteboard Session',
                  message: 'Are you sure you want to end this whiteboard session for all participants?',
                  confirmText: 'End Session',
                  cancelText: 'Cancel',
                  confirmButtonClass: 'bg-red-500 hover:bg-red-600',
                  onConfirm: () => {
                    collaborationService.endSession();
                    toast.success('Whiteboard session ended');
                    setTimeout(() => onClose(), 1000);
                    setConfirmModal({ ...confirmModal, isOpen: false });
                  },
                });
              }}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 transition rounded-lg text-sm font-semibold text-white"
            >
              <span className="material-symbols-outlined text-sm">stop_circle</span>
              <span>End Session</span>
            </button>
            
            <div className="text-xs text-slate-400">
              Tool: <span className="text-white font-semibold">{tool}</span>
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

      {/* Canvas Container */}
      <div 
        ref={containerRef}
        className="absolute inset-0 top-24"
        style={{ 
          width: '100%', 
          height: 'calc(100% - 6rem)',
        }}
      >
        <canvas ref={canvasRef} />
        
        {!isReady && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.9)] border border-white/10 rounded-xl px-8 py-6 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-white font-semibold">Initializing Whiteboard...</p>
              <p className="text-slate-400 text-sm mt-2">Setting up canvas engine</p>
            </div>
          </div>
        )}
      </div>

      {/* Floating Text Toolbar */}
      {editingText && (
        <FloatingTextToolbar
          textBox={editingText}
          onStyleChange={handleTextStyleChange}
        />
      )}

      {/* Shape Toolbar */}
      {selectedShape && tool === 'select' && (
        <ShapeToolbar
          shape={selectedShape}
          onStyleChange={handleShapeStyleChange}
          position={{ x: window.innerWidth - 320, y: 100 }}
        />
      )}

      {/* Eraser Size Control */}
      {showEraserControl && (
        <div className="fixed top-24 right-6 z-50">
          <EraserSizeControl
            currentSize={toolOptions.eraserSize}
            onSizeChange={handleEraserSizeChange}
          />
        </div>
      )}

      {/* Pen Toolbar */}
      {tool === 'pen' && <PenToolbar />}

      {/* Background Settings */}
      {showBackgroundSettings && (
        <BackgroundSettings
          currentBg={currentBackground}
          onBackgroundChange={handleBackgroundChange}
          showGrid={showGrid}
          onGridToggle={() => setShowGrid(!showGrid)}
        />
      )}

      {/* Main Toolbar */}
      <WhiteboardToolbar />

      {/* Tic-Tac-Toe Grid Button */}
      <div className="fixed bottom-24 right-6 z-50">
        <TicTacToeGrid 
          canvas={engineRef.current?.canvas}
          onGridCreated={handleGridCreated}
        />
      </div>

      {/* Status Bar */}
      <footer className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50">
        <div className="backdrop-blur-[12px] bg-[rgba(15,22,35,0.8)] border border-white/10 px-6 py-3 rounded-full flex items-center gap-6 shadow-2xl">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-xs text-slate-300">Canvas Ready</span>
          </div>
          
          <div className="w-px h-4 bg-slate-700"></div>
          
          <div className="text-xs text-slate-300">
            {canvas.width} × {canvas.height}
          </div>
          
          <div className="w-px h-4 bg-slate-700"></div>
          
          <div className="text-xs text-slate-300">
            Zoom: {Math.round(canvas.zoom * 100)}%
          </div>
        </div>
      </footer>

      {/* Invite to Whiteboard Modal */}
      <InviteToWhiteboardModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        meetingId={meetingId}
        participants={participants || []}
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

      {/* Winner Modal */}
      <WinnerModal
        isOpen={winnerModal.isOpen}
        onClose={() => setWinnerModal({ ...winnerModal, isOpen: false })}
        winner={winnerModal.winner}
        winType={winnerModal.winType}
        onPlayAgain={handlePlayAgain}
      />
    </div>
  );
};

WhiteboardCanvas.propTypes = {
  meetingId: PropTypes.string.isRequired,
  participants: PropTypes.array,
  onClose: PropTypes.func.isRequired,
};

export default WhiteboardCanvas;
