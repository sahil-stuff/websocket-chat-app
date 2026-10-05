import { describe, test, expect, vi, beforeEach } from 'vitest';
import EventEmitter from 'events';

class MockSocket extends EventEmitter {
  constructor() {
    super();
    this.connected = true;
    this.emitted = [];
  }

  emit(event, payload) {
    this.emitted.push({ event, payload });
    super.emit(event, payload);
  }
}

const mockSocket = new MockSocket();

vi.mock('../../services/socketService', () => {
  return {
    default: {
      getSocket: () => mockSocket,
      waitForSocketReady: async () => mockSocket
    }
  };
});

import ludoSocketService from '../../services/ludoSocketService';
import socketService from '../../services/socketService';
import { useLudoStore } from '../../store/ludoStore';

describe('Phase 3D.3 ludoSocketService & Socket Readiness Tests', () => {

  let socket;

  beforeEach(() => {
    useLudoStore.getState().resetStore();
    socket = socketService.getSocket();
    socket.connected = true;
    socket.emitted = [];
    ludoSocketService.cleanupLudoSocket();
  });

  test('1. initializeLudoSocket registers event listeners on socket', () => {
    const initializedSocket = ludoSocketService.initializeLudoSocket();
    expect(initializedSocket).toBeDefined();
  });

  test('2. ludo:state-sync updates ludoStore state when matching active gameId', () => {
    ludoSocketService.initializeLudoSocket();

    const mockGameState = {
      gameId: 'game-sync-100',
      status: 'IN_PROGRESS',
      players: [{ userId: 'u1', color: 'RED' }]
    };

    socket.emit('ludo:state-sync', { gameId: 'game-sync-100', gameState: mockGameState });

    const state = useLudoStore.getState();
    expect(state.gameId).toBe('game-sync-100');
    expect(state.status).toBe('IN_PROGRESS');
  });

  test('3. ludo:state-sync for mismatched gameId is IGNORED', () => {
    ludoSocketService.initializeLudoSocket();
    useLudoStore.getState().setGameState({ gameId: 'active-game-B', status: 'IN_PROGRESS' });

    const staleSnapshot = {
      gameId: 'stale-game-A',
      status: 'COMPLETED',
      winner: { userId: 'old-user', color: 'RED' }
    };

    socket.emit('ludo:state-sync', { gameId: 'stale-game-A', gameState: staleSnapshot });

    const state = useLudoStore.getState();
    expect(state.gameId).toBe('active-game-B');
    expect(state.status).toBe('IN_PROGRESS');
    expect(state.winner).toBeNull();
  });

  test('4. createGame awaits socket readiness, emits ludo:create and resets prior store', async () => {
    useLudoStore.getState().setGameState({ gameId: 'old-g', winner: { userId: 'u1', color: 'RED' } });

    await ludoSocketService.createGame({ voiceChannelId: 'channel-99', maxPlayers: 4 });

    expect(useLudoStore.getState().winner).toBeNull();
    expect(socket.emitted[0].event).toBe('ludo:create');
    expect(socket.emitted[0].payload).toEqual({ voiceChannelId: 'channel-99', maxPlayers: 4 });
  });

  test('5. joinGame awaits socket readiness, emits ludo:join and resets prior store if gameId differs', async () => {
    useLudoStore.getState().setGameState({ gameId: 'old-g', winner: { userId: 'u1', color: 'RED' } });

    await ludoSocketService.joinGame({ gameId: 'new-game-123', requestedColor: 'GREEN' });

    expect(useLudoStore.getState().winner).toBeNull();
    expect(useLudoStore.getState().gameId).toBe('new-game-123');
    expect(socket.emitted[0].event).toBe('ludo:join');
    expect(socket.emitted[0].payload).toEqual({ gameId: 'new-game-123', requestedColor: 'GREEN' });
  });

  test('6. rollDice sets isRolling flag and emits ludo:roll-dice', () => {
    ludoSocketService.rollDice({ gameId: 'game-abc-123' });

    expect(useLudoStore.getState().isRolling).toBe(true);
    expect(socket.emitted[0].event).toBe('ludo:roll-dice');
    expect(socket.emitted[0].payload).toEqual({ gameId: 'game-abc-123' });
  });

  test('7. moveToken sets animatingTokenId and emits ludo:move-token', () => {
    ludoSocketService.moveToken({ gameId: 'game-abc-123', tokenId: 2 });

    expect(useLudoStore.getState().animatingTokenId).toBe(2);
    expect(socket.emitted[0].event).toBe('ludo:move-token');
    expect(socket.emitted[0].payload).toEqual({ gameId: 'game-abc-123', tokenId: 2 });
  });

  test('8. leaveGame emits ludo:leave and resets ludoStore', () => {
    useLudoStore.getState().setGameState({ gameId: 'g1', status: 'IN_PROGRESS' });
    ludoSocketService.leaveGame({ gameId: 'g1' });

    expect(socket.emitted[0].event).toBe('ludo:leave');
    expect(useLudoStore.getState().gameId).toBeNull();
  });

  test('9. reconnectGame awaits socket readiness and emits ludo:reconnect without clearing store', async () => {
    useLudoStore.getState().setGameState({ gameId: 'g-reconnect', status: 'IN_PROGRESS' });

    await ludoSocketService.reconnectGame({ gameId: 'g-reconnect' });

    expect(useLudoStore.getState().gameId).toBe('g-reconnect');
    expect(socket.emitted[0].event).toBe('ludo:reconnect');
    expect(socket.emitted[0].payload).toEqual({ gameId: 'g-reconnect' });
  });

});
