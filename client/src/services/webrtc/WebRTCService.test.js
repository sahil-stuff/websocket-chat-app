/**
 * WebRTC Service Unit Tests
 * 
 * Tests for WebRTC peer connection management
 * 
 * @module services/webrtc/WebRTCService.test
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import WebRTCService from './WebRTCService.js';

// Mock SimplePeer
vi.mock('simple-peer', () => {
  return {
    default: class MockSimplePeer {
      constructor(config) {
        this.config = config;
        this.connected = false;
        this._pc = {
          getStats: vi.fn().mockResolvedValue(new Map())
        };
        this.eventHandlers = {};
      }

      on(event, handler) {
        this.eventHandlers[event] = handler;
      }

      signal(data) {
        // Simulate signal processing
        if (this.eventHandlers.connect) {
          setTimeout(() => this.eventHandlers.connect(), 10);
        }
      }

      addTrack(track, stream) {
        // Mock add track
      }

      destroy() {
        this.connected = false;
      }
    }
  };
});

// Mock navigator.mediaDevices
global.navigator = {
  mediaDevices: {
    getUserMedia: vi.fn().mockResolvedValue({
      getAudioTracks: () => [{
        enabled: true,
        stop: vi.fn()
      }],
      getTracks: () => [{
        stop: vi.fn()
      }]
    }),
    getDisplayMedia: vi.fn().mockResolvedValue({
      getVideoTracks: () => [{
        enabled: true,
        stop: vi.fn(),
        onended: null
      }],
      getTracks: () => [{
        stop: vi.fn()
      }]
    })
  }
};

describe('WebRTCService', () => {
  let service;
  let mockSocketService;

  beforeEach(() => {
    // Create fresh service instance
    service = new WebRTCService();
    
    // Mock socket service
    mockSocketService = {
      emit: vi.fn()
    };
    service.setSocketService(mockSocketService);
  });

  afterEach(() => {
    service.destroy();
  });

  describe('Initialization', () => {
    it('should initialize with default configuration', () => {
      expect(service.peers).toBeInstanceOf(Map);
      expect(service.peers.size).toBe(0);
      expect(service.localStream).toBeNull();
      expect(service.screenStream).toBeNull();
      expect(service.config.iceServers).toBeDefined();
      expect(service.config.iceServers.length).toBeGreaterThan(0);
    });

    it('should have STUN servers configured', () => {
      const stunServers = service.config.iceServers.filter(
        server => server.urls.includes('stun:')
      );
      expect(stunServers.length).toBeGreaterThan(0);
    });
  });

  describe('Media Initialization', () => {
    it('should initialize local media stream', async () => {
      const stream = await service.initializeMedia();
      
      expect(stream).toBeDefined();
      expect(service.localStream).toBe(stream);
      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
        audio: expect.objectContaining({
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }),
        video: false
      });
    });

    it('should throw error if microphone access denied', async () => {
      navigator.mediaDevices.getUserMedia.mockRejectedValueOnce(
        Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })
      );

      await expect(service.initializeMedia()).rejects.toThrow(
        'Microphone access denied'
      );
    });

    it('should throw error if no microphone found', async () => {
      navigator.mediaDevices.getUserMedia.mockRejectedValueOnce(
        Object.assign(new Error('No device'), { name: 'NotFoundError' })
      );

      await expect(service.initializeMedia()).rejects.toThrow(
        'No microphone found'
      );
    });
  });

  describe('Peer Connection Management', () => {
    beforeEach(async () => {
      await service.initializeMedia();
      service.setChannelId('test-channel-123');
    });

    it('should create peer connection as initiator', () => {
      const peer = service.createPeer('user-123', true, 'test-channel-123');
      
      expect(peer).toBeDefined();
      expect(service.peers.has('user-123')).toBe(true);
      expect(service.peers.get('user-123')).toBe(peer);
    });

    it('should create peer connection as non-initiator', () => {
      const peer = service.createPeer('user-456', false, 'test-channel-123');
      
      expect(peer).toBeDefined();
      expect(service.peers.has('user-456')).toBe(true);
    });

    it('should throw error if local stream not initialized', () => {
      service.localStream = null;
      
      expect(() => {
        service.createPeer('user-789', true, 'test-channel-123');
      }).toThrow('Local stream not initialized');
    });

    it('should remove existing peer before creating new one', () => {
      const peer1 = service.createPeer('user-123', true, 'test-channel-123');
      const peer2 = service.createPeer('user-123', true, 'test-channel-123');
      
      expect(service.peers.size).toBe(1);
      expect(service.peers.get('user-123')).toBe(peer2);
    });

    it('should remove peer connection', () => {
      service.createPeer('user-123', true, 'test-channel-123');
      expect(service.peers.has('user-123')).toBe(true);
      
      service.removePeer('user-123');
      expect(service.peers.has('user-123')).toBe(false);
    });

    it('should get connected peers', () => {
      service.createPeer('user-1', true, 'test-channel-123');
      service.createPeer('user-2', true, 'test-channel-123');
      service.createPeer('user-3', true, 'test-channel-123');
      
      const connectedPeers = service.getConnectedPeers();
      expect(connectedPeers).toHaveLength(3);
      expect(connectedPeers).toContain('user-1');
      expect(connectedPeers).toContain('user-2');
      expect(connectedPeers).toContain('user-3');
    });
  });

  describe('Signal Handling', () => {
    beforeEach(async () => {
      await service.initializeMedia();
      service.setChannelId('test-channel-123');
    });

    it('should handle incoming signal for existing peer', () => {
      const peer = service.createPeer('user-123', true, 'test-channel-123');
      const signalSpy = vi.spyOn(peer, 'signal');
      
      const signal = { type: 'offer', sdp: 'mock-sdp' };
      service.handleSignal('user-123', signal);
      
      expect(signalSpy).toHaveBeenCalledWith(signal);
    });

    it('should create peer if signal received from unknown peer', () => {
      const signal = { type: 'offer', sdp: 'mock-sdp' };
      service.handleSignal('user-456', signal);
      
      expect(service.peers.has('user-456')).toBe(true);
    });

    it('should ignore invalid signals', () => {
      service.handleSignal('user-123', null);
      service.handleSignal('user-123', undefined);
      service.handleSignal('user-123', 'invalid');
      
      expect(service.peers.has('user-123')).toBe(false);
    });
  });

  describe('Audio Control', () => {
    beforeEach(async () => {
      await service.initializeMedia();
    });

    it('should toggle mute status', () => {
      expect(service.isMuted).toBe(false);
      
      const muted = service.toggleMute();
      expect(muted).toBe(true);
      expect(service.isMuted).toBe(true);
      
      const unmuted = service.toggleMute();
      expect(unmuted).toBe(false);
      expect(service.isMuted).toBe(false);
    });

    it('should mute audio', () => {
      service.mute();
      expect(service.isMuted).toBe(true);
      expect(service.localStream.getAudioTracks()[0].enabled).toBe(false);
    });

    it('should unmute audio', () => {
      service.mute();
      expect(service.isMuted).toBe(true);
      
      service.unmute();
      expect(service.isMuted).toBe(false);
      expect(service.localStream.getAudioTracks()[0].enabled).toBe(true);
    });

    it('should get mute status', () => {
      expect(service.getMuteStatus()).toBe(false);
      
      service.mute();
      expect(service.getMuteStatus()).toBe(true);
    });
  });

  describe('Screen Sharing', () => {
    beforeEach(async () => {
      await service.initializeMedia();
      service.setChannelId('test-channel-123');
    });

    it('should start screen sharing', async () => {
      const stream = await service.startScreenShare();
      
      expect(stream).toBeDefined();
      expect(service.screenStream).toBe(stream);
      expect(navigator.mediaDevices.getDisplayMedia).toHaveBeenCalled();
    });

    it('should stop screen sharing', async () => {
      await service.startScreenShare();
      expect(service.screenStream).not.toBeNull();
      
      service.stopScreenShare();
      expect(service.screenStream).toBeNull();
    });

    it('should handle screen share permission denied', async () => {
      navigator.mediaDevices.getDisplayMedia.mockRejectedValueOnce(
        Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })
      );

      await expect(service.startScreenShare()).rejects.toThrow(
        'Screen sharing permission denied'
      );
    });
  });

  describe('Connection State', () => {
    beforeEach(async () => {
      await service.initializeMedia();
      service.setChannelId('test-channel-123');
    });

    it('should track connection state', () => {
      service.createPeer('user-123', true, 'test-channel-123');
      
      const state = service.getConnectionState('user-123');
      expect(state).toBe('connecting');
    });

    it('should notify connection state changes', () => {
      const callback = vi.fn();
      service.setConnectionStateCallback(callback);
      
      service.createPeer('user-123', true, 'test-channel-123');
      
      expect(callback).toHaveBeenCalledWith('user-123', 'connecting');
    });

    it('should return null for unknown peer state', () => {
      const state = service.getConnectionState('unknown-user');
      expect(state).toBeNull();
    });
  });

  describe('Callbacks', () => {
    beforeEach(async () => {
      await service.initializeMedia();
    });

    it('should register remote stream callback', () => {
      const callback = vi.fn();
      service.setRemoteStreamCallback(callback);
      
      expect(service.onRemoteStream).toBe(callback);
    });

    it('should register error callback', () => {
      const callback = vi.fn();
      service.setErrorCallback(callback);
      
      expect(service.errorCallback).toBe(callback);
    });

    it('should register per-user stream callback', () => {
      const callback = vi.fn();
      service.onStream('user-123', callback);
      
      expect(service.streamCallbacks.has('user-123')).toBe(true);
      expect(service.streamCallbacks.get('user-123')).toBe(callback);
    });
  });

  describe('Cleanup', () => {
    beforeEach(async () => {
      await service.initializeMedia();
      service.setChannelId('test-channel-123');
    });

    it('should destroy all resources', () => {
      service.createPeer('user-1', true, 'test-channel-123');
      service.createPeer('user-2', true, 'test-channel-123');
      
      service.destroy();
      
      expect(service.peers.size).toBe(0);
      expect(service.localStream).toBeNull();
      expect(service.screenStream).toBeNull();
      expect(service.currentChannelId).toBeNull();
      expect(service.isMuted).toBe(false);
    });

    it('should stop all media tracks on destroy', async () => {
      const stream = await service.initializeMedia();
      const stopSpy = vi.spyOn(stream.getTracks()[0], 'stop');
      
      service.destroy();
      
      expect(stopSpy).toHaveBeenCalled();
    });
  });

  describe('Socket Integration', () => {
    beforeEach(async () => {
      await service.initializeMedia();
      service.setChannelId('test-channel-123');
    });

    it('should emit signal via socket service', () => {
      const peer = service.createPeer('user-123', true, 'test-channel-123');
      
      // Trigger signal event
      if (peer.eventHandlers.signal) {
        peer.eventHandlers.signal({ type: 'offer', sdp: 'mock-sdp' });
      }
      
      expect(mockSocketService.emit).toHaveBeenCalledWith(
        'webrtc:signal',
        expect.objectContaining({
          targetUserId: 'user-123',
          signal: expect.any(Object),
          channelId: 'test-channel-123'
        })
      );
    });

    it('should throw error if socket service not set', async () => {
      service.socketService = null;
      
      expect(() => {
        service.createPeer('user-123', true, 'test-channel-123');
      }).toThrow('Socket service not initialized');
    });
  });

  describe('Error Handling', () => {
    beforeEach(async () => {
      await service.initializeMedia();
      service.setChannelId('test-channel-123');
    });

    it('should handle peer errors with retry', () => {
      const errorCallback = vi.fn();
      service.setErrorCallback(errorCallback);
      
      const peer = service.createPeer('user-123', true, 'test-channel-123');
      
      // Simulate peer error
      if (peer.eventHandlers.error) {
        peer.eventHandlers.error(new Error('Connection failed'));
      }
      
      expect(service.retryAttempts.get('user-123')).toBe(1);
    });

    it('should stop retrying after max attempts', () => {
      const errorCallback = vi.fn();
      service.setErrorCallback(errorCallback);
      
      const peer = service.createPeer('user-123', true, 'test-channel-123');
      
      // Simulate multiple errors
      for (let i = 0; i < service.maxRetries + 1; i++) {
        if (peer.eventHandlers.error) {
          peer.eventHandlers.error(new Error('Connection failed'));
        }
      }
      
      expect(errorCallback).toHaveBeenCalled();
    });
  });
});
