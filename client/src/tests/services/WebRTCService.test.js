/**
 * Unit Tests for WebRTC Service
 * 
 * Tests WebRTC peer connection and media handling
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import WebRTCService from '../../services/webrtc/WebRTCService';

// Mock SimplePeer
vi.mock('simple-peer', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      on: vi.fn(),
      signal: vi.fn(),
      destroy: vi.fn(),
      addTrack: vi.fn(),
      removeTrack: vi.fn(),
      _pc: {
        getSenders: vi.fn().mockReturnValue([]),
        getStats: vi.fn().mockResolvedValue(new Map())
      }
    }))
  };
});

// Mock navigator.mediaDevices
global.navigator = {
  mediaDevices: {
    getUserMedia: vi.fn(),
    getDisplayMedia: vi.fn(),
    enumerateDevices: vi.fn(),
    addEventListener: vi.fn()
  }
};

// Mock AudioContext
global.AudioContext = vi.fn().mockImplementation(() => ({
  createAnalyser: vi.fn().mockReturnValue({
    fftSize: 512,
    smoothingTimeConstant: 0.8,
    frequencyBinCount: 256,
    getByteFrequencyData: vi.fn()
  }),
  createMediaStreamSource: vi.fn().mockReturnValue({
    connect: vi.fn()
  }),
  close: vi.fn()
}));

describe('WebRTCService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    WebRTCService.peers.clear();
    WebRTCService.localStream = null;
    WebRTCService.screenStream = null;
    WebRTCService.isMuted = false;
    WebRTCService.isSpeaking = false;
  });

  afterEach(() => {
    if (WebRTCService.audioLevelInterval) {
      clearInterval(WebRTCService.audioLevelInterval);
    }
  });

  describe('initialize', () => {
    it('should initialize with socket service', () => {
      const mockSocketService = { emit: vi.fn() };
      WebRTCService.initialize(mockSocketService);

      expect(WebRTCService.socketService).toBe(mockSocketService);
    });
  });

  describe('setEventHandlers', () => {
    it('should set event handlers', () => {
      const handlers = {
        onRemoteStream: vi.fn(),
        onPeerConnected: vi.fn(),
        onPeerDisconnected: vi.fn(),
        onError: vi.fn(),
        onSpeakingChange: vi.fn()
      };

      WebRTCService.setEventHandlers(handlers);

      expect(WebRTCService.eventHandlers.onRemoteStream).toBe(handlers.onRemoteStream);
      expect(WebRTCService.eventHandlers.onPeerConnected).toBe(handlers.onPeerConnected);
    });

    it('should use default handlers if not provided', () => {
      WebRTCService.setEventHandlers({});

      expect(typeof WebRTCService.eventHandlers.onRemoteStream).toBe('function');
      expect(typeof WebRTCService.eventHandlers.onError).toBe('function');
    });
  });

  describe('initializeMedia', () => {
    it('should initialize local media stream', async () => {
      const mockStream = {
        getAudioTracks: vi.fn().mockReturnValue([{ enabled: true }])
      };

      navigator.mediaDevices.getUserMedia.mockResolvedValue(mockStream);

      const result = await WebRTCService.initializeMedia();

      expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
        audio: expect.objectContaining({
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }),
        video: false
      });
      expect(result).toBe(mockStream);
      expect(WebRTCService.localStream).toBe(mockStream);
    });

    it('should throw error if getUserMedia not supported', async () => {
      const originalGetUserMedia = navigator.mediaDevices.getUserMedia;
      navigator.mediaDevices.getUserMedia = undefined;

      await expect(WebRTCService.initializeMedia())
        .rejects.toThrow('Your browser does not support audio capture');

      navigator.mediaDevices.getUserMedia = originalGetUserMedia;
    });

    it('should handle permission denied error', async () => {
      const error = new Error('Permission denied');
      error.name = 'NotAllowedError';
      navigator.mediaDevices.getUserMedia.mockRejectedValue(error);

      const onError = vi.fn();
      WebRTCService.setEventHandlers({ onError });

      await expect(WebRTCService.initializeMedia()).rejects.toThrow();
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({
        type: 'MEDIA_ERROR',
        message: expect.stringContaining('permission denied')
      }));
    });

    it('should handle no microphone found error', async () => {
      const error = new Error('No device');
      error.name = 'NotFoundError';
      navigator.mediaDevices.getUserMedia.mockRejectedValue(error);

      const onError = vi.fn();
      WebRTCService.setEventHandlers({ onError });

      await expect(WebRTCService.initializeMedia()).rejects.toThrow();
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({
        type: 'MEDIA_ERROR',
        message: expect.stringContaining('No microphone found')
      }));
    });
  });

  describe('createPeer', () => {
    it('should create a new peer connection', () => {
      const mockStream = { id: 'stream123' };
      const mockSocketService = { emit: vi.fn() };
      WebRTCService.initialize(mockSocketService);

      const peer = WebRTCService.createPeer('user123', true, mockStream);

      expect(peer).toBeDefined();
      expect(WebRTCService.peers.has('user123')).toBe(true);
    });

    it('should not create duplicate peer', () => {
      const mockStream = { id: 'stream123' };
      const peer1 = WebRTCService.createPeer('user123', true, mockStream);
      const peer2 = WebRTCService.createPeer('user123', true, mockStream);

      expect(peer1).toBe(peer2);
      expect(WebRTCService.peers.size).toBe(1);
    });
  });

  describe('removePeer', () => {
    it('should remove and destroy peer', () => {
      const mockStream = { id: 'stream123' };
      const peer = WebRTCService.createPeer('user123', true, mockStream);
      const destroySpy = vi.spyOn(peer, 'destroy');

      WebRTCService.removePeer('user123');

      expect(destroySpy).toHaveBeenCalled();
      expect(WebRTCService.peers.has('user123')).toBe(false);
    });

    it('should handle removing non-existent peer', () => {
      expect(() => WebRTCService.removePeer('nonexistent')).not.toThrow();
    });
  });

  describe('toggleMute', () => {
    it('should toggle mute status', () => {
      const mockTrack = { enabled: true };
      const mockStream = {
        getAudioTracks: vi.fn().mockReturnValue([mockTrack])
      };
      WebRTCService.localStream = mockStream;

      const result = WebRTCService.toggleMute();

      expect(mockTrack.enabled).toBe(false);
      expect(result).toBe(true);
      expect(WebRTCService.isMuted).toBe(true);
    });

    it('should reset speaking status when muted', () => {
      const mockTrack = { enabled: true };
      const mockStream = {
        getAudioTracks: vi.fn().mockReturnValue([mockTrack])
      };
      WebRTCService.localStream = mockStream;
      WebRTCService.isSpeaking = true;

      const onSpeakingChange = vi.fn();
      WebRTCService.setEventHandlers({ onSpeakingChange });

      WebRTCService.toggleMute();

      expect(WebRTCService.isSpeaking).toBe(false);
      expect(onSpeakingChange).toHaveBeenCalledWith(false);
    });
  });

  describe('setMuted', () => {
    it('should set mute status to true', () => {
      const mockTrack = { enabled: true };
      const mockStream = {
        getAudioTracks: vi.fn().mockReturnValue([mockTrack])
      };
      WebRTCService.localStream = mockStream;

      WebRTCService.setMuted(true);

      expect(mockTrack.enabled).toBe(false);
      expect(WebRTCService.isMuted).toBe(true);
    });

    it('should set mute status to false', () => {
      const mockTrack = { enabled: false };
      const mockStream = {
        getAudioTracks: vi.fn().mockReturnValue([mockTrack])
      };
      WebRTCService.localStream = mockStream;
      WebRTCService.isMuted = true;

      WebRTCService.setMuted(false);

      expect(mockTrack.enabled).toBe(true);
      expect(WebRTCService.isMuted).toBe(false);
    });
  });

  describe('getMuteStatus', () => {
    it('should return current mute status', () => {
      WebRTCService.isMuted = true;
      expect(WebRTCService.getMuteStatus()).toBe(true);

      WebRTCService.isMuted = false;
      expect(WebRTCService.getMuteStatus()).toBe(false);
    });
  });

  describe('getSpeakingStatus', () => {
    it('should return current speaking status', () => {
      WebRTCService.isSpeaking = true;
      expect(WebRTCService.getSpeakingStatus()).toBe(true);

      WebRTCService.isSpeaking = false;
      expect(WebRTCService.getSpeakingStatus()).toBe(false);
    });
  });

  describe('startScreenShare', () => {
    it('should start screen sharing', async () => {
      const mockVideoTrack = {
        onended: null
      };
      const mockScreenStream = {
        getVideoTracks: vi.fn().mockReturnValue([mockVideoTrack]),
        getTracks: vi.fn().mockReturnValue([mockVideoTrack])
      };

      navigator.mediaDevices.getDisplayMedia.mockResolvedValue(mockScreenStream);

      const result = await WebRTCService.startScreenShare();

      expect(navigator.mediaDevices.getDisplayMedia).toHaveBeenCalled();
      expect(result).toBe(mockScreenStream);
      expect(WebRTCService.screenStream).toBe(mockScreenStream);
    });

    it('should throw error if screen sharing not supported', async () => {
      const originalGetDisplayMedia = navigator.mediaDevices.getDisplayMedia;
      navigator.mediaDevices.getDisplayMedia = undefined;

      await expect(WebRTCService.startScreenShare())
        .rejects.toThrow('Screen sharing is not supported');

      navigator.mediaDevices.getDisplayMedia = originalGetDisplayMedia;
    });

    it('should handle permission denied', async () => {
      const error = new Error('Permission denied');
      error.name = 'NotAllowedError';
      navigator.mediaDevices.getDisplayMedia.mockRejectedValue(error);

      const onError = vi.fn();
      WebRTCService.setEventHandlers({ onError });

      await expect(WebRTCService.startScreenShare()).rejects.toThrow();
      expect(onError).toHaveBeenCalledWith(expect.objectContaining({
        type: 'SCREEN_SHARE_ERROR',
        message: expect.stringContaining('permission denied')
      }));
    });
  });

  describe('stopScreenShare', () => {
    it('should stop screen sharing', () => {
      const mockTrack = { stop: vi.fn() };
      const mockScreenStream = {
        getTracks: vi.fn().mockReturnValue([mockTrack])
      };
      WebRTCService.screenStream = mockScreenStream;

      WebRTCService.stopScreenShare();

      expect(mockTrack.stop).toHaveBeenCalled();
      expect(WebRTCService.screenStream).toBeNull();
    });

    it('should handle no screen stream', () => {
      WebRTCService.screenStream = null;
      expect(() => WebRTCService.stopScreenShare()).not.toThrow();
    });
  });

  describe('getAudioLevel', () => {
    it('should return 0 if muted', () => {
      WebRTCService.isMuted = true;
      WebRTCService.analyser = {};

      const level = WebRTCService.getAudioLevel();

      expect(level).toBe(0);
    });

    it('should return 0 if no analyser', () => {
      WebRTCService.isMuted = false;
      WebRTCService.analyser = null;

      const level = WebRTCService.getAudioLevel();

      expect(level).toBe(0);
    });

    it('should calculate audio level', () => {
      WebRTCService.isMuted = false;
      WebRTCService.analyser = {
        frequencyBinCount: 256,
        getByteFrequencyData: vi.fn((dataArray) => {
          for (let i = 0; i < dataArray.length; i++) {
            dataArray[i] = 128; // Mid-level audio
          }
        })
      };

      const level = WebRTCService.getAudioLevel();

      expect(level).toBeGreaterThan(0);
      expect(level).toBeLessThanOrEqual(100);
    });
  });

  describe('getAudioDevices', () => {
    it('should return list of audio input devices', async () => {
      const mockDevices = [
        { kind: 'audioinput', deviceId: 'device1', label: 'Microphone 1' },
        { kind: 'videoinput', deviceId: 'device2', label: 'Camera 1' },
        { kind: 'audioinput', deviceId: 'device3', label: 'Microphone 2' }
      ];

      navigator.mediaDevices.enumerateDevices.mockResolvedValue(mockDevices);

      const result = await WebRTCService.getAudioDevices();

      expect(result).toHaveLength(2);
      expect(result.every(d => d.kind === 'audioinput')).toBe(true);
    });

    it('should handle enumeration error', async () => {
      navigator.mediaDevices.enumerateDevices.mockRejectedValue(new Error('Failed'));

      const result = await WebRTCService.getAudioDevices();

      expect(result).toEqual([]);
    });
  });

  describe('destroy', () => {
    it('should clean up all resources', () => {
      const mockTrack = { stop: vi.fn() };
      const mockStream = {
        getTracks: vi.fn().mockReturnValue([mockTrack])
      };
      const mockPeer = { destroy: vi.fn() };

      WebRTCService.localStream = mockStream;
      WebRTCService.screenStream = mockStream;
      WebRTCService.peers.set('user123', mockPeer);
      WebRTCService.audioContext = { close: vi.fn() };

      WebRTCService.destroy();

      expect(mockTrack.stop).toHaveBeenCalled();
      expect(mockPeer.destroy).toHaveBeenCalled();
      expect(WebRTCService.audioContext.close).toHaveBeenCalled();
      expect(WebRTCService.peers.size).toBe(0);
      expect(WebRTCService.localStream).toBeNull();
      expect(WebRTCService.screenStream).toBeNull();
    });
  });

  describe('checkSupport', () => {
    it('should check WebRTC support', () => {
      const support = WebRTCService.constructor.checkSupport();

      expect(support).toHaveProperty('webrtc');
      expect(support).toHaveProperty('getUserMedia');
      expect(support).toHaveProperty('getDisplayMedia');
      expect(support).toHaveProperty('audioContext');
    });
  });
});
