/**
 * StrokeMappingAgent - Maps Strokes to Grid Cells
 * Assigns user strokes to specific grid cells
 */

import { getStrokeCenter, pointInBounds } from '../utils/geometryUtils';

class StrokeMappingAgent {
  constructor() {
    this.strokeCache = new Map();
  }

  /**
   * Map all strokes to grid cells
   * @param {Array} strokes - Array of Fabric.js path objects
   * @param {Object} grid - Grid definition
   * @returns {Map} Map of cell coordinates to strokes
   */
  mapStrokesToCells(strokes, grid) {
    const cellStrokes = new Map();
    
    // Initialize empty arrays for each cell
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        cellStrokes.set(`${row},${col}`, []);
      }
    }
    
    // Map each stroke to a cell
    strokes.forEach(stroke => {
      const cell = this.mapStrokeToCell(stroke, grid);
      if (cell) {
        const key = `${cell.row},${cell.col}`;
        const existing = cellStrokes.get(key) || [];
        existing.push(stroke);
        cellStrokes.set(key, existing);
      }
    });
    
    return cellStrokes;
  }

  /**
   * Map a single stroke to a grid cell
   * @param {Object} stroke - Fabric.js path object
   * @param {Object} grid - Grid definition
   * @returns {Object} { row, col } or null
   */
  mapStrokeToCell(stroke, grid) {
    // Check cache first
    const cacheKey = `${grid.gridId}-${stroke.id}`;
    if (this.strokeCache.has(cacheKey)) {
      return this.strokeCache.get(cacheKey);
    }
    
    // Get stroke center point
    const center = getStrokeCenter(stroke);
    
    // Find which cell contains the center
    for (const cell of grid.cells) {
      if (pointInBounds(center, cell.bounds)) {
        const result = { row: cell.row, col: cell.col };
        this.strokeCache.set(cacheKey, result);
        return result;
      }
    }
    
    // Stroke is outside grid
    return null;
  }

  /**
   * Get strokes for a specific cell
   * @param {Map} cellStrokes - Map from mapStrokesToCells
   * @param {Number} row - Row index (0-2)
   * @param {Number} col - Column index (0-2)
   * @returns {Array} Array of strokes in that cell
   */
  getStrokesForCell(cellStrokes, row, col) {
    return cellStrokes.get(`${row},${col}`) || [];
  }

  /**
   * Clear cache
   */
  clearCache() {
    this.strokeCache.clear();
  }
}

export default StrokeMappingAgent;
