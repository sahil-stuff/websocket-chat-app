/**
 * EraserTool - Enhanced Eraser with Adjustable Size
 * 
 * Features:
 * - Adjustable eraser size (Small/Medium/Large + slider)
 * - Real-time cursor preview (circle)
 * - Erases strokes, shapes, text
 * - Visual feedback
 */

import * as fabric from 'fabric';

class EraserTool {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.store = store;
    this.eraserSize = 20; // Default size
    this.cursorCircle = null;
    this.isErasing = false;
    this.isActive = false;
  }

  /**
   * Initialize eraser tool
   */
  initialize() {
    console.log('[EraserTool] Initializing...');
    
    // Bind event handlers
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    
    // Add event listeners
    this.canvas.on('mouse:down', this.handleMouseDown);
    this.canvas.on('mouse:move', this.handleMouseMove);
    this.canvas.on('mouse:up', this.handleMouseUp);
    
    // Create cursor preview circle
    this.createCursorCircle();
    
    console.log('[EraserTool] Initialized successfully');
  }

  /**
   * Activate eraser tool
   */
  activate() {
    console.log('[EraserTool] Activated');
    this.isActive = true;
    this.canvas.isDrawingMode = false;
    this.canvas.selection = false;
    this.showCursor();
  }

  /**
   * Deactivate eraser tool
   */
  deactivate() {
    console.log('[EraserTool] Deactivated');
    this.isActive = false;
    this.isErasing = false;
    this.hideCursor();
  }

  /**
   * Create cursor preview circle
   */
  createCursorCircle() {
    this.cursorCircle = new fabric.Circle({
      radius: this.eraserSize / 2,
      fill: 'rgba(239, 68, 68, 0.2)', // Red with transparency
      stroke: '#ef4444',
      strokeWidth: 2,
      selectable: false,
      evented: false,
      visible: false,
      originX: 'center',
      originY: 'center',
    });
    
    this.canvas.add(this.cursorCircle);
    // Fabric.js v7: Use canvas.bringObjectToFront instead of object.bringToFront
    this.canvas.bringObjectToFront(this.cursorCircle);
  }

  /**
   * Update eraser size
   */
  setEraserSize(size) {
    this.eraserSize = size;
    
    if (this.cursorCircle) {
      this.cursorCircle.set({ radius: size / 2 });
      this.canvas.renderAll();
    }
    
    console.log(`[EraserTool] Size updated to ${size}px`);
  }

  /**
   * Show cursor preview
   */
  showCursor() {
    if (this.cursorCircle) {
      this.cursorCircle.set({ visible: true });
      this.canvas.renderAll();
    }
  }

  /**
   * Hide cursor preview
   */
  hideCursor() {
    if (this.cursorCircle) {
      this.cursorCircle.set({ visible: false });
      this.canvas.renderAll();
    }
  }

  /**
   * Handle mouse down - start erasing
   */
  handleMouseDown(e) {
    if (!this.isActive) return;
    
    this.isErasing = true;
    this.showCursor();
    this.eraseAtPoint(e);
  }

  /**
   * Handle mouse move - update cursor and erase if active
   */
  handleMouseMove(e) {
    if (!this.isActive) {
      this.hideCursor();
      return;
    }
    
    const pointer = this.canvas.getScenePoint(e.e);
    
    // Update cursor position
    if (this.cursorCircle) {
      this.cursorCircle.set({
        left: pointer.x,
        top: pointer.y,
        visible: true,
      });
      this.cursorCircle.setCoords();
      this.canvas.renderAll();
    }
    
    // Erase if mouse is down
    if (this.isErasing) {
      this.eraseAtPoint(e);
    }
  }

  /**
   * Handle mouse up - stop erasing
   */
  handleMouseUp() {
    this.isErasing = false;
  }

  /**
   * Erase objects at point
   */
  eraseAtPoint(e) {
    const pointer = this.canvas.getScenePoint(e.e);
    const eraserRadius = this.eraserSize / 2;
    
    // Get all objects on canvas
    const objects = this.canvas.getObjects();
    const objectsToRemove = [];
    
    // Check each object for intersection with eraser
    objects.forEach(obj => {
      // Skip cursor circle
      if (obj === this.cursorCircle) return;
      
      // Check if object intersects with eraser circle
      if (this.intersectsWithEraser(obj, pointer, eraserRadius)) {
        objectsToRemove.push(obj);
      }
    });
    
    // Remove intersecting objects
    if (objectsToRemove.length > 0) {
      objectsToRemove.forEach(obj => {
        this.canvas.remove(obj);
        
        // Remove from store
        if (obj.id) {
          this.store.getState().deleteElement(obj.id);
        }
      });
      
      this.canvas.renderAll();
      console.log(`[EraserTool] Erased ${objectsToRemove.length} object(s)`);
    }
  }

  /**
   * Check if object intersects with eraser circle
   */
  intersectsWithEraser(obj, point, radius) {
    // Get object bounding box
    const objBounds = obj.getBoundingRect();
    
    // Calculate object center
    const objCenterX = objBounds.left + objBounds.width / 2;
    const objCenterY = objBounds.top + objBounds.height / 2;
    
    // Calculate distance from eraser center to object center
    const dx = point.x - objCenterX;
    const dy = point.y - objCenterY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    // Check if distance is less than combined radii
    const objRadius = Math.max(objBounds.width, objBounds.height) / 2;
    return distance < (radius + objRadius);
  }

  /**
   * Get preset sizes
   */
  static getPresetSizes() {
    return {
      small: 10,
      medium: 20,
      large: 40,
      xlarge: 60,
    };
  }

  /**
   * Cleanup
   */
  destroy() {
    this.deactivate();
    
    this.canvas.off('mouse:down', this.handleMouseDown);
    this.canvas.off('mouse:move', this.handleMouseMove);
    this.canvas.off('mouse:up', this.handleMouseUp);
    
    if (this.cursorCircle) {
      this.canvas.remove(this.cursorCircle);
      this.cursorCircle = null;
    }
    
    console.log('[EraserTool] Destroyed');
  }
}

export default EraserTool;
