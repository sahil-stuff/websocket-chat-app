/**
 * PanTool - Object Movement Tool
 * Allows moving sticky notes, text boxes, and other objects
 * Similar to "Hand" tool in design apps
 */

import * as fabric from 'fabric';

class PanTool {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.store = store;
    this.isActive = false;
    this.isDragging = false;
    this.draggedObject = null;
  }

  /**
   * Initialize pan tool
   */
  initialize() {
    console.log('[PanTool] Initializing...');
    
    // Bind event handlers
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    
    // Add event listeners
    this.canvas.on('mouse:down', this.handleMouseDown);
    this.canvas.on('mouse:move', this.handleMouseMove);
    this.canvas.on('mouse:up', this.handleMouseUp);
    
    console.log('[PanTool] Initialized successfully');
  }

  /**
   * Activate pan tool
   */
  activate() {
    console.log('[PanTool] Activated');
    this.isActive = true;
    this.canvas.isDrawingMode = false;
    this.canvas.selection = false;
    
    // Change cursor to hand
    this.canvas.defaultCursor = 'grab';
    this.canvas.hoverCursor = 'grab';
  }

  /**
   * Deactivate pan tool
   */
  deactivate() {
    console.log('[PanTool] Deactivated');
    this.isActive = false;
    this.isDragging = false;
    this.draggedObject = null;
    
    // Reset cursor
    this.canvas.defaultCursor = 'default';
    this.canvas.hoverCursor = 'pointer';
  }

  /**
   * Handle mouse down - start dragging object
   */
  handleMouseDown(e) {
    if (!this.isActive) return;
    
    // Only pan if clicking on an object
    if (!e.target) return;
    
    this.isDragging = true;
    this.draggedObject = e.target;
    
    // Make object movable
    this.draggedObject.set({
      selectable: true,
      evented: true,
    });
    
    // Set as active object
    this.canvas.setActiveObject(this.draggedObject);
    
    // Change cursor to grabbing
    this.canvas.defaultCursor = 'grabbing';
    
    console.log('[PanTool] Started dragging object:', this.draggedObject.id);
  }

  /**
   * Handle mouse move - drag object
   */
  handleMouseMove(e) {
    if (!this.isActive || !this.isDragging || !this.draggedObject) return;
    
    // Fabric handles the actual dragging
    // We just need to update the cursor
    this.canvas.defaultCursor = 'grabbing';
  }

  /**
   * Handle mouse up - stop dragging
   */
  handleMouseUp(e) {
    if (!this.isActive) return;
    
    if (this.isDragging && this.draggedObject) {
      // Save new position to store
      this.saveObjectPosition(this.draggedObject);
      
      console.log('[PanTool] Stopped dragging object:', this.draggedObject.id);
    }
    
    this.isDragging = false;
    this.draggedObject = null;
    
    // Reset cursor
    this.canvas.defaultCursor = 'grab';
  }

  /**
   * Save object position to store
   */
  saveObjectPosition(obj) {
    if (!obj || !obj.id) return;
    
    const element = this.store.getState().getElement(obj.id);
    if (!element) return;
    
    this.store.getState().updateElement(obj.id, {
      position: { x: obj.left, y: obj.top },
      properties: {
        ...element.properties,
        rotation: obj.angle,
        scaleX: obj.scaleX,
        scaleY: obj.scaleY,
      },
    });
    
    console.log('[PanTool] Saved object position:', obj.id);
  }

  /**
   * Cleanup
   */
  destroy() {
    this.deactivate();
    
    this.canvas.off('mouse:down', this.handleMouseDown);
    this.canvas.off('mouse:move', this.handleMouseMove);
    this.canvas.off('mouse:up', this.handleMouseUp);
    
    console.log('[PanTool] Destroyed');
  }
}

export default PanTool;
