/**
 * Stage 1 Package P1.01 — Room Registration and Convention Tests
 * 
 * Validates:
 * 1. Unit-level room naming conventions and coordinate validation
 * 2. Security guards preventing unauthorized user and discovery room joins
 * 3. Safe handling of invalid, non-string, array, and multi-argument room joins
 * 4. Preservation of legitimate feature room membership (chat, group, voice, meeting)
 * 5. Map subscription and location room handling with structured acknowledgments
 * 6. Multi-client integration with live Socket.IO server (Alice and Bob)
 */

const http = require('http');
const { Server } = require('socket.io');
const Client = require('socket.io-client');
const {
  ROOM_CONVENTIONS,
  isValidCoordinate,
  canJoinRoom,
  protectSocketRooms,
  handleMapSubscription,
  handleMapUnsubscribe,
  handleLocationRoomJoin,
  handleLocationRoomLeave
} = require('../../websocket/roomConvention');

describe('P1.01: Room Conventions & Validation (Unit)', () => {
  describe('Coordinate Validation', () => {
    it('accepts valid coordinates', () => {
      expect(isValidCoordinate(37.7749, -122.4194)).toBe(true);
      expect(isValidCoordinate(0, 0)).toBe(true);
      expect(isValidCoordinate(-90, -180)).toBe(true);
      expect(isValidCoordinate(90, 180)).toBe(true);
    });

    it('rejects NaN, Infinity, and non-numeric inputs', () => {
      expect(isValidCoordinate(NaN, -122)).toBe(false);
      expect(isValidCoordinate(37, Infinity)).toBe(false);
      expect(isValidCoordinate(-Infinity, 0)).toBe(false);
      expect(isValidCoordinate('37.7', '-122.4')).toBe(false);
      expect(isValidCoordinate(null, undefined)).toBe(false);
    });

    it('rejects out-of-range coordinates', () => {
      expect(isValidCoordinate(90.1, 0)).toBe(false);
      expect(isValidCoordinate(-90.1, 0)).toBe(false);
      expect(isValidCoordinate(0, 180.1)).toBe(false);
      expect(isValidCoordinate(0, -180.1)).toBe(false);
    });
  });

  describe('Room Naming Conventions', () => {
    it('generates standard room identifiers', () => {
      expect(ROOM_CONVENTIONS.user('user123')).toBe('user:user123');
      expect(ROOM_CONVENTIONS.userHandle('alice_dev')).toBe('user:alice_dev');
      expect(ROOM_CONVENTIONS.mapUpdates()).toBe('map:updates');
      expect(ROOM_CONVENTIONS.location(37.77, -122.41)).toBe('location:37_-123');
      expect(ROOM_CONVENTIONS.chat('chat999')).toBe('chat:chat999');
      expect(ROOM_CONVENTIONS.group('group888')).toBe('group:group888');
      expect(ROOM_CONVENTIONS.discovery('user123')).toBe('discovery:user123');
    });
  });

  describe('Room Authorization Guard (canJoinRoom)', () => {
    const mockAlice = {
      userId: 'user_alice_123',
      user: { handle: 'alice_handle' }
    };

    const mockBob = {
      userId: 'user_bob_456',
      user: { handle: 'bob_handle' }
    };

    it('allows Alice to join her own user rooms (both ID and handle)', () => {
      expect(canJoinRoom(mockAlice, 'user:user_alice_123')).toBe(true);
      expect(canJoinRoom(mockAlice, 'user:alice_handle')).toBe(true);
      expect(canJoinRoom(mockAlice, 'user:ALICE_HANDLE')).toBe(true); // case-insensitive handle
    });

    it('blocks Bob from joining Alices private user rooms', () => {
      expect(canJoinRoom(mockBob, 'user:user_alice_123')).toBe(false);
      expect(canJoinRoom(mockBob, 'user:alice_handle')).toBe(false);
    });

    it('allows Alice to join her own discovery room and blocks Bob', () => {
      expect(canJoinRoom(mockAlice, 'discovery:user_alice_123')).toBe(true);
      expect(canJoinRoom(mockBob, 'discovery:user_alice_123')).toBe(false);
      expect(canJoinRoom(mockAlice, 'discovery:user_bob_456')).toBe(false);
    });

    it('rejects malformed user and discovery rooms', () => {
      expect(canJoinRoom(mockAlice, 'user:')).toBe(false);
      expect(canJoinRoom(mockAlice, 'discovery:')).toBe(false);
      expect(canJoinRoom(mockAlice, 'user: ')).toBe(false);
      expect(canJoinRoom(mockAlice, 'discovery: ')).toBe(false);
    });

    it('rejects unauthenticated sockets for protected rooms', () => {
      const unauth = { userId: null, user: null };
      expect(canJoinRoom(unauth, 'user:user_alice_123')).toBe(false);
      expect(canJoinRoom(unauth, 'discovery:user_alice_123')).toBe(false);
      expect(canJoinRoom(unauth, 'map:updates')).toBe(false);
    });

    it('validates location room syntax and bounds', () => {
      expect(canJoinRoom(mockAlice, 'location:37_-123')).toBe(true);
      expect(canJoinRoom(mockAlice, 'location:91_0')).toBe(false); // Out of bounds lat
      expect(canJoinRoom(mockAlice, 'location:0_181')).toBe(false); // Out of bounds lng
      expect(canJoinRoom(mockAlice, 'location:abc_def')).toBe(false); // Malformed
    });

    it('allows authenticated sockets to join map:updates', () => {
      expect(canJoinRoom(mockAlice, 'map:updates')).toBe(true);
      expect(canJoinRoom(mockBob, 'map:updates')).toBe(true);
      expect(canJoinRoom({ userId: null }, 'map:updates')).toBe(false);
    });

    it('allows feature rooms to pass through to feature handlers', () => {
      expect(canJoinRoom(mockAlice, 'chat:chat123')).toBe(true);
      expect(canJoinRoom(mockBob, 'chat:chat123')).toBe(true);
      expect(canJoinRoom(mockAlice, 'group:group456')).toBe(true);
      expect(canJoinRoom(mockAlice, 'voice-channel:vc789')).toBe(true);
      expect(canJoinRoom(mockAlice, 'meeting:meet101')).toBe(true);
    });

    it('handles non-string, empty, null and undefined inputs safely', () => {
      expect(canJoinRoom(mockAlice, null)).toBe(false);
      expect(canJoinRoom(mockAlice, undefined)).toBe(false);
      expect(canJoinRoom(mockAlice, '')).toBe(false);
      expect(canJoinRoom(mockAlice, '   ')).toBe(false);
      expect(canJoinRoom(mockAlice, 123)).toBe(false);
      expect(canJoinRoom(mockAlice, {})).toBe(false);
      expect(canJoinRoom(null, 'chat:123')).toBe(false);
    });
  });

  describe('protectSocketRooms Security Wrapper (Unit)', () => {
    it('filters unauthorized rooms from array arguments and keeps authorized rooms', async () => {
      const mockRooms = new Set();
      const mockSocket = {
        id: 'sock_bob',
        userId: 'user_bob_456',
        user: { handle: 'bob' },
        join: jest.fn((r) => {
          if (Array.isArray(r)) r.forEach(item => mockRooms.add(item));
          else mockRooms.add(r);
          return Promise.resolve();
        })
      };

      protectSocketRooms(mockSocket);

      // Bob tries to join multiple rooms at once (some legit, some unauthorized)
      await mockSocket.join(['chat:team_general', 'user:user_alice_123', 'discovery:user_alice_123']);

      expect(mockRooms.has('chat:team_general')).toBe(true);
      expect(mockRooms.has('user:user_alice_123')).toBe(false);
      expect(mockRooms.has('discovery:user_alice_123')).toBe(false);
    });

    it('filters unauthorized rooms from multiple arguments', async () => {
      const mockRooms = new Set();
      const mockSocket = {
        id: 'sock_bob',
        userId: 'user_bob_456',
        user: { handle: 'bob' },
        join: jest.fn((r) => {
          if (Array.isArray(r)) r.forEach(item => mockRooms.add(item));
          else mockRooms.add(r);
          return Promise.resolve();
        })
      };

      protectSocketRooms(mockSocket);

      // Multiple arguments
      await mockSocket.join('chat:team_standup', 'discovery:user_alice_123');

      expect(mockRooms.has('chat:team_standup')).toBe(true);
      expect(mockRooms.has('discovery:user_alice_123')).toBe(false);
    });

    it('safely handles non-string and invalid arguments without throwing', async () => {
      const mockSocket = {
        id: 'sock_test',
        userId: 'user_test',
        join: jest.fn(() => Promise.resolve())
      };

      protectSocketRooms(mockSocket);

      await expect(mockSocket.join(null)).resolves.toBeUndefined();
      await expect(mockSocket.join(undefined)).resolves.toBeUndefined();
      await expect(mockSocket.join(12345)).resolves.toBeUndefined();
      await expect(mockSocket.join({})).resolves.toBeUndefined();
      await expect(mockSocket.join([])).resolves.toBeUndefined();
      await expect(mockSocket.join([null, undefined, 42])).resolves.toBeUndefined();

      expect(mockSocket.join).toBeDefined();
    });
  });
});

describe('P1.01: Socket.IO Server & Multi-Client Integration', () => {
  let httpServer, io, port;

  beforeAll((done) => {
    httpServer = http.createServer();
    io = new Server(httpServer, {
      cors: { origin: '*' }
    });

    io.use((socket, next) => {
      const token = socket.handshake.auth.token;
      if (!token || token === 'invalid') {
        return next(new Error('Authentication error: No token provided'));
      }
      if (token === 'alice_token') {
        socket.userId = 'user_alice_123';
        socket.user = { handle: 'alice' };
      } else if (token === 'bob_token') {
        socket.userId = 'user_bob_456';
        socket.user = { handle: 'bob' };
      }
      next();
    });

    io.on('connection', (socket) => {
      // 1. Enforce protection wrapper
      protectSocketRooms(socket);

      // 2. Join standard user room
      socket.join(ROOM_CONVENTIONS.user(socket.userId));
      if (socket.user?.handle) {
        socket.join(ROOM_CONVENTIONS.userHandle(socket.user.handle));
      }

      // Feature handlers under test
      socket.on('discovery:join', () => {
        socket.join(ROOM_CONVENTIONS.discovery(socket.userId));
      });

      socket.on('map:subscribe', (data, callback) => {
        handleMapSubscription(socket, data, callback);
      });

      socket.on('map:unsubscribe', (callback) => {
        handleMapUnsubscribe(socket, callback);
      });

      socket.on('location:join_room', (data, callback) => {
        handleLocationRoomJoin(socket, data, callback);
      });

      socket.on('location:leave_room', (callback) => {
        handleLocationRoomLeave(socket, callback);
      });

      // Exploit simulation event
      socket.on('test:exploit_join', (data) => {
        if (data && data.targetRooms) {
          socket.join(data.targetRooms);
        } else if (data && data.targetRoom) {
          socket.join(data.targetRoom);
        }
      });

      // Legitimate feature room join (chat / group)
      socket.on('chat:join', (data) => {
        if (data && data.chatId) {
          socket.join(ROOM_CONVENTIONS.chat(data.chatId));
        }
      });

      socket.on('group:join', (data) => {
        if (data && data.groupId) {
          socket.join(ROOM_CONVENTIONS.group(data.groupId));
        }
      });
    });

    httpServer.listen(0, '127.0.0.1', () => {
      port = httpServer.address().port;
      done();
    });
  });

  afterAll((done) => {
    io.close(done);
  });

  it('rejects unauthenticated socket connections', (done) => {
    const unauthClient = Client(`http://localhost:${port}`, {
      auth: { token: 'invalid' },
      transports: ['websocket']
    });

    unauthClient.on('connect_error', (err) => {
      expect(err.message).toMatch(/Authentication error/);
      unauthClient.close();
      done();
    });
  });

  it('connects authenticated socket and automatically joins own user room', (done) => {
    const aliceClient = Client(`http://localhost:${port}`, {
      auth: { token: 'alice_token' },
      transports: ['websocket']
    });

    aliceClient.on('connect', () => {
      const serverSocket = io.sockets.sockets.get(aliceClient.id);
      expect(serverSocket).toBeDefined();
      expect(serverSocket.rooms.has('user:user_alice_123')).toBe(true);
      expect(serverSocket.rooms.has('user:alice')).toBe(true);
      aliceClient.close();
      done();
    });
  });

  it('Alice can join her own discovery room', (done) => {
    const aliceClient = Client(`http://localhost:${port}`, {
      auth: { token: 'alice_token' },
      transports: ['websocket']
    });

    aliceClient.on('connect', () => {
      const serverSocket = io.sockets.sockets.get(aliceClient.id);
      aliceClient.emit('discovery:join');

      setTimeout(() => {
        expect(serverSocket.rooms.has('discovery:user_alice_123')).toBe(true);
        aliceClient.close();
        done();
      }, 50);
    });
  });

  it('Bob cannot join Alices private user room or discovery room', (done) => {
    const bobClient = Client(`http://localhost:${port}`, {
      auth: { token: 'bob_token' },
      transports: ['websocket']
    });

    bobClient.on('connect', () => {
      const serverSocket = io.sockets.sockets.get(bobClient.id);
      
      // Bob attempts to join Alice's user room and discovery room
      bobClient.emit('test:exploit_join', { targetRoom: 'user:user_alice_123' });
      bobClient.emit('test:exploit_join', { targetRoom: 'discovery:user_alice_123' });

      setTimeout(() => {
        expect(serverSocket.rooms.has('user:user_alice_123')).toBe(false);
        expect(serverSocket.rooms.has('discovery:user_alice_123')).toBe(false);
        // Bob is safely in his own room
        expect(serverSocket.rooms.has('user:user_bob_456')).toBe(true);
        bobClient.close();
        done();
      }, 50);
    });
  });

  it('Bob cannot sneak into Alices rooms via array or multi-argument join', (done) => {
    const bobClient = Client(`http://localhost:${port}`, {
      auth: { token: 'bob_token' },
      transports: ['websocket']
    });

    bobClient.on('connect', () => {
      const serverSocket = io.sockets.sockets.get(bobClient.id);

      // Attempt array join containing legitimate chat + exploit rooms
      bobClient.emit('test:exploit_join', {
        targetRooms: ['chat:engineering_sync', 'user:user_alice_123', 'discovery:user_alice_123']
      });

      setTimeout(() => {
        expect(serverSocket.rooms.has('chat:engineering_sync')).toBe(true);
        expect(serverSocket.rooms.has('user:user_alice_123')).toBe(false);
        expect(serverSocket.rooms.has('discovery:user_alice_123')).toBe(false);
        bobClient.close();
        done();
      }, 50);
    });
  });

  it('existing legitimate chat and group room joins continue to work', (done) => {
    const aliceClient = Client(`http://localhost:${port}`, {
      auth: { token: 'alice_token' },
      transports: ['websocket']
    });

    aliceClient.on('connect', () => {
      const serverSocket = io.sockets.sockets.get(aliceClient.id);

      aliceClient.emit('chat:join', { chatId: 'chat_alpha_77' });
      aliceClient.emit('group:join', { groupId: 'group_beta_88' });

      setTimeout(() => {
        expect(serverSocket.rooms.has('chat:chat_alpha_77')).toBe(true);
        expect(serverSocket.rooms.has('group:group_beta_88')).toBe(true);
        aliceClient.close();
        done();
      }, 50);
    });
  });

  it('handles map:subscribe and provides structured acknowledgment', (done) => {
    const aliceClient = Client(`http://localhost:${port}`, {
      auth: { token: 'alice_token' },
      transports: ['websocket']
    });

    aliceClient.on('connect', () => {
      aliceClient.emit('map:subscribe', {}, (response) => {
        expect(response.success).toBe(true);
        expect(response.room).toBe('map:updates');
        expect(response.userId).toBe('user_alice_123');

        const serverSocket = io.sockets.sockets.get(aliceClient.id);
        expect(serverSocket.rooms.has('map:updates')).toBe(true);

        // Unsubscribe
        aliceClient.emit('map:unsubscribe', (unsubRes) => {
          expect(unsubRes.success).toBe(true);
          expect(serverSocket.rooms.has('map:updates')).toBe(false);
          aliceClient.close();
          done();
        });
      });
    });
  });

  it('validates location:join_room input and rejects malformed coordinates', (done) => {
    const aliceClient = Client(`http://localhost:${port}`, {
      auth: { token: 'alice_token' },
      transports: ['websocket']
    });

    aliceClient.on('connect', () => {
      // 1. Invalid NaN coordinates
      aliceClient.emit('location:join_room', { latitude: NaN, longitude: -122 }, (res1) => {
        expect(res1.success).toBe(false);
        expect(res1.error).toBe('INVALID_COORDINATES');

        // 2. Out of range coordinates
        aliceClient.emit('location:join_room', { latitude: 120, longitude: 0 }, (res2) => {
          expect(res2.success).toBe(false);
          expect(res2.error).toBe('INVALID_COORDINATES');

          // 3. Valid coordinates
          aliceClient.emit('location:join_room', { latitude: 37.77, longitude: -122.41 }, (res3) => {
            expect(res3.success).toBe(true);
            expect(res3.room).toBe('location:37_-123');

            const serverSocket = io.sockets.sockets.get(aliceClient.id);
            expect(serverSocket.rooms.has('location:37_-123')).toBe(true);

            // Leave location rooms
            aliceClient.emit('location:leave_room', (leaveRes) => {
              expect(leaveRes.success).toBe(true);
              expect(serverSocket.rooms.has('location:37_-123')).toBe(false);
              aliceClient.close();
              done();
            });
          });
        });
      });
    });
  });

  it('supports duplicate subscriptions idempotently without error', (done) => {
    const aliceClient = Client(`http://localhost:${port}`, {
      auth: { token: 'alice_token' },
      transports: ['websocket']
    });

    aliceClient.on('connect', () => {
      aliceClient.emit('map:subscribe', {}, (res1) => {
        expect(res1.success).toBe(true);
        aliceClient.emit('map:subscribe', {}, (res2) => {
          expect(res2.success).toBe(true);
          const serverSocket = io.sockets.sockets.get(aliceClient.id);
          expect(serverSocket.rooms.has('map:updates')).toBe(true);
          aliceClient.close();
          done();
        });
      });
    });
  });
});
