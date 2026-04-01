/**
 * Text Engine - Inline Text Editing System
 * Instagram Stories / Figma-like text editing experience
 */

import * as fabric from 'fabric';

class TextEngine {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.store = store;
    this.activeTextBox = null;
    this.isEditing = false;
    this.isActive = false;
  }

  /**
   * Initialize text engine
   */
  initialize() {
    if (!this.canvas) {
      throw new Error('Canvas is required');
    }

    this.setupEventListeners();
    console.log('[TextEngine] Initialized');
  }

  /**
   * Activate text tool
   */
  activate() {
    console.log('[TextEngine] Activated');
    this.isActive = true;
    this.canvas.isDrawingMode = false;
    this.canvas.selection = false;
  }

  /**
   * Deactivate text tool
   */
  deactivate() {
    console.log('[TextEngine] Deactivated');
    this.isActive = false;
    
    // Finalize any active text editing
    if (this.activeTextBox) {
      this.activeTextBox.exitEditing();
    }
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Listen for canvas clicks when text tool is active
    this.canvas.on('mouse:down', this.handleCanvasClick.bind(this));
    
    // Listen for text editing events
    this.canvas.on('text:editing:entered', this.handleTextEditingEntered.bind(this));
    this.canvas.on('text:editing:exited', this.handleTextEditingExited.bind(this));
    this.canvas.on('text:changed', this.handleTextChanged.bind(this));
  }

  /**
   * Handle canvas click for text tool
   */
  handleCanvasClick(e) {
    // Only handle if text tool is active
    if (!this.isActive) return;
    
    // If clicked on existing text, edit it
    if (e.target && e.target.type === 'i-text') {
      this.editText(e.target);
      return;
    }
    
    // If clicked on empty space, create new text
    if (!e.target) {
      const pointer = this.canvas.getScenePoint(e.e);
      this.createTextBox(pointer.x, pointer.y);
    }
  }

  /**
   * Create new text box at position
   */
  createTextBox(x, y) {
    const toolOptions = this.store?.getState().toolOptions || {};
    
    // Create Fabric.js IText (editable text)
    const textBox = new fabric.IText('', {
      left: x,
      top: y,
      fontFamily: toolOptions.fontFamily || 'Inter',
      fontSize: toolOptions.fontSize || 16,
      fontWeight: toolOptions.fontWeight || 'normal',
      fill: toolOptions.color || '#ffffff',
      editable: true,
      selectable: true,
      
      // Styling
      backgroundColor: 'transparent',
      textAlign: 'left',
      
      // Behavior
      lockScalingFlip: true,
      
      // Custom properties
      id: `text-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      elementType: 'text',
    });

    // Add to canvas
    this.canvas.add(textBox);
    
    // Set as active and enter editing mode immediately
    this.canvas.setActiveObject(textBox);
    textBox.enterEditing();
    textBox.selectAll();
    
    // Store reference
    this.activeTextBox = textBox;
    this.isEditing = true;
    
    // Update store
    if (this.store) {
      this.store.getState().setTextEditing(true, textBox.id);
    }
    
    // Emit event for floating toolbar
    this.emitTextEditingEvent(textBox);
    
    console.log('[TextEngine] Created text box:', textBox.id);
    
    return textBox;
  }

  /**
   * Edit existing text box
   */
  editText(textBox) {
    if (!textBox || textBox.type !== 'i-text') return;
    
    // Set as active
    this.canvas.setActiveObject(textBox);
    
    // Enter editing mode
    textBox.enterEditing();
    textBox.selectAll();
    
    // Store reference
    this.activeTextBox = textBox;
    this.isEditing = true;
    
    // Update store
    if (this.store) {
      this.store.getState().setTextEditing(true, textBox.id);
    }
    
    // Emit event for floating toolbar
    this.emitTextEditingEvent(textBox);
    
    console.log('[TextEngine] Editing text box:', textBox.id);
  }

  /**
   * Handle text editing entered
   */
  handleTextEditingEntered(e) {
    const textBox = e.target;
    this.activeTextBox = textBox;
    this.isEditing = true;
    
    if (this.store) {
      this.store.getState().setTextEditing(true, textBox.id);
    }
    
    this.emitTextEditingEvent(textBox);
  }

  /**
   * Handle text editing exited
   */
  handleTextEditingExited(e) {
    const textBox = e.target;
    
    // If text is empty, remove it
    if (!textBox.text || textBox.text.trim() === '') {
      this.canvas.remove(textBox);
      console.log('[TextEngine] Removed empty text box');
    } else {
      // Save to store
      this.saveTextToStore(textBox);
    }
    
    this.activeTextBox = null;
    this.isEditing = false;
    
    if (this.store) {
      this.store.getState().setTextEditing(false, null);
    }
    
    // Emit event to hide floating toolbar
    this.emitTextEditingEvent(null);
  }

  /**
   * Handle text changed
   */
  handleTextChanged(e) {
    const textBox = e.target;
    
    // Auto-resize text box
    this.autoResizeTextBox(textBox);
    
    // Update in real-time
    if (this.store) {
      this.updateTextInStore(textBox);
    }
  }

  /**
   * Auto-resize text box to fit content
   */
  autoResizeTextBox(textBox) {
    if (!textBox) return;
    
    // Fabric.js IText auto-resizes by default
    // But we can add constraints if needed
    
    const maxWidth = this.canvas.width * 0.8;
    if (textBox.width > maxWidth) {
      textBox.set({ width: maxWidth });
    }
    
    this.canvas.renderAll();
  }

  /**
   * Update text styling in real-time
   */
  updateTextStyle(property, value) {
    if (!this.activeTextBox) return;
    
    const updates = {};
    
    switch (property) {
      case 'fontFamily':
        updates.fontFamily = value;
        break;
      case 'fontSize':
        updates.fontSize = parseInt(value);
        break;
      case 'fontWeight':
        updates.fontWeight = value;
        break;
      case 'color':
        updates.fill = value;
        break;
      case 'textAlign':
        updates.textAlign = value;
        break;
      case 'underline':
        updates.underline = value;
        break;
      case 'linethrough':
        updates.linethrough = value;
        break;
      case 'italic':
        updates.fontStyle = value ? 'italic' : 'normal';
        break;
      default:
        break;
    }
    
    // Apply updates
    this.activeTextBox.set(updates);
    this.canvas.renderAll();
    
    // Update store
    this.updateTextInStore(this.activeTextBox);
    
    console.log('[TextEngine] Updated text style:', property, value);
  }

  /**
   * Save text to store
   */
  saveTextToStore(textBox) {
    if (!this.store || !textBox) return;
    
    const element = {
      id: textBox.id,
      type: 'text',
      position: { x: textBox.left, y: textBox.top },
      properties: {
        text: textBox.text,
        fontFamily: textBox.fontFamily,
        fontSize: textBox.fontSize,
        fontWeight: textBox.fontWeight,
        color: textBox.fill,
        textAlign: textBox.textAlign,
        underline: textBox.underline,
        linethrough: textBox.linethrough,
        italic: textBox.fontStyle === 'italic',
        opacity: textBox.opacity,
        rotation: textBox.angle,
      },
    };
    
    // Check if element exists
    const existing = this.store.getState().getElement(textBox.id);
    
    if (existing) {
      this.store.getState().updateElement(textBox.id, element);
    } else {
      this.store.getState().addElement(element);
    }
  }

  /**
   * Update text in store (real-time)
   */
  updateTextInStore(textBox) {
    if (!this.store || !textBox) return;
    
    const existing = this.store.getState().getElement(textBox.id);
    if (!existing) return;
    
    this.store.getState().updateElement(textBox.id, {
      properties: {
        ...existing.properties,
        text: textBox.text,
        fontFamily: textBox.fontFamily,
        fontSize: textBox.fontSize,
        fontWeight: textBox.fontWeight,
        color: textBox.fill,
        textAlign: textBox.textAlign,
      },
    });
  }

  /**
   * Emit text editing event for UI components
   */
  emitTextEditingEvent(textBox) {
    const event = new CustomEvent('whiteboard:text-editing', {
      detail: {
        isEditing: !!textBox,
        textBox: textBox ? {
          id: textBox.id,
          position: { x: textBox.left, y: textBox.top },
          text: textBox.text,
          fontFamily: textBox.fontFamily,
          fontSize: textBox.fontSize,
          fontWeight: textBox.fontWeight,
          color: textBox.fill,
          textAlign: textBox.textAlign,
        } : null,
      },
    });
    
    window.dispatchEvent(event);
  }

  /**
   * Get active text box
   */
  getActiveTextBox() {
    return this.activeTextBox;
  }

  /**
   * Is currently editing text
   */
  isTextEditing() {
    return this.isEditing;
  }

  /**
   * Finalize text editing
   */
  finalizeText() {
    if (this.activeTextBox) {
      this.activeTextBox.exitEditing();
    }
  }

  /**
   * Destroy text engine
   */
  destroy() {
    this.deactivate();
    
    if (this.canvas) {
      this.canvas.off('mouse:down');
      this.canvas.off('text:editing:entered');
      this.canvas.off('text:editing:exited');
      this.canvas.off('text:changed');
    }
    
    console.log('[TextEngine] Destroyed');
  }
}

export default TextEngine;
