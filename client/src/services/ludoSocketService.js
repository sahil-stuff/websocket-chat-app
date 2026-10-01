import socketService from './socketService';
import { useLudoStore } from '../store/ludoStore';
import toast from 'react-hot-toast';

let listenersRegistered = false;

/**
 * Ludo Socket.IO Service Wrapper
 * 
 * Manages WebSocket listeners and emissions for the Ludo pipeline.
 * Emits strictly approved Phase 3 client events:
 * ludo:create, ludo:join, ludo:start, ludo:roll-dice, ludo:move-token, ludo:reconnect, ludo:leave
 */
export const initializeLudoSocket = () => {
  const socket = socketService.getSocket();

  if (!socket) {
    console.warn('[LudoSocketService] Main socket instance not available');
    return null;
  }

  if (listenersRegistered) {
    return socket;
  }

  // 1. Authoritative State Synchronization
  socket.on('ludo:state-sync', (data) => {
    if (data && data.gameState) {
      useLudoStore.getState().setGameState(data.gameState);
    }
  });

  // 2. Game Created Unicast
  socket.on('ludo:created', (data) => {
    if (data && data.gameState) {
      useLudoStore.getState().setGameState(data.gameState);
      toast.success('Ludo game room created!');
    }
  });

  // 3. Player Joined Broadcast
  socket.on('ludo:player-joined', (data) => {
    if (data && data.joinedUser) {
      toast.info(`Player joined (${data.joinedUser.color})`);
    }
  });

  // 4. Game Started Broadcast
  socket.on('ludo:game-started', (data) => {
    toast.success('Ludo game has started!');
  });

  // 5. Dice Rolled Broadcast
  socket.on('ludo:dice-rolled', (data) => {
    if (data) {
      useLudoStore.getState().setDiceRolled(data);
    }
  });

  // 6. Token Moved Broadcast
  socket.on('ludo:token-moved', (data) => {
    if (data) {
      useLudoStore.getState().setTokenMoved(data);
    }
  });

  // 7. Structured Error Unicast
  socket.on('ludo:error', (error) => {
    if (error) {
      useLudoStore.getState().setError(error);
      toast.error(error.message || 'Ludo game error');
    }
  });

  listenersRegistered = true;
  return socket;
};

/**
 * Remove registered Ludo socket listeners
 */
export const cleanupLudoSocket = () => {
  const socket = socketService.getSocket();
  if (socket && listenersRegistered) {
    socket.off('ludo:state-sync');
    socket.off('ludo:created');
    socket.off('ludo:player-joined');
    socket.off('ludo:game-started');
    socket.off('ludo:dice-rolled');
    socket.off('ludo:token-moved');
    socket.off('ludo:error');
    listenersRegistered = false;
  }
};

/**
 * Client -> Server Emissions (Approved Phase 3 Events Only)
 */

export const createGame = ({ voiceChannelId = null, maxPlayers = 4 } = {}) => {
  const socket = socketService.getSocket();
  if (socket) {
    socket.emit('ludo:create', { voiceChannelId, maxPlayers });
  }
};

export const joinGame = ({ gameId, requestedColor = null }) => {
  const socket = socketService.getSocket();
  if (socket && gameId) {
    socket.emit('ludo:join', { gameId, requestedColor });
  }
};

export const startGame = ({ gameId }) => {
  const socket = socketService.getSocket();
  if (socket && gameId) {
    socket.emit('ludo:start', { gameId });
  }
};

export const rollDice = ({ gameId }) => {
  const socket = socketService.getSocket();
  if (socket && gameId) {
    useLudoStore.getState().setIsRolling(true);
    socket.emit('ludo:roll-dice', { gameId });
  }
};

export const moveToken = ({ gameId, tokenId }) => {
  const socket = socketService.getSocket();
  if (socket && gameId && tokenId !== undefined) {
    useLudoStore.getState().setAnimatingTokenId(tokenId);
    socket.emit('ludo:move-token', { gameId, tokenId });
  }
};

export const reconnectGame = ({ gameId }) => {
  const socket = socketService.getSocket();
  if (socket && gameId) {
    socket.emit('ludo:reconnect', { gameId });
  }
};

export const leaveGame = ({ gameId }) => {
  const socket = socketService.getSocket();
  if (socket && gameId) {
    socket.emit('ludo:leave', { gameId });
    useLudoStore.getState().resetStore();
  }
};

export default {
  initializeLudoSocket,
  cleanupLudoSocket,
  createGame,
  joinGame,
  startGame,
  rollDice,
  moveToken,
  reconnectGame,
  leaveGame
};
