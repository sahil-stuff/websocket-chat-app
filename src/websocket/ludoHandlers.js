const { registerDisconnectHandler } = require('./disconnectRegistry');
/**
 * Dedicated Server-Side Socket.IO Pipeline for Ludo Engine
 * 
 * Manages Socket.IO events, authentication/authorization, channel binding,
 * in-memory state store (gameStates), and per-game mutex locks (gameLocks).
 * 
 * @module websocket/ludoHandlers
 */

const crypto = require('crypto');
const logger = require('../utils/logger');
const ludoEngineService = require('../services/ludoEngineService');

/**
 * Authoritative In-Memory Game Store & Per-Game Mutex Map
 * Single-process Node.js memory scope
 */
const gameStates = new Map(); // Map<gameId, gameState>
const gameLocks = new Map();  // Map<gameId, Promise>

/**
 * Error-Propagating Per-Game Mutex Queue
 * Serializes mutations for the same gameId while allowing errors to propagate to the handler
 * 
 * @param {string} gameId 
 * @param {Function} actionFn 
 * @returns {Promise<any>}
 */
function withGameLock(gameId, actionFn) {
  const currentLock = gameLocks.get(gameId) || Promise.resolve();
  
  // executionPromise retains actionFn result OR error rejection
  const executionPromise = currentLock.then(() => actionFn());
  
  // lockChainPromise prevents a failed action from breaking subsequent queued actions
  const lockChainPromise = executionPromise.catch(() => {});
  gameLocks.set(gameId, lockChainPromise);
  
  // Clean up lock map entry safely once queue chain finishes
  lockChainPromise.then(() => {
    if (gameLocks.get(gameId) === lockChainPromise) {
      gameLocks.delete(gameId);
    }
  });

  return executionPromise;
}

/**
 * Unicast structured error payload to requesting socket
 * 
 * @param {Object} socket 
 * @param {string} event 
 * @param {string|null} gameId 
 * @param {string} code 
 * @param {string} message 
 */
function emitLudoError(socket, event, gameId, code, message) {
  logger.warn('Ludo Socket Error', {
    socketId: socket.id,
    userId: socket.userId,
    event,
    gameId,
    code,
    message
  });

  socket.emit('ludo:error', {
    event,
    gameId: gameId || null,
    code,
    message,
    timestamp: new Date().toISOString()
  });
}

/**
 * Broadcast current authoritative game state to all players in the room
 * 
 * @param {Object} io 
 * @param {string} gameId 
 * @param {Object} gameState 
 */
function broadcastStateSync(io, gameId, gameState) {
  io.to(`ludo:game:${gameId}`).emit('ludo:state-sync', {
    gameId,
    gameState,
    timestamp: new Date().toISOString()
  });
}

/**
 * Schedule in-memory cleanup for completed or abandoned games
 * 
 * @param {string} gameId 
 * @param {number} delayMs 
 */
function scheduleGameCleanup(gameId, delayMs) {
  setTimeout(() => {
    const gameState = gameStates.get(gameId);
    if (gameState) {
      const allDisconnected = gameState.players.every(p => !p.isConnected);
      if (gameState.status === 'COMPLETED' || gameState.status === 'ABANDONED' || allDisconnected) {
        gameStates.delete(gameId);
        gameLocks.delete(gameId);
        logger.info('Purged in-memory Ludo game state', { gameId, status: gameState.status });
      }
    }
  }, delayMs);
}

/**
 * Register Ludo Socket.IO Event Handlers
 * 
 * @param {Object} io - Socket.IO Server Instance
 * @param {Object} socket - Authenticated Socket Instance
 */
function registerLudoHandlers(io, socket) {

  // 1. ludo:create — Host initializes a new game
  socket.on('ludo:create', async (payload = {}) => {
    try {
      if (!socket.userId) {
        return emitLudoError(socket, 'ludo:create', null, 'UNAUTHENTICATED_SOCKET', 'Authentication required.');
      }

      const { voiceChannelId = null, maxPlayers = 4 } = payload;
      const targetMaxPlayers = Math.min(Math.max(parseInt(maxPlayers) || 4, 2), 4);

      // Voice Channel Bound Authorization Check
      if (voiceChannelId) {
        const isChannelMember = socket.rooms.has(`voice-channel:${voiceChannelId}`);
        if (!isChannelMember) {
          return emitLudoError(socket, 'ludo:create', null, 'UNAUTHORIZED_CHANNEL_MEMBER', 'You must be a member of the Voice Channel to start a game.');
        }
      }

      const gameId = crypto.randomUUID();
      const hostColor = 'RED';

      const initialPlayers = [
        {
          userId: socket.userId,
          color: hostColor,
          isHost: true,
          isReady: true,
          isConnected: true,
          disconnectedAt: null
        }
      ];

      const initialTokens = {
        RED: [
          { id: 0, position: -1 },
          { id: 1, position: -1 },
          { id: 2, position: -1 },
          { id: 3, position: -1 }
        ]
      };

      const gameState = {
        gameId,
        voiceChannelId,
        maxPlayers: targetMaxPlayers,
        status: 'WAITING',
        players: initialPlayers,
        currentTurnColor: hostColor,
        consecutiveSixesCount: 0,
        diceState: {
          value: null,
          hasRolled: false,
          canRollAgain: false
        },
        tokens: initialTokens,
        winner: null,
        history: []
      };

      gameStates.set(gameId, gameState);
      socket.join(`ludo:game:${gameId}`);

      logger.info('Ludo game room created', { gameId, hostId: socket.userId, voiceChannelId });

      socket.emit('ludo:created', { gameId, gameState });
      broadcastStateSync(io, gameId, gameState);
    } catch (error) {
      emitLudoError(socket, 'ludo:create', null, 'INTERNAL_ERROR', error.message);
    }
  });

  // 2. ludo:join — Player joins an existing game room
  socket.on('ludo:join', async (payload = {}) => {
    try {
      if (!socket.userId) {
        return emitLudoError(socket, 'ludo:join', null, 'UNAUTHENTICATED_SOCKET', 'Authentication required.');
      }

      const { gameId, requestedColor } = payload;
      if (!gameId) {
        return emitLudoError(socket, 'ludo:join', null, 'GAME_NOT_FOUND', 'Game ID is required.');
      }

      const gameState = gameStates.get(gameId);
      if (!gameState) {
        return emitLudoError(socket, 'ludo:join', gameId, 'GAME_NOT_FOUND', 'Game room not found.');
      }

      // Authoritative Voice Channel Membership Check
      if (gameState.voiceChannelId) {
        const isChannelMember = socket.rooms.has(`voice-channel:${gameState.voiceChannelId}`);
        if (!isChannelMember) {
          return emitLudoError(socket, 'ludo:join', gameId, 'UNAUTHORIZED_CHANNEL_MEMBER', 'You are not a member of the parent Voice Channel.');
        }
      }

      if (gameState.status !== 'WAITING') {
        return emitLudoError(socket, 'ludo:join', gameId, 'GAME_NOT_ACTIVE', 'Game has already started or finished.');
      }

      if (gameState.players.length >= gameState.maxPlayers) {
        return emitLudoError(socket, 'ludo:join', gameId, 'GAME_FULL', 'Game room is full.');
      }

      // Check if user is already in game
      const existingPlayer = gameState.players.find(p => p.userId === socket.userId);
      if (existingPlayer) {
        socket.join(`ludo:game:${gameId}`);
        return broadcastStateSync(io, gameId, gameState);
      }

      // Color Assignment Validation
      const takenColors = gameState.players.map(p => p.color);
      const availableColors = ludoEngineService.COLORS.filter(c => !takenColors.includes(c));
      const assignedColor = (requestedColor && availableColors.includes(requestedColor))
        ? requestedColor
        : availableColors[0];

      if (!assignedColor) {
        return emitLudoError(socket, 'ludo:join', gameId, 'COLOR_UNAVAILABLE', 'No colors available.');
      }

      // Add Player & Initialize Tokens
      gameState.players.push({
        userId: socket.userId,
        color: assignedColor,
        isHost: false,
        isReady: true,
        isConnected: true,
        disconnectedAt: null
      });

      gameState.tokens[assignedColor] = [
        { id: 0, position: -1 },
        { id: 1, position: -1 },
        { id: 2, position: -1 },
        { id: 3, position: -1 }
      ];

      socket.join(`ludo:game:${gameId}`);

      logger.info('Player joined Ludo game', { gameId, userId: socket.userId, color: assignedColor });

      io.to(`ludo:game:${gameId}`).emit('ludo:player-joined', {
        gameId,
        joinedUser: { userId: socket.userId, color: assignedColor }
      });

      broadcastStateSync(io, gameId, gameState);
    } catch (error) {
      emitLudoError(socket, 'ludo:join', payload?.gameId, 'INTERNAL_ERROR', error.message);
    }
  });

  // 3. ludo:start — Host starts the game
  socket.on('ludo:start', async (payload = {}) => {
    const { gameId } = payload;
    if (!gameId) {
      return emitLudoError(socket, 'ludo:start', null, 'GAME_NOT_FOUND', 'Game ID is required.');
    }

    try {
      await withGameLock(gameId, async () => {
        if (!socket.userId) {
          throw { code: 'UNAUTHENTICATED_SOCKET', message: 'Authentication required.' };
        }

        const gameState = gameStates.get(gameId);
        if (!gameState) {
          throw { code: 'GAME_NOT_FOUND', message: 'Game room not found.' };
        }

        const player = gameState.players.find(p => p.userId === socket.userId);
        if (!player) {
          throw { code: 'PLAYER_NOT_IN_GAME', message: 'You are not a registered player in this game.' };
        }

        if (!player.isHost) {
          throw { code: 'HOST_ONLY_ACTION', message: 'Only the game host can start the game.' };
        }

        if (gameState.status === 'IN_PROGRESS') {
          throw { code: 'ALREADY_STARTED', message: 'Game has already started.' };
        }

        if (gameState.status !== 'WAITING') {
          throw { code: 'GAME_NOT_ACTIVE', message: 'Game cannot be started.' };
        }

        if (gameState.players.length < 2) {
          throw { code: 'MINIMUM_PLAYERS_REQUIRED', message: 'At least 2 human players are required to start.' };
        }

        gameState.status = 'IN_PROGRESS';
        gameState.currentTurnColor = gameState.players[0].color;

        logger.info('Ludo game started by host', { gameId, hostId: socket.userId, playerCount: gameState.players.length });

        io.to(`ludo:game:${gameId}`).emit('ludo:game-started', { gameId, startedBy: socket.userId });
        broadcastStateSync(io, gameId, gameState);
      });
    } catch (error) {
      const code = error.code || 'INTERNAL_ERROR';
      const message = error.message || 'Error starting game.';
      emitLudoError(socket, 'ludo:start', gameId, code, message);
    }
  });

  // 4. ludo:roll-dice — Active player rolls dice
  socket.on('ludo:roll-dice', async (payload = {}) => {
    const { gameId } = payload;
    if (!gameId) {
      return emitLudoError(socket, 'ludo:roll-dice', null, 'GAME_NOT_FOUND', 'Game ID is required.');
    }

    try {
      await withGameLock(gameId, async () => {
        if (!socket.userId) {
          throw { code: 'UNAUTHENTICATED_SOCKET', message: 'Authentication required.' };
        }

        const gameState = gameStates.get(gameId);
        if (!gameState) {
          throw { code: 'GAME_NOT_FOUND', message: 'Game room not found.' };
        }

        if (gameState.status !== 'IN_PROGRESS') {
          throw { code: 'GAME_NOT_ACTIVE', message: 'Game is not currently active.' };
        }

        const activePlayer = gameState.players.find(p => p.color === gameState.currentTurnColor);
        if (!activePlayer || activePlayer.userId !== socket.userId) {
          throw { code: 'WRONG_TURN', message: 'It is not your turn to roll.' };
        }

        if (gameState.diceState.hasRolled && !gameState.diceState.canRollAgain) {
          throw { code: 'ROLL_ALREADY_MADE', message: 'Dice has already been rolled for this turn.' };
        }

        // Delegate execution to Phase 1 authoritative engine
        const rollResult = ludoEngineService.rollDice(gameState, socket.userId);

        io.to(`ludo:game:${gameId}`).emit('ludo:dice-rolled', {
          gameId,
          userId: socket.userId,
          diceValue: rollResult.diceValue,
          validMoves: rollResult.validMoves,
          turnPassed: rollResult.turnPassedDueToSixesPenalty
        });

        broadcastStateSync(io, gameId, gameState);
      });
    } catch (error) {
      const code = error.code || 'INTERNAL_ERROR';
      const message = error.message || 'Error rolling dice.';
      emitLudoError(socket, 'ludo:roll-dice', gameId, code, message);
    }
  });

  // 5. ludo:move-token — Active player moves a valid token
  socket.on('ludo:move-token', async (payload = {}) => {
    const { gameId, tokenId } = payload;
    if (!gameId) {
      return emitLudoError(socket, 'ludo:move-token', null, 'GAME_NOT_FOUND', 'Game ID is required.');
    }

    try {
      await withGameLock(gameId, async () => {
        if (!socket.userId) {
          throw { code: 'UNAUTHENTICATED_SOCKET', message: 'Authentication required.' };
        }

        const gameState = gameStates.get(gameId);
        if (!gameState) {
          throw { code: 'GAME_NOT_FOUND', message: 'Game room not found.' };
        }

        if (gameState.status !== 'IN_PROGRESS') {
          throw { code: 'GAME_NOT_ACTIVE', message: 'Game is not currently active.' };
        }

        const activePlayer = gameState.players.find(p => p.color === gameState.currentTurnColor);
        if (!activePlayer || activePlayer.userId !== socket.userId) {
          throw { code: 'WRONG_TURN', message: 'It is not your turn to move.' };
        }

        if (tokenId === undefined || tokenId === null) {
          throw { code: 'INVALID_MOVE', message: 'Token ID is required.' };
        }

        // Delegate execution to Phase 1 authoritative engine
        const moveResult = ludoEngineService.moveToken(gameState, socket.userId, parseInt(tokenId));

        io.to(`ludo:game:${gameId}`).emit('ludo:token-moved', {
          gameId,
          userId: socket.userId,
          tokenId: moveResult.tokenId,
          newPosition: moveResult.newPosition,
          capturedToken: moveResult.capturedToken,
          extraRollGranted: moveResult.extraRollGranted,
          isWinner: moveResult.isWinner
        });

        if (moveResult.isWinner) {
          scheduleGameCleanup(gameId, 5 * 60 * 1000); // 5 min cleanup
        }

        broadcastStateSync(io, gameId, gameState);
      });
    } catch (error) {
      const code = error.code || 'INVALID_MOVE';
      const message = error.message || 'Error moving token.';
      emitLudoError(socket, 'ludo:move-token', gameId, code, message);
    }
  });

  // 6. ludo:reconnect — Reconnecting player syncs state
  socket.on('ludo:reconnect', async (payload = {}) => {
    const { gameId } = payload;
    if (!gameId) {
      return emitLudoError(socket, 'ludo:reconnect', null, 'GAME_NOT_FOUND', 'Game ID is required.');
    }

    try {
      await withGameLock(gameId, async () => {
        if (!socket.userId) {
          throw { code: 'UNAUTHENTICATED_SOCKET', message: 'Authentication required.' };
        }

        const gameState = gameStates.get(gameId);
        if (!gameState) {
          throw { code: 'GAME_NOT_FOUND', message: 'Game room not found.' };
        }

        const player = gameState.players.find(p => p.userId === socket.userId);
        if (!player) {
          throw { code: 'PLAYER_NOT_IN_GAME', message: 'You are not a player in this game.' };
        }

        ludoEngineService.handlePlayerReconnect(gameState, socket.userId);
        socket.join(`ludo:game:${gameId}`);

        logger.info('Player reconnected to Ludo game', { gameId, userId: socket.userId });

        // Unicast state snapshot to reconnecting player
        socket.emit('ludo:state-sync', {
          gameId,
          gameState,
          timestamp: new Date().toISOString()
        });

        broadcastStateSync(io, gameId, gameState);
      });
    } catch (error) {
      const code = error.code || 'INTERNAL_ERROR';
      const message = error.message || 'Error reconnecting to game.';
      emitLudoError(socket, 'ludo:reconnect', gameId, code, message);
    }
  });

  // 7. ludo:leave — Player leaves room
  socket.on('ludo:leave', async (payload = {}) => {
    const { gameId } = payload;
    if (!gameId) return;

    try {
      await withGameLock(gameId, async () => {
        const gameState = gameStates.get(gameId);
        if (!gameState) return;

        if (gameState.status === 'WAITING') {
          gameState.players = gameState.players.filter(p => p.userId !== socket.userId);
          delete gameState.tokens[socket.userId];
          socket.leave(`ludo:game:${gameId}`);

          if (gameState.players.length === 0) {
            gameState.status = 'ABANDONED';
            scheduleGameCleanup(gameId, 10 * 60 * 1000);
          }
        } else if (gameState.status === 'IN_PROGRESS') {
          ludoEngineService.handlePlayerDisconnect(gameState, socket.userId);
          socket.leave(`ludo:game:${gameId}`);

          const allDisconnected = gameState.players.every(p => !p.isConnected);
          if (allDisconnected) {
            gameState.status = 'ABANDONED';
            scheduleGameCleanup(gameId, 10 * 60 * 1000);
          }
        }

        broadcastStateSync(io, gameId, gameState);
      });
    } catch (error) {
      logger.error('Error handling ludo:leave', { gameId, userId: socket.userId, error: error.message });
    }
  });

  // 8. Disconnect Cleanup Handler
  registerDisconnectHandler(socket, () => {
    gameStates.forEach((gameState, gameId) => {
      const player = gameState.players.find(p => p.userId === socket.userId);
      if (player) {
        withGameLock(gameId, async () => {
          if (gameState.status === 'IN_PROGRESS') {
            ludoEngineService.handlePlayerDisconnect(gameState, socket.userId);
            const allDisconnected = gameState.players.every(p => !p.isConnected);
            if (allDisconnected) {
              gameState.status = 'ABANDONED';
              scheduleGameCleanup(gameId, 10 * 60 * 1000);
            }
            broadcastStateSync(io, gameId, gameState);
          }
        });
      }
    });
  });

}

module.exports = registerLudoHandlers;
