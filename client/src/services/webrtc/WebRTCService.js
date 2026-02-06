/**
 * WebRTC Service
 * 
 * Manages WebRTC peer connections for voice chat
 * Uses simple-peer library for peer-to-peer audio streaming
 * 
 * @module services/webrtc/WebRTCService
 */

import SimplePeer from 'simple-peer';

// Logger for client-side (console wrapper with formatting)
const logger = {
  info: (msg, data) => console.log(`[WebRTC] ${msg}`, data || ''),
  warn: (msg, data) => console.warn(`[WebRTC] ${msg}`, data || ''),
  error: (msg, data) => console.error(`[WebRTC] ${msg}`, data || '')
};

/**
 * WebRTC Service Class
 * Handles peer connections, media streams, and signaling
 */
class WebRTCService {
  constructor() {
    /**
     * Map of peer connections: userId -> Peer instance
     * @type {Map<string, SimplePeer.Instance>}
     */
    this.peers = new Map();

    /**
     * Local media stream (microphone)
     * @type {MediaStream|null}
     */
    this.localStream = null;

    /**
     * Screen sharing stream
     * @type {MediaStream|null}
     */
    this.screenStream = null;

    /**
     * Current channel ID
     * @type {string|null}
     */
    this.currentChannelId = null;

    /**
     * Socket service instance (injected)
     * @type {Object|null}
     */
    this.socketService = null;

    /**
     * ICE servers configuration (STUN/TURN servers)
     * Supports environment variables for custom configuration
     * @type {Object}
     */
    this.config = {
      iceServers: this.getIceServers()
    };

    /**
     * Callbacks for remote streams
     * @type {Map<string, Function>}
     */
    this.streamCallbacks = new Map();

    /**
     * Callbacks for peer errors
     * @type {Function|null}
     */
    this.errorCallback = null;

    /**
     * Callback for connection state changes
     * @type {Function|null}
     */
    this.connectionStateCallback = null;

    /**
     * Is local audio muted
     * @type {boolean}
     */
    this.isMuted = false;

    /**
     * Connection retry attempts per peer
     * @type {Map<string, number>}
     */
    this.retryAttempts = new Map();

    /**
     * Maximum retry attempts for failed connections
     * @type {number}
     */
    this.maxRetries = 3;

    /**
     * Peer connection states
     * @type {Map<string, string>}
     */
    this.connectionStates = new Map();
  }

  /**
   * Get ICE servers configuration
   * Supports environment variables for custom STUN/TURN servers
   * @returns {Array} Array of ICE server configurations
   * @private
   */
  getIceServers() {
    const iceServers = [];

    // Add STUN servers
    const stunServer = import.meta.env.VITE_STUN_SERVER_URL;
    if (stunServer) {
      iceServers.push({ urls: stunServer });
    } else {
      // Default Google STUN servers
      iceServers.push(
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' }
      );
    }

    // Add TURN server if configured
    const turnServer = import.meta.env.VITE_TURN_SERVER_URL;
    const turnUsername = import.meta.env.VITE_TURN_USERNAME;
    const turnCredential = import.meta.env.VITE_TURN_CREDENTIAL;

    if (turnServer && turnUsername && turnCredential) {
      iceServers.push({
        urls: turnServer,
        username: turnUsername,
        credential: turnCredential
      });
      logger.info('TURN server configured');
    }

    logger.info('ICE servers configured', { count: iceServers.length });
    return iceServers;
  }

  /**
   * Set socket service instance
   * @param {Object} socketService - Socket service instance
   */
  setSocketService(socketService) {
    this.socketService = socketService;
  }

  /**
   * Initialize local media stream (microphone)
   * @returns {Promise<MediaStream>} Local media stream
   * @throws {Error} If microphone access is denied or unavailable
   */
  async initializeMedia() {
    try {
      logger.info('Requesting microphone access...');
      
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000,
          channelCount: 1
        },
        video: false
      });

      logger.info('Microphone access granted', {
        audioTracks: this.localStream.getAudioTracks().length
      });

      return this.localStream;
    } catch (error) {
      logger.error('Failed to get media:', error);
      
      // Provide user-friendly error messages
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        throw new Error('Microphone access denied. Please allow microphone access in your browser settings.');
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        throw new Error('No microphone found. Please connect a microphone and try again.');
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        throw new Error('Microphone is already in use by another application.');
      } else {
        throw new Error(`Failed to access microphone: ${error.message}`);
      }
    }
  }

  /**
   * Create a peer connection
   * @param {string} userId - Remote user ID
   * @param {boolean} initiator - Whether this peer initiates the connection
   * @param {string} channelId - Voice channel ID
   * @returns {SimplePeer.Instance} Peer instance
   */
  createPeer(userId, initiator, channelId) {
    try {
      logger.info(`Creating peer connection for user ${userId}`, { initiator });

      // Check if peer already exists
      if (this.peers.has(userId)) {
        logger.info(`Peer already exists for user ${userId}, destroying old peer`);
        this.removePeer(userId);
      }

      // Validate local stream
      if (!this.localStream) {
        throw new Error('Local stream not initialized. Call initializeMedia() first.');
      }

      // Initialize retry counter
      if (!this.retryAttempts.has(userId)) {
        this.retryAttempts.set(userId, 0);
      }

      // Create peer with simple-peer
      const peer = new SimplePeer({
        initiator,
        stream: this.localStream,
        config: this.config,
        trickle: true,
        reconnectTimer: 3000,
        iceTransportPolicy: 'all'
      });

      // Track connection state
      this.connectionStates.set(userId, 'connecting');
      this.notifyConnectionState(userId, 'connecting');

      // Handle signaling data (offer/answer/ice-candidate)
      peer.on('signal', (signal) => {
        logger.info(`Signal generated for user ${userId}`, { type: signal.type });
        
        if (this.socketService) {
          this.socketService.emit('webrtc:signal', {
            targetUserId: userId,
            signal,
            channelId
          });
        } else {
          logger.error('Socket service not available');
          throw new Error('Socket service not initialized');
        }
      });

      // Handle incoming remote stream
      peer.on('stream', (remoteStream) => {
        logger.info(`Received remote stream from user ${userId}`);
        this.connectionStates.set(userId, 'connected');
        this.notifyConnectionState(userId, 'connected');
        this.retryAttempts.set(userId, 0); // Reset retry counter on success
        this.handleRemoteStream(userId, remoteStream);
      });

      // Handle connection established
      peer.on('connect', () => {
        logger.info(`Peer connection established with user ${userId}`);
        this.connectionStates.set(userId, 'connected');
        this.notifyConnectionState(userId, 'connected');
      });

      // Handle peer errors
      peer.on('error', (error) => {
        logger.error(`Peer error for user ${userId}:`, error);
        this.connectionStates.set(userId, 'failed');
        this.notifyConnectionState(userId, 'failed');
        
        // Attempt retry if under max attempts
        const attempts = this.retryAttempts.get(userId) || 0;
        if (attempts < this.maxRetries) {
          logger.info(`Retrying connection for user ${userId} (attempt ${attempts + 1}/${this.maxRetries})`);
          this.retryAttempts.set(userId, attempts + 1);
          
          // Retry after delay
          setTimeout(() => {
            if (this.currentChannelId === channelId) {
              this.removePeer(userId);
              this.createPeer(userId, initiator, channelId);
            }
          }, 2000 * (attempts + 1)); // Exponential backoff
        } else {
          logger.error(`Max retry attempts reached for user ${userId}`);
          if (this.errorCallback) {
            this.errorCallback(userId, error);
          }
          this.removePeer(userId);
        }
      });

      // Handle peer close
      peer.on('close', () => {
        logger.info(`Peer connection closed for user ${userId}`);
        this.connectionStates.set(userId, 'closed');
        this.notifyConnectionState(userId, 'closed');
        this.removePeer(userId);
      });

      // Store peer
      this.peers.set(userId, peer);
      logger.info(`Peer created and stored for user ${userId}`);

      return peer;
    } catch (error) {
      logger.error(`Error creating peer for user ${userId}:`, error);
      this.connectionStates.set(userId, 'failed');
      this.notifyConnectionState(userId, 'failed');
      throw error;
    }
  }

  /**
   * Handle incoming signal from remote peer
   * @param {string} userId - Remote user ID
   * @param {Object} signal - WebRTC signal data
   */
  handleSignal(userId, signal) {
    try {
      if (!signal || typeof signal !== 'object') {
        logger.error(`Invalid signal received from user ${userId}`);
        return;
      }

      const peer = this.peers.get(userId);
      
      if (peer) {
        logger.info(`Processing signal from user ${userId}`, { type: signal.type });
        peer.signal(signal);
      } else {
        logger.warn(`Received signal from unknown peer ${userId}, creating peer`);
        
        // Ensure we have local stream before creating peer
        if (!this.localStream) {
          logger.error('Cannot create peer: local stream not initialized');
          if (this.errorCallback) {
            this.errorCallback(userId, new Error('Local stream not initialized'));
          }
          return;
        }
        
        // If we receive a signal from a peer we don't have, create one (non-initiator)
        const newPeer = this.createPeer(userId, false, this.currentChannelId);
        newPeer.signal(signal);
      }
    } catch (error) {
      logger.error(`Error handling signal from user ${userId}:`, error);
      if (this.errorCallback) {
        this.errorCallback(userId, error);
      }
    }
  }

  /**
   * Handle remote stream from peer
   * @param {string} userId - Remote user ID
   * @param {MediaStream} stream - Remote media stream
   */
  handleRemoteStream(userId, stream) {
    logger.info(`Handling remote stream from user ${userId}`);
    
    // Call registered callback if exists
    const callback = this.streamCallbacks.get(userId);
    if (callback) {
      callback(stream);
    }

    // Also call global stream callback if exists
    if (this.onRemoteStream) {
      this.onRemoteStream(userId, stream);
    }
  }

  /**
   * Register callback for remote stream
   * @param {string} userId - Remote user ID
   * @param {Function} callback - Callback function (stream) => void
   */
  onStream(userId, callback) {
    this.streamCallbacks.set(userId, callback);
  }

  /**
   * Register global callback for any remote stream
   * @param {Function} callback - Callback function (userId, stream) => void
   */
  setRemoteStreamCallback(callback) {
    this.onRemoteStream = callback;
  }

  /**
   * Register callback for peer errors
   * @param {Function} callback - Callback function (userId, error) => void
   */
  setErrorCallback(callback) {
    this.errorCallback = callback;
  }

  /**
   * Register callback for connection state changes
   * @param {Function} callback - Callback function (userId, state) => void
   */
  setConnectionStateCallback(callback) {
    this.connectionStateCallback = callback;
  }

  /**
   * Notify connection state change
   * @param {string} userId - User ID
   * @param {string} state - Connection state (connecting, connected, failed, closed)
   * @private
   */
  notifyConnectionState(userId, state) {
    if (this.connectionStateCallback) {
      this.connectionStateCallback(userId, state);
    }
  }

  /**
   * Get connection state for a peer
   * @param {string} userId - User ID
   * @returns {string|null} Connection state or null if not found
   */
  getConnectionState(userId) {
    return this.connectionStates.get(userId) || null;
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
        logger.info(`Audio ${this.isMuted ? 'muted' : 'unmuted'}`);
        return this.isMuted;
      }
    }
    return false;
  }

  /**
   * Get current mute status
   * @returns {boolean} Is muted
   */
  getMuteStatus() {
    return this.isMuted;
  }

  /**
   * Mute local audio
   */
  mute() {
    if (this.localStream && !this.isMuted) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = false;
        this.isMuted = true;
        logger.info('Audio muted');
      }
    }
  }

  /**
   * Unmute local audio
   */
  unmute() {
    if (this.localStream && this.isMuted) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = true;
        this.isMuted = false;
        logger.info('Audio unmuted');
      }
    }
  }

  /**
   * Start screen sharing
   * @returns {Promise<MediaStream>} Screen share stream
   * @throws {Error} If screen sharing fails
   */
  async startScreenShare() {
    try {
      logger.info('Starting screen share...');

      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always',
          displaySurface: 'monitor',
          logicalSurface: true,
          width: { ideal: 1920, max: 1920 },
          height: { ideal: 1080, max: 1080 },
          frameRate: { ideal: 30, max: 30 }
        },
        audio: false
      });

      logger.info('Screen share started');

      // Replace video track for all peers
      const videoTrack = this.screenStream.getVideoTracks()[0];
      this.peers.forEach((peer, userId) => {
        try {
          peer.addTrack(videoTrack, this.screenStream);
          logger.info(`Added screen share track to peer ${userId}`);
        } catch (error) {
          logger.error(`Error adding screen share track to peer ${userId}:`, error);
        }
      });

      // Handle screen share stop (user clicks browser's stop sharing button)
      videoTrack.onended = () => {
        logger.info('Screen share ended by user');
        this.stopScreenShare();
      };

      return this.screenStream;
    } catch (error) {
      logger.error('Failed to start screen share:', error);
      
      if (error.name === 'NotAllowedError') {
        throw new Error('Screen sharing permission denied.');
      } else {
        throw new Error(`Failed to start screen sharing: ${error.message}`);
      }
    }
  }

  /**
   * Stop screen sharing
   */
  stopScreenShare() {
    if (this.screenStream) {
      logger.info('Stopping screen share...');
      
      // Stop all tracks
      this.screenStream.getTracks().forEach(track => {
        track.stop();
      });

      this.screenStream = null;
      logger.info('Screen share stopped');
    }
  }

  /**
   * Remove a peer connection
   * @param {string} userId - User ID to remove
   */
  removePeer(userId) {
    const peer = this.peers.get(userId);
    if (peer) {
      logger.info(`Removing peer ${userId}`);
      try {
        peer.destroy();
      } catch (error) {
        logger.error(`Error destroying peer ${userId}:`, error);
      }
      this.peers.delete(userId);
      this.streamCallbacks.delete(userId);
      this.connectionStates.delete(userId);
      this.retryAttempts.delete(userId);
    }
  }

  /**
   * Get all connected peer user IDs
   * @returns {string[]} Array of user IDs
   */
  getConnectedPeers() {
    return Array.from(this.peers.keys());
  }

  /**
   * Check if peer is connected
   * @param {string} userId - User ID to check
   * @returns {boolean} Is connected
   */
  isPeerConnected(userId) {
    const peer = this.peers.get(userId);
    return peer && peer.connected;
  }

  /**
   * Set current channel ID
   * @param {string} channelId - Channel ID
   */
  setChannelId(channelId) {
    this.currentChannelId = channelId;
  }

  /**
   * Clean up all resources
   * Destroys all peer connections and stops all media streams
   */
  destroy() {
    logger.info('Destroying WebRTC service...');

    // Destroy all peers
    this.peers.forEach((peer, userId) => {
      try {
        peer.destroy();
      } catch (error) {
        logger.error(`Error destroying peer ${userId}:`, error);
      }
    });
    this.peers.clear();
    this.streamCallbacks.clear();
    this.connectionStates.clear();
    this.retryAttempts.clear();

    // Stop local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        track.stop();
      });
      this.localStream = null;
    }

    // Stop screen stream
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => {
        track.stop();
      });
      this.screenStream = null;
    }

    this.currentChannelId = null;
    this.isMuted = false;

    logger.info('WebRTC service destroyed');
  }

  /**
   * Get statistics for a peer connection
   * @param {string} userId - User ID
   * @returns {Promise<Object>} Connection statistics
   */
  async getPeerStats(userId) {
    const peer = this.peers.get(userId);
    if (!peer || !peer._pc) {
      return null;
    }

    try {
      const stats = await peer._pc.getStats();
      const statsObj = {};
      
      stats.forEach(report => {
        if (report.type === 'inbound-rtp' || report.type === 'outbound-rtp') {
          statsObj[report.type] = {
            bytesReceived: report.bytesReceived,
            bytesSent: report.bytesSent,
            packetsLost: report.packetsLost,
            jitter: report.jitter,
            timestamp: report.timestamp
          };
        }
      });

      return statsObj;
    } catch (error) {
      logger.error(`Error getting stats for peer ${userId}:`, error);
      return null;
    }
  }
}

// Export the class for testing and custom instances
export { WebRTCService };

// Create singleton instance
const webRTCService = new WebRTCService();

// Make it available globally for debugging
if (typeof window !== 'undefined') {
  window.webRTCService = webRTCService;
}

// Export singleton as default
export default webRTCService;
