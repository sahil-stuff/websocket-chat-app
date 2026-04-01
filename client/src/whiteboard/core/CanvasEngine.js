/**
 * Canvas Engine - Fabric.js Integration
 * Handles canvas lifecycle, rendering, and responsiveness
 */

import * as fabric from 'fabric';

class CanvasEngine {
  constructor() {
    this.canvas = null;
    this.containerRef = null;
    this.resizeObserver = null;
    this.backgroundColor = '#0f1623';
  }

  /**
   * Initialize Fabric.js canvas
   */
  initialize(canvasElement, containerRef, options = {}) {
    if (!canvasElement || !containerRef) {
      throw new Error('Canvas element and container ref are required');
    }

    // Check if canvas is already initialized
    if (this.canvas) {
      console.warn('[CanvasEngine] Canvas already initialized, disposing first');
      this.destroy();
    }

    this.containerRef = containerRef;

    // Create Fabric.js canvas
    this.canvas = new fabric.Canvas(canvasElement, {
      // Disable canvas panning
      allowTouchScrolling: false,
      
      // DISABLE selection by default - tools will enable when needed
      selection: false,
      
      // Performance optimizations
      renderOnAddRemove: true,
      skipTargetFind: false,
      
      // Interaction settings
      preserveObjectStacking: true,
      
      // Background
      backgroundColor: this.backgroundColor,
      
      // Cursor configuration
      defaultCursor: 'default',
      hoverCursor: 'pointer',
      moveCursor: 'move',
      freeDrawingCursor: 'crosshair',
      
      // Custom options
      ...options,
    });

    // Disable canvas panning completely
    this.disablePanning();

    // Set initial dimensions
    this.resize();

    // Setup resize observer
    this.setupResizeObserver();

    // Setup grid (optional)
    if (options.showGrid) {
      this.drawGrid();
    }

    console.log('[CanvasEngine] Initialized', {
      width: this.canvas.width,
      height: this.canvas.height,
    });

    return this.canvas;
  }

  /**
   * Disable canvas panning completely
   */
  disablePanning() {
    if (!this.canvas) return;

    // Disable all panning interactions
    this.canvas.allowTouchScrolling = false;
    
    // Disable touch pan
    this.canvas.on('touch:gesture', (e) => {
      e.e.preventDefault();
      e.e.stopPropagation();
    });

    console.log('[CanvasEngine] Canvas panning disabled');
  }

  /**
   * Setup ResizeObserver for responsive canvas
   */
  setupResizeObserver() {
    if (!this.containerRef || !this.canvas) return;

    this.resizeObserver = new ResizeObserver((entries) => {
      if (entries.length === 0) return;

      const { width, height } = entries[0].contentRect;
      
      // Update canvas dimensions
      this.canvas.setDimensions({
        width: width,
        height: height,
      });

      // Redraw grid if enabled
      if (this.canvas.backgroundImage) {
        this.drawGrid();
      }

      // Re-render canvas
      this.canvas.renderAll();

      console.log('[CanvasEngine] Canvas resized', { width, height });
    });

    this.resizeObserver.observe(this.containerRef);
  }

  /**
   * Resize canvas to match container
   */
  resize() {
    if (!this.containerRef || !this.canvas) return;

    const { clientWidth, clientHeight } = this.containerRef;

    this.canvas.setDimensions({
      width: clientWidth,
      height: clientHeight,
    });

    this.canvas.renderAll();
  }

  /**
   * Draw grid on canvas background
   */
  drawGrid(gridSize = 30, gridColor = '#475569') {
    if (!this.canvas) return;

    const width = this.canvas.width;
    const height = this.canvas.height;

    // Create grid pattern
    const gridCanvas = document.createElement('canvas');
    gridCanvas.width = width;
    gridCanvas.height = height;
    const ctx = gridCanvas.getContext('2d');

    // Draw grid dots
    ctx.fillStyle = gridColor;
    for (let x = 0; x < width; x += gridSize) {
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    // Create Fabric.js image from canvas
    const gridImage = new fabric.Image(gridCanvas, {
      selectable: false,
      evented: false,
    });

    // Set as background (Fabric.js v7 API)
    this.canvas.backgroundImage = gridImage;
    this.canvas.renderAll();
  }

  /**
   * Set background color
   */
  setBackgroundColor(color) {
    if (!this.canvas) return;

    this.backgroundColor = color;
    this.canvas.backgroundColor = color;
    
    // Adjust grid color based on background
    const isLight = this.isLightColor(color);
    const gridColor = isLight ? '#cbd5e1' : '#475569';
    
    this.drawGrid(30, gridColor);
    this.canvas.renderAll();
  }

  /**
   * Check if color is light
   */
  isLightColor(color) {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substr(0, 2), 16);
    const g = parseInt(hex.substr(2, 2), 16);
    const b = parseInt(hex.substr(4, 2), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 155;
  }

  /**
   * Clear canvas
   */
  clear() {
    if (!this.canvas) return;
    this.canvas.clear();
    this.canvas.backgroundColor = this.backgroundColor;
    this.drawGrid();
    this.canvas.renderAll();
  }

  /**
   * Export canvas to image
   */
  exportToImage(format = 'png', quality = 1) {
    if (!this.canvas) return null;

    return this.canvas.toDataURL({
      format,
      quality,
      multiplier: 2, // 2x resolution
    });
  }

  /**
   * Export canvas to JSON
   */
  exportToJSON() {
    if (!this.canvas) return null;
    return this.canvas.toJSON();
  }

  /**
   * Load canvas from JSON
   */
  loadFromJSON(json, callback) {
    if (!this.canvas) return;

    this.canvas.loadFromJSON(json, () => {
      this.canvas.renderAll();
      if (callback) callback();
    });
  }

  /**
   * Get canvas instance
   */
  getCanvas() {
    return this.canvas;
  }

  /**
   * Destroy canvas and cleanup
   */
  destroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    if (this.canvas) {
      this.canvas.dispose();
      this.canvas = null;
    }

    console.log('[CanvasEngine] Destroyed');
  }
}

export default CanvasEngine;
