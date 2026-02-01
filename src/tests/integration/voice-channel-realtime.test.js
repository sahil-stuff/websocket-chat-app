/**
 * Voice Channel Real-time Updates Integration Tests
 * 
 * Tests WebSocket events for voice channels:
 * - Channel creation broadcasts
 * - Participant join/leave events
 * - Channel deletion broadcasts
 * - Invitation delivery
 * - Online friends updates
 * - Reconnection logic
 * - Multi-client scenarios
 */

const request = require('supertest');
const { io: ioClient } = require('socket.io-client');
const app = require('../../app');
const User = require('../../models/User');
const VoiceChannel = require('../../models/VoiceChannel');
const VoiceChannelInvitation = require('../../models/VoiceChannelInvitation');
const { generateToken } = require('../integration/setup-test-user');

const SOCKET_URL = 'http://localhost:4000';

describe('Voice Channel Real-time Updates', () => {
  let server;
  let testUser1, testUser2, testUser3;
  let token1, token2, token3;
  let socket1, socket2, socket3;
  let testChannel;

  beforeAll(async () => {
    // Start server
    server = app.listen(4001);

    // Create test users
    testUser1 = await User.create({
      name: 'Test User 1',
      email: 'testuser1@test.com',
      handle: 'testuser1',
      password: 'password123',
      accountStatus: 'active'
    });

    testUser2 = await User.create({
      name: 'Test User 2',
      email: 'testuser2@test.com',
      handle: 'testuser2',
      password: 'password123',
      accountStatus: 'active'
    });

    testUser3 = await User.create({
      name: 'Test User 3',
      email: 'testuser3@test.com',
      handle: 'testuser3',
      password: 'password123',
      accountStatus: 'active'
    });

    // Generate tokens
    token1 = generateToken(testUser1._id);
    token2 = generateToken(testUser2._id);
    token3 = generateToken(testUser3._id);
  });

  afterAll(async () => {
    // Cleanup
    await User.deleteMany({ email: { $in: ['testuser1@test.com', 'testuser2@test.com', 'testuser3@test.com'] } });
    await VoiceChannel.deleteMany({ creator: { $in: [testUser1._id, testUser2._id, testUser3._id] } });
    await VoiceChannelInvitation.deleteMany({});
    
    if (server) {
      server.close();
    }
  });

  afterEach(async () => {
    // Disconnect all sockets
    if (socket1?.connected) socket1.disconnect();
    if (socket2?.connected) socket2.disconnect();
    if (socket3?.connected) socket3.disconnect();

    // Clean up test channels
    await VoiceChannel.deleteMany({ creator: { $in: [testUser1._id, testUser2._id, testUser3._id] } });
    await VoiceChannelInvitation.deleteMany({});
  });

  describe('WebSocket Connection Stability', () => {
    test('should connect successfully with valid token', (done) => {
      socket1 = ioClient(SOCKET_URL, {
        auth: { token: token1 },
        transports: ['websocket']
      });

      socket1.on('connect', () => {
        expect(socket1.connected).toBe(true);
        done();
      });

      socket1.on('connect_error', (error) => {
        done(error);
      });
    });

    test('should reject connection with invalid token', (done) => {
      const invalidSocket = ioClient(SOCKET_URL, {
        auth: { token: 'invalid-token' },
        transports: ['websocket']
      });

      invalidSocket.on('connect_error', (error) => {
        expect(error.message).toContain('Authentication error');
        invalidSocket.disconnect();
        done();
      });

      invalidSocket.on('connect', () => {
        invalidSocket.disconnect();
        done(new Error('Should not connect with invalid token'));
      });
    });

    test('should reconnect automatically after disconnect', (done) => {
      socket1 = ioClient(SOCKET_URL, {
        auth: { token: token1 },
        transports: ['websocket'],
        reconnection: true,
        reconnectionDelay: 100
      });

      let connectCount = 0;

      socket1.on('connect', () => {
        connectCount++;
        
        if (connectCount === 1) {
          // First connection - disconnect
          socket1.disconnect();
        } else if (connectCount === 2) {
          // Reconnected successfully
          expect(socket1.connected).toBe(true);
          done();
        }
      });

      // Manually reconnect after disconnect
      socket1.on('disconnect', () => {
        setTimeout(() => {
          socket1.connect();
        }, 200);
      });
    }, 10000);
  });

  describe('Channel Creation Broadcasts', () => {
    test('should broadcast new channel to all users in list room', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          // Both connected, join list room
          socket1.emit('voice-channels:join-list');
          socket2.emit('voice-channels:join-list');

          // Wait a bit for room join
          setTimeout(createChannel, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket2.on('voice-channel:created', (channel) => {
        expect(channel).toBeDefined();
        expect(channel.name).toBe('Test Channel');
        expect(channel.category).toBe('Gaming');
        done();
      });

      const createChannel = async () => {
        const response = await request(app)
          .post('/api/voice-channels')
          .set('Authorization', `Bearer ${token1}`)
          .send({
            name: 'Test Channel',
            description: 'Test Description',
            category: 'Gaming',
            isPublic: true,
            maxParticipants: 10
          });

        expect(response.status).toBe(201);
      };
    }, 10000);

    test('should not broadcast to users not in list room', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      let receivedEvent = false;

      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          // Only socket1 joins list room
          socket1.emit('voice-channels:join-list');
          setTimeout(createChannel, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket2.on('voice-channel:created', () => {
        receivedEvent = true;
      });

      const createChannel = async () => {
        await request(app)
          .post('/api/voice-channels')
          .set('Authorization', `Bearer ${token1}`)
          .send({
            name: 'Test Channel',
            description: 'Test Description',
            category: 'Gaming',
            isPublic: true
          });

        // Wait to ensure socket2 doesn't receive event
        setTimeout(() => {
          expect(receivedEvent).toBe(false);
          done();
        }, 500);
      };
    }, 10000);
  });

  describe('Participant Join/Leave Events', () => {
    beforeEach(async () => {
      // Create a test channel
      testChannel = await VoiceChannel.create({
        name: 'Test Channel',
        description: 'Test Description',
        uniqueCode: 'TEST1234',
        creator: testUser1._id,
        category: 'Gaming',
        isPublic: true,
        maxParticipants: 10,
        participants: [{
          user: testUser1._id,
          role: 'owner',
          joinedAt: new Date()
        }]
      });
    });

    test('should broadcast user joined event', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          socket1.emit(`voice-channel:join-room`, testChannel._id.toString());
          setTimeout(joinChannel, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket1.on('voice-channel:user-joined', (data) => {
        expect(data.user).toBeDefined();
        expect(data.channel).toBeDefined();
        expect(data.channel.participants).toHaveLength(2);
        done();
      });

      const joinChannel = async () => {
        await request(app)
          .post(`/api/voice-channels/${testChannel._id}/join`)
          .set('Authorization', `Bearer ${token2}`);
      };
    }, 10000);

    test('should broadcast user left event', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          socket1.emit(`voice-channel:join-room`, testChannel._id.toString());
          setTimeout(joinThenLeave, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket1.on('voice-channel:user-left', (data) => {
        expect(data.userId).toBe(testUser2._id.toString());
        expect(data.channel).toBeDefined();
        done();
      });

      const joinThenLeave = async () => {
        // First join
        await request(app)
          .post(`/api/voice-channels/${testChannel._id}/join`)
          .set('Authorization', `Bearer ${token2}`);

        // Then leave
        setTimeout(async () => {
          await request(app)
            .post(`/api/voice-channels/${testChannel._id}/leave`)
            .set('Authorization', `Bearer ${token2}`);
        }, 200);
      };
    }, 10000);

    test('should update participant count in real-time', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          socket1.emit('voice-channels:join-list');
          setTimeout(joinChannel, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket1.on('voice-channel:updated', (channel) => {
        if (channel._id === testChannel._id.toString()) {
          expect(channel.participants).toHaveLength(2);
          done();
        }
      });

      const joinChannel = async () => {
        await request(app)
          .post(`/api/voice-channels/${testChannel._id}/join`)
          .set('Authorization', `Bearer ${token2}`);
      };
    }, 10000);
  });

  describe('Channel Deletion Broadcasts', () => {
    beforeEach(async () => {
      testChannel = await VoiceChannel.create({
        name: 'Test Channel',
        description: 'Test Description',
        uniqueCode: 'TEST1234',
        creator: testUser1._id,
        category: 'Gaming',
        isPublic: true,
        maxParticipants: 10,
        participants: [{
          user: testUser1._id,
          role: 'owner',
          joinedAt: new Date()
        }]
      });
    });

    test('should broadcast channel deletion to list room', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          socket1.emit('voice-channels:join-list');
          socket2.emit('voice-channels:join-list');
          setTimeout(deleteChannel, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket2.on('voice-channel:deleted', (data) => {
        expect(data.channelId).toBe(testChannel._id.toString());
        done();
      });

      const deleteChannel = async () => {
        await request(app)
          .delete(`/api/voice-channels/${testChannel._id}`)
          .set('Authorization', `Bearer ${token1}`);
      };
    }, 10000);

    test('should broadcast channel deletion to channel room', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          socket2.emit(`voice-channel:join-room`, testChannel._id.toString());
          setTimeout(deleteChannel, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket2.on('voice-channel:deleted', (data) => {
        expect(data.channelId).toBe(testChannel._id.toString());
        done();
      });

      const deleteChannel = async () => {
        await request(app)
          .delete(`/api/voice-channels/${testChannel._id}`)
          .set('Authorization', `Bearer ${token1}`);
      };
    }, 10000);
  });

  describe('Invitation Real-time Delivery', () => {
    beforeEach(async () => {
      testChannel = await VoiceChannel.create({
        name: 'Private Channel',
        description: 'Test Description',
        uniqueCode: 'PRIV1234',
        creator: testUser1._id,
        category: 'Gaming',
        isPublic: false,
        maxParticipants: 10,
        participants: [{
          user: testUser1._id,
          role: 'owner',
          joinedAt: new Date()
        }]
      });
    });

    test('should deliver invitation in real-time', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          setTimeout(sendInvitation, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket2.on('voice-channel:invitation-received', (invitation) => {
        expect(invitation).toBeDefined();
        expect(invitation.channel).toBeDefined();
        expect(invitation.inviter).toBeDefined();
        done();
      });

      const sendInvitation = async () => {
        await request(app)
          .post(`/api/voice-channels/${testChannel._id}/invite`)
          .set('Authorization', `Bearer ${token1}`)
          .send({ inviteeId: testUser2._id.toString() });
      };
    }, 10000);

    test('should not deliver duplicate invitations', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });

      let connectedCount = 0;
      let invitationCount = 0;

      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 2) {
          setTimeout(sendInvitations, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);

      socket2.on('voice-channel:invitation-received', () => {
        invitationCount++;
      });

      const sendInvitations = async () => {
        // Send first invitation
        await request(app)
          .post(`/api/voice-channels/${testChannel._id}/invite`)
          .set('Authorization', `Bearer ${token1}`)
          .send({ inviteeId: testUser2._id.toString() });

        // Try to send duplicate
        setTimeout(async () => {
          const response = await request(app)
            .post(`/api/voice-channels/${testChannel._id}/invite`)
            .set('Authorization', `Bearer ${token1}`)
            .send({ inviteeId: testUser2._id.toString() });

          expect(response.status).toBe(400);

          // Wait and check invitation count
          setTimeout(() => {
            expect(invitationCount).toBe(1);
            done();
          }, 500);
        }, 200);
      };
    }, 10000);
  });

  describe('Multiple Clients', () => {
    beforeEach(async () => {
      testChannel = await VoiceChannel.create({
        name: 'Multi-Client Channel',
        description: 'Test Description',
        uniqueCode: 'MULTI123',
        creator: testUser1._id,
        category: 'Gaming',
        isPublic: true,
        maxParticipants: 10,
        participants: [{
          user: testUser1._id,
          role: 'owner',
          joinedAt: new Date()
        }]
      });
    });

    test('should broadcast events to all connected clients', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });
      socket3 = ioClient(SOCKET_URL, { auth: { token: token3 }, transports: ['websocket'] });

      let connectedCount = 0;
      let receivedCount = 0;

      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 3) {
          socket1.emit('voice-channels:join-list');
          socket2.emit('voice-channels:join-list');
          socket3.emit('voice-channels:join-list');
          setTimeout(updateChannel, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);
      socket3.on('connect', checkConnected);

      const handleUpdate = (channel) => {
        if (channel._id === testChannel._id.toString()) {
          receivedCount++;
          if (receivedCount === 3) {
            done();
          }
        }
      };

      socket1.on('voice-channel:updated', handleUpdate);
      socket2.on('voice-channel:updated', handleUpdate);
      socket3.on('voice-channel:updated', handleUpdate);

      const updateChannel = async () => {
        await request(app)
          .post(`/api/voice-channels/${testChannel._id}/join`)
          .set('Authorization', `Bearer ${token2}`);
      };
    }, 15000);

    test('should handle concurrent joins correctly', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });
      socket2 = ioClient(SOCKET_URL, { auth: { token: token2 }, transports: ['websocket'] });
      socket3 = ioClient(SOCKET_URL, { auth: { token: token3 }, transports: ['websocket'] });

      let connectedCount = 0;

      const checkConnected = () => {
        connectedCount++;
        if (connectedCount === 3) {
          socket1.emit(`voice-channel:join-room`, testChannel._id.toString());
          setTimeout(concurrentJoins, 100);
        }
      };

      socket1.on('connect', checkConnected);
      socket2.on('connect', checkConnected);
      socket3.on('connect', checkConnected);

      let joinEventCount = 0;
      socket1.on('voice-channel:user-joined', () => {
        joinEventCount++;
        if (joinEventCount === 2) {
          // Both users joined
          setTimeout(async () => {
            const channel = await VoiceChannel.findById(testChannel._id);
            expect(channel.participants).toHaveLength(3);
            done();
          }, 200);
        }
      });

      const concurrentJoins = async () => {
        // Join simultaneously
        await Promise.all([
          request(app)
            .post(`/api/voice-channels/${testChannel._id}/join`)
            .set('Authorization', `Bearer ${token2}`),
          request(app)
            .post(`/api/voice-channels/${testChannel._id}/join`)
            .set('Authorization', `Bearer ${token3}`)
        ]);
      };
    }, 15000);
  });

  describe('No Duplicate Events', () => {
    beforeEach(async () => {
      testChannel = await VoiceChannel.create({
        name: 'Test Channel',
        description: 'Test Description',
        uniqueCode: 'TEST1234',
        creator: testUser1._id,
        category: 'Gaming',
        isPublic: true,
        maxParticipants: 10,
        participants: [{
          user: testUser1._id,
          role: 'owner',
          joinedAt: new Date()
        }]
      });
    });

    test('should not receive duplicate channel created events', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });

      socket1.on('connect', () => {
        socket1.emit('voice-channels:join-list');
        setTimeout(createChannel, 100);
      });

      let eventCount = 0;
      socket1.on('voice-channel:created', () => {
        eventCount++;
      });

      const createChannel = async () => {
        await request(app)
          .post('/api/voice-channels')
          .set('Authorization', `Bearer ${token1}`)
          .send({
            name: 'New Channel',
            description: 'Test',
            category: 'Gaming',
            isPublic: true
          });

        setTimeout(() => {
          expect(eventCount).toBe(1);
          done();
        }, 500);
      };
    }, 10000);

    test('should not receive duplicate user joined events', (done) => {
      socket1 = ioClient(SOCKET_URL, { auth: { token: token1 }, transports: ['websocket'] });

      socket1.on('connect', () => {
        socket1.emit(`voice-channel:join-room`, testChannel._id.toString());
        setTimeout(joinChannel, 100);
      });

      let eventCount = 0;
      socket1.on('voice-channel:user-joined', () => {
        eventCount++;
      });

      const joinChannel = async () => {
        await request(app)
          .post(`/api/voice-channels/${testChannel._id}/join`)
          .set('Authorization', `Bearer ${token2}`);

        setTimeout(() => {
          expect(eventCount).toBe(1);
          done();
        }, 500);
      };
    }, 10000);
  });
});
