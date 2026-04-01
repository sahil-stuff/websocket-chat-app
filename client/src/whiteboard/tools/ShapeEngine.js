/**
 * ShapeEngine - Advanced Shape System
 * Handles creation and manipulation of shapes with effects
 * 
 * Shapes Supported:
 * - Rectangle (with rounded corners)
 * - Circle/Ellipse
 * - Triangle
 * - Arrow
 * - Line
 * - Star
 * 
 * Effects:
 * - Shadow
 * - Glow
 * - Dashed borders
 * - Opacity
 * - Rotation
 */

import * as fabric from 'fabric';

class ShapeEngine {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.store = store;
    this.currentShape = null;
    this.isDrawing = false;
    this.startPoint = null;
    this.isActive = false;
    this.activeShapeType = null;
  }

  /**
   * Initialize shape engine
   */
  initialize() {
    console.log('[ShapeEngine] Initializing...');
    
    // Bind event handlers
    this.handleMouseDown = this.handleMouseDown.bind(this);
    this.handleMouseMove = this.handleMouseMove.bind(this);
    this.handleMouseUp = this.handleMouseUp.bind(this);
    
    // Add event listeners
    this.canvas.on('mouse:down', this.handleMouseDown);
    this.canvas.on('mouse:move', this.handleMouseMove);
    this.canvas.on('mouse:up', this.handleMouseUp);
    
    console.log('[ShapeEngine] Initialized successfully');
  }

  /**
   * Activate shape tool
   */
  activate(shapeType) {
    console.log('[ShapeEngine] Activated:', shapeType);
    this.isActive = true;
    this.activeShapeType = shapeType;
    this.canvas.isDrawingMode = false;
    this.canvas.selection = false;
  }

  /**
   * Deactivate shape tool
   */
  deactivate() {
    console.log('[ShapeEngine] Deactivated');
    this.isActive = false;
    this.activeShapeType = null;
    this.currentShape = null;
    this.isDrawing = false;
    this.startPoint = null;
  }

  /**
   * Handle mouse down - start drawing shape
   */
  handleMouseDown(e) {
    if (!this.isActive || !this.activeShapeType) {
      return; // Only handle if shape tool is active
    }
    
    console.log('[ShapeEngine] Mouse down - shape:', this.activeShapeType);
    
    // Ignore if clicking on existing object
    if (e.target) {
      console.log('[ShapeEngine] Clicked on existing object, ignoring');
      return;
    }
    
    const pointer = this.canvas.getScenePoint(e.e);
    this.startPoint = { x: pointer.x, y: pointer.y };
    this.isDrawing = true;
    
    // Create initial shape
    this.currentShape = this.createShape(this.activeShapeType, pointer.x, pointer.y, 0, 0);
    if (this.currentShape) {
      this.canvas.add(this.currentShape);
      this.canvas.setActiveObject(this.currentShape);
      console.log('[ShapeEngine] Shape created and added to canvas');
    }
  }

  /**
   * Handle mouse move - resize shape
   */
  handleMouseMove(e) {
    if (!this.isDrawing || !this.currentShape || !this.startPoint) return;
    
    const pointer = this.canvas.getScenePoint(e.e);
    const width = pointer.x - this.startPoint.x;
    const height = pointer.y - this.startPoint.y;
    
    this.updateShapeSize(this.currentShape, width, height);
    this.canvas.renderAll();
  }

  /**
   * Handle mouse up - finalize shape
   */
  handleMouseUp() {
    if (!this.isDrawing) return;
    
    this.isDrawing = false;
    
    if (this.currentShape) {
      // Save to store
      this.saveShapeToStore(this.currentShape);
      this.currentShape = null;
    }
    
    this.startPoint = null;
  }

  /**
   * Create shape based on type
   */
  createShape(type, x, y, width, height) {
    const defaultProps = {
      left: x,
      top: y,
      fill: 'rgba(59, 130, 246, 0.5)', // Blue with transparency
      stroke: '#3b82f6',
      strokeWidth: 2,
      selectable: true,
      hasControls: true,
      hasBorders: true,
    };

    switch (type) {
      case 'rectangle':
        return this.createRectangle(x, y, width, height, defaultProps);
      case 'circle':
        return this.createCircle(x, y, width, height, defaultProps);
      case 'triangle':
        return this.createTriangle(x, y, width, height, defaultProps);
      case 'arrow':
        return this.createArrow(x, y, width, height, defaultProps);
      case 'line':
        return this.createLine(x, y, width, height, defaultProps);
      case 'star':
        return this.createStar(x, y, width, height, defaultProps);
      default:
        return null;
    }
  }

  /**
   * Create rectangle with rounded corners
   */
  createRectangle(x, y, width, height, props) {
    return new fabric.Rect({
      ...props,
      left: x,
      top: y,
      width: Math.abs(width) || 1,
      height: Math.abs(height) || 1,
      rx: 10, // Rounded corners
      ry: 10,
    });
  }

  /**
   * Create circle/ellipse
   */
  createCircle(x, y, width, height, props) {
    const radiusX = Math.abs(width) / 2 || 1;
    const radiusY = Math.abs(height) / 2 || 1;
    
    return new fabric.Ellipse({
      ...props,
      left: x,
      top: y,
      rx: radiusX,
      ry: radiusY,
      originX: 'left',
      originY: 'top',
    });
  }

  /**
   * Create triangle
   */
  createTriangle(x, y, width, height, props) {
    return new fabric.Triangle({
      ...props,
      left: x,
      top: y,
      width: Math.abs(width) || 1,
      height: Math.abs(height) || 1,
    });
  }

  /**
   * Create arrow using path
   */
  createArrow(x, y, width, height, props) {
    const headLength = 20;
    const headWidth = 15;
    
    // Calculate arrow points
    const x1 = 0;
    const y1 = 0;
    const x2 = width;
    const y2 = height;
    
    // Arrow shaft
    const angle = Math.atan2(y2 - y1, x2 - x1);
    
    // Arrow head points
    const x3 = x2 - headLength * Math.cos(angle - Math.PI / 6);
    const y3 = y2 - headLength * Math.sin(angle - Math.PI / 6);
    const x4 = x2 - headLength * Math.cos(angle + Math.PI / 6);
    const y4 = y2 - headLength * Math.sin(angle + Math.PI / 6);
    
    const pathData = `M ${x1} ${y1} L ${x2} ${y2} M ${x3} ${y3} L ${x2} ${y2} L ${x4} ${y4}`;
    
    return new fabric.Path(pathData, {
      ...props,
      left: x,
      top: y,
      fill: '',
      strokeWidth: 3,
    });
  }

  /**
   * Create line
   */
  createLine(x, y, width, height, props) {
    return new fabric.Line([0, 0, width, height], {
      ...props,
      left: x,
      top: y,
      fill: '',
      strokeWidth: 3,
    });
  }

  /**
   * Create star using path
   */
  createStar(x, y, width, height, props) {
    const points = 5;
    const outerRadius = Math.min(Math.abs(width), Math.abs(height)) / 2 || 1;
    const innerRadius = outerRadius * 0.5;
    
    let pathData = '';
    
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (Math.PI / points) * i - Math.PI / 2;
      const px = radius * Math.cos(angle);
      const py = radius * Math.sin(angle);
      
      if (i === 0) {
        pathData += `M ${px} ${py}`;
      } else {
        pathData += ` L ${px} ${py}`;
      }
    }
    
    pathData += ' Z';
    
    return new fabric.Path(pathData, {
      ...props,
      left: x,
      top: y,
      originX: 'center',
      originY: 'center',
    });
  }

  /**
   * Update shape size during drawing
   */
  updateShapeSize(shape, width, height) {
    if (!shape) return;
    
    const absWidth = Math.abs(width);
    const absHeight = Math.abs(height);
    
    if (shape.type === 'rect') {
      shape.set({
        width: absWidth,
        height: absHeight,
        left: width < 0 ? this.startPoint.x + width : this.startPoint.x,
        top: height < 0 ? this.startPoint.y + height : this.startPoint.y,
      });
    } else if (shape.type === 'ellipse') {
      shape.set({
        rx: absWidth / 2,
        ry: absHeight / 2,
        left: width < 0 ? this.startPoint.x + width : this.startPoint.x,
        top: height < 0 ? this.startPoint.y + height : this.startPoint.y,
      });
    } else if (shape.type === 'triangle') {
      shape.set({
        width: absWidth,
        height: absHeight,
        left: width < 0 ? this.startPoint.x + width : this.startPoint.x,
        top: height < 0 ? this.startPoint.y + height : this.startPoint.y,
      });
    } else if (shape.type === 'line') {
      shape.set({
        x2: width,
        y2: height,
      });
    } else if (shape.type === 'path') {
      // For arrow and star, scale the path
      const scaleX = absWidth / (shape.width || 1);
      const scaleY = absHeight / (shape.height || 1);
      shape.set({
        scaleX: scaleX,
        scaleY: scaleY,
      });
    }
    
    shape.setCoords();
  }

  /**
   * Apply shadow effect to shape
   */
  applyShadow(shape, options = {}) {
    const shadow = new fabric.Shadow({
      color: options.color || 'rgba(0, 0, 0, 0.5)',
      blur: options.blur || 10,
      offsetX: options.offsetX || 5,
      offsetY: options.offsetY || 5,
    });
    
    shape.set({ shadow });
    this.canvas.renderAll();
    this.saveShapeToStore(shape);
  }

  /**
   * Apply glow effect to shape
   */
  applyGlow(shape, options = {}) {
    const glow = new fabric.Shadow({
      color: options.color || '#3b82f6',
      blur: options.blur || 20,
      offsetX: 0,
      offsetY: 0,
    });
    
    shape.set({ shadow: glow });
    this.canvas.renderAll();
    this.saveShapeToStore(shape);
  }

  /**
   * Apply dashed border to shape
   */
  applyDashedBorder(shape, dashArray = [10, 5]) {
    shape.set({ strokeDashArray: dashArray });
    this.canvas.renderAll();
    this.saveShapeToStore(shape);
  }

  /**
   * Update shape properties
   */
  updateShapeProperties(shape, properties) {
    if (!shape) return;
    
    shape.set(properties);
    this.canvas.renderAll();
    this.saveShapeToStore(shape);
  }

  /**
   * Save shape to Zustand store
   */
  saveShapeToStore(shape) {
    if (!shape || !shape.id) {
      shape.id = `shape-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    
    const element = {
      id: shape.id,
      type: 'shape',
      shapeType: shape.type,
      properties: {
        left: shape.left,
        top: shape.top,
        width: shape.width,
        height: shape.height,
        scaleX: shape.scaleX,
        scaleY: shape.scaleY,
        angle: shape.angle,
        fill: shape.fill,
        stroke: shape.stroke,
        strokeWidth: shape.strokeWidth,
        strokeDashArray: shape.strokeDashArray,
        shadow: shape.shadow ? {
          color: shape.shadow.color,
          blur: shape.shadow.blur,
          offsetX: shape.shadow.offsetX,
          offsetY: shape.shadow.offsetY,
        } : null,
        rx: shape.rx,
        ry: shape.ry,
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
    this.canvas.off('mouse:down', this.handleMouseDown);
    this.canvas.off('mouse:move', this.handleMouseMove);
    this.canvas.off('mouse:up', this.handleMouseUp);
    
    console.log('[ShapeEngine] Destroyed');
  }
}

export default ShapeEngine;
