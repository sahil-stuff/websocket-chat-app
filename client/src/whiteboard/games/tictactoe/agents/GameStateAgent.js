/**
 * GameStateAgent - Manages Game State
 * Maintains 3x3 matrix representation of game boards
 */

class GameStateAgent {
  constructor() {
    this.games = new Map(); // gridId -> game state
  }

  /**
   * Update board state for a grid
   * @param {String} gridId - Grid identifier
   * @param {Array<Array>} board - 3x3 matrix
   */
  updateBoard(gridId, board) {
    const existing = this.games.get(gridId);
    
    if (!existing) {
      // New game
      this.games.set(gridId, {
        gridId,
        board,
        moves: this.countMoves(board),
        lastUpdated: Date.now(),
        winner: null,
        isComplete: false
      });
    } else {
      // Update existing game
      existing.board = board;
      existing.moves = this.countMoves(board);
      existing.lastUpdated = Date.now();
      this.games.set(gridId, existing);
    }
  }

  /**
   * Mark game as complete with winner
   */
  setWinner(gridId, winner, winLine) {
    const game = this.games.get(gridId);
    if (game) {
      game.winner = winner;
      game.winLine = winLine;
      game.isComplete = true;
      this.games.set(gridId, game);
    }
  }

  /**
   * Get game state
   */
  getGame(gridId) {
    return this.games.get(gridId);
  }

  /**
   * Get all active games
   */
  getAllGames() {
    return Array.from(this.games.values());
  }

  /**
   * Count total moves on board
   */
  countMoves(board) {
    let count = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (board[row][col] !== null) {
          count++;
        }
      }
    }
    return count;
  }

  /**
   * Check if board has changed
   */
  hasChanged(gridId, newBoard) {
    const existing = this.games.get(gridId);
    if (!existing) return true;
    
    // Compare boards
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (existing.board[row][col] !== newBoard[row][col]) {
          return true;
        }
      }
    }
    
    return false;
  }

  /**
   * Reset game
   */
  resetGame(gridId) {
    this.games.delete(gridId);
  }

  /**
   * Clear all games
   */
  clearAll() {
    this.games.clear();
  }

  /**
   * Get game statistics
   */
  getStats(gridId) {
    const game = this.games.get(gridId);
    if (!game) return null;
    
    const xCount = this.countSymbol(game.board, 'X');
    const oCount = this.countSymbol(game.board, 'O');
    
    return {
      moves: game.moves,
      xCount,
      oCount,
      isComplete: game.isComplete,
      winner: game.winner
    };
  }

  /**
   * Count occurrences of a symbol
   */
  countSymbol(board, symbol) {
    let count = 0;
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (board[row][col] === symbol) {
          count++;
        }
      }
    }
    return count;
  }
}

export default GameStateAgent;
