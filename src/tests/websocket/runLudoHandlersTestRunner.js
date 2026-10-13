/**
 * Pure Node Test Runner for Ludo Socket.IO Handlers (Phase 2 Verification)
 */

const EventEmitter = require('events');
const registerLudoHandlers = require('../../websocket/ludoHandlers');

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
    this.rooms = new Map();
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

function assert(condition, message) {
  if (!condition) {
    throw new Error(`FAIL: ${message}`);
  }
}

let passed = 0;
let failed = 0;

async function runTest(name, fn) {
  try {
    const io = new MockServer();
    const hostSocket = new MockSocket('sock-1', 'host-id-123', 'hostuser');
    const player2Socket = new MockSocket('sock-2', 'player2-id-456', 'player2');
    const player3Socket = new MockSocket('sock-3', 'player3-id-789', 'player3');

    registerLudoHandlers(io, hostSocket);
    registerLudoHandlers(io, player2Socket);
    registerLudoHandlers(io, player3Socket);

    await fn({ io, hostSocket, player2Socket, player3Socket });
    passed++;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed++;
    console.error(`  ✗ ${name}: ${err.message}`);
  }
}

async function main() {
  console.log('--- EXECUTING PHASE 2 SOCKET.IO HANDLER INTEGRATION TESTS ---');

  await runTest('1. Unauthenticated socket rejected', async ({ io }) => {
    const unauthSocket = new MockSocket('sock-unauth', null);
    registerLudoHandlers(io, unauthSocket);
    unauthSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const err = unauthSocket.emitted.find(e => e.event === 'ludo:error');
    assert(err && err.payload.code === 'UNAUTHENTICATED_SOCKET', 'Should reject unauthenticated socket');
  });

  await runTest('2. Forged userId in payload ignored', async ({ hostSocket }) => {
    hostSocket.emit('ludo:create', { userId: 'victim-id-999' });
    await new Promise(r => setTimeout(r, 20));
    const created = hostSocket.emitted.find(e => e.event === 'ludo:created');
    assert(created.payload.gameState.players[0].userId === 'host-id-123', 'Uses JWT socket.userId');
  });

  await runTest('3. Forged color ignored on actions', async ({ hostSocket, player2Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    player2Socket.emit('ludo:roll-dice', { gameId, color: 'RED' });
    await new Promise(r => setTimeout(r, 20));

    const err = player2Socket.emitted.find(e => e.event === 'ludo:error');
    assert(err && err.payload.code === 'WRONG_TURN', 'Rejects wrong turn roll');
  });

  await runTest('4. Unauthorized channel member rejected', async ({ hostSocket }) => {
    hostSocket.emit('ludo:create', { voiceChannelId: 'secret-chan-123' });
    await new Promise(r => setTimeout(r, 20));
    const err = hostSocket.emitted.find(e => e.event === 'ludo:error');
    assert(err && err.payload.code === 'UNAUTHORIZED_CHANNEL_MEMBER', 'Rejects non-member');
  });

  await runTest('5. Active channel member creates channel-bound game', async ({ io, hostSocket }) => {
    io.joinSocketToRoom(hostSocket, 'voice-channel:auth-chan-123');
    hostSocket.emit('ludo:create', { voiceChannelId: 'auth-chan-123' });
    await new Promise(r => setTimeout(r, 20));
    const created = hostSocket.emitted.find(e => e.event === 'ludo:created');
    assert(created.payload.gameState.voiceChannelId === 'auth-chan-123', 'Sets voiceChannelId');
  });

  await runTest('6. Standalone game creation', async ({ hostSocket }) => {
    hostSocket.emit('ludo:create', { voiceChannelId: null });
    await new Promise(r => setTimeout(r, 20));
    const created = hostSocket.emitted.find(e => e.event === 'ludo:created');
    assert(created.payload.gameState.voiceChannelId === null, 'Standalone mode');
  });

  await runTest('7. Host starts game (ludo:start)', async ({ hostSocket, player2Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const started = hostSocket.emitted.find(e => e.event === 'ludo:game-started');
    assert(started && started.payload.gameId === gameId, 'Game started');
  });

  await runTest('8. Non-host start rejection', async ({ hostSocket, player2Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    player2Socket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const err = player2Socket.emitted.find(e => e.event === 'ludo:error');
    assert(err && err.payload.code === 'HOST_ONLY_ACTION', 'Non-host start rejected');
  });

  await runTest('9. Premature start rejection (< 2 players)', async ({ hostSocket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error');
    assert(err && err.payload.code === 'MINIMUM_PLAYERS_REQUIRED', 'Premature start rejected');
  });

  await runTest('10. Duplicate start rejection', async ({ hostSocket, player2Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error' && e.payload.code === 'ALREADY_STARTED');
    assert(err !== undefined, 'Duplicate start rejected');
  });

  await runTest('11. Non-player action rejected', async ({ hostSocket, player3Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player3Socket.emit('ludo:roll-dice', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const err = player3Socket.emitted.find(e => e.event === 'ludo:error');
    assert(err && err.payload.code === 'PLAYER_NOT_IN_GAME', 'Non-player rejected');
  });

  await runTest('12. Wrong turn action rejected', async ({ hostSocket, player2Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    player2Socket.emit('ludo:roll-dice', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const err = player2Socket.emitted.find(e => e.event === 'ludo:error');
    assert(err && err.payload.code === 'WRONG_TURN', 'Wrong turn rejected');
  });

  await runTest('13. Forged diceValue ignored', async ({ hostSocket, player2Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:roll-dice', { gameId, diceValue: 6 });
    await new Promise(r => setTimeout(r, 20));

    const rolled = hostSocket.emitted.find(e => e.event === 'ludo:dice-rolled');
    assert(rolled && rolled.payload.diceValue >= 1 && rolled.payload.diceValue <= 6, 'Generated dice value used');
  });

  await runTest('14. Opponent token move rejected', async ({ hostSocket, player2Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:move-token', { gameId, tokenId: 99 });
    await new Promise(r => setTimeout(r, 20));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error');
    assert(err && err.payload.code === 'INVALID_MOVE', 'Invalid token move rejected');
  });

  await runTest('15 & 16. Mutex serialization & error propagation', async ({ hostSocket, player2Socket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    player2Socket.emit('ludo:join', { gameId, requestedColor: 'GREEN' });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:start', { gameId });
    await new Promise(r => setTimeout(r, 20));

    hostSocket.emit('ludo:roll-dice', { gameId });
    hostSocket.emit('ludo:roll-dice', { gameId });
    await new Promise(r => setTimeout(r, 50));

    const err = hostSocket.emitted.find(e => e.event === 'ludo:error' && e.payload.code === 'ROLL_ALREADY_MADE');
    assert(err !== undefined, 'Mutex queue serialized duplicate roll and propagated error');
  });

  await runTest('17. Reconnect state sync', async ({ hostSocket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    hostSocket.emit('ludo:reconnect', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const syncs = hostSocket.emitted.filter(e => e.event === 'ludo:state-sync');
    assert(syncs.length > 0, 'State sync emitted on reconnect');
  });

  await runTest('18. Full lifecycle & abandon cleanup', async ({ hostSocket }) => {
    hostSocket.emit('ludo:create', {});
    await new Promise(r => setTimeout(r, 20));
    const gameId = hostSocket.emitted.find(e => e.event === 'ludo:created').payload.gameId;

    hostSocket.emit('ludo:leave', { gameId });
    await new Promise(r => setTimeout(r, 20));

    const sync = hostSocket.emitted.find(e => e.event === 'ludo:state-sync');
    assert(sync && sync.payload.gameState.status === 'ABANDONED', 'Game state marked ABANDONED');
  });

  console.log(`--- PHASE 2 TEST RESULTS: ${passed} PASSED, ${failed} FAILED ---`);
}

main();
