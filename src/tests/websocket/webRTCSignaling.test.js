/**
 * WebRTC Signaling Handlers Tests
 * 
 * Tests for WebRTC signaling via WebSocket
 * 
 * @module tests/websocket/webRTCSignaling.test
 */

const { registerWebRTCHandlers } = require('../../websocket/webRTCSignaling');

describe('WebRTC Signaling Handlers', () => {
  let mockIo;
  let mockSocket;
  let mockTargetSocket;
  let emittedEvents;
  let targetEmittedEvents;

  beforeEach(() => {
    // Reset event tracking
    emittedEvents = [];
    targetEmittedEvents = [];

    // Mock target socket
    mockTargetSocket = {
      user: {
        _id: {
          toString: () => 'target-user-123'
        }
      },
      emit: jest.fn((event, data) => {
        targetEmittedEvents.push({ event, data });
      })
    };

    // Mock Socket.IO server
    mockIo = {
      sockets: {
        sockets: new Map([
          ['socket-1', mockTargetSocket]
        ])
      }
    };

    // Mock client socket
    mockSocket = {
      user: {
        _id: {
          toString: () => 'user-123'
        }
      },
      emit: jest.fn((event, data) => {
        emittedEvents.push({ event, data });
      }),
      to: jest.fn(() => ({
        emit: jest.fn((event, data) => {
          emittedEvents.push({ event, data, broadcast: true });
        })
      })),
      on: jest.fn()
    };

    // Register handlers
    registerWebRTCHandlers(mockIo, mockSocket);
  });

  describe('Handler Registration', () => {
    it('should register all WebRTC event handlers', () => {
      expect(mockSocket.on).toHaveBeenCalledWith('webrtc:signal', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('webrtc:connect', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('webrtc:disconnect', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('webrtc:mute-status', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('webrtc:speaking-status', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('webrtc:screen-share-start', expect.any(Function));
      expect(mockSocket.on).toHaveBeenCalledWith('webrtc:screen-share-stop', expect.any(Function));
    });
  });

  describe('webrtc:signal Handler', () => {
    let signalHandler;

    beforeEach(() => {
      // Get the signal handler
      const calls = mockSocket.on.mock.calls;
      const signalCall = calls.find(call => call[0] === 'webrtc:signal');
      signalHandler = signalCall[1];
    });

    it('should forward signal to target user', async () => {
      const signal = { type: 'offer', sdp: 'mock-sdp-data' };
      const channelId = 'channel-123';

      await signalHandler({
        targetUserId: 'target-user-123',
        signal,
        channelId
      });

      expect(mockTargetSocket.emit).toHaveBeenCalledWith('webrtc:signal', {
        userId: 'user-123',
        signal,
        channelId
      });
    });

    it('should emit error if target user not found', async () => {
      const signal = { type: 'offer', sdp: 'mock-sdp-data' };

      await signalHandler({
        targetUserId: 'non-existent-user',
        signal,
        channelId: 'channel-123'
      });

      expect(mockSocket.emit).toHaveBeenCalledWith('webrtc:error', {
        error: 'Target user not connected',
        targetUserId: 'non-existent-user'
      });
    });

    it('should emit error if required parameters missing', async () => {
      await signalHandler({
        targetUserId: 'target-user-123',
        // Missing signal and channelId
      });

      expect(mockSocket.emit).toHaveBeenCalledWith('webrtc:error', {
        error: 'Missing required parameters'
      });
    });

    it('should handle different signal types', async () => {
      const signalTypes = [
        { type: 'offer', sdp: 'offer-sdp' },
        { type: 'answer', sdp: 'answer-sdp' },
        { type: 'candidate', candidate: 'ice-candidate' }
      ];

      for (const signal of signalTypes) {
        await signalHandler({
          targetUserId: 'target-user-123',
          signal,
          channelId: 'channel-123'
        });

        expect(mockTargetSocket.emit).toHaveBeenCalledWith('webrtc:signal', {
          userId: 'user-123',
          signal,
          channelId: 'channel-123'
        });
      }
    });
  });

  describe('webrtc:connect Handler', () => {
    let connectHandler;

    beforeEach(() => {
      const calls = mockSocket.on.mock.calls;
      const connectCall = calls.find(call => call[0] === 'webrtc:connect');
      connectHandler = connectCall[1];
    });

    it('should send connection request to target user', async () => {
      await connectHandler({
        targetUserId: 'target-user-123',
        channelId: 'channel-123'
      });

      expect(mockTargetSocket.emit).toHaveBeenCalledWith('webrtc:connect-request', {
        userId: 'user-123',
        channelId: 'channel-123'
      });
    });

    it('should emit error if target user not found', async () => {
      await connectHandler({
        targetUserId: 'non-existent-user',
        channelId: 'channel-123'
      });

      expect(mockSocket.emit).toHaveBeenCalledWith('webrtc:error', {
        error: 'Target user not connected',
        targetUserId: 'non-existent-user'
      });
    });

    it('should emit error if parameters missing', async () => {
      await connectHandler({
        targetUserId: 'target-user-123'
        // Missing channelId
      });

      expect(mockSocket.emit).toHaveBeenCalledWith('webrtc:error', {
        error: 'Missing required parameters'
      });
    });
  });

  describe('webrtc:disconnect Handler', () => {
    let disconnectHandler;

    beforeEach(() => {
      const calls = mockSocket.on.mock.calls;
      const disconnectCall = calls.find(call => call[0] === 'webrtc:disconnect');
      disconnectHandler = disconnectCall[1];
    });

    it('should notify target user of disconnection', async () => {
      await disconnectHandler({
        targetUserId: 'target-user-123',
        channelId: 'channel-123'
      });

      expect(mockTargetSocket.emit).toHaveBeenCalledWith('webrtc:peer-disconnected', {
        userId: 'user-123',
        channelId: 'channel-123'
      });
    });

    it('should handle missing target user gracefully', async () => {
      await disconnectHandler({
        targetUserId: 'non-existent-user',
        channelId: 'channel-123'
      });

      // Should not throw error, just log warning
      expect(mockSocket.emit).not.toHaveBeenCalled();
    });
  });

  describe('webrtc:mute-status Handler', () => {
    let muteHandler;

    beforeEach(() => {
      const calls = mockSocket.on.mock.calls;
      const muteCall = calls.find(call => call[0] === 'webrtc:mute-status');
      muteHandler = muteCall[1];
    });

    it('should broadcast mute status to channel', async () => {
      await muteHandler({
        channelId: 'channel-123',
        isMuted: true
      });

      expect(mockSocket.to).toHaveBeenCalledWith('voice-channel-channel-123');
    });

    it('should broadcast unmute status', async () => {
      await muteHandler({
        channelId: 'channel-123',
        isMuted: false
      });

      expect(mockSocket.to).toHaveBeenCalledWith('voice-channel-channel-123');
    });

    it('should ignore invalid parameters', async () => {
      await muteHandler({
        channelId: 'channel-123',
        isMuted: 'invalid' // Should be boolean
      });

      expect(mockSocket.to).not.toHaveBeenCalled();
    });
  });

  describe('webrtc:speaking-status Handler', () => {
    let speakingHandler;

    beforeEach(() => {
      const calls = mockSocket.on.mock.calls;
      const speakingCall = calls.find(call => call[0] === 'webrtc:speaking-status');
      speakingHandler = speakingCall[1];
    });

    it('should broadcast speaking status to channel', async () => {
      await speakingHandler({
        channelId: 'channel-123',
        isSpeaking: true
      });

      expect(mockSocket.to).toHaveBeenCalledWith('voice-channel-channel-123');
    });

    it('should broadcast not speaking status', async () => {
      await speakingHandler({
        channelId: 'channel-123',
        isSpeaking: false
      });

      expect(mockSocket.to).toHaveBeenCalledWith('voice-channel-channel-123');
    });
  });

  describe('webrtc:screen-share-start Handler', () => {
    let screenShareStartHandler;

    beforeEach(() => {
      const calls = mockSocket.on.mock.calls;
      const screenShareCall = calls.find(call => call[0] === 'webrtc:screen-share-start');
      screenShareStartHandler = screenShareCall[1];
    });

    it('should broadcast screen share start to channel', async () => {
      await screenShareStartHandler({
        channelId: 'channel-123'
      });

      expect(mockSocket.to).toHaveBeenCalledWith('voice-channel-channel-123');
    });

    it('should ignore if channel ID missing', async () => {
      await screenShareStartHandler({});

      expect(mockSocket.to).not.toHaveBeenCalled();
    });
  });

  describe('webrtc:screen-share-stop Handler', () => {
    let screenShareStopHandler;

    beforeEach(() => {
      const calls = mockSocket.on.mock.calls;
      const screenShareCall = calls.find(call => call[0] === 'webrtc:screen-share-stop');
      screenShareStopHandler = screenShareCall[1];
    });

    it('should broadcast screen share stop to channel', async () => {
      await screenShareStopHandler({
        channelId: 'channel-123'
      });

      expect(mockSocket.to).toHaveBeenCalledWith('voice-channel-channel-123');
    });
  });

  describe('Error Handling', () => {
    it('should handle socket without user gracefully', () => {
      const socketWithoutUser = {
        user: null,
        emit: jest.fn(),
        to: jest.fn(),
        on: jest.fn()
      };

      // Should not throw error
      expect(() => {
        registerWebRTCHandlers(mockIo, socketWithoutUser);
      }).not.toThrow();
    });

    it('should handle errors in signal handler', async () => {
      const calls = mockSocket.on.mock.calls;
      const signalCall = calls.find(call => call[0] === 'webrtc:signal');
      const signalHandler = signalCall[1];

      // Simulate error by making emit throw
      mockTargetSocket.emit.mockImplementationOnce(() => {
        throw new Error('Emit failed');
      });

      await signalHandler({
        targetUserId: 'target-user-123',
        signal: { type: 'offer' },
        channelId: 'channel-123'
      });

      // Should emit error to sender
      expect(mockSocket.emit).toHaveBeenCalledWith('webrtc:error', {
        error: 'Failed to process signal'
      });
    });
  });

  describe('Multiple Peers', () => {
    let signalHandler;

    beforeEach(() => {
      const calls = mockSocket.on.mock.calls;
      const signalCall = calls.find(call => call[0] === 'webrtc:signal');
      signalHandler = signalCall[1];

      // Add more mock sockets
      const mockSocket2 = {
        user: {
          _id: {
            toString: () => 'user-456'
          }
        },
        emit: jest.fn()
      };

      const mockSocket3 = {
        user: {
          _id: {
            toString: () => 'user-789'
          }
        },
        emit: jest.fn()
      };

      mockIo.sockets.sockets.set('socket-2', mockSocket2);
      mockIo.sockets.sockets.set('socket-3', mockSocket3);
    });

    it('should route signals to correct peer', async () => {
      const signal = { type: 'offer', sdp: 'mock-sdp' };

      await signalHandler({
        targetUserId: 'user-456',
        signal,
        channelId: 'channel-123'
      });

      const targetSocket = Array.from(mockIo.sockets.sockets.values()).find(
        s => s.user._id.toString() === 'user-456'
      );

      expect(targetSocket.emit).toHaveBeenCalledWith('webrtc:signal', {
        userId: 'user-123',
        signal,
        channelId: 'channel-123'
      });
    });
  });
});
