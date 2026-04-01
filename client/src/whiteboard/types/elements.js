/**
 * Element Type Definitions
 * Defines the schema for all whiteboard elements
 */

export const ElementTypes = {
  STROKE: 'stroke',
  SHAPE: 'shape',
  TEXT: 'text',
  STICKY: 'sticky',
  IMAGE: 'image',
};

export const ShapeTypes = {
  RECTANGLE: 'rectangle',
  CIRCLE: 'circle',
  TRIANGLE: 'triangle',
  ARROW: 'arrow',
  LINE: 'line',
  STAR: 'star',
};

export const Tools = {
  SELECT: 'select',
  PAN: 'pan',
  PEN: 'pen',
  ERASER: 'eraser',
  TEXT: 'text',
  SHAPE: 'shape',
  STICKY: 'sticky',
  IMAGE: 'image',
};

/**
 * Create a new element with default properties
 */
export const createElement = (type, properties = {}) => {
  const baseElement = {
    id: `${type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type,
    position: { x: 0, y: 0 },
    properties: {
      opacity: 1,
      rotation: 0,
      zIndex: 0,
      ...properties,
    },
    metadata: {
      createdAt: Date.now(),
      modifiedAt: Date.now(),
    },
  };

  return baseElement;
};

/**
 * Create a stroke element
 */
export const createStroke = (points, options = {}) => {
  return createElement(ElementTypes.STROKE, {
    points,
    strokeWidth: options.strokeWidth || 2,
    strokeColor: options.strokeColor || '#3576f8',
    ...options,
  });
};

/**
 * Create a shape element
 */
export const createShape = (shapeType, dimensions, options = {}) => {
  return createElement(ElementTypes.SHAPE, {
    shapeType,
    width: dimensions.width || 100,
    height: dimensions.height || 100,
    fillColor: options.fillColor || 'transparent',
    strokeColor: options.strokeColor || '#3576f8',
    strokeWidth: options.strokeWidth || 2,
    cornerRadius: options.cornerRadius || 0,
    shadow: options.shadow || null,
    glow: options.glow || null,
    dashPattern: options.dashPattern || null,
    ...options,
  });
};

/**
 * Create a text element
 */
export const createText = (text, options = {}) => {
  return createElement(ElementTypes.TEXT, {
    text,
    fontFamily: options.fontFamily || 'Inter',
    fontSize: options.fontSize || 16,
    fontWeight: options.fontWeight || 'normal',
    color: options.color || '#ffffff',
    textAlign: options.textAlign || 'left',
    ...options,
  });
};

/**
 * Create a sticky note element
 */
export const createSticky = (text, options = {}) => {
  return createElement(ElementTypes.STICKY, {
    text,
    color: options.color || '#3576f8',
    width: options.width || 180,
    height: options.height || 120,
    ...options,
  });
};
