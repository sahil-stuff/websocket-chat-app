/**
 * StickyNoteTool - Sticky Notes with Glassmorphism
 * Draggable colored sticky notes
 */

import * as fabric from 'fabric';

class StickyNoteTool {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.store = store;
    this.isActive = false;
    
    // Vibrant solid colors for clear distinction
    this.colors = [
      { 
        name: 'Sunset', 
        bg: '#FFB74D', // Solid orange
        border: '#FF9800',
        text: '#E65100',
        shadow: 'rgba(255, 152, 0, 0.5)'
      },
      { 
        name: 'Ocean', 
        bg: '#64B5F6', // Solid blue
        border: '#2196F3',
        text: '#0D47A1',
        shadow: 'rgba(33, 150, 243, 0.5)'
      },
      { 
        name: 'Mint', 
        bg: '#81C784', // Solid green
        border: '#4CAF50',
        text: '#1B5E20',
        shadow: 'rgba(76, 175, 80, 0.5)'
      },
      { 
        name: 'Lavender', 
        bg: '#BA68C8', // Solid purple
        border: '#9C27B0',
        text: '#4A148C',
        shadow: 'rgba(156, 39, 176, 0.5)'
      },
      { 
        name: 'Rose', 
        bg: '#F06292', // Solid pink
        border: '#E91E63',
        text: '#880E4F',
        shadow: 'rgba(233, 30, 99, 0.5)'
      },
      { 
        name: 'Amber', 
        bg: '#FFD54F', // Solid yellow
        border: '#FFC107',
        text: '#FF6F00',
        shadow: 'rgba(255, 193, 7, 0.5)'
      },
    ];
    this.currentColorIndex = 0;
  }

  /**
   * Initialize sticky note tool
   */
  initialize() {
    console.log('[StickyNoteTool] Initializing...');
    
    // Bind event handlers
    this.handleMouseDown = this.handleMouseDown.bind(this);
    
    // Add event listeners
    this.canvas.on('mouse:down', this.handleMouseDown);
    
    console.log('[StickyNoteTool] Initialized successfully');
  }

  /**
   * Activate sticky note tool
   */
  activate() {
    console.log('[StickyNoteTool] Activated');
    this.isActive = true;
    this.canvas.isDrawingMode = false;
    this.canvas.selection = false;
  }

  /**
   * Deactivate sticky note tool
   */
  deactivate() {
    console.log('[StickyNoteTool] Deactivated');
    this.isActive = false;
  }

  /**
   * Handle mouse down - create sticky note
   */
  handleMouseDown(e) {
    if (!this.isActive) return;
    
    // Ignore if clicking on existing object
    if (e.target) return;
    
    const pointer = this.canvas.getScenePoint(e.e);
    this.createStickyNote(pointer.x, pointer.y);
  }

  /**
   * Create a sticky note at position with glassmorphism design
   */
  createStickyNote(x, y) {
    const color = this.colors[this.currentColorIndex];
    this.currentColorIndex = (this.currentColorIndex + 1) % this.colors.length;
    
    const noteWidth = 220;
    const noteHeight = 220;
    
    // Create glassmorphism background rectangle
    const rect = new fabric.Rect({
      width: noteWidth,
      height: noteHeight,
      fill: color.bg,
      stroke: color.border,
      strokeWidth: 2,
      rx: 16,
      ry: 16,
      shadow: {
        color: color.shadow,
        blur: 20,
        offsetX: 0,
        offsetY: 8,
      },
    });
    
    // Create header bar (top accent)
    const header = new fabric.Rect({
      width: noteWidth,
      height: 6,
      fill: color.border,
      rx: 16,
      ry: 16,
      left: 0,
      top: 0,
    });
    
    // Create text with better styling
    const text = new fabric.IText('Double-click to edit', {
      fontSize: 15,
      fill: color.text,
      fontFamily: 'Inter, system-ui, sans-serif',
      fontWeight: '500',
      width: noteWidth - 32,
      left: 16,
      top: 24,
      editable: true,
      lineHeight: 1.5,
    });
    
    // Create subtle inner glow effect with another rect
    const innerGlow = new fabric.Rect({
      width: noteWidth - 4,
      height: noteHeight - 4,
      fill: 'transparent',
      stroke: 'rgba(255, 255, 255, 0.3)',
      strokeWidth: 1,
      rx: 14,
      ry: 14,
      left: 2,
      top: 2,
    });
    
    // Group all elements
    const group = new fabric.Group([rect, innerGlow, header, text], {
      left: x,
      top: y,
      selectable: true,
      hasControls: true,
      hasBorders: true,
      borderColor: color.border,
      cornerColor: color.border,
      cornerStyle: 'circle',
      cornerSize: 10,
      transparentCorners: false,
      borderDashArray: [5, 5],
    });
    
    // Store color info for later
    group.stickyColor = color;
    group.stickyNoteType = 'glassmorphism';
    
    this.canvas.add(group);
    this.canvas.setActiveObject(group);
    
    // Save to store
    this.saveStickyToStore(group);
    
    // Allow editing text on double-click
    group.on('mousedblclick', () => {
      this.editStickyText(group);
    });
    
    console.log('[StickyNoteTool] Created glassmorphism sticky note:', color.name);
  }

  /**
   * Edit sticky note text
   */
  editStickyText(group) {
    // Ungroup to edit text
    const items = group._objects;
    const text = items.find(item => item.type === 'i-text');
    
    if (text) {
      text.enterEditing();
      text.selectAll();
    }
  }

  /**
   * Save sticky note to store
   */
  saveStickyToStore(group) {
    if (!group.id) {
      group.id = `sticky-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }
    
    const element = {
      id: group.id,
      type: 'sticky',
      properties: {
        left: group.left,
        top: group.top,
        width: group.width,
        height: group.height,
        color: group.stickyColor,
        text: group._objects[1]?.text || '',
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
    console.log('[StickyNoteTool] Destroyed');
  }
}

export default StickyNoteTool;
