/**
 * Server-Authoritative Ludo Game Rules & Domain Engine
 * 
 * Clean-room, zero-dependency implementation of standard Ludo rules.
 * Uses native Node.js crypto module for secure dice generation.
 * 
 * @module services/ludoEngineService
 */

const crypto = require('crypto');

/**
 * Ludo Board Constants & Geometry Definition
 * 
 * 52 Perimeter track tiles (indices 0 to 51)
 * Colors: RED, GREEN, YELLOW, BLUE
 */
const COLORS = ['RED', 'GREEN', 'YELLOW', 'BLUE'];

const START_TILES = {
  RED: 0,
  GREEN: 13,
  YELLOW: 26,
  BLUE: 39
};

// Global tiles where opponent tokens CANNOT be captured (4 color start tiles + 4 star tiles)
const SAFE_TILES = [0, 8, 13, 21, 26, 34, 39, 47];

// Position Representation Definition:
// Relative player-progress coordinates:
// -1     : POSITION_BASE (Inside player's base, needs a 6 to open)
// 0      : Player's starting tile on main perimeter track (START_TILES[color])
// 0..50  : Traveling on main perimeter track (51 tiles total: start tile + 50 steps)
// 51..55 : Traveling inside color-specific Home Stretch (5 tiles off main track)
// 56     : POSITION_HOME (Final Finish Tile)

const POSITION_BASE = -1;
const TRACK_LENGTH = 52;
const POSITION_HOME = 56;

/**
 * Generate cryptographically secure dice value between 1 and 6
 * @returns {number} Integer between 1 and 6
 */
function generateDiceRoll() {
  return crypto.randomInt(1, 7);
}

/**
 * Create initial state for a new Ludo game (2 to 4 human players)
 * @param {Array<{userId: string, color: string}>} playerConfigs 
 * @returns {Object} Initial Game State
 */
function createInitialGameState(playerConfigs) {
  if (!Array.isArray(playerConfigs) || playerConfigs.length < 2 || playerConfigs.length > 4) {
    throw new Error('Ludo requires 2 to 4 human players.');
  }

  const uniqueColors = new Set(playerConfigs.map(p => p.color));
  if (uniqueColors.size !== playerConfigs.length) {
    throw new Error('Each player must have a unique color.');
  }

  const validColorList = Object.keys(START_TILES);
  playerConfigs.forEach(p => {
    if (!validColorList.includes(p.color)) {
      throw new Error(`Invalid color ${p.color}. Must be RED, GREEN, YELLOW, or BLUE.`);
    }
  });

  const players = playerConfigs.map(p => ({
    userId: p.userId,
    color: p.color,
    isConnected: true,
    disconnectedAt: null
  }));

  const tokens = {};
  playerConfigs.forEach(p => {
    tokens[p.color] = [
      { id: 0, position: POSITION_BASE },
      { id: 1, position: POSITION_BASE },
      { id: 2, position: POSITION_BASE },
      { id: 3, position: POSITION_BASE }
    ];
  });

  return {
    status: 'IN_PROGRESS',
    players,
    currentTurnColor: playerConfigs[0].color,
    consecutiveSixesCount: 0,
    diceState: {
      value: null,
      hasRolled: false,
      canRollAgain: false
    },
    tokens,
    winner: null,
    history: []
  };
}

/**
 * Convert a color-relative token position to global 0-51 track index or home tile identifier
 * @param {string} color 
 * @param {number} relativePos 
 * @returns {number|string}
 */
function getGlobalTileIndex(color, relativePos) {
  if (relativePos === POSITION_BASE) return `BASE_${color}`;
  if (relativePos >= 51) return `HOME_${color}_${relativePos}`;
  
  const startTile = START_TILES[color];
  return (startTile + relativePos) % TRACK_LENGTH;
}

/**
 * Get list of valid token IDs that can be moved for the current dice value
 * @param {Object} gameState 
 * @param {string} color 
 * @param {number} diceValue 
 * @returns {Array<number>} Valid token IDs
 */
function getValidTokenMoves(gameState, color, diceValue) {
  const playerTokens = gameState.tokens[color];
  if (!playerTokens) return [];

  const validTokenIds = [];

  playerTokens.forEach(token => {
    // 1. Token in Base: Needs a 6 to enter track
    if (token.position === POSITION_BASE) {
      if (diceValue === 6) {
        validTokenIds.push(token.id);
      }
      return;
    }

    // 2. Token already at Home Finish: Cannot move
    if (token.position === POSITION_HOME) {
      return;
    }

    // 3. Token on Track or Home Stretch: Cannot overshoot final position (56)
    const targetPos = token.position + diceValue;
    if (targetPos <= POSITION_HOME) {
      validTokenIds.push(token.id);
    }
  });

  return validTokenIds;
}

/**
 * Get next active player color in rotation
 * @param {Object} gameState 
 * @param {string} currentColor 
 * @returns {string} Next player's color
 */
function getNextTurnColor(gameState, currentColor) {
  const colors = gameState.players.map(p => p.color);
  const currentIndex = colors.indexOf(currentColor);
  const nextIndex = (currentIndex + 1) % colors.length;
  return colors[nextIndex];
}

/**
 * Roll dice for current turn player
 * @param {Object} gameState 
 * @param {string} userId 
 * @returns {Object} Updated Game State & Roll Info
 */
function rollDice(gameState, userId) {
  if (gameState.status !== 'IN_PROGRESS') {
    throw new Error('Game is not in progress.');
  }

  const activePlayer = gameState.players.find(p => p.color === gameState.currentTurnColor);
  if (!activePlayer || activePlayer.userId !== userId) {
    throw new Error('It is not your turn to roll.');
  }

  if (gameState.diceState.hasRolled && !gameState.diceState.canRollAgain) {
    throw new Error('Dice has already been rolled for this turn.');
  }

  const diceValue = generateDiceRoll();
  let consecutiveSixes = gameState.consecutiveSixesCount;

  if (diceValue === 6) {
    consecutiveSixes += 1;
  } else {
    consecutiveSixes = 0;
  }

  // Penalty for 3 consecutive sixes: Turn passes immediately
  if (consecutiveSixes >= 3) {
    gameState.consecutiveSixesCount = 0;
    gameState.diceState = {
      value: diceValue,
      hasRolled: false,
      canRollAgain: false
    };
    gameState.currentTurnColor = getNextTurnColor(gameState, gameState.currentTurnColor);
    
    return {
      gameState,
      diceValue,
      validMoves: [],
      turnPassedDueToSixesPenalty: true
    };
  }

  const validMoves = getValidTokenMoves(gameState, gameState.currentTurnColor, diceValue);

  gameState.consecutiveSixesCount = consecutiveSixes;
  gameState.diceState = {
    value: diceValue,
    hasRolled: true,
    canRollAgain: diceValue === 6
  };

  // If no valid moves exist AND dice is not 6, turn passes to next player
  if (validMoves.length === 0 && diceValue !== 6) {
    gameState.diceState.hasRolled = false;
    gameState.diceState.canRollAgain = false;
    gameState.currentTurnColor = getNextTurnColor(gameState, gameState.currentTurnColor);
  }

  return {
    gameState,
    diceValue,
    validMoves,
    turnPassedDueToSixesPenalty: false
  };
}

/**
 * Move a specific token for the active player
 * @param {Object} gameState 
 * @param {string} userId 
 * @param {number} tokenId 
 * @returns {Object} Updated Game State & Move Result
 */
function moveToken(gameState, userId, tokenId) {
  if (gameState.status !== 'IN_PROGRESS') {
    throw new Error('Game is not in progress.');
  }

  const activePlayer = gameState.players.find(p => p.color === gameState.currentTurnColor);
  if (!activePlayer || activePlayer.userId !== userId) {
    throw new Error('It is not your turn to move.');
  }

  if (!gameState.diceState.hasRolled) {
    throw new Error('You must roll the dice before moving a token.');
  }

  const currentColor = gameState.currentTurnColor;
  const diceValue = gameState.diceState.value;
  const validMoves = getValidTokenMoves(gameState, currentColor, diceValue);

  if (!validMoves.includes(tokenId)) {
    throw new Error(`Token ${tokenId} is not valid to move with dice value ${diceValue}.`);
  }

  const token = gameState.tokens[currentColor].find(t => t.id === tokenId);
  if (!token) {
    throw new Error(`Token ${tokenId} does not exist for player ${currentColor}.`);
  }

  let capturedTokenInfo = null;

  // Case 1: Moving from Base out to Track on rolling a 6
  if (token.position === POSITION_BASE) {
    token.position = 0; // Relative position 0 is starting tile
  } else {
    // Case 2: Moving forward on track / home stretch
    token.position += diceValue;
  }

  // Opponent Token Capture Logic (Only applies on main 52 perimeter tiles: relative pos < 51)
  if (token.position < 51) {
    const globalTile = getGlobalTileIndex(currentColor, token.position);

    // Only non-safe star tiles allow capturing opponent tokens
    if (!SAFE_TILES.includes(globalTile)) {
      gameState.players.forEach(p => {
        if (p.color !== currentColor) {
          gameState.tokens[p.color].forEach(oppToken => {
            if (oppToken.position >= 0 && oppToken.position < 51) {
              const oppGlobalTile = getGlobalTileIndex(p.color, oppToken.position);
              if (oppGlobalTile === globalTile) {
                // Capture detected! Send opponent back to base
                oppToken.position = POSITION_BASE;
                capturedTokenInfo = {
                  color: p.color,
                  tokenId: oppToken.id
                };
              }
            }
          });
        }
      });
    }
  }

  // Win Condition Check: All 4 tokens at Home Finish (position 56)
  const allHome = gameState.tokens[currentColor].every(t => t.position === POSITION_HOME);
  if (allHome) {
    gameState.status = 'COMPLETED';
    gameState.winner = userId;
  }

  // Extra roll rule: Granted if player rolled a 6 OR captured an opponent token
  const extraRollGranted = diceValue === 6 || capturedTokenInfo !== null;

  if (extraRollGranted && gameState.status !== 'COMPLETED') {
    gameState.diceState.hasRolled = false;
    gameState.diceState.canRollAgain = true;
  } else if (gameState.status !== 'COMPLETED') {
    gameState.diceState.hasRolled = false;
    gameState.diceState.canRollAgain = false;
    gameState.consecutiveSixesCount = 0;
    gameState.currentTurnColor = getNextTurnColor(gameState, currentColor);
  }

  return {
    gameState,
    tokenId,
    newPosition: token.position,
    capturedToken: capturedTokenInfo,
    extraRollGranted,
    isWinner: allHome
  };
}

/**
 * Mark a player as disconnected (idempotent, records disconnectedAt timestamp)
 * @param {Object} gameState 
 * @param {string} userId 
 * @returns {Object} Updated Game State
 */
function handlePlayerDisconnect(gameState, userId) {
  const player = gameState.players.find(p => p.userId === userId);
  if (player && player.isConnected) {
    player.isConnected = false;
    player.disconnectedAt = new Date();
  }
  return gameState;
}

/**
 * Restore a player's connection state upon reconnect (idempotent)
 * @param {Object} gameState 
 * @param {string} userId 
 * @returns {Object} Updated Game State
 */
function handlePlayerReconnect(gameState, userId) {
  const player = gameState.players.find(p => p.userId === userId);
  if (player) {
    player.isConnected = true;
    player.disconnectedAt = null;
  }
  return gameState;
}

module.exports = {
  COLORS,
  START_TILES,
  SAFE_TILES,
  POSITION_BASE,
  POSITION_HOME,
  generateDiceRoll,
  createInitialGameState,
  getGlobalTileIndex,
  getValidTokenMoves,
  rollDice,
  moveToken,
  handlePlayerDisconnect,
  handlePlayerReconnect
};
