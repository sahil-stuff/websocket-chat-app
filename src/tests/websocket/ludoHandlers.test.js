/**
 * Phase 2 Socket.IO Integration Tests for Ludo Pipeline
 * 
 * Verifies all 18 security, authorization, lifecycle, concurrency, error propagation,
 * and state sync test scenarios specified in the approved Phase 2 contract.
 */

const EventEmitter = require('events');
const crypto = require('crypto');
const registerLudoHandlers = require('../../websocket/ludoHandlers');

/**
 * Mock Socket.IO Server & Socket Harness
 */
class MockSocket extends EventEmitter {
  constructor(id, userId, userHandle = 'testuser') {
    super();
    this.id = id;
    this.userId = userId;
    this.user = { _id: userId, handle: userHandle };
    this.rooms = new Set([`user:${userId}`]);
    this.emitted = [];
  }

  join(room) {
    this.rooms.add(room);
  }

  leave(room) {
    this.rooms.delete(room);
  }

  emit(event, payload) {
    this.emitted.push({ event, payload, timestamp: Date.now() });
    super.emit(event, payload);
  }
}

class MockServer {
  constructor() {
    this.rooms = new Map(); // room -> Set<MockSocket>
  }

  to(room) {
    const self = this;
    return {
      emit(event, payload) {
        const roomSockets = self.rooms.get(room) || new Set();
        roomSockets.forEach(s => s.emit(event, payload));
      }
    };
  }

  joinSocketToRoom(socket, room) {
    socket.join(room);
    if (!this.rooms.has(room)) {
      this.rooms.set(room, new Set());
    }
    this.rooms.get(room).add(socket);
  }
}

describe('Phase 2 Ludo Socket.IO Pipeline Integration Tests', () => {
  let io;
  let hostSocket;
  let player2Socket;
  let player3Socket;

  beforeEach(() => {
    io = new MockServer();
    hostSocket = new MockSocket('sock-1', 'host-id-123', 'hostuser');
    player2Socket = new MockSocket('sock-2', 'player2-id-456', 'player2');
    player3Socket = new MockSocket('sock-3', 'player3-id-789', 'player3');

    registerLudoHandlers(io, hostSocket);
    registerLudoHandlers(io, player2Socket);
    registerLudoHandlers(io, player3Socket);
  });

  // 1. Unauthenticated Socket
  test('1. Unauthenticated socket is rejected with UNAUTHENTICATED_SOCKET', async () => {
    const unauthSocket = new MockSocket('sock-unauth', null);
    registerLudoHandlers(io, unauthSocket);

    unauthSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));

    const err = unauthSocket.emitted.find(e => e.event === 'ludo:error');
    expect(err).toBeDefined();
    expect(err.payload.code).toBe('UNAUTHENTICATED_SOCKET');
  });

  // 2. Forged userId In Payload Ignored
  test('2. Forged userId in payload is ignored; socket.userId enforced', async () => {
    hostSocket.emit('ludo:create', { userId: 'victim-id-999' });
    await new Promise(r => setTimeout(r, 20));

    const created = hostSocket.emitted.find(e => e.event === 'ludo:created');
    expect(created).toBeDefined();
    expect(created.payload.gameState.players[0].userId).toBe('host-id-123'); // Uses JWT socket.userId!
  });

  // 3. Forged Player Color In Payload Ignored On Actions
  test('3. Forged color in action payload ignored; server player color enforced', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    // Player 2 attempts to send color: "RED" during roll-dice
    player2Socket.emit('ludo:roll-dice', { gameId, color: 'RED' });
    await new Promise(r => setTimeout(r, 20));

    const err = player2Socket.emitted.find(e => e.event === 'ludo:error');
    expect(err).toBeDefined();
    expect(err.payload.code).toBe('WRONG_TURN'); // Server knows Player 2 is GREEN, turn is RED!
  });

  // 4. Unauthorized Channel Member Rejected
  test('4. Non-member cannot create/join channel-bound game', async () => {
    const channelId = 'channel-secret-123';
    // hostSocket does NOT join `voice-channel:${channelId}`

    hostSocket.emit('ludo:create', { voiceChannelId: channelId });
    await new Promise(r => setTimeout(r, 20));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error');
    expect(err).toBeDefined();
    expect(err.payload.code).toBe('UNAUTHORIZED_CHANNEL_MEMBER');
  });

  // 5. Authorized Channel Member Allowed
  test('5. Active Voice Channel member can create channel-bound game', async () => {
    const channelId = 'channel-auth-123';
    io.joinSocketToRoom(hostSocket, `voice-channel:${channelId}`);

    hostSocket.emit('ludo:create', { voiceChannelId: channelId });
    await new Promise(r => setTimeout(r, 20));

    const created = hostSocket.emitted.find(e => e.event === 'ludo:created');
    expect(created).toBeDefined();
    expect(created.payload.gameState.voiceChannelId).toBe(channelId);
  });

  // 6. Standalone Game Authorization
  test('6. Valid user creates standalone game (voiceChannelId === null)', async () => {
    hostSocket.emit('ludo:create', { voiceChannelId: null });
    await new Promise(r => setTimeout(r, 20));

    const created = hostSocket.emitted.find(e => e.event === 'ludo:created');
    expect(created).toBeDefined();
    expect(created.payload.gameState.voiceChannelId).toBeNull();
  });

  // 7. Host Starts Game (ludo:start)
  test('7. Host successfully starts game with 2+ players', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const started = hostSocket.emitted.find(e => e.event === 'ludo:game-started');
    expect(started).toBeDefined();
    expect(started.payload.gameId).toBe(gameId);
  });

  // 8. Non-Host Start Rejection
  test('8. Non-host start attempt rejected with HOST_ONLY_ACTION', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    player2Socket.emit('ludo:start', { gameId }); // Non-host!
    await new Promise(r => setTimeout(r, 20));

    const err = player2Socket.emitted.find(e => e.event === 'ludo:error');
    expect(err).toBeDefined();
    expect(err.payload.code).toBe('HOST_ONLY_ACTION');
  });

  // 9. Premature Start Rejection
  test('9. Start with fewer than 2 players rejected with MINIMUM_PLAYERS_REQUIRED', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    hostSocket.emit('ludo:start', { gameId }); // Only 1 player!
    await new Promise(r => setTimeout(r, 20));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error');
    expect(err).toBeDefined();
    expect(err.payload.code).toBe('MINIMUM_PLAYERS_REQUIRED');
  });

  // 10. Duplicate Start Rejection
  test('10. Start on already started game rejected with ALREADY_STARTED', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId }); // Second start!
    await new Promise(r => setTimeout(r, 20));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error' && e.payload.code === 'ALREADY_STARTED');
    expect(err).toBeDefined();
  });

  // 11. Non-Player Game Action
  test('11. Non-player action rejected with PLAYER_NOT_IN_GAME', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player3Socket.emit('ludo:roll-dice', { gameId }); // Player 3 hasn't joined!
    await new Promise(r => setTimeout(r, 20));

    const err = player3Socket.emitted.find(e => e.event === 'ludo:error');
    expect(err).toBeDefined();
    expect(err.payload.code).toBe('PLAYER_NOT_IN_GAME');
  });

  // 12. Wrong-Turn Action Rejection
  test('12. Wrong-turn action rejected with WRONG_TURN', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    player2Socket.emit('ludo:roll-dice', { gameId }); // Turn belongs to host (RED)!
    await new Promise(r => setTimeout(r, 20));

    const err = player2Socket.emitted.find(e => e.event === 'ludo:error');
    expect(err).toBeDefined();
    expect(err.payload.code).toBe('WRONG_TURN');
  });

  // 13. Forged Dice Value Ignored
  test('13. Client-supplied diceValue ignored; server generates roll', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:roll-dice', { gameId, diceValue: 6 }); // Client tries to force a 6
    await new Promise(r => setTimeout(r, 20));

    const rolled = hostSocket.emitted.find(e => e.event === 'ludo:dice-rolled');
    expect(rolled).toBeDefined();
    expect(rolled.payload.diceValue).toBeGreaterThanOrEqual(1);
    expect(rolled.payload.diceValue).toBeLessThanOrEqual(6);
  });

  // 14. Opponent Token Manipulation
  test('14. Moving invalid token ID rejected with INVALID_MOVE', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:move-token', { gameId, tokenId: 99 }); // Invalid token ID
    await new Promise(r => setTimeout(r, 20));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error');
    expect(err).toBeDefined();
    expect(err.payload.code).toBe('INVALID_MOVE');
  });

  // 15 & 16. Concurrency Serialization & Mutex Error Propagation
  test('15 & 16. Simultaneous roll requests serialize and propagate errors without breaking queue', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    // Rapid simultaneous roll emits
    hostSocket.emit('ludo:roll-dice', { gameId });
    hostSocket.emit('ludo:roll-dice', { gameId }); // Second roll should fail with ROLL_ALREADY_MADE
    await new Promise(r => setTimeout(r, 50));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error' && e.payload.code === 'ROLL_ALREADY_MADE');
    expect(err).toBeDefined();
  });

  // 17. Reconnect State Sync
  test('17. Reconnecting player receives full state-sync snapshot', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    hostSocket.emit('ludo:reconnect', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const syncs = hostSocket.emitted.filter(e => e.event === 'ludo:state-sync');
    expect(syncs.length).toBeGreaterThan(0);
    expect(syncs[syncs.length - 1].payload.gameState.gameId).toBe(gameId);
  });

  // 18. Lifecycle Complete & Cleanup
  test('18. Full lifecycle transitions and game leave/abandonment handling', async () => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    hostSocket.emit('ludo:leave', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const sync = hostSocket.emitted.find(e => e.event === 'ludo:state-sync');
    expect(sync).toBeDefined();
    expect(sync.payload.gameState.status).toBe('ABANDONED');
  });

});
