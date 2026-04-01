/**
 * GridManagerAgent - Manages Tic-Tac-Toe Grid Detection
 * Provides normalized 3x3 grid system
 */

import { createPredefinedGrid, detectGridFromLines, findGridMarker, validateGrid } from '../utils/gridUtils';

class GridManagerAgent {
  constructor(canvas) {
    this.canvas = canvas;
    this.detectedGrids = new Map();
  }

  /**
   * Detect all Tic-Tac-Toe grids on canvas
   * @returns {Array} Array of grid objects
   */
  detectGrids() {
    const grids = [];
    
    // Strategy 1: Look for predefined grid markers (template grids)
    const marker = findGridMarker(this.canvas);
    if (marker) {
      const grid = this.createGridFromMarker(marker);
      if (validateGrid(grid)) {
        grids.push(grid);
        this.detectedGrids.set(grid.gridId, grid);
        console.log('[GridManagerAgent] Template grid detected');
      }
    }
    
    // Strategy 2: Detect freeform hand-drawn grids
    const freeformGrid = this.detectFreeformGrid();
    if (freeformGrid && validateGrid(freeformGrid)) {
      // Check if not duplicate of template grid
      const isDuplicate = grids.some(g => 
        Math.abs(g.origin.x - freeformGrid.origin.x) < 50 &&
        Math.abs(g.origin.y - freeformGrid.origin.y) < 50
      );
      
      if (!isDuplicate) {
        grids.push(freeformGrid);
        this.detectedGrids.set(freeformGrid.gridId, freeformGrid);
        console.log('[GridManagerAgent] Freeform grid detected');
      }
    }
    
    return grids;
  }

  /**
   * Create grid from marker object
   */
  createGridFromMarker(marker) {
    const bounds = marker.getBoundingRect();
    const cellSize = Math.min(bounds.width, bounds.height) / 3;
    
    return createPredefinedGrid(
      { x: bounds.left, y: bounds.top },
      cellSize
    );
  }

  /**
   * Extract line objects from canvas
   */
  extractLines() {
    const objects = this.canvas.getObjects();
    const lines = [];
    
    console.log(`[GridManagerAgent] Extracting lines from ${objects.length} objects`);
    
    objects.forEach((obj, index) => {
      if (obj.type === 'line') {
        // Direct line object
        const line = {
          x1: obj.x1 + obj.left,
          y1: obj.y1 + obj.top,
          x2: obj.x2 + obj.left,
          y2: obj.y2 + obj.top,
          length: this.calculateLineLength(obj.x1, obj.y1, obj.x2, obj.y2)
        };
        lines.push(line);
        console.log(`[GridManagerAgent] Line object ${index}:`, line);
      } else if (obj.type === 'path') {
        // Try to extract line from path (for pen-drawn lines)
        const line = this.pathToLine(obj);
        if (line) {
          lines.push(line);
          console.log(`[GridManagerAgent] Path ${index} converted to line:`, line);
        } else {
          console.log(`[GridManagerAgent] Path ${index} rejected (not straight enough or too short)`);
        }
      }
    });
    
    console.log(`[GridManagerAgent] Total lines extracted: ${lines.length}`);
    
    // Filter out very short lines (noise)
    const filtered = lines.filter(line => line.length > 50);
    console.log(`[GridManagerAgent] Lines after filtering (>50px): ${filtered.length}`);
    
    return filtered;
  }

  /**
   * Calculate line length
   */
  calculateLineLength(x1, y1, x2, y2) {
    return Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
  }

  /**
   * Convert path to line if it's straight
   */
  pathToLine(path) {
    const pathData = path.path;
    if (!pathData || pathData.length < 2) {
      console.log('[GridManagerAgent] Path has insufficient data points');
      return null;
    }
    
    console.log('[GridManagerAgent] Path data sample:', pathData.slice(0, 3));
    
    // Get path bounds
    const bounds = path.getBoundingRect();
    console.log('[GridManagerAgent] Path bounds:', bounds);
    
    // Extract start and end points from path data
    // Fabric.js path format: ['M', x, y] or ['L', x, y] or ['Q', x1, y1, x, y]
    let startX, startY, endX, endY;
    
    // Find first point (usually 'M' command)
    const firstCmd = pathData[0];
    if (Array.isArray(firstCmd)) {
      startX = firstCmd[1];
      startY = firstCmd[2];
    } else {
      console.log('[GridManagerAgent] Unexpected path format');
      return null;
    }
    
    // Find last point
    const lastCmd = pathData[pathData.length - 1];
    if (Array.isArray(lastCmd)) {
      // For 'L' or 'M' commands: [cmd, x, y]
      // For 'Q' commands: [cmd, x1, y1, x, y]
      if (lastCmd.length === 3) {
        endX = lastCmd[1];
        endY = lastCmd[2];
      } else if (lastCmd.length === 5) {
        endX = lastCmd[3];
        endY = lastCmd[4];
      } else {
        console.log('[GridManagerAgent] Unknown path command format');
        return null;
      }
    }
    
    // Check if path is relatively straight
    const straightness = this.calculateStraightness(pathData);
    console.log('[GridManagerAgent] Path straightness:', straightness);
    
    if (straightness < 0.70) { // Lowered threshold even more for hand-drawn lines
      console.log('[GridManagerAgent] Path not straight enough');
      return null;
    }
    
    // Create line with absolute coordinates
    const line = {
      x1: bounds.left + startX,
      y1: bounds.top + startY,
      x2: bounds.left + endX,
      y2: bounds.top + endY
    };
    
    line.length = this.calculateLineLength(line.x1, line.y1, line.x2, line.y2);
    
    console.log('[GridManagerAgent] Converted line:', line);
    
    return line;
  }

  /**
   * Calculate how straight a path is (0-1)
   */
  calculateStraightness(pathData) {
    if (pathData.length < 3) return 1;
    
    // Get start and end points
    const start = pathData[0];
    const end = pathData[pathData.length - 1];
    
    let startX, startY, endX, endY;
    
    // Extract start point
    if (Array.isArray(start) && start.length >= 3) {
      startX = start[1];
      startY = start[2];
    } else {
      return 0;
    }
    
    // Extract end point
    if (Array.isArray(end)) {
      if (end.length === 3) {
        endX = end[1];
        endY = end[2];
      } else if (end.length === 5) {
        endX = end[3];
        endY = end[4];
      } else {
        return 0;
      }
    } else {
      return 0;
    }
    
    // Calculate direct distance
    const directDist = Math.sqrt(
      Math.pow(endX - startX, 2) + 
      Math.pow(endY - startY, 2)
    );
    
    // Calculate path length by summing all segments
    let pathLength = 0;
    for (let i = 1; i < pathData.length; i++) {
      const prev = pathData[i - 1];
      const curr = pathData[i];
      
      if (!Array.isArray(prev) || !Array.isArray(curr)) continue;
      
      let prevX, prevY, currX, currY;
      
      // Extract previous point
      if (prev.length === 3) {
        prevX = prev[1];
        prevY = prev[2];
      } else if (prev.length === 5) {
        prevX = prev[3];
        prevY = prev[4];
      } else {
        continue;
      }
      
      // Extract current point
      if (curr.length === 3) {
        currX = curr[1];
        currY = curr[2];
      } else if (curr.length === 5) {
        currX = curr[3];
        currY = curr[4];
      } else {
        continue;
      }
      
      pathLength += Math.sqrt(
        Math.pow(currX - prevX, 2) + 
        Math.pow(currY - prevY, 2)
      );
    }
    
    // Straightness = direct distance / path length
    const straightness = pathLength > 0 ? directDist / pathLength : 0;
    
    return straightness;
  }

  /**
   * Get grid by ID
   */
  getGrid(gridId) {
    return this.detectedGrids.get(gridId);
  }

  /**
   * Clear detected grids
   */
  clear() {
    this.detectedGrids.clear();
  }

  /**
   * Detect freeform hand-drawn grid
   * @returns {Object|null} Grid object or null
   */
  detectFreeformGrid() {
    console.log('[GridManagerAgent] Attempting freeform grid detection...');
    
    // Extract all lines from canvas
    const lines = this.extractLines();
    
    if (lines.length < 4) {
      console.log('[GridManagerAgent] Not enough lines for grid (need at least 4)');
      return null;
    }
    
    // Separate into horizontal and vertical lines
    const horizontal = lines.filter(line => this.isHorizontalLine(line));
    const vertical = lines.filter(line => this.isVerticalLine(line));
    
    console.log(`[GridManagerAgent] Found ${horizontal.length} horizontal, ${vertical.length} vertical lines`);
    
    // Need at least 2 horizontal and 2 vertical lines
    if (horizontal.length < 2 || vertical.length < 2) {
      console.log('[GridManagerAgent] Insufficient lines for grid');
      return null;
    }
    
    // Find best 2 horizontal and 2 vertical lines that form a grid
    const gridLines = this.findBestGridLines(horizontal, vertical);
    
    if (!gridLines) {
      console.log('[GridManagerAgent] Could not find valid grid pattern');
      return null;
    }
    
    // Create grid from lines
    const grid = this.createGridFromLines(gridLines);
    
    console.log('[GridManagerAgent] Freeform grid created:', grid);
    return grid;
  }

  /**
   * Check if line is horizontal (within tolerance)
   */
  isHorizontalLine(line) {
    const angle = Math.abs(Math.atan2(line.y2 - line.y1, line.x2 - line.x1) * (180 / Math.PI));
    return angle < 15 || angle > 165;
  }

  /**
   * Check if line is vertical (within tolerance)
   */
  isVerticalLine(line) {
    const angle = Math.abs(Math.atan2(line.y2 - line.y1, line.x2 - line.x1) * (180 / Math.PI));
    return (angle > 75 && angle < 105);
  }

  /**
   * Find best 2 horizontal and 2 vertical lines that form a grid
   */
  findBestGridLines(horizontal, vertical) {
    // Sort horizontal lines by Y position
    horizontal.sort((a, b) => Math.min(a.y1, a.y2) - Math.min(b.y1, b.y2));
    
    // Sort vertical lines by X position
    vertical.sort((a, b) => Math.min(a.x1, a.x2) - Math.min(b.x1, b.x2));
    
    // Try to find 2 horizontal lines that are roughly evenly spaced
    let bestHorizontal = null;
    let bestHScore = 0;
    
    for (let i = 0; i < horizontal.length - 1; i++) {
      for (let j = i + 1; j < horizontal.length; j++) {
        const h1 = horizontal[i];
        const h2 = horizontal[j];
        
        // Check if lines are roughly parallel and evenly spaced
        const score = this.scoreLinePair(h1, h2, 'horizontal');
        if (score > bestHScore) {
          bestHScore = score;
          bestHorizontal = [h1, h2];
        }
      }
    }
    
    // Try to find 2 vertical lines that are roughly evenly spaced
    let bestVertical = null;
    let bestVScore = 0;
    
    for (let i = 0; i < vertical.length - 1; i++) {
      for (let j = i + 1; j < vertical.length; j++) {
        const v1 = vertical[i];
        const v2 = vertical[j];
        
        // Check if lines are roughly parallel and evenly spaced
        const score = this.scoreLinePair(v1, v2, 'vertical');
        if (score > bestVScore) {
          bestVScore = score;
          bestVertical = [v1, v2];
        }
      }
    }
    
    // Need both horizontal and vertical pairs
    if (!bestHorizontal || !bestVertical) {
      return null;
    }
    
    // Validate that lines form a reasonable grid
    if (bestHScore < 0.5 || bestVScore < 0.5) {
      console.log('[GridManagerAgent] Grid quality too low:', { bestHScore, bestVScore });
      return null;
    }
    
    return {
      horizontal: bestHorizontal,
      vertical: bestVertical
    };
  }

  /**
   * Score a pair of lines for grid quality
   */
  scoreLinePair(line1, line2, orientation) {
    let score = 1.0;
    
    if (orientation === 'horizontal') {
      // Check Y-axis spacing
      const y1 = (line1.y1 + line1.y2) / 2;
      const y2 = (line2.y1 + line2.y2) / 2;
      const spacing = Math.abs(y2 - y1);
      
      // Prefer spacing between 50-300 pixels
      if (spacing < 50 || spacing > 300) {
        score *= 0.5;
      }
      
      // Check if lines are roughly same length
      const len1 = Math.abs(line1.x2 - line1.x1);
      const len2 = Math.abs(line2.x2 - line2.x1);
      const lengthRatio = Math.min(len1, len2) / Math.max(len1, len2);
      score *= lengthRatio;
      
      // Check if lines overlap in X range
      const x1Min = Math.min(line1.x1, line1.x2);
      const x1Max = Math.max(line1.x1, line1.x2);
      const x2Min = Math.min(line2.x1, line2.x2);
      const x2Max = Math.max(line2.x1, line2.x2);
      
      const overlap = Math.min(x1Max, x2Max) - Math.max(x1Min, x2Min);
      const maxLen = Math.max(len1, len2);
      const overlapRatio = overlap / maxLen;
      
      if (overlapRatio < 0.5) {
        score *= 0.3;
      }
      
    } else { // vertical
      // Check X-axis spacing
      const x1 = (line1.x1 + line1.x2) / 2;
      const x2 = (line2.x1 + line2.x2) / 2;
      const spacing = Math.abs(x2 - x1);
      
      // Prefer spacing between 50-300 pixels
      if (spacing < 50 || spacing > 300) {
        score *= 0.5;
      }
      
      // Check if lines are roughly same length
      const len1 = Math.abs(line1.y2 - line1.y1);
      const len2 = Math.abs(line2.y2 - line2.y1);
      const lengthRatio = Math.min(len1, len2) / Math.max(len1, len2);
      score *= lengthRatio;
      
      // Check if lines overlap in Y range
      const y1Min = Math.min(line1.y1, line1.y2);
      const y1Max = Math.max(line1.y1, line1.y2);
      const y2Min = Math.min(line2.y1, line2.y2);
      const y2Max = Math.max(line2.y1, line2.y2);
      
      const overlap = Math.min(y1Max, y2Max) - Math.max(y1Min, y2Min);
      const maxLen = Math.max(len1, len2);
      const overlapRatio = overlap / maxLen;
      
      if (overlapRatio < 0.5) {
        score *= 0.3;
      }
    }
    
    return score;
  }

  /**
   * Create grid from detected lines
   */
  createGridFromLines(gridLines) {
    const { horizontal, vertical } = gridLines;
    
    // Calculate grid bounds
    const h1 = horizontal[0];
    const h2 = horizontal[1];
    const v1 = vertical[0];
    const v2 = vertical[1];
    
    // Get average Y positions for horizontal lines
    const y1 = (h1.y1 + h1.y2) / 2;
    const y2 = (h2.y1 + h2.y2) / 2;
    
    // Get average X positions for vertical lines
    const x1 = (v1.x1 + v1.x2) / 2;
    const x2 = (v2.x1 + v2.x2) / 2;
    
    // Calculate cell size (average of horizontal and vertical spacing)
    const cellWidth = Math.abs(x2 - x1);
    const cellHeight = Math.abs(y2 - y1);
    const cellSize = (cellWidth + cellHeight) / 2;
    
    // Calculate grid origin (top-left corner)
    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    
    // Extend grid to include outer cells
    const originX = minX - cellSize;
    const originY = minY - cellSize;
    
    // Create 3x3 grid cells
    const cells = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        cells.push({
          row,
          col,
          bounds: {
            x: originX + (col * cellSize),
            y: originY + (row * cellSize),
            width: cellSize,
            height: cellSize
          }
        });
      }
    }
    
    return {
      gridId: `ttt-freeform-${Date.now()}`,
      cells,
      origin: { x: originX, y: originY },
      cellSize,
      type: 'freeform',
      lines: gridLines
    };
  }
}

export default GridManagerAgent;
