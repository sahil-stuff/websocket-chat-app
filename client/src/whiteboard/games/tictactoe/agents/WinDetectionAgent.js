/**
 * WinDetectionAgent - Detects Winning Conditions
 * Evaluates board for winning patterns
 */

class WinDetectionAgent {
  constructor() {
    this.winPatterns = this.generateWinPatterns();
  }

  /**
   * Generate all possible win patterns
   */
  generateWinPatterns() {
    return [
      // Rows
      { type: 'row', line: [[0, 0], [0, 1], [0, 2]] },
      { type: 'row', line: [[1, 0], [1, 1], [1, 2]] },
      { type: 'row', line: [[2, 0], [2, 1], [2, 2]] },
      
      // Columns
      { type: 'column', line: [[0, 0], [1, 0], [2, 0]] },
      { type: 'column', line: [[0, 1], [1, 1], [2, 1]] },
      { type: 'column', line: [[0, 2], [1, 2], [2, 2]] },
      
      // Diagonals
      { type: 'diagonal', line: [[0, 0], [1, 1], [2, 2]] },
      { type: 'diagonal', line: [[0, 2], [1, 1], [2, 0]] }
    ];
  }

  /**
   * Detect winner on board
   * @param {Array<Array>} board - 3x3 matrix
   * @returns {Object} { winner: 'X'|'O'|null, line: Array, type: String }
   */
  detectWinner(board) {
    // Check each win pattern
    for (const pattern of this.winPatterns) {
      const result = this.checkPattern(board, pattern);
      if (result.winner) {
        return result;
      }
    }
    
    // Check for draw
    if (this.isBoardFull(board)) {
      return {
        winner: 'draw',
        line: [],
        type: 'draw'
      };
    }
    
    // No winner yet
    return {
      winner: null,
      line: [],
      type: null
    };
  }

  /**
   * Check a specific win pattern
   */
  checkPattern(board, pattern) {
    const [pos1, pos2, pos3] = pattern.line;
    
    const cell1 = board[pos1[0]][pos1[1]];
    const cell2 = board[pos2[0]][pos2[1]];
    const cell3 = board[pos3[0]][pos3[1]];
    
    // All three cells must have same non-null symbol
    if (cell1 && cell1 === cell2 && cell2 === cell3) {
      return {
        winner: cell1,
        line: pattern.line,
        type: pattern.type
      };
    }
    
    return { winner: null };
  }

  /**
   * Check if board is full (draw condition)
   */
  isBoardFull(board) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        if (board[row][col] === null) {
          return false;
        }
      }
    }
    return true;
  }

  /**
   * Get possible winning moves for a player
   */
  getPossibleWins(board, player) {
    const possibleWins = [];
    
    for (const pattern of this.winPatterns) {
      const result = this.checkPotentialWin(board, pattern, player);
      if (result) {
        possibleWins.push(result);
      }
    }
    
    return possibleWins;
  }

  /**
   * Check if pattern has potential win (2 out of 3)
   */
  checkPotentialWin(board, pattern, player) {
    const [pos1, pos2, pos3] = pattern.line;
    
    const cells = [
      board[pos1[0]][pos1[1]],
      board[pos2[0]][pos2[1]],
      board[pos3[0]][pos3[1]]
    ];
    
    const playerCount = cells.filter(c => c === player).length;
    const emptyCount = cells.filter(c => c === null).length;
    
    // 2 player symbols + 1 empty = potential win
    if (playerCount === 2 && emptyCount === 1) {
      const emptyIndex = cells.indexOf(null);
      return {
        pattern: pattern.type,
        line: pattern.line,
        emptyCell: pattern.line[emptyIndex]
      };
    }
    
    return null;
  }
}

export default WinDetectionAgent;
