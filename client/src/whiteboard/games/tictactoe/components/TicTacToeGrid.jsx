/**
 * TicTacToeGrid - Grid Template Component
 * Allows users to create a Tic-Tac-Toe grid on the canvas
 */

import { useState } from 'react';
import PropTypes from 'prop-types';
import toast from 'react-hot-toast';

const TicTacToeGrid = ({ canvas, onGridCreated }) => {
  const [isCreating, setIsCreating] = useState(false);

  /**
   * Create a Tic-Tac-Toe grid on canvas
   */
  const createGrid = () => {
    if (!canvas) {
      toast.error('Canvas not ready');
      return;
    }

    setIsCreating(true);

    try {
      const fabric = window.fabric;
      
      // Grid configuration
      const cellSize = 100;
      const gridSize = cellSize * 3;
      const strokeWidth = 3;
      const strokeColor = '#64B5F6'; // Blue
      
      // Calculate center position
      const centerX = canvas.width / 2 - gridSize / 2;
      const centerY = canvas.height / 2 - gridSize / 2;

      // Create grid lines
      const lines = [];

      // Vertical lines (2 lines)
      for (let i = 1; i < 3; i++) {
        const line = new fabric.Line(
          [
            centerX + (i * cellSize),
            centerY,
            centerX + (i * cellSize),
            centerY + gridSize
          ],
          {
            stroke: strokeColor,
            strokeWidth: strokeWidth,
            selectable: false,
            evented: false,
            strokeLineCap: 'round'
          }
        );
        lines.push(line);
      }

      // Horizontal lines (2 lines)
      for (let i = 1; i < 3; i++) {
        const line = new fabric.Line(
          [
            centerX,
            centerY + (i * cellSize),
            centerX + gridSize,
            centerY + (i * cellSize)
          ],
          {
            stroke: strokeColor,
            strokeWidth: strokeWidth,
            selectable: false,
            evented: false,
            strokeLineCap: 'round'
          }
        );
        lines.push(line);
      }

      // Create outer border
      const border = new fabric.Rect({
        left: centerX,
        top: centerY,
        width: gridSize,
        height: gridSize,
        fill: 'transparent',
        stroke: strokeColor,
        strokeWidth: strokeWidth,
        selectable: false,
        evented: false,
        rx: 8,
        ry: 8
      });

      // Group all elements
      const group = new fabric.Group([border, ...lines], {
        left: centerX,
        top: centerY,
        selectable: true,
        hasControls: true,
        hasBorders: true,
        lockRotation: true,
        tttGridMarker: true, // Marker for detection
        gridCellSize: cellSize
      });

      // Add to canvas
      canvas.add(group);
      canvas.setActiveObject(group);
      canvas.renderAll();

      // Notify parent
      if (onGridCreated) {
        onGridCreated({
          gridId: `ttt-grid-${Date.now()}`,
          origin: { x: centerX, y: centerY },
          cellSize: cellSize
        });
      }

      toast.success('Tic-Tac-Toe grid created!');
      console.log('[TicTacToeGrid] Grid created at:', { x: centerX, y: centerY });
    } catch (error) {
      console.error('[TicTacToeGrid] Error creating grid:', error);
      toast.error('Failed to create grid');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <button
      onClick={createGrid}
      disabled={isCreating}
      className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
      title="Create Tic-Tac-Toe Grid"
    >
      <span className="material-symbols-outlined">grid_on</span>
      <span>{isCreating ? 'Creating...' : 'Tic-Tac-Toe Grid'}</span>
    </button>
  );
};

TicTacToeGrid.propTypes = {
  canvas: PropTypes.object,
  onGridCreated: PropTypes.func
};

export default TicTacToeGrid;
