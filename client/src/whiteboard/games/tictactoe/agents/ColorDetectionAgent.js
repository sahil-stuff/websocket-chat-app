/**
 * ColorDetectionAgent - Detects Colors in Tic-Tac-Toe Cells
 * Simplified detection based on stroke colors instead of X/O symbols
 */

class ColorDetectionAgent {
  constructor() {
    this.minStrokeSize = 10; // Minimum stroke size to consider
  }

  /**
   * Build 3x3 board from cell strokes
   * @param {Map} cellStrokes - Map of cell coordinates to strokes
   * @returns {Array<Array>} 3x3 matrix with color hex values or null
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
        board[row][col] = this.detectColor(strokes);
      }
    }
    
    return board;
  }

  /**
   * Detect dominant color in a cell
   * @param {Array} strokes - Array of Fabric.js paths in cell
   * @returns {String} Color hex value or null
   */
  detectColor(strokes) {
    if (strokes.length === 0) return null;
    
    // Filter out very small strokes (noise)
    const validStrokes = strokes.filter(stroke => {
      const bounds = stroke.getBoundingRect();
      return bounds.width > this.minStrokeSize && bounds.height > this.minStrokeSize;
    });
    
    if (validStrokes.length === 0) return null;
    
    // Count colors by frequency
    const colorCounts = new Map();
    
    for (const stroke of validStrokes) {
      const color = this.normalizeColor(stroke.stroke);
      if (color) {
        colorCounts.set(color, (colorCounts.get(color) || 0) + 1);
      }
    }
    
    if (colorCounts.size === 0) return null;
    
    // Return most frequent color
    let maxCount = 0;
    let dominantColor = null;
    
    for (const [color, count] of colorCounts.entries()) {
      if (count > maxCount) {
        maxCount = count;
        dominantColor = color;
      }
    }
    
    return dominantColor;
  }

  /**
   * Normalize color to uppercase hex format
   */
  normalizeColor(color) {
    if (!color) return null;
    
    // Convert to uppercase and ensure # prefix
    let normalized = color.toUpperCase();
    if (!normalized.startsWith('#')) {
      normalized = '#' + normalized;
    }
    
    return normalized;
  }

  /**
   * Check if cell has any strokes
   */
  hasStrokes(strokes) {
    if (!strokes || strokes.length === 0) return false;
    
    return strokes.some(stroke => {
      const bounds = stroke.getBoundingRect();
      return bounds.width > this.minStrokeSize && bounds.height > this.minStrokeSize;
    });
  }

  /**
   * Get all colors present on the board
   */
  getBoardColors(board) {
    const colors = new Set();
    
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (board[row][col]) {
          colors.add(board[row][col]);
        }
      }
    }
    
    return Array.from(colors);
  }

  /**
   * Count cells occupied by a specific color
   */
  countColorCells(board, color) {
    let count = 0;
    
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (board[row][col] === color) {
          count++;
        }
      }
    }
    
    return count;
  }
}

export default ColorDetectionAgent;
