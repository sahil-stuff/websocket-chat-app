/**
 * UXFeedbackAgent - Manages User Feedback
 * Displays winner modal and highlights winning line
 */

import * as fabric from 'fabric';

class UXFeedbackAgent {
  constructor(canvas) {
    this.canvas = canvas;
    this.highlightObjects = [];
  }

  /**
   * Show winner celebration
   * @param {Object} result - Win detection result
   * @param {Object} grid - Grid definition
   */
  showWinner(result, grid) {
    // Highlight winning line on canvas
    if (result.line && result.line.length > 0) {
      this.highlightWinningLine(result.line, grid);
    }

    // Dispatch event to show modal
    window.dispatchEvent(new CustomEvent('tictactoe:winner', {
      detail: {
        winner: result.winner,
        winType: result.type,
        line: result.line,
        gridId: grid.gridId
      }
    }));

    console.log('[UXFeedbackAgent] Winner displayed:', result.winner);
  }

  /**
   * Highlight winning line on canvas
   */
  highlightWinningLine(line, grid) {
    // Clear previous highlights
    this.clearHighlights();

    // Get cell positions
    const cells = line.map(([row, col]) => {
      return grid.cells.find(cell => cell.row === row && cell.col === col);
    });

    if (cells.length !== 3) return;

    // Calculate line coordinates
    const start = this.getCellCenter(cells[0]);
    const end = this.getCellCenter(cells[2]);

    // Create animated line
    const winLine = new fabric.Line(
      [start.x, start.y, end.x, end.y],
      {
        stroke: '#FFD700', // Gold color
        strokeWidth: 8,
        selectable: false,
        evented: false,
        strokeLineCap: 'round',
        shadow: {
          color: '#FFD700',
          blur: 20,
          offsetX: 0,
          offsetY: 0
        }
      }
    );

    this.canvas.add(winLine);
    this.highlightObjects.push(winLine);

    // Animate line
    this.animateWinLine(winLine);

    // Add glow circles at each cell
    cells.forEach(cell => {
      const center = this.getCellCenter(cell);
      const circle = new fabric.Circle({
        left: center.x,
        top: center.y,
        radius: 30,
        fill: 'transparent',
        stroke: '#FFD700',
        strokeWidth: 4,
        selectable: false,
        evented: false,
        originX: 'center',
        originY: 'center',
        opacity: 0
      });

      this.canvas.add(circle);
      this.highlightObjects.push(circle);

      // Animate circle
      this.animateGlowCircle(circle);
    });

    this.canvas.renderAll();
  }

  /**
   * Get center point of a cell
   */
  getCellCenter(cell) {
    return {
      x: cell.bounds.x + cell.bounds.width / 2,
      y: cell.bounds.y + cell.bounds.height / 2
    };
  }

  /**
   * Animate winning line
   */
  animateWinLine(line) {
    // Pulse animation
    const animate = () => {
      line.animate('strokeWidth', line.strokeWidth === 8 ? 12 : 8, {
        duration: 500,
        onChange: () => this.canvas.renderAll(),
        onComplete: animate
      });
    };
    animate();
  }

  /**
   * Animate glow circle
   */
  animateGlowCircle(circle) {
    // Fade in and pulse
    circle.animate('opacity', 0.8, {
      duration: 300,
      onChange: () => this.canvas.renderAll(),
      onComplete: () => {
        const pulse = () => {
          circle.animate('radius', circle.radius === 30 ? 35 : 30, {
            duration: 500,
            onChange: () => this.canvas.renderAll(),
            onComplete: pulse
          });
        };
        pulse();
      }
    });
  }

  /**
   * Clear all highlights
   */
  clearHighlights() {
    this.highlightObjects.forEach(obj => {
      this.canvas.remove(obj);
    });
    this.highlightObjects = [];
    this.canvas.renderAll();
  }

  /**
   * Show gridless winner celebration
   * @param {Object} result - Win detection result with symbol positions
   */
  showGridlessWinner(result) {
    // Highlight winning line on canvas
    if (result.line && result.line.length >= 2) {
      this.highlightGridlessWinningLine(result.line);
    }

    // Dispatch event to show modal
    window.dispatchEvent(new CustomEvent('tictactoe:winner', {
      detail: {
        winner: result.winner,
        winType: result.type,
        line: result.line,
        gridId: 'gridless-game'
      }
    }));

    console.log('[UXFeedbackAgent] Gridless winner displayed:', result.winner);
  }

  /**
   * Highlight winning line for gridless detection
   */
  highlightGridlessWinningLine(line) {
    // Clear previous highlights
    this.clearHighlights();

    if (line.length < 2) return;

    // Get start and end points
    const start = line[0];
    const end = line[line.length - 1];

    // Create animated line
    const winLine = new fabric.Line(
      [start.x, start.y, end.x, end.y],
      {
        stroke: '#FFD700', // Gold color
        strokeWidth: 8,
        selectable: false,
        evented: false,
        strokeLineCap: 'round',
        shadow: {
          color: '#FFD700',
          blur: 20,
          offsetX: 0,
          offsetY: 0
        }
      }
    );

    this.canvas.add(winLine);
    this.highlightObjects.push(winLine);

    // Animate line
    this.animateWinLine(winLine);

    // Add glow circles at each symbol position
    line.forEach(point => {
      const circle = new fabric.Circle({
        left: point.x,
        top: point.y,
        radius: 30,
        fill: 'transparent',
        stroke: '#FFD700',
        strokeWidth: 4,
        selectable: false,
        evented: false,
        originX: 'center',
        originY: 'center',
        opacity: 0
      });

      this.canvas.add(circle);
      this.highlightObjects.push(circle);

      // Animate circle
      this.animateGlowCircle(circle);
    });

    this.canvas.renderAll();
  }

  /**
   * Show game reset feedback
   */
  showReset(gridId) {
    this.clearHighlights();
    
    window.dispatchEvent(new CustomEvent('tictactoe:reset', {
      detail: { gridId }
    }));

    console.log('[UXFeedbackAgent] Game reset:', gridId);
  }
}

export default UXFeedbackAgent;
