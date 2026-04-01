/**
 * PenTool - Freehand Drawing Tool
 * Uses Fabric.js built-in drawing mode for smooth performance
 */

import * as fabric from 'fabric';

class PenTool {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.store = store;
    this.isActive = false;
  }

  /**
   * Initialize pen tool
   */
  initialize() {
    console.log('[PenTool] Initializing...');
    
    // Create pencil brush (will be used when activated)
    this.canvas.freeDrawingBrush = new fabric.PencilBrush(this.canvas);
    
    // Listen for path created event
    this.canvas.on('path:created', this.handlePathCreated.bind(this));
    
    // Subscribe to store changes for real-time color/size updates
    this.unsubscribe = this.store.subscribe((state, prevState) => {
      if (this.isActive) {
        const toolOptions = state.toolOptions;
        const prevToolOptions = prevState.toolOptions;
        
        // Update brush if color or size changed
        if (toolOptions.color !== prevToolOptions.color || 
            toolOptions.brushSize !== prevToolOptions.brushSize) {
          this.updateBrushSettings();
        }
      }
    });
    
    console.log('[PenTool] Initialized successfully');
  }

  /**
   * Activate pen tool
   */
  activate() {
    console.log('[PenTool] Activated');
    this.isActive = true;
    
    // Enable Fabric's free drawing mode
    this.canvas.isDrawingMode = true;
    this.canvas.selection = false;
    
    // Update brush settings
    this.updateBrushSettings();
  }

  /**
   * Deactivate pen tool
   */
  deactivate() {
    console.log('[PenTool] Deactivated');
    this.isActive = false;
    
    // Disable drawing mode
    this.canvas.isDrawingMode = false;
  }

  /**
   * Update brush settings from store
   */
  updateBrushSettings() {
    const toolOptions = this.store.getState().toolOptions;
    
    if (this.canvas.freeDrawingBrush) {
      this.canvas.freeDrawingBrush.color = toolOptions.color || '#3576f8';
      this.canvas.freeDrawingBrush.width = toolOptions.brushSize || 2;
    }
    
    console.log('[PenTool] Brush settings updated:', {
      color: toolOptions.color,
      size: toolOptions.brushSize,
    });
  }

  /**
   * Handle path created by Fabric
   */
  handlePathCreated(e) {
    if (!this.isActive) return;
    
    const path = e.path;
    
    // Save to store
    this.savePathToStore(path);
    
    console.log('[PenTool] Path created and saved');
  }



  /**
   * Save path to Zustand store
   */
  savePathToStore(path) {
    if (!path.id) {
      path.id = `pen-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    
    const element = {
      id: path.id,
      type: 'path',
      properties: {
        path: path.path,
        stroke: path.stroke,
        strokeWidth: path.strokeWidth,
        fill: path.fill,
        strokeLineCap: path.strokeLineCap,
        strokeLineJoin: path.strokeLineJoin,
      },
      timestamp: Date.now(),
    };
    
    this.store.getState().addElement(element);
  }

  /**
   * Cleanup
   */
  destroy() {
    this.deactivate();
    this.canvas.off('path:created');
    
    // Unsubscribe from store
    if (this.unsubscribe) {
      this.unsubscribe();
    }
    
    console.log('[PenTool] Destroyed');
  }
}

export default PenTool;
