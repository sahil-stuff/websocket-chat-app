/**
 * TicTacToeMasterAgent - Orchestrates Tic-Tac-Toe Detection
 * Master agent that coordinates all sub-agents
 */

import GridManagerAgent from './agents/GridManagerAgent';
import StrokeMappingAgent from './agents/StrokeMappingAgent';
import SymbolDetectionAgent from './agents/SymbolDetectionAgent';
import GameStateAgent from './agents/GameStateAgent';
import WinDetectionAgent from './agents/WinDetectionAgent';
import UXFeedbackAgent from './agents/UXFeedbackAgent';
import GridlessDetectionAgent from './agents/GridlessDetectionAgent';

class TicTacToeMasterAgent {
  constructor(canvas, store) {
    this.canvas = canvas;
    this.store = store;
    this.isActive = false;
    this.debounceTimer = null;
    this.debounceDelay = 500; // 500ms debounce
    this.processedWins = new Set(); // Prevent duplicate wins
    
    // Initialize sub-agents
    this.gridManager = new GridManagerAgent(canvas);
    this.strokeMapper = new StrokeMappingAgent();
    this.symbolDetector = new SymbolDetectionAgent();
    this.gameState = new GameStateAgent();
    this.winDetector = new WinDetectionAgent();
    this.uxFeedback = new UXFeedbackAgent(canvas);
    this.gridlessDetector = new GridlessDetectionAgent(); // NEW: Gridless detection
    
    console.log('[TicTacToeMasterAgent] Created');
  }

  /**
   * Initialize and start detection
   */
  initialize() {
    console.log('[TicTacToeMasterAgent] Initializing...');
    
    // Bind event handlers
    this.handleCanvasChange = this.handleCanvasChange.bind(this);
    this.handleWinnerEvent = this.handleWinnerEvent.bind(this);
    this.handleResetEvent = this.handleResetEvent.bind(this);
    
    // Listen to canvas changes
    this.canvas.on('object:added', this.handleCanvasChange);
    this.canvas.on('object:modified', this.handleCanvasChange);
    this.canvas.on('object:removed', this.handleCanvasChange);
    
    // Listen to winner modal events
    window.addEventListener('tictactoe:play-again', this.handleResetEvent);
    
    this.isActive = true;
    console.log('[TicTacToeMasterAgent] Initialized successfully');
  }

  /**
   * Handle canvas changes (debounced)
   */
  handleCanvasChange(e) {
    if (!this.isActive) return;
    
    // Debounce: wait 500ms after last change
    clearTimeout(this.debounceTimer);
    
    this.debounceTimer = setTimeout(() => {
      this.analyzeCanvas();
    }, this.debounceDelay);
  }

  /**
   * Analyze canvas for Tic-Tac-Toe games
   */
  async analyzeCanvas() {
    console.log('[TicTacToeMasterAgent] Analyzing canvas...');
    
    try {
      // Step 1: Try gridless detection first (detect any 3-in-a-row pattern)
      await this.analyzeGridless();
      
      // Step 2: Also check for grid-based games (if grids exist)
      const grids = this.gridManager.detectGrids();
      
      if (grids.length > 0) {
        console.log(`[TicTacToeMasterAgent] Found ${grids.length} grid(s)`);
        
        // Analyze each grid
        for (const grid of grids) {
          await this.analyzeGrid(grid);
        }
      }
    } catch (error) {
      console.error('[TicTacToeMasterAgent] Analysis error:', error);
    }
  }

  /**
   * Analyze a specific grid
   */
  async analyzeGrid(grid) {
    const gridId = grid.gridId;
    
    console.log(`[TicTacToeMasterAgent] Analyzing grid: ${gridId}`);
    
    // Step 3: Get all path strokes on canvas
    const allStrokes = this.canvas.getObjects('path');
    
    if (allStrokes.length === 0) {
      console.log('[TicTacToeMasterAgent] No strokes found');
      return;
    }
    
    console.log(`[TicTacToeMasterAgent] Found ${allStrokes.length} strokes`);
    
    // Step 4: Map strokes to cells
    const cellStrokes = this.strokeMapper.mapStrokesToCells(allStrokes, grid);
    
    console.log('[TicTacToeMasterAgent] Cell strokes mapped:', {
      totalCells: cellStrokes.size,
      cells: Array.from(cellStrokes.keys())
    });
    
    // Step 5: Detect symbols (X/O) in each cell
    const board = this.symbolDetector.buildBoard(cellStrokes);
    
    console.log('[TicTacToeMasterAgent] Board state (symbols):', board);
    
    // Log symbol details for each cell
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const strokes = cellStrokes.get(`${row},${col}`) || [];
        if (strokes.length > 0) {
          console.log(`[TicTacToeMasterAgent] Cell [${row},${col}]:`, {
            strokeCount: strokes.length,
            detectedSymbol: board[row][col]
          });
        }
      }
    }

    
    // Step 6: Check if board has changed
    if (!this.gameState.hasChanged(gridId, board)) {
      console.log('[TicTacToeMasterAgent] Board unchanged, skipping');
      return;
    }
    
    // Step 7: Update game state
    this.gameState.updateBoard(gridId, board);
    
    // Step 8: Check for winner
    const result = this.winDetector.detectWinner(board);
    
    if (result.winner) {
      console.log(`[TicTacToeMasterAgent] Winner detected: ${result.winner}`);
      this.handleWin(gridId, result, grid);
    } else {
      console.log('[TicTacToeMasterAgent] No winner yet');
    }
  }

  /**
   * Analyze canvas for gridless winning patterns
   * Detects any 3-in-a-row pattern without requiring a grid
   */
  async analyzeGridless() {
    console.log('[TicTacToeMasterAgent] Analyzing gridless patterns...');
    
    // Get all path strokes on canvas
    const allStrokes = this.canvas.getObjects('path');
    
    if (allStrokes.length < 3) {
      console.log('[TicTacToeMasterAgent] Not enough strokes for gridless detection');
      return;
    }
    
    // Extract symbol positions
    const symbols = this.gridlessDetector.extractSymbolPositions(allStrokes, this.symbolDetector);
    
    if (symbols.length < 3) {
      console.log('[TicTacToeMasterAgent] Not enough symbols detected');
      return;
    }
    
    console.log(`[TicTacToeMasterAgent] Detected ${symbols.length} symbols`);
    
    // Check for winning pattern
    const result = this.gridlessDetector.detectWinningPattern(symbols);
    
    if (result) {
      console.log(`[TicTacToeMasterAgent] Gridless winner detected: ${result.winner}`);
      
      // Create a virtual grid ID for gridless games
      const gridId = 'gridless-game';
      
      // Handle win with gridless result
      this.handleGridlessWin(gridId, result);
    } else {
      console.log('[TicTacToeMasterAgent] No gridless winner yet');
    }
  }

  /**
   * Handle win detection
   */
  handleWin(gridId, result, grid) {
    const winKey = `${gridId}-${result.winner}-${result.type}`;
    
    // Prevent duplicate win notifications
    if (this.processedWins.has(winKey)) {
      console.log('[TicTacToeMasterAgent] Win already processed, skipping');
      return;
    }
    
    this.processedWins.add(winKey);
    
    // Update game state
    this.gameState.setWinner(gridId, result.winner, result.line);
    
    // Step 9: Show UI feedback
    this.uxFeedback.showWinner(result, grid);
    
    console.log(`[TicTacToeMasterAgent] Win processed: ${result.winner} by ${result.type}`);
  }

  /**
   * Handle gridless win detection
   */
  handleGridlessWin(gridId, result) {
    const winKey = `${gridId}-${result.winner}-${result.type}`;
    
    // Prevent duplicate win notifications
    if (this.processedWins.has(winKey)) {
      console.log('[TicTacToeMasterAgent] Gridless win already processed, skipping');
      return;
    }
    
    this.processedWins.add(winKey);
    
    // Show UI feedback with gridless result
    this.uxFeedback.showGridlessWinner(result);
    
    console.log(`[TicTacToeMasterAgent] Gridless win processed: ${result.winner} by ${result.type}`);
  }

  /**
   * Handle winner modal events
   */
  handleWinnerEvent(e) {
    const { gridId } = e.detail;
    console.log('[TicTacToeMasterAgent] Winner modal shown for grid:', gridId);
  }

  /**
   * Handle game reset
   */
  handleResetEvent(e) {
    const { gridId } = e.detail;
    
    console.log('[TicTacToeMasterAgent] Resetting game:', gridId);
    
    // Clear game state
    this.gameState.resetGame(gridId);
    
    // Clear processed wins for this grid
    const keysToDelete = [];
    this.processedWins.forEach(key => {
      if (key.startsWith(gridId)) {
        keysToDelete.push(key);
      }
    });
    keysToDelete.forEach(key => this.processedWins.delete(key));
    
    // Clear highlights
    this.uxFeedback.clearHighlights();
    
    // Clear stroke cache
    this.strokeMapper.clearCache();
    
    console.log('[TicTacToeMasterAgent] Game reset complete');
  }

  /**
   * Manually trigger analysis
   */
  triggerAnalysis() {
    this.analyzeCanvas();
  }

  /**
   * Get current game states
   */
  getGameStates() {
    return this.gameState.getAllGames();
  }

  /**
   * Set debounce delay
   */
  setDebounceDelay(delay) {
    this.debounceDelay = delay;
  }

  /**
   * Enable/disable detection
   */
  setActive(active) {
    this.isActive = active;
    console.log(`[TicTacToeMasterAgent] Detection ${active ? 'enabled' : 'disabled'}`);
  }

  /**
   * Cleanup and destroy
   */
  destroy() {
    console.log('[TicTacToeMasterAgent] Destroying...');
    
    this.isActive = false;
    
    // Clear debounce timer
    clearTimeout(this.debounceTimer);
    
    // Remove event listeners
    this.canvas.off('object:added', this.handleCanvasChange);
    this.canvas.off('object:modified', this.handleCanvasChange);
    this.canvas.off('object:removed', this.handleCanvasChange);
    
    window.removeEventListener('tictactoe:play-again', this.handleResetEvent);
    
    // Clear highlights
    this.uxFeedback.clearHighlights();
    
    // Clear state
    this.gameState.clearAll();
    this.processedWins.clear();
    this.strokeMapper.clearCache();
    this.gridManager.clear();
    
    console.log('[TicTacToeMasterAgent] Destroyed');
  }
}

export default TicTacToeMasterAgent;
