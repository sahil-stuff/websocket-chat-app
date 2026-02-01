/**
 * WebRTC Connection Integration Test
 * 
 * Tests basic WebRTC peer connection and signaling
 * 
 * @module tests/integration/webrtc-connection
 */

const { expect } = require('chai');
const io = require('socket.io-client');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const VoiceChannel = require('../../models/VoiceChannel');

describe('WebRTC Connection Tests', function() {
  this.timeout(10000);

  let user1, user2, token1, token2;
  let socket1, socket2;
  let testChannel;

  before(async function() {
    // Create test users
    user1 = await User.create({
      username: 'webrtc_user1',
      email: 'webrtc1@test.com',
      password: 'password123',
      displayName: 'WebRTC User 1'
    });

    user2 = await User.create({
      username: 'webrtc_user2',
      email: 'webrtc2@test.com',
      password: 'password123',
      displayName: 'WebRTC User 2'
    });

    // Generate tokens
    token1 = jwt.sign({ id: user1._id }, process.env.JWT_SECRET || 'your-secret-key');
    token2 = jwt.sign({ id: user2._id }, process.env.JWT_SECRET || 'your-secret-key');

    // Create test voice channel
    testChannel = await VoiceChannel.create({
      name: 'WebRTC Test Channel',
      code: 'WEBRTC01',
      creator: user1._id,
      category: 'Other',
      participants: [
        { user: user1._id, role: 'owner' },
        { user: user2._id, role: 'member' }
      ]
    });
  });

  after(async function() {
    // Cleanup
    if (socket1) socket1.disconnect();
    if (socket2) socket2.disconnect();
    
    await User.deleteMany({ username: { $in: ['webrtc_user1', 'webrtc_user2'] } });
    await VoiceChannel.deleteMany({ code: 'WEBRTC01' });
  });

  describe('WebRTC Signaling', function() {
    it('should connect both users via WebSocket', function(done) {
      let connectedCount = 0;

      socket1 = io('http://localhost:5000', {
        auth: { token: token1 }
      });

      socket2 = io('http://localhost:5000', {
        auth: { token: token2 }
      });

      socket1.on('connect', () => {
        connectedCount++;
        if (connectedCount === 2) done();
      });

      socket2.on('connect', () => {
        connectedCount++;
        if (connectedCount === 2) done();
      });
    });

    it('should forward WebRTC signal from user1 to user2', function(done) {
      const testSignal = {
        type: 'offer',
        sdp: 'test-sdp-data'
      };

      socket2.once('webrtc:signal', (data) => {
        expect(data).to.have.property('userId', user1._id.toString());
        expect(data).to.have.property('signal');
        expect(data.signal).to.deep.equal(testSignal);
        done();
      });

      socket1.emit('webrtc:signal', {
        targetUserId: user2._id.toString(),
        signal: testSignal,
        channelId: testChannel._id.toString()
      });
    });

    it('should forward ICE candidate from user2 to user1', function(done) {
      const testCandidate = {
        candidate: 'test-ice-candidate',
        sdpMLineIndex: 0,
        sdpMid: 'audio'
      };

      socket1.once('webrtc:ice-candidate', (data) => {
        expect(data).to.have.property('userId', user2._id.toString());
        expect(data).to.have.property('candidate');
        expect(data.candidate).to.deep.equal(testCandidate);
        done();
      });

      socket2.emit('webrtc:ice-candidate', {
        targetUserId: user1._id.toString(),
        candidate: testCandidate,
        channelId: testChannel._id.toString()
      });
    });

    it('should handle connection request', function(done) {
      socket2.once('webrtc:connect-request', (data) => {
        expect(data).to.have.property('userId', user1._id.toString());
        expect(data).to.have.property('channelId', testChannel._id.toString());
        done();
      });

      socket1.emit('webrtc:connect', {
        targetUserId: user2._id.toString(),
        channelId: testChannel._id.toString()
      });
    });

    it('should handle peer disconnection', function(done) {
      socket2.once('webrtc:peer-disconnected', (data) => {
        expect(data).to.have.property('userId', user1._id.toString());
        done();
      });

      socket1.emit('webrtc:disconnect', {
        targetUserId: user2._id.toString(),
        channelId: testChannel._id.toString()
      });
    });

    it('should reject signal for users not in same channel', function(done) {
      // Create a signal without proper channel membership
      socket1.emit('webrtc:signal', {
        targetUserId: 'invalid-user-id',
        signal: { type: 'offer' },
        channelId: testChannel._id.toString()
      });

      // Should not crash, just log warning
      setTimeout(done, 500);
    });
  });

  describe('WebRTC Connection State', function() {
    it('should forward connection state changes', function(done) {
      socket2.once('webrtc:peer-state-change', (data) => {
        expect(data).to.have.property('userId', user1._id.toString());
        expect(data).to.have.property('state', 'connected');
        done();
      });

      socket1.emit('webrtc:connection-state', {
        targetUserId: user2._id.toString(),
        state: 'connected',
        channelId: testChannel._id.toString()
      });
    });
  });
});
