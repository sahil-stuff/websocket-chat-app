/**
 * Geometry Utilities for Tic-Tac-Toe Detection
 * Helper functions for geometric calculations
 */

/**
 * Calculate distance between two points
 */
export function distance(p1, p2) {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
}

/**
 * Calculate angle of a line (in degrees)
 */
export function calculateAngle(stroke) {
  const bounds = stroke.getBoundingRect();
  const path = stroke.path;
  
  if (!path || path.length < 2) return 0;
  
  // Get start and end points
  const start = path[0];
  const end = path[path.length - 1];
  
  const dx = end[1] - start[1];
  const dy = end[2] - start[2];
  
  return Math.atan2(dy, dx) * (180 / Math.PI);
}

/**
 * Check if a path is closed (forms a loop)
 */
export function isClosedPath(stroke, threshold = 20) {
  const path = stroke.path;
  
  if (!path || path.length < 10) return false;
  
  const start = path[0];
  const end = path[path.length - 1];
  
  const dist = Math.sqrt(
    Math.pow(end[1] - start[1], 2) + 
    Math.pow(end[2] - start[2], 2)
  );
  
  return dist < threshold;
}

/**
 * Calculate circularity score (0-1, 1 = perfect circle)
 */
export function calculateCircularity(stroke) {
  const bounds = stroke.getBoundingRect();
  const width = bounds.width;
  const height = bounds.height;
  
  if (width === 0 || height === 0) return 0;
  
  // Perfect circle has aspect ratio of 1
  const aspectRatio = Math.min(width, height) / Math.max(width, height);
  
  // Check if path is closed
  const closed = isClosedPath(stroke);
  
  return closed ? aspectRatio : 0;
}

/**
 * Check if two strokes intersect
 */
export function strokesIntersect(stroke1, stroke2) {
  const bounds1 = stroke1.getBoundingRect();
  const bounds2 = stroke2.getBoundingRect();
  
  // Simple bounding box intersection
  return !(
    bounds1.left + bounds1.width < bounds2.left ||
    bounds2.left + bounds2.width < bounds1.left ||
    bounds1.top + bounds1.height < bounds2.top ||
    bounds2.top + bounds2.height < bounds1.top
  );
}

/**
 * Calculate center point of a stroke
 */
export function getStrokeCenter(stroke) {
  const bounds = stroke.getBoundingRect();
  return {
    x: bounds.left + bounds.width / 2,
    y: bounds.top + bounds.height / 2
  };
}

/**
 * Check if point is inside bounds
 */
export function pointInBounds(point, bounds) {
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
}

/**
 * Calculate confidence score for symbol detection
 */
export function calculateConfidence(strokes, symbolType) {
  if (strokes.length === 0) return 0;
  
  let score = 0;
  
  if (symbolType === 'O') {
    // O should have 1 closed circular stroke
    if (strokes.length === 1) {
      const circularity = calculateCircularity(strokes[0]);
      score = circularity;
    }
  } else if (symbolType === 'X') {
    // X should have 2 intersecting strokes at angles
    if (strokes.length === 2) {
      const angle1 = calculateAngle(strokes[0]);
      const angle2 = calculateAngle(strokes[1]);
      const angleDiff = Math.abs(angle1 - angle2);
      
      // Good X has angles between 60-120 degrees apart
      if (angleDiff > 60 && angleDiff < 120) {
        score = 0.8;
        
        // Bonus if they intersect
        if (strokesIntersect(strokes[0], strokes[1])) {
          score = 0.95;
        }
      }
    }
  }
  
  return score;
}
