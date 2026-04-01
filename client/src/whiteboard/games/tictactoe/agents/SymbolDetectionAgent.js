/**
 * SymbolDetectionAgent - Detects X and O Symbols
 * Classifies strokes in cells as X or O using geometric heuristics
 */

import { 
  calculateAngle, 
  isClosedPath, 
  calculateCircularity, 
  strokesIntersect,
  calculateConfidence 
} from '../utils/geometryUtils';

class SymbolDetectionAgent {
  constructor() {
    this.confidenceThreshold = 0.6;
  }

  /**
   * Build 3x3 board from cell strokes
   * @param {Map} cellStrokes - Map of cell coordinates to strokes
   * @returns {Array<Array>} 3x3 matrix with 'X', 'O', or null
   */
  buildBoard(cellStrokes) {
    const board = [
      [null, null, null],
      [null, null, null],
      [null, null, null]
    ];
    
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const strokes = cellStrokes.get(`${row},${col}`) || [];
        board[row][col] = this.detectSymbol(strokes);
      }
    }
    
    return board;
  }

  /**
   * Detect symbol in a cell
   * @param {Array} strokes - Array of Fabric.js paths in cell
   * @returns {String} 'X', 'O', or null
   */
  detectSymbol(strokes) {
    if (strokes.length === 0) return null;
    
    // Filter out very small strokes (noise)
    const validStrokes = strokes.filter(stroke => {
      const bounds = stroke.getBoundingRect();
      return bounds.width > 10 && bounds.height > 10;
    });
    
    if (validStrokes.length === 0) return null;
    
    // Try to detect O (single closed circular stroke)
    if (validStrokes.length === 1) {
      const symbol = this.detectCircle(validStrokes[0]);
      if (symbol) return symbol;
    }
    
    // Try to detect X (two intersecting strokes)
    if (validStrokes.length === 2) {
      const symbol = this.detectCross(validStrokes);
      if (symbol) return symbol;
    }
    
    // Fallback: analyze combined geometry
    return this.analyzeGeometry(validStrokes);
  }

  /**
   * Detect if stroke is a circle (O)
   */
  detectCircle(stroke) {
    const circularity = calculateCircularity(stroke);
    const closed = isClosedPath(stroke);
    
    // High circularity + closed path = O
    if (circularity > 0.7 && closed) {
      const confidence = calculateConfidence([stroke], 'O');
      if (confidence >= this.confidenceThreshold) {
        return 'O';
      }
    }
    
    return null;
  }

  /**
   * Detect if strokes form a cross (X)
   */
  detectCross(strokes) {
    if (strokes.length !== 2) return null;
    
    const angle1 = calculateAngle(strokes[0]);
    const angle2 = calculateAngle(strokes[1]);
    
    // Calculate angle difference
    let angleDiff = Math.abs(angle1 - angle2);
    if (angleDiff > 180) angleDiff = 360 - angleDiff;
    
    // X has two lines at roughly 60-120 degrees apart
    if (angleDiff > 60 && angleDiff < 120) {
      // Check if they intersect
      const intersect = strokesIntersect(strokes[0], strokes[1]);
      
      if (intersect) {
        const confidence = calculateConfidence(strokes, 'X');
        if (confidence >= this.confidenceThreshold) {
          return 'X';
        }
      }
    }
    
    return null;
  }

  /**
   * Analyze geometry when simple detection fails
   */
  analyzeGeometry(strokes) {
    // Count closed vs open paths
    const closedCount = strokes.filter(s => isClosedPath(s)).length;
    const openCount = strokes.length - closedCount;
    
    // More closed paths = likely O
    if (closedCount > openCount) {
      // Check if any stroke is circular
      for (const stroke of strokes) {
        if (calculateCircularity(stroke) > 0.6) {
          return 'O';
        }
      }
    }
    
    // More open paths = likely X
    if (openCount >= 2) {
      // Check if strokes intersect
      for (let i = 0; i < strokes.length - 1; i++) {
        for (let j = i + 1; j < strokes.length; j++) {
          if (strokesIntersect(strokes[i], strokes[j])) {
            return 'X';
          }
        }
      }
    }
    
    // Unable to determine
    return null;
  }

  /**
   * Set confidence threshold
   */
  setConfidenceThreshold(threshold) {
    this.confidenceThreshold = threshold;
  }
}

export default SymbolDetectionAgent;
