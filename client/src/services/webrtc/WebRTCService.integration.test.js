/**
 * WebRTC Service Integration Tests
 * 
 * Integration tests for peer connection establishment
 * Tests the complete flow of creating and connecting peers
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { WebRTCService } from './WebRTCService';

describe('WebRTCService - Integration Tests', () => {
  let service1;
  let service2;
  let mockSocketService1;
  let mockSocketService2;

  beforeEach(() => {
    // Create two service instances to simulate peer-to-peer connection
    service1 = new WebRTCService();
    service2 = new WebRTCService();

    // Mock socket services
    mockSocketService1 = {
      emit: vi.fn(),
      on: vi.fn()
    };

    mockSocketService2 = {
      emit: vi.fn(),
      on: vi.fn()
    };

    service1.setSocketService(mockSocketService1);
    service2.setSocketService(mockSocketService2);
  });

  afterEach(() => {
    if (service1) service1.destroy();
    if (service2) service2.destroy();
  });

  describe('Peer Connection Creation', () => {
    it('should create peer with correct configuration', () => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      // Mock local stream
      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;

      // Create peer
      const peer = service1.createPeer(userId, true, channelId);

      expect(peer).toBeDefined();
      expect(service1.peers.has(userId)).toBe(true);
      expect(service1.peers.get(userId)).toBe(peer);
    });

    it('should replace existing peer when creating duplicate', () => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;

      // Create first peer
      const peer1 = service1.createPeer(userId, true, channelId);
      
      // Create second peer with same userId
      const peer2 = service1.createPeer(userId, true, channelId);

      expect(service1.peers.size).toBe(1);
      expect(peer1).not.toBe(peer2);
      expect(service1.peers.get(userId)).toBe(peer2);
    });

    it('should emit signal when peer generates offer', (done) => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;

      // Mock socket emit to capture signal
      mockSocketService1.emit = vi.fn((event, data) => {
        if (event === 'webrtc:signal') {
          expect(data.targetUserId).toBe(userId);
          expect(data.channelId).toBe(channelId);
          expect(data.signal).toBeDefined();
          done();
        }
      });

      // Create initiator peer (will generate offer)
      service1.createPeer(userId, true, channelId);
    });
  });

  describe('Signal Handling', () => {
    it('should handle incoming signal for existing peer', () => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;

      // Create peer
      const peer = service1.createPeer(userId, false, channelId);
      const signalSpy = vi.spyOn(peer, 'signal');

      // Handle signal
      const signal = { type: 'offer', sdp: 'test-sdp' };
      service1.handleSignal(userId, signal);

      expect(signalSpy).toHaveBeenCalledWith(signal);
    });

    it('should create peer when receiving signal from unknown user', () => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;
      service1.setChannelId(channelId);

      // Handle signal from unknown peer
      const signal = { type: 'offer', sdp: 'test-sdp' };
      service1.handleSignal(userId, signal);

      // Should create peer automatically
      expect(service1.peers.has(userId)).toBe(true);
    });
  });

  describe('Remote Stream Handling', () => {
    it('should call registered callback when receiving remote stream', () => {
      const userId = 'user-123';
      const mockStream = { id: 'stream-123' };
      const callback = vi.fn();

      service1.onStream(userId, callback);
      service1.handleRemoteStream(userId, mockStream);

      expect(callback).toHaveBeenCalledWith(mockStream);
    });

    it('should call global callback when receiving remote stream', () => {
      const userId = 'user-123';
      const mockStream = { id: 'stream-123' };
      const callback = vi.fn();

      service1.setRemoteStreamCallback(callback);
      service1.handleRemoteStream(userId, mockStream);

      expect(callback).toHaveBeenCalledWith(userId, mockStream);
    });
  });

  describe('Peer Cleanup', () => {
    it('should remove peer and clean up resources', () => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;

      // Create peer and register callback
      service1.createPeer(userId, true, channelId);
      service1.onStream(userId, vi.fn());

      expect(service1.peers.has(userId)).toBe(true);
      expect(service1.streamCallbacks.has(userId)).toBe(true);

      // Remove peer
      service1.removePeer(userId);

      expect(service1.peers.has(userId)).toBe(false);
      expect(service1.streamCallbacks.has(userId)).toBe(false);
    });
  });

  describe('Multiple Peers', () => {
    it('should manage multiple peer connections', () => {
      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;

      const channelId = 'channel-456';
      const userIds = ['user-1', 'user-2', 'user-3'];

      // Create multiple peers
      userIds.forEach(userId => {
        service1.createPeer(userId, true, channelId);
      });

      expect(service1.peers.size).toBe(3);
      expect(service1.getConnectedPeers()).toEqual(userIds);
    });

    it('should remove specific peer without affecting others', () => {
      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;

      const channelId = 'channel-456';
      const userIds = ['user-1', 'user-2', 'user-3'];

      // Create multiple peers
      userIds.forEach(userId => {
        service1.createPeer(userId, true, channelId);
      });

      // Remove one peer
      service1.removePeer('user-2');

      expect(service1.peers.size).toBe(2);
      expect(service1.peers.has('user-1')).toBe(true);
      expect(service1.peers.has('user-2')).toBe(false);
      expect(service1.peers.has('user-3')).toBe(true);
    });
  });

  describe('Error Scenarios', () => {
    it('should handle peer creation error gracefully', () => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      // Don't set local stream - should cause error
      service1.localStream = null;

      expect(() => {
        service1.createPeer(userId, true, channelId);
      }).toThrow();
    });

    it('should call error callback when peer errors', (done) => {
      const userId = 'user-123';
      const channelId = 'channel-456';

      const mockStream = {
        getAudioTracks: () => [{ enabled: true }],
        getTracks: () => [{ stop: vi.fn() }]
      };
      service1.localStream = mockStream;

      // Set error callback
      service1.setErrorCallback((errorUserId, error) => {
        expect(errorUserId).toBe(userId);
        expect(error).toBeDefined();
        done();
      });

      // Create peer
      const peer = service1.createPeer(userId, true, channelId);

      // Simulate peer error
      peer.emit('error', new Error('Test error'));
    });
  });

  describe('ICE Server Configuration', () => {
    it('should support custom STUN server from environment', () => {
      // This test verifies the getIceServers method works
      const iceServers = service1.config.iceServers;
      
      expect(iceServers).toBeDefined();
      expect(Array.isArray(iceServers)).toBe(true);
      expect(iceServers.length).toBeGreaterThan(0);
      
      // Should have at least one STUN server
      const hasStunServer = iceServers.some(server => 
        server.urls && server.urls.includes('stun:')
      );
      expect(hasStunServer).toBe(true);
    });
  });
});

