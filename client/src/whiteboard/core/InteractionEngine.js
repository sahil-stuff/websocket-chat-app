/**
 * Interaction Engine - Element Selection and Manipulation
 * Handles selection, drag, resize, rotate WITHOUT canvas panning
 */

class InteractionEngine {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.store = store;
    this.isInitialized = false;
    this.isActive = false;
  }

  /**
   * Initialize interaction system
   */
  initialize() {
    if (!this.canvas) {
      throw new Error('Canvas is required');
    }

    // Ensure canvas panning is disabled
    this.disablePanning();
    
    // Setup event listeners
    this.setupEventListeners();
    
    this.isInitialized = true;
    console.log('[InteractionEngine] Initialized');
  }

  /**
   * Activate selection mode
   */
  activate() {
    console.log('[InteractionEngine] Activated - Selection mode');
    this.isActive = true;
    this.canvas.selection = true; // Enable area selection
    this.canvas.isDrawingMode = false;
  }

  /**
   * Deactivate selection mode
   */
  deactivate() {
    console.log('[InteractionEngine] Deactivated');
    this.isActive = false;
    this.canvas.selection = false;
  }

  /**
   * Disable canvas panning completely
   */
  disablePanning() {
    // Disable all panning mechanisms
    this.canvas.allowTouchScrolling = false;
    this.canvas.selection = true;
    
    // Prevent viewport transform
    this.canvas.viewportTransform = [1, 0, 0, 1, 0, 0];
    
    console.log('[InteractionEngine] Canvas panning disabled');
  }

  /**
   * Setup event listeners for interactions
   */
  setupEventListeners() {
    // Selection events
    this.canvas.on('selection:created', this.handleSelectionCreated.bind(this));
    this.canvas.on('selection:updated', this.handleSelectionUpdated.bind(this));
    this.canvas.on('selection:cleared', this.handleSelectionCleared.bind(this));
    
    // Object modification events
    this.canvas.on('object:modified', this.handleObjectModified.bind(this));
    this.canvas.on('object:moving', this.handleObjectMoving.bind(this));
    this.canvas.on('object:scaling', this.handleObjectScaling.bind(this));
    this.canvas.on('object:rotating', this.handleObjectRotating.bind(this));
    
    // Mouse events
    this.canvas.on('mouse:down', this.handleMouseDown.bind(this));
    this.canvas.on('mouse:move', this.handleMouseMove.bind(this));
    this.canvas.on('mouse:up', this.handleMouseUp.bind(this));
    
    console.log('[InteractionEngine] Event listeners setup complete');
  }

  /**
   * Handle selection created
   */
  handleSelectionCreated(e) {
    const selectedObjects = e.selected || [];
    const selectedIds = selectedObjects.map(obj => obj.id).filter(Boolean);
    
    if (this.store) {
      this.store.getState().selectElements(selectedIds);
    }
    
    console.log('[InteractionEngine] Selection created:', selectedIds);
  }

  /**
   * Handle selection updated
   */
  handleSelectionUpdated(e) {
    const selectedObjects = e.selected || [];
    const selectedIds = selectedObjects.map(obj => obj.id).filter(Boolean);
    
    if (this.store) {
      this.store.getState().selectElements(selectedIds);
    }
    
    console.log('[InteractionEngine] Selection updated:', selectedIds);
  }

  /**
   * Handle selection cleared
   */
  handleSelectionCleared() {
    if (this.store) {
      this.store.getState().clearSelection();
    }
    
    console.log('[InteractionEngine] Selection cleared');
  }

  /**
   * Handle object modified
   */
  handleObjectModified(e) {
    const obj = e.target;
    if (!obj || !obj.id) return;
    
    // Update element in store
    if (this.store) {
      this.store.getState().updateElement(obj.id, {
        position: { x: obj.left, y: obj.top },
        properties: {
          ...this.store.getState().getElement(obj.id)?.properties,
          rotation: obj.angle,
          scaleX: obj.scaleX,
          scaleY: obj.scaleY,
        },
      });
    }
    
    console.log('[InteractionEngine] Object modified:', obj.id);
  }

  /**
   * Handle object moving
   */
  handleObjectMoving(e) {
    const obj = e.target;
    if (!obj) return;
    
    // Optional: Snap to grid
    // obj.left = Math.round(obj.left / 10) * 10;
    // obj.top = Math.round(obj.top / 10) * 10;
  }

  /**
   * Handle object scaling
   */
  handleObjectScaling(e) {
    const obj = e.target;
    if (!obj) return;
    
    // Optional: Maintain aspect ratio
    // if (e.e.shiftKey) {
    //   obj.lockScalingFlip = true;
    // }
  }

  /**
   * Handle object rotating
   */
  handleObjectRotating(e) {
    const obj = e.target;
    if (!obj) return;
    
    // Optional: Snap rotation to 15° increments
    // if (e.e.shiftKey) {
    //   obj.angle = Math.round(obj.angle / 15) * 15;
    // }
  }

  /**
   * Handle mouse down
   */
  handleMouseDown(e) {
    // Only handle if selection mode is active
    if (!this.isActive) {
      return;
    }
    
    console.log('[InteractionEngine] Mouse down - select mode');
  }

  /**
   * Handle mouse move
   */
  handleMouseMove(e) {
    // Only handle for select tool
    if (!this.isActive) {
      return;
    }
    
    // Update cursor position in store for collaboration
    if (this.store) {
      // Throttle cursor updates
      if (!this._lastCursorUpdate || Date.now() - this._lastCursorUpdate > 50) {
        this._lastCursorUpdate = Date.now();
        // Store cursor position for collaboration
      }
    }
  }

  /**
   * Handle mouse up
   */
  handleMouseUp(e) {
    // Only handle for select tool
    if (!this.isActive) {
      return;
    }
  }

  /**
   * Select element by ID
   */
  selectElement(id) {
    const obj = this.canvas.getObjects().find(o => o.id === id);
    if (obj) {
      this.canvas.setActiveObject(obj);
      this.canvas.renderAll();
    }
  }

  /**
   * Select multiple elements
   */
  selectElements(ids) {
    const objects = this.canvas.getObjects().filter(o => ids.includes(o.id));
    if (objects.length > 0) {
      const selection = new fabric.ActiveSelection(objects, {
        canvas: this.canvas,
      });
      this.canvas.setActiveObject(selection);
      this.canvas.renderAll();
    }
  }

  /**
   * Clear selection
   */
  clearSelection() {
    this.canvas.discardActiveObject();
    this.canvas.renderAll();
  }

  /**
   * Delete selected elements
   */
  deleteSelected() {
    const activeObjects = this.canvas.getActiveObjects();
    if (activeObjects.length > 0) {
      activeObjects.forEach(obj => {
        this.canvas.remove(obj);
      });
      this.canvas.discardActiveObject();
      this.canvas.renderAll();
    }
  }

  /**
   * Enable/disable object controls
   */
  setControlsVisible(visible) {
    this.canvas.getObjects().forEach(obj => {
      obj.hasControls = visible;
      obj.hasBorders = visible;
    });
    this.canvas.renderAll();
  }

  /**
   * Destroy interaction engine
   */
  destroy() {
    this.deactivate();
    
    if (this.canvas) {
      this.canvas.off('selection:created');
      this.canvas.off('selection:updated');
      this.canvas.off('selection:cleared');
      this.canvas.off('object:modified');
      this.canvas.off('object:moving');
      this.canvas.off('object:scaling');
      this.canvas.off('object:rotating');
      this.canvas.off('mouse:down');
      this.canvas.off('mouse:move');
      this.canvas.off('mouse:up');
    }
    
    this.isInitialized = false;
    console.log('[InteractionEngine] Destroyed');
  }
}

export default InteractionEngine;
