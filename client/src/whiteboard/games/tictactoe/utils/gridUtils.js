/**
 * Grid Utilities for Tic-Tac-Toe Detection
 * Helper functions for grid management
 */

/**
 * Create a predefined 3x3 grid
 */
export function createPredefinedGrid(origin, cellSize) {
  const cells = [];
  
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      cells.push({
        row,
        col,
        bounds: {
          x: origin.x + (col * cellSize),
          y: origin.y + (row * cellSize),
          width: cellSize,
          height: cellSize
        }
      });
    }
  }
  
  return {
    gridId: `ttt-grid-${Date.now()}`,
    cells,
    origin,
    cellSize,
    type: 'predefined'
  };
}

/**
 * Detect grid from canvas lines
 */
export function detectGridFromLines(lines) {
  // Find horizontal and vertical lines
  const horizontal = lines.filter(line => isHorizontal(line));
  const vertical = lines.filter(line => isVertical(line));
  
  // Need at least 2 horizontal and 2 vertical lines for 3x3 grid
  if (horizontal.length < 2 || vertical.length < 2) {
    return null;
  }
  
  // Sort lines by position
  horizontal.sort((a, b) => a.y1 - b.y1);
  vertical.sort((a, b) => a.x1 - b.x1);
  
  // Calculate grid bounds
  const minX = Math.min(...vertical.map(l => l.x1));
  const maxX = Math.max(...vertical.map(l => l.x1));
  const minY = Math.min(...horizontal.map(l => l.y1));
  const maxY = Math.max(...horizontal.map(l => l.y1));
  
  const cellWidth = (maxX - minX) / 3;
  const cellHeight = (maxY - minY) / 3;
  
  return createPredefinedGrid(
    { x: minX, y: minY },
    Math.min(cellWidth, cellHeight)
  );
}

/**
 * Check if line is horizontal
 */
function isHorizontal(line) {
  const angle = Math.abs(Math.atan2(line.y2 - line.y1, line.x2 - line.x1) * (180 / Math.PI));
  return angle < 15 || angle > 165;
}

/**
 * Check if line is vertical
 */
function isVertical(line) {
  const angle = Math.abs(Math.atan2(line.y2 - line.y1, line.x2 - line.x1) * (180 / Math.PI));
  return (angle > 75 && angle < 105);
}

/**
 * Find grid marker object on canvas
 */
export function findGridMarker(canvas) {
  const objects = canvas.getObjects();
  
  // Look for object with specific marker property
  return objects.find(obj => obj.tttGridMarker === true);
}

/**
 * Validate grid structure
 */
export function validateGrid(grid) {
  if (!grid || !grid.cells) return false;
  if (grid.cells.length !== 9) return false;
  
  // Check all cells have required properties
  return grid.cells.every(cell => 
    cell.row !== undefined &&
    cell.col !== undefined &&
    cell.bounds &&
    cell.bounds.x !== undefined &&
    cell.bounds.y !== undefined &&
    cell.bounds.width > 0 &&
    cell.bounds.height > 0
  );
}
