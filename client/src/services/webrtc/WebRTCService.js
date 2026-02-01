/**
 * WebRTC Service
 * 
 * Handles peer-to-peer audio connections for voice channels
 * Uses simple-peer library for WebRTC abstraction
 * 
 * @module services/webrtc/WebRTCService
 */

import SimplePeer from 'simple-peer';

class WebRTCService {
  constructor() {
    this.peers = new Map(); // userId -> Peer instance
    this.localStream = null;
    this.screenStream = null;
    this.isMuted = false;
    this.isSpeaking = false;
    this.audioContext = null;
    this.analyser = null;
    this.audioLevelInterval = null;
    this.eventHandlers = {};
    this.socketService = null;
    
    // STUN servers for NAT traversal
    this.config = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
      ]
    };

    // Audio quality settings
    this.audioConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      sampleRate: 48000,
      channelCount: 1
    };

    // Voice activity detection settings
    this.vadSettings = {
      threshold: 30, // Audio level threshold (0-100)
      smoothing: 0.8, // Smoothing factor for audio level
      interval: 100 // Check interval in ms
    };
  }

  /**
   * Initialize WebRTC service with socket connection
   * @param {Object} socketService - Socket service instance
   */
  initialize(socketService) {
    this.socketService = socketService;
    console.log('[WebRTC] Service initialized');
  }

  /**
   * Set event handlers for WebRTC events
   * @param {Object} handlers - Event handler callbacks
   */
  setEventHandlers(handlers) {
    this.eventHandlers = {
      onRemoteStream: handlers.onRemoteStream || (() => {}),
      onPeerConnected: handlers.onPeerConnected || (() => {}),
      onPeerDisconnected: handlers.onPeerDisconnected || (() => {}),
      onError: handlers.onError || (() => {}),
      onSpeakingChange: handlers.onSpeakingChange || (() => {})
    };
  }

  /**
   * Initialize local media stream (microphone)
   * @returns {Promise<MediaStream>}
   */
  async initializeMedia() {
    try {
      // Check if browser supports getUserMedia
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Your browser does not support audio capture');
      }

      // Request microphone permission
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: this.audioConstraints,
        video: false
      });
      
      console.log('[WebRTC] Local media initialized');

      // Initialize voice activity detection
      this.initializeVoiceActivityDetection();

      // Handle device changes
      this.setupDeviceChangeHandlers();

      return this.localStream;
    } catch (error) {
      console.error('[WebRTC] Failed to get media:', error);
      
      // Provide user-friendly error messages
      let errorMessage = 'Failed to access microphone';
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage = 'Microphone permission denied. Please allow microphone access.';
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage = 'No microphone found. Please connect a microphone.';
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        errorMessage = 'Microphone is already in use by another application.';
      }

      this.eventHandlers.onError?.({
        type: 'MEDIA_ERROR',
        message: errorMessage,
        originalError: error
      });

      throw new Error(errorMessage);
    }
  }

  /**
   * Initialize voice activity detection using Web Audio API
   */
  initializeVoiceActivityDetection() {
    try {
      // Create audio context
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      // Create analyser node
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 512;
      this.analyser.smoothingTimeConstant = this.vadSettings.smoothing;

      // Connect local stream to analyser
      const source = this.audioContext.createMediaStreamSource(this.localStream);
      source.connect(this.analyser);

      // Start monitoring audio levels
      this.startVoiceActivityDetection();

      console.log('[WebRTC] Voice activity detection initialized');
    } catch (error) {
      console.error('[WebRTC] Failed to initialize VAD:', error);
    }
  }

  /**
   * Start voice activity detection monitoring
   */
  startVoiceActivityDetection() {
    if (this.audioLevelInterval) {
      clearInterval(this.audioLevelInterval);
    }

    this.audioLevelInterval = setInterval(() => {
      const audioLevel = this.getAudioLevel();
      const wasSpeaking = this.isSpeaking;
      this.isSpeaking = !this.isMuted && audioLevel > this.vadSettings.threshold;

      // Notify if speaking status changed
      if (wasSpeaking !== this.isSpeaking) {
        this.eventHandlers.onSpeakingChange?.(this.isSpeaking);
      }
    }, this.vadSettings.interval);
  }

  /**
   * Stop voice activity detection monitoring
   */
  stopVoiceActivityDetection() {
    if (this.audioLevelInterval) {
      clearInterval(this.audioLevelInterval);
      this.audioLevelInterval = null;
    }
  }

  /**
   * Setup handlers for audio device changes
   */
  setupDeviceChangeHandlers() {
    if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
      navigator.mediaDevices.addEventListener('devicechange', async () => {
        console.log('[WebRTC] Audio devices changed');
        
        try {
          // Check if current device is still available
          const devices = await navigator.mediaDevices.enumerateDevices();
          const audioInputs = devices.filter(d => d.kind === 'audioinput');
          
          if (audioInputs.length === 0) {
            this.eventHandlers.onError?.({
              type: 'DEVICE_ERROR',
              message: 'No microphone detected'
            });
          }
        } catch (error) {
          console.error('[WebRTC] Error checking devices:', error);
        }
      });
    }
  }

  /**
   * Create peer connection
   * @param {string} userId - Remote user ID
   * @param {boolean} initiator - Whether this peer initiates the connection
   * @param {MediaStream} stream - Local media stream
   * @returns {SimplePeer}
   */
  createPeer(userId, initiator, stream) {
    try {
      // Don't create duplicate peers
      if (this.peers.has(userId)) {
        console.log(`[WebRTC] Peer already exists for user ${userId}`);
        return this.peers.get(userId);
      }

      const peer = new SimplePeer({
        initiator,
        stream,
        config: this.config,
        trickle: true,
        reconnectTimer: 3000,
        iceTransportPolicy: 'all'
      });

      // Handle signaling data
      peer.on('signal', (signal) => {
        console.log(`[WebRTC] Signal for user ${userId}:`, signal.type);
        
        // Send signal via WebSocket
        if (this.socketService) {
          this.socketService.emit('webrtc:signal', {
            targetUserId: userId,
            signal
          });
        }
      });

      // Handle incoming stream
      peer.on('stream', (remoteStream) => {
        console.log(`[WebRTC] Received stream from user ${userId}`);
        this.eventHandlers.onRemoteStream?.(userId, remoteStream);
      });

      // Handle connection events
      peer.on('connect', () => {
        console.log(`[WebRTC] Connected to user ${userId}`);
        this.eventHandlers.onPeerConnected?.(userId);
      });

      peer.on('close', () => {
        console.log(`[WebRTC] Connection closed with user ${userId}`);
        this.removePeer(userId);
        this.eventHandlers.onPeerDisconnected?.(userId);
      });

      peer.on('error', (error) => {
        console.error(`[WebRTC] Peer error with user ${userId}:`, error);
        
        // Provide user-friendly error messages
        let errorMessage = 'Connection error';
        if (error.code === 'ERR_CONNECTION_FAILURE') {
          errorMessage = 'Failed to establish connection. Please check your network.';
        } else if (error.code === 'ERR_DATA_CHANNEL') {
          errorMessage = 'Data channel error. Trying to reconnect...';
        }

        this.eventHandlers.onError?.({
          type: 'PEER_ERROR',
          message: errorMessage,
          userId,
          originalError: error
        });

        // Attempt to reconnect after a delay
        setTimeout(() => {
          if (!this.peers.has(userId)) {
            console.log(`[WebRTC] Attempting to reconnect to user ${userId}`);
            this.createPeer(userId, initiator, stream);
          }
        }, 3000);

        this.removePeer(userId);
      });

      this.peers.set(userId, peer);
      console.log(`[WebRTC] Created peer for user ${userId} (initiator: ${initiator})`);
      return peer;
    } catch (error) {
      console.error('[WebRTC] Failed to create peer:', error);
      this.eventHandlers.onError?.({
        type: 'PEER_CREATION_ERROR',
        message: 'Failed to create peer connection',
        userId,
        originalError: error
      });
      throw error;
    }
  }

  /**
   * Handle incoming signal from remote peer
   * @param {string} userId - Remote user ID
   * @param {Object} signal - Signaling data
   */
  handleSignal(userId, signal) {
    const peer = this.peers.get(userId);
    if (peer) {
      try {
        peer.signal(signal);
        console.log(`[WebRTC] Processed signal from user ${userId}`);
      } catch (error) {
        console.error(`[WebRTC] Failed to process signal from user ${userId}:`, error);
        this.eventHandlers.onError?.({
          type: 'SIGNAL_ERROR',
          message: 'Failed to process connection signal',
          userId,
          originalError: error
        });
      }
    } else {
      console.warn(`[WebRTC] No peer found for user ${userId}, creating new peer`);
      // Create peer if it doesn't exist (non-initiator)
      if (this.localStream) {
        const newPeer = this.createPeer(userId, false, this.localStream);
        try {
          newPeer.signal(signal);
        } catch (error) {
          console.error(`[WebRTC] Failed to signal new peer:`, error);
        }
      }
    }
  }

  /**
   * Remove peer connection
   * @param {string} userId - User ID to remove
   */
  removePeer(userId) {
    const peer = this.peers.get(userId);
    if (peer) {
      try {
        peer.destroy();
      } catch (error) {
        console.error(`[WebRTC] Error destroying peer ${userId}:`, error);
      }
      this.peers.delete(userId);
      console.log(`[WebRTC] Removed peer ${userId}`);
    }
  }

  /**
   * Toggle mute/unmute local audio
   * @returns {boolean} New muted state
   */
  toggleMute() {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        this.isMuted = !audioTrack.enabled;
        console.log(`[WebRTC] Audio ${this.isMuted ? 'muted' : 'unmuted'}`);
        
        // Reset speaking status when muted
        if (this.isMuted) {
          this.isSpeaking = false;
          this.eventHandlers.onSpeakingChange?.(false);
        }
        
        return this.isMuted;
      }
    }
    return false;
  }

  /**
   * Set mute status
   * @param {boolean} muted - Mute status
   */
  setMuted(muted) {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !muted;
        this.isMuted = muted;
        console.log(`[WebRTC] Audio ${this.isMuted ? 'muted' : 'unmuted'}`);
        
        if (this.isMuted) {
          this.isSpeaking = false;
          this.eventHandlers.onSpeakingChange?.(false);
        }
      }
    }
  }

  /**
   * Get current mute status
   * @returns {boolean}
   */
  getMuteStatus() {
    return this.isMuted;
  }

  /**
   * Get current speaking status
   * @returns {boolean}
   */
  getSpeakingStatus() {
    return this.isSpeaking;
  }

  /**
   * Start screen sharing
   * @returns {Promise<MediaStream>}
   */
  async startScreenShare() {
    try {
      // Check if browser supports screen sharing
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        throw new Error('Screen sharing is not supported in your browser');
      }

      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always',
          displaySurface: 'monitor',
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30 }
        },
        audio: false
      });

      // Add screen track to all existing peers
      const videoTrack = this.screenStream.getVideoTracks()[0];
      
      this.peers.forEach((peer, userId) => {
        try {
          peer.addTrack(videoTrack, this.screenStream);
          console.log(`[WebRTC] Added screen share track to peer ${userId}`);
        } catch (error) {
          console.error(`[WebRTC] Failed to add screen track to peer ${userId}:`, error);
        }
      });

      // Handle screen share stop (user clicks browser's stop button)
      videoTrack.onended = () => {
        console.log('[WebRTC] Screen share ended by user');
        this.stopScreenShare();
      };

      console.log('[WebRTC] Screen sharing started');
      return this.screenStream;
    } catch (error) {
      console.error('[WebRTC] Failed to start screen share:', error);
      
      let errorMessage = 'Failed to start screen sharing';
      if (error.name === 'NotAllowedError') {
        errorMessage = 'Screen sharing permission denied';
      } else if (error.name === 'NotFoundError') {
        errorMessage = 'No screen available to share';
      } else if (error.name === 'NotSupportedError') {
        errorMessage = 'Screen sharing is not supported in your browser';
      }

      this.eventHandlers.onError?.({
        type: 'SCREEN_SHARE_ERROR',
        message: errorMessage,
        originalError: error
      });

      throw new Error(errorMessage);
    }
  }

  /**
   * Stop screen sharing
   */
  stopScreenShare() {
    if (this.screenStream) {
      // Stop all tracks
      this.screenStream.getTracks().forEach(track => track.stop());
      
      // Remove screen track from all peers
      this.peers.forEach((peer, userId) => {
        try {
          const senders = peer._pc?.getSenders() || [];
          const screenSender = senders.find(s => 
            s.track && s.track.kind === 'video' && s.track.label.includes('screen')
          );
          
          if (screenSender) {
            peer.removeTrack(screenSender.track, this.screenStream);
            console.log(`[WebRTC] Removed screen share track from peer ${userId}`);
          }
        } catch (error) {
          console.error(`[WebRTC] Failed to remove screen track from peer ${userId}:`, error);
        }
      });

      this.screenStream = null;
      console.log('[WebRTC] Screen sharing stopped');
    }
  }

  /**
   * Get current audio level for voice activity detection
   * @returns {number} Audio level (0-100)
   */
  getAudioLevel() {
    if (!this.analyser || this.isMuted) {
      return 0;
    }

    try {
      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(dataArray);

      // Calculate average volume
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const average = sum / dataArray.length;

      // Normalize to 0-100 scale
      const normalized = Math.min(100, (average / 255) * 100);
      
      return Math.round(normalized);
    } catch (error) {
      console.error('[WebRTC] Error getting audio level:', error);
      return 0;
    }
  }

  /**
   * Get list of available audio input devices
   * @returns {Promise<Array>} List of audio input devices
   */
  async getAudioDevices() {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter(device => device.kind === 'audioinput');
    } catch (error) {
      console.error('[WebRTC] Failed to enumerate devices:', error);
      return [];
    }
  }

  /**
   * Switch to a different audio input device
   * @param {string} deviceId - Device ID to switch to
   * @returns {Promise<void>}
   */
  async switchAudioDevice(deviceId) {
    try {
      // Stop current stream
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => track.stop());
      }

      // Get new stream with selected device
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          ...this.audioConstraints,
          deviceId: { exact: deviceId }
        },
        video: false
      });

      // Update all peer connections with new stream
      this.peers.forEach((peer, userId) => {
        try {
          const audioTrack = this.localStream.getAudioTracks()[0];
          const sender = peer._pc?.getSenders().find(s => s.track?.kind === 'audio');
          
          if (sender) {
            sender.replaceTrack(audioTrack);
            console.log(`[WebRTC] Switched audio device for peer ${userId}`);
          }
        } catch (error) {
          console.error(`[WebRTC] Failed to switch audio device for peer ${userId}:`, error);
        }
      });

      // Reinitialize voice activity detection
      this.stopVoiceActivityDetection();
      this.initializeVoiceActivityDetection();

      console.log('[WebRTC] Switched to audio device:', deviceId);
    } catch (error) {
      console.error('[WebRTC] Failed to switch audio device:', error);
      this.eventHandlers.onError?.({
        type: 'DEVICE_SWITCH_ERROR',
        message: 'Failed to switch audio device',
        originalError: error
      });
      throw error;
    }
  }

  /**
   * Clean up all connections and streams
   */
  destroy() {
    console.log('[WebRTC] Destroying all connections');
    
    // Stop voice activity detection
    this.stopVoiceActivityDetection();

    // Close audio context
    if (this.audioContext) {
      try {
        this.audioContext.close();
      } catch (error) {
        console.error('[WebRTC] Error closing audio context:', error);
      }
      this.audioContext = null;
      this.analyser = null;
    }
    
    // Destroy all peer connections
    this.peers.forEach((peer, userId) => {
      try {
        peer.destroy();
      } catch (error) {
        console.error(`[WebRTC] Error destroying peer ${userId}:`, error);
      }
    });
    this.peers.clear();
    
    // Stop local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
    
    // Stop screen stream
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }

    // Reset state
    this.isMuted = false;
    this.isSpeaking = false;
    
    console.log('[WebRTC] Cleanup complete');
  }

  /**
   * Get connection statistics for a peer
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Connection statistics
   */
  async getConnectionStats(userId) {
    const peer = this.peers.get(userId);
    if (!peer || !peer._pc) {
      return null;
    }

    try {
      const stats = await peer._pc.getStats();
      const result = {
        audio: {},
        connection: {}
      };

      stats.forEach(report => {
        if (report.type === 'inbound-rtp' && report.kind === 'audio') {
          result.audio.bytesReceived = report.bytesReceived;
          result.audio.packetsReceived = report.packetsReceived;
          result.audio.packetsLost = report.packetsLost;
          result.audio.jitter = report.jitter;
        } else if (report.type === 'candidate-pair' && report.state === 'succeeded') {
          result.connection.currentRoundTripTime = report.currentRoundTripTime;
          result.connection.availableOutgoingBitrate = report.availableOutgoingBitrate;
        }
      });

      return result;
    } catch (error) {
      console.error(`[WebRTC] Failed to get stats for peer ${userId}:`, error);
      return null;
    }
  }

  /**
   * Check if WebRTC is supported in the browser
   * @returns {Object} Support status
   */
  static checkSupport() {
    return {
      webrtc: !!(window.RTCPeerConnection || window.webkitRTCPeerConnection),
      getUserMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
      getDisplayMedia: !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia),
      audioContext: !!(window.AudioContext || window.webkitAudioContext)
    };
  }
}

// Export singleton instance
export default new WebRTCService();
