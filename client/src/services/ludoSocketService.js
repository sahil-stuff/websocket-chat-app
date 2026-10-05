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

  // 1. Authoritative State Synchronization (Scoped to Active gameId)
  socket.on('ludo:state-sync', (data) => {
    if (!data || !data.gameState) return;
    const activeGameId = useLudoStore.getState().gameId;
    const incomingGameId = data.gameId || data.gameState.gameId;

    if (!activeGameId || activeGameId === incomingGameId) {
      useLudoStore.getState().setGameState(data.gameState);
    } else {
      console.log(`[LudoSocketService] Ignored stale ludo:state-sync for game ${incomingGameId} (active: ${activeGameId})`);
    }
  });

  // 2. Game Created Unicast
  socket.on('ludo:created', (data) => {
    if (data && data.gameState) {
      useLudoStore.getState().setGameState(data.gameState);
      toast.success('Ludo game room created!');
    }
  });

  // 3. Player Joined Broadcast (Scoped to Active gameId)
  socket.on('ludo:player-joined', (data) => {
    const activeGameId = useLudoStore.getState().gameId;
    if (data && (!activeGameId || activeGameId === data.gameId)) {
      if (data.joinedUser) {
        toast.info(`Player joined (${data.joinedUser.color})`);
      }
    }
  });

  // 4. Game Started Broadcast (Scoped to Active gameId)
  socket.on('ludo:game-started', (data) => {
    const activeGameId = useLudoStore.getState().gameId;
    if (data && (!activeGameId || activeGameId === data.gameId)) {
      toast.success('Ludo game has started!');
    }
  });

  // 5. Dice Rolled Broadcast (Scoped to Active gameId)
  socket.on('ludo:dice-rolled', (data) => {
    if (!data) return;
    const activeGameId = useLudoStore.getState().gameId;
    if (!activeGameId || activeGameId === data.gameId) {
      useLudoStore.getState().setDiceRolled(data);
    }
  });

  // 6. Token Moved Broadcast (Scoped to Active gameId)
  socket.on('ludo:token-moved', (data) => {
    if (!data) return;
    const activeGameId = useLudoStore.getState().gameId;
    if (!activeGameId || activeGameId === data.gameId) {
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
    const ludoEvents = [
      'ludo:state-sync',
      'ludo:created',
      'ludo:player-joined',
      'ludo:game-started',
      'ludo:dice-rolled',
      'ludo:token-moved',
      'ludo:error'
    ];
    ludoEvents.forEach(evt => {
      if (typeof socket.removeAllListeners === 'function') {
        socket.removeAllListeners(evt);
      } else if (typeof socket.off === 'function') {
        socket.off(evt);
      }
    });
    listenersRegistered = false;
  }
};

let isPendingLaunch = false;

/**
 * Client -> Server Emissions (Approved Phase 3 Events Only)
 */

export const createGame = async ({ voiceChannelId = null, maxPlayers = 4 } = {}) => {
  if (isPendingLaunch) return;
  isPendingLaunch = true;

  // Unconditionally reset store to clear stale previous-game state
  useLudoStore.getState().resetStore();

  try {
    const socket = await socketService.waitForSocketReady(7000);
    if (socket && socket.connected) {
      socket.emit('ludo:create', { voiceChannelId, maxPlayers });
    }
  } catch (error) {
    useLudoStore.getState().setError({
      code: 'SOCKET_DISCONNECTED',
      message: error.message || 'Failed to connect to server. Please check your network.'
    });
  } finally {
    isPendingLaunch = false;
  }
};

export const joinGame = async ({ gameId, requestedColor = null }) => {
  if (!gameId) return;

  const activeGameId = useLudoStore.getState().gameId;
  if (activeGameId !== gameId) {
    useLudoStore.getState().resetStore();
    useLudoStore.setState({ gameId });
  }

  try {
    const socket = await socketService.waitForSocketReady(7000);
    if (socket && socket.connected) {
      socket.emit('ludo:join', { gameId, requestedColor });
    }
  } catch (error) {
    useLudoStore.getState().setError({
      code: 'SOCKET_DISCONNECTED',
      message: error.message || 'Failed to connect to server.'
    });
  }
};

export const startGame = ({ gameId }) => {
  const socket = socketService.getSocket();
  if (socket && socket.connected && gameId) {
    socket.emit('ludo:start', { gameId });
  }
};

export const rollDice = ({ gameId }) => {
  const socket = socketService.getSocket();
  if (socket && socket.connected && gameId) {
    useLudoStore.getState().setIsRolling(true);
    socket.emit('ludo:roll-dice', { gameId });
  }
};

export const moveToken = ({ gameId, tokenId }) => {
  const socket = socketService.getSocket();
  if (socket && socket.connected && gameId && tokenId !== undefined) {
    useLudoStore.getState().setAnimatingTokenId(tokenId);
    socket.emit('ludo:move-token', { gameId, tokenId });
  }
};

export const reconnectGame = async ({ gameId }) => {
  if (!gameId) return;

  try {
    const socket = await socketService.waitForSocketReady(7000);
    if (socket && socket.connected) {
      socket.emit('ludo:reconnect', { gameId });
    }
  } catch (error) {
    useLudoStore.getState().setError({
      code: 'SOCKET_DISCONNECTED',
      message: error.message || 'Failed to reconnect to game server.'
    });
  }
};

export const leaveGame = ({ gameId }) => {
  const socket = socketService.getSocket();
  if (gameId) {
    if (socket && socket.connected) {
      socket.emit('ludo:leave', { gameId });
    }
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
