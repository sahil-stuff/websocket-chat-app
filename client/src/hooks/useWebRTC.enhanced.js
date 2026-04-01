/**
 * Enhanced Production-Ready WebRTC Hook
 * 
 * Features:
 * - Advanced audio processing (AEC, NS, AGC, double-talk handling)
 * - Adaptive bitrate control
 * - Connection quality monitoring
 * - Device switching during call
 * - Network change handling
 * - Reconnection logic
 * - Stats monitoring
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';

// Production ICE servers with TURN fallback
const ICE_SERVERS = {
  iceServers: [
    // Public STUN servers
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    
    // TODO: Add your TURN server (Coturn)
    // {
    //   urls: 'turn:your-turn-server.com:3478',
    //   username: 'username',
    //   credential: 'password'
    // },
    // {
    //   urls: 'turns:your-turn-server.com:5349',
    //   username: 'username',
    //   credential: 'password'
    // }
  ],
  iceCandidatePoolSize: 10
};

// Advanced media constraints for maximum quality
const getMediaConstraints = (audioOnly = false, quality = 'high') => {
  const constraints = {
    audio: {
      // Advanced audio processing
      echoCancellation: { exact: true },
      noiseSuppression: { exact: true },
      autoGainControl: { exact: true },
      
      // Additional constraints for better quality
      sampleRate: 48000,
      sampleSize: 16,
      channelCount: 1,
      
      // Latency optimization
      latency: 0.01,
      
      // Voice activity detection
      googEchoCancellation: true,
      googExperimentalEchoCancellation: true,
      googAutoGainControl: true,
      googExperimentalAutoGainControl: true,
      googNoiseSuppression: true,
      googExperimentalNoiseSuppression: true,
      googHighpassFilter: true,
      googTypingNoiseDetection: true,
      googAudioMirroring: false
    }
  };

  if (!audioOnly) {
    const videoConstraints = {
      high: {
        width: { ideal: 1920, max: 1920 },
        height: { ideal: 1080, max: 1080 },
        frameRate: { ideal: 30, max: 30 },
        facingMode: 'user'
      },
      medium: {
        width: { ideal: 1280, max: 1280 },
        height: { ideal: 720, max: 720 },
        frameRate: { ideal: 24, max: 30 },
        facingMode: 'user'
      },
      low: {
        width: { ideal: 640, max: 640 },
        height: { ideal: 480, max: 480 },
        frameRate: { ideal: 15, max: 24 },
        facingMode: 'user'
      }
    };
    
    constraints.video = videoConstraints[quality] || videoConstraints.medium;
  }

  return constraints;
};

const useWebRTCEnhanced = (callId, options = {}) => {
  const { audioOnly = false, initialQuality = 'medium' } = options;
  const { user } = useSelector((state) => state.auth);
  
  // State
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(!audioOnly);
  const [isSpeakerEnabled, setIsSpeakerEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [callStatus, setCallStatus] = useState('connecting');
  const [connectionQuality, setConnectionQuality] = useState('good'); // good, fair, poor
  const [networkType, setNetworkType] = useState('unknown');
  const [audioLevel, setAudioLevel] = useState(0);
  const [videoQuality, setVideoQuality] = useState(initialQuality);
  
  // Refs
  const peerConnection = useRef(null);
  const screenStream = useRef(null);
  const audioContext = useRef(null);
  const audioAnalyser = useRef(null);
  const statsInterval = useRef(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;
  const localAudioProcessor = useRef(null);
  const remoteAudioProcessor = useRef(null);
  const iceCandidateBuffer = useRef([]);
  const remoteDescriptionSet = useRef(false);

  // Initialize call
  useEffect(() => {
    initializeCall();
    setupNetworkMonitoring();
    setupVisibilityHandling();
    
    return () => {
      cleanup();
    };
  }, [callId]);

  // Initialize Web Audio API for advanced processing
  const initializeAudioProcessing = (stream) => {
    try {
      // Create audio context
      audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
      
      // Create analyser for audio level monitoring
      audioAnalyser.current = audioContext.current.createAnalyser();
      audioAnalyser.current.fftSize = 256;
      
      // Create source from stream
      const source = audioContext.current.createMediaStreamSource(stream);
      
      // Create gain node for volume control
      const gainNode = audioContext.current.createGain();
      
      // Create compressor for dynamic range control
      const compressor = audioContext.current.createDynamicsCompressor();
      compressor.threshold.value = -50;
      compressor.knee.value = 40;
      compressor.ratio.value = 12;
      compressor.attack.value = 0;
      compressor.release.value = 0.25;
      
      // Create filter for noise gate
      const filter = audioContext.current.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 85; // Remove low-frequency noise
      
      // Connect nodes
      source.connect(filter);
      filter.connect(compressor);
      compressor.connect(gainNode);
      gainNode.connect(audioAnalyser.current);
      
      // Store processor reference
      localAudioProcessor.current = {
        source,
        filter,
        compressor,
        gainNode
      };
      
      // Start audio level monitoring
      monitorAudioLevel();
      
      console.log('[WebRTC] Audio processing initialized');
    } catch (error) {
      console.error('[WebRTC] Audio processing initialization failed:', error);
    }
  };

  // Monitor audio levels
  const monitorAudioLevel = () => {
    if (!audioAnalyser.current) return;
    
    const dataArray = new Uint8Array(audioAnalyser.current.frequencyBinCount);
    
    const checkLevel = () => {
      if (!audioAnalyser.current) return;
      
      audioAnalyser.current.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      setAudioLevel(average);
      
      requestAnimationFrame(checkLevel);
    };
    
    checkLevel();
  };

  // Initialize call with enhanced error handling
  const initializeCall = async () => {
    try {
      console.log('[WebRTC] Initializing call with quality:', videoQuality);
      
      // Get local media stream
      const constraints = getMediaConstraints(audioOnly, videoQuality);
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      setLocalStream(stream);
      
      // Initialize audio processing
      if (stream.getAudioTracks().length > 0) {
        initializeAudioProcessing(stream);
      }
      
      // Initialize peer connection
      await initializePeerConnection(stream);
      
      // Setup socket listeners
      setupSocketListeners();
      
      // Join call room
      if (socketService.socket) {
        socketService.socket.emit('call:join', { callId, userId: user._id });
      }
      
      // Start connection quality monitoring
      startStatsMonitoring();
      
      setCallStatus('ready');
      
    } catch (error) {
      console.error('[WebRTC] Initialization error:', error);
      handleMediaError(error);
    }
  };

  // Initialize peer connection with enhanced configuration
  const initializePeerConnection = async (stream) => {
    try {
      peerConnection.current = new RTCPeerConnection(ICE_SERVERS);
      
      // Add local tracks with simulcast for video
      stream.getTracks().forEach((track) => {
        if (track.kind === 'video' && !audioOnly) {
          // Enable simulcast for video
          const sender = peerConnection.current.addTrack(track, stream);
          
          // Configure simulcast layers
          const parameters = sender.getParameters();
          if (!parameters.encodings) {
            parameters.encodings = [
              { rid: 'h', maxBitrate: 900000, scaleResolutionDownBy: 1 },
              { rid: 'm', maxBitrate: 300000, scaleResolutionDownBy: 2 },
              { rid: 'l', maxBitrate: 100000, scaleResolutionDownBy: 4 }
            ];
          }
          sender.setParameters(parameters);
        } else {
          peerConnection.current.addTrack(track, stream);
        }
      });
      
      // Handle remote stream
      peerConnection.current.ontrack = (event) => {
        console.log('[WebRTC] Remote track received:', event.track.kind);
        setRemoteStream(event.streams[0]);
        
        // Process remote audio
        if (event.track.kind === 'audio') {
          processRemoteAudio(event.streams[0]);
        }
      };
      
      // Handle ICE candidates
      peerConnection.current.onicecandidate = (event) => {
        if (event.candidate && socketService.socket) {
          socketService.socket.emit('call:ice-candidate', {
            callId,
            candidate: event.candidate
          });
        }
      };
      
      // Handle connection state changes
      peerConnection.current.onconnectionstatechange = () => {
        const state = peerConnection.current.connectionState;
        console.log('[WebRTC] Connection state:', state);
        
        switch (state) {
          case 'connected':
            setCallStatus('connected');
            reconnectAttempts.current = 0;
            break;
          case 'disconnected':
            setCallStatus('reconnecting');
            handleDisconnection();
            break;
          case 'failed':
            setCallStatus('failed');
            handleConnectionFailure();
            break;
          case 'closed':
            setCallStatus('ended');
            break;
        }
      };
      
      // Handle ICE connection state
      peerConnection.current.oniceconnectionstatechange = () => {
        const state = peerConnection.current.iceConnectionState;
        console.log('[WebRTC] ICE connection state:', state);
        
        if (state === 'failed' || state === 'disconnected') {
          handleIceFailure();
        }
      };
      
      console.log('[WebRTC] Peer connection initialized');
    } catch (error) {
      console.error('[WebRTC] Peer connection initialization failed:', error);
      throw error;
    }
  };

  // Process remote audio to handle double-talk
  const processRemoteAudio = (stream) => {
    try {
      if (!audioContext.current) {
        audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
      }
      
      const source = audioContext.current.createMediaStreamSource(stream);
      const gainNode = audioContext.current.createGain();
      
      // Reduce remote audio slightly when local user is speaking (double-talk handling)
      gainNode.gain.value = audioLevel > 30 ? 0.7 : 1.0;
      
      source.connect(gainNode);
      gainNode.connect(audioContext.current.destination);
      
      remoteAudioProcessor.current = { source, gainNode };
      
      console.log('[WebRTC] Remote audio processing initialized');
    } catch (error) {
      console.error('[WebRTC] Remote audio processing failed:', error);
    }
  };

  // Monitor connection quality via getStats()
  const startStatsMonitoring = () => {
    if (statsInterval.current) {
      clearInterval(statsInterval.current);
    }
    
    statsInterval.current = setInterval(async () => {
      if (!peerConnection.current) return;
      
      try {
        const stats = await peerConnection.current.getStats();
        analyzeStats(stats);
      } catch (error) {
        console.error('[WebRTC] Stats monitoring error:', error);
      }
    }, 2000); // Check every 2 seconds
  };

  // Analyze stats and adjust quality
  const analyzeStats = (stats) => {
    let packetsLost = 0;
    let packetsReceived = 0;
    let bytesReceived = 0;
    let currentRoundTripTime = 0;
    
    stats.forEach((report) => {
      if (report.type === 'inbound-rtp' && report.kind === 'video') {
        packetsLost = report.packetsLost || 0;
        packetsReceived = report.packetsReceived || 0;
        bytesReceived = report.bytesReceived || 0;
      }
      
      if (report.type === 'candidate-pair' && report.state === 'succeeded') {
        currentRoundTripTime = report.currentRoundTripTime || 0;
      }
    });
    
    // Calculate packet loss percentage
    const totalPackets = packetsLost + packetsReceived;
    const packetLossPercentage = totalPackets > 0 ? (packetsLost / totalPackets) * 100 : 0;
    
    // Determine connection quality
    let quality = 'good';
    if (packetLossPercentage > 5 || currentRoundTripTime > 0.3) {
      quality = 'poor';
    } else if (packetLossPercentage > 2 || currentRoundTripTime > 0.15) {
      quality = 'fair';
    }
    
    setConnectionQuality(quality);
    
    // Adaptive bitrate: adjust video quality based on connection
    if (!audioOnly && quality === 'poor' && videoQuality !== 'low') {
      console.log('[WebRTC] Poor connection detected, reducing video quality');
      adjustVideoQuality('low');
    } else if (quality === 'good' && videoQuality === 'low') {
      console.log('[WebRTC] Good connection detected, increasing video quality');
      adjustVideoQuality('medium');
    }
    
    console.log('[WebRTC] Stats:', {
      quality,
      packetLoss: packetLossPercentage.toFixed(2) + '%',
      rtt: (currentRoundTripTime * 1000).toFixed(0) + 'ms',
      bandwidth: (bytesReceived / 1024).toFixed(0) + ' KB'
    });
  };

  // Adjust video quality dynamically
  const adjustVideoQuality = async (newQuality) => {
    if (audioOnly || !localStream) return;
    
    try {
      const videoTrack = localStream.getVideoTracks()[0];
      if (!videoTrack) return;
      
      const constraints = getMediaConstraints(false, newQuality).video;
      await videoTrack.applyConstraints(constraints);
      
      setVideoQuality(newQuality);
      console.log('[WebRTC] Video quality adjusted to:', newQuality);
    } catch (error) {
      console.error('[WebRTC] Failed to adjust video quality:', error);
    }
  };

  // Handle network changes (WiFi to 4G, etc.)
  const setupNetworkMonitoring = () => {
    if ('connection' in navigator) {
      const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      
      const updateNetworkType = () => {
        setNetworkType(connection.effectiveType || 'unknown');
        console.log('[WebRTC] Network type:', connection.effectiveType);
        
        // Adjust quality based on network type
        if (connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g') {
          adjustVideoQuality('low');
        }
      };
      
      connection.addEventListener('change', updateNetworkType);
      updateNetworkType();
      
      return () => {
        connection.removeEventListener('change', updateNetworkType);
      };
    }
  };

  // Handle tab backgrounding
  const setupVisibilityHandling = () => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.log('[WebRTC] Tab backgrounded, reducing quality');
        // Optionally pause video when tab is hidden
        if (!audioOnly && localStream) {
          const videoTrack = localStream.getVideoTracks()[0];
          if (videoTrack) {
            videoTrack.enabled = false;
          }
        }
      } else {
        console.log('[WebRTC] Tab foregrounded, restoring quality');
        if (!audioOnly && localStream && isVideoEnabled) {
          const videoTrack = localStream.getVideoTracks()[0];
          if (videoTrack) {
            videoTrack.enabled = true;
          }
        }
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  };

  // Handle disconnection with reconnection logic
  const handleDisconnection = async () => {
    if (reconnectAttempts.current >= maxReconnectAttempts) {
      console.error('[WebRTC] Max reconnection attempts reached');
      setCallStatus('failed');
      return;
    }
    
    reconnectAttempts.current++;
    console.log(`[WebRTC] Attempting reconnection ${reconnectAttempts.current}/${maxReconnectAttempts}`);
    
    // Wait before reconnecting
    await new Promise(resolve => setTimeout(resolve, 2000 * reconnectAttempts.current));
    
    // Try to restart ICE
    if (peerConnection.current) {
      peerConnection.current.restartIce();
    }
  };

  // Handle ICE failure
  const handleIceFailure = () => {
    console.error('[WebRTC] ICE connection failed');
    // ICE restart will be triggered by handleDisconnection
  };

  // Handle connection failure
  const handleConnectionFailure = () => {
    console.error('[WebRTC] Connection failed');
    alert('Call connection failed. Please check your internet connection.');
  };

  // Handle media errors
  const handleMediaError = async (error) => {
    console.error('[WebRTC] Media error details:', {
      name: error.name,
      message: error.message,
      constraint: error.constraint
    });

    let message = 'Failed to access camera/microphone.';
    let canFallbackToAudio = false;
    
    if (error.name === 'NotAllowedError') {
      message = 'Permission denied. Please allow camera/microphone access in your browser settings.';
    } else if (error.name === 'NotFoundError') {
      message = 'No camera/microphone found. Please connect a device.';
    } else if (error.name === 'NotReadableError' || error.name === 'AbortError') {
      message = 'Camera/microphone is already in use by another application. Please close other apps using your camera.';
      canFallbackToAudio = !audioOnly; // Only offer fallback if we were trying video
    } else if (error.message && error.message.includes('videoinput')) {
      message = 'Camera access failed. The camera may be in use by another application.';
      canFallbackToAudio = !audioOnly;
    }
    
    // Try to fallback to audio-only if camera fails
    if (canFallbackToAudio) {
      console.log('[WebRTC] Attempting audio-only fallback...');
      
      // Import toast dynamically to avoid circular dependencies
      const toast = (await import('react-hot-toast')).default;
      toast.loading('Camera unavailable. Switching to audio-only mode...', { duration: 2000 });
      
      try {
        const audioConstraints = {
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        };
        
        const stream = await navigator.mediaDevices.getUserMedia(audioConstraints);
        setLocalStream(stream);
        
        // Initialize audio processing
        if (stream.getAudioTracks().length > 0) {
          initializeAudioProcessing(stream);
        }
        
        // Initialize peer connection
        await initializePeerConnection(stream);
        
        // Setup socket listeners
        setupSocketListeners();
        
        // Join call room
        if (socketService.socket) {
          socketService.socket.emit('call:join', { callId, userId: user._id });
        }
        
        // Start connection quality monitoring
        startStatsMonitoring();
        
        setCallStatus('ready');
        
        // Notify user about audio-only mode
        toast.success('Connected in audio-only mode', { duration: 3000 });
        
        return; // Successfully fell back to audio
      } catch (audioError) {
        console.error('[WebRTC] Audio-only fallback also failed:', audioError);
        message = 'Failed to access both camera and microphone. Please check your device permissions.';
        
        const toast = (await import('react-hot-toast')).default;
        toast.error(message, { duration: 5000 });
      }
    } else {
      // Show error to user using toast
      const toast = (await import('react-hot-toast')).default;
      toast.error(message, { duration: 5000 });
    }
    
    setCallStatus('failed');
  };

  // Switch audio/video device during call
  const switchDevice = async (deviceId, kind) => {
    if (!localStream) return;
    
    try {
      const constraints = kind === 'audio' 
        ? { audio: { deviceId: { exact: deviceId }, ...getMediaConstraints(false).audio } }
        : { video: { deviceId: { exact: deviceId }, ...getMediaConstraints(false, videoQuality).video } };
      
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      const newTrack = kind === 'audio' ? newStream.getAudioTracks()[0] : newStream.getVideoTracks()[0];
      const oldTrack = kind === 'audio' ? localStream.getAudioTracks()[0] : localStream.getVideoTracks()[0];
      
      // Replace track in peer connection
      const sender = peerConnection.current.getSenders().find(s => s.track === oldTrack);
      if (sender) {
        await sender.replaceTrack(newTrack);
      }
      
      // Replace track in local stream
      localStream.removeTrack(oldTrack);
      localStream.addTrack(newTrack);
      oldTrack.stop();
      
      setLocalStream(new MediaStream(localStream.getTracks()));
      
      console.log(`[WebRTC] Switched ${kind} device to:`, deviceId);
    } catch (error) {
      console.error(`[WebRTC] Failed to switch ${kind} device:`, error);
    }
  };

  // Socket event handlers
  const setupSocketListeners = () => {
    if (!socketService.socket) return;

    socketService.socket.on('call:offer', handleOffer);
    socketService.socket.on('call:answer', handleAnswer);
    socketService.socket.on('call:ice-candidate', handleIceCandidate);
    socketService.socket.on('call:user-joined', handleUserJoined);
    socketService.socket.on('call:user-left', handleUserLeft);
  };

  const removeSocketListeners = () => {
    if (!socketService.socket) return;

    socketService.socket.off('call:offer', handleOffer);
    socketService.socket.off('call:answer', handleAnswer);
    socketService.socket.off('call:ice-candidate', handleIceCandidate);
    socketService.socket.off('call:user-joined', handleUserJoined);
    socketService.socket.off('call:user-left', handleUserLeft);
  };

  const handleOffer = async ({ offer, from }) => {
    try {
      await peerConnection.current.setRemoteDescription(new RTCSessionDescription(offer));
      remoteDescriptionSet.current = true;
      
      // Process buffered ICE candidates
      console.log(`[WebRTC] Processing ${iceCandidateBuffer.current.length} buffered ICE candidates`);
      for (const candidate of iceCandidateBuffer.current) {
        try {
          await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('[WebRTC] Error adding buffered candidate:', err);
        }
      }
      iceCandidateBuffer.current = [];
      
      const answer = await peerConnection.current.createAnswer();
      await peerConnection.current.setLocalDescription(answer);
      
      if (socketService.socket) {
        socketService.socket.emit('call:answer', {
          callId,
          answer,
          to: from
        });
      }
    } catch (error) {
      console.error('[WebRTC] Error handling offer:', error);
    }
  };

  const handleAnswer = async ({ answer }) => {
    try {
      await peerConnection.current.setRemoteDescription(new RTCSessionDescription(answer));
      remoteDescriptionSet.current = true;
      
      // Process buffered ICE candidates
      console.log(`[WebRTC] Processing ${iceCandidateBuffer.current.length} buffered ICE candidates`);
      for (const candidate of iceCandidateBuffer.current) {
        try {
          await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('[WebRTC] Error adding buffered candidate:', err);
        }
      }
      iceCandidateBuffer.current = [];
    } catch (error) {
      console.error('[WebRTC] Error handling answer:', error);
    }
  };

  const handleIceCandidate = async ({ candidate }) => {
    try {
      if (!remoteDescriptionSet.current) {
        // Buffer candidates until remote description is set
        console.log('[WebRTC] Buffering ICE candidate (remote description not set yet)');
        iceCandidateBuffer.current.push(candidate);
        return;
      }
      
      await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
      console.log('[WebRTC] ICE candidate added successfully');
    } catch (error) {
      console.error('[WebRTC] Error handling ICE candidate:', error);
    }
  };

  const handleUserJoined = async ({ userId }) => {
    try {
      const offer = await peerConnection.current.createOffer();
      await peerConnection.current.setLocalDescription(offer);
      
      if (socketService.socket) {
        socketService.socket.emit('call:offer', {
          callId,
          offer,
          to: userId
        });
      }
    } catch (error) {
      console.error('[WebRTC] Error creating offer:', error);
    }
  };

  const handleUserLeft = ({ userId }) => {
    setRemoteStream(null);
  };

  // Control functions
  const toggleAudio = () => {
    if (localStream) {
      const audioTrack = localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioEnabled(audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoEnabled(videoTrack.enabled);
      }
    }
  };

  const toggleSpeaker = () => {
    setIsSpeakerEnabled(!isSpeakerEnabled);
  };

  const toggleScreenShare = async () => {
    try {
      // Check if screen sharing is supported (not available on mobile browsers)
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        console.warn('[WebRTC] Screen sharing not supported on this device');
        alert('Screen sharing is not supported on mobile devices');
        return;
      }
      
      if (!isScreenSharing) {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' },
          audio: false
        });
        
        screenStream.current = stream;
        const videoTrack = stream.getVideoTracks()[0];

        const sender = peerConnection.current
          .getSenders()
          .find((s) => s.track.kind === 'video');
        
        if (sender) {
          sender.replaceTrack(videoTrack);
        }

        videoTrack.onended = () => {
          stopScreenShare();
        };

        setIsScreenSharing(true);
      } else {
        stopScreenShare();
      }
    } catch (error) {
      console.error('[WebRTC] Screen share error:', error);
      if (error.name === 'NotAllowedError') {
        console.log('[WebRTC] User denied screen share permission');
      }
    }
  };

  const stopScreenShare = () => {
    if (screenStream.current) {
      screenStream.current.getTracks().forEach((track) => track.stop());
    }

    if (localStream) {
      const videoTrack = localStream.getVideoTracks()[0];
      const sender = peerConnection.current
        .getSenders()
        .find((s) => s.track.kind === 'video');
      
      if (sender && videoTrack) {
        sender.replaceTrack(videoTrack);
      }
    }

    setIsScreenSharing(false);
  };

  const endCall = () => {
    console.log('[WebRTC] Ending call:', callId);
    if (socketService.socket) {
      socketService.socket.emit('call:end', { callId });
    }
    cleanup();
  };

  const cleanup = () => {
    // Reset ICE candidate buffer
    iceCandidateBuffer.current = [];
    remoteDescriptionSet.current = false;
    
    // Stop stats monitoring
    if (statsInterval.current) {
      clearInterval(statsInterval.current);
    }
    
    // Stop all local streams
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    if (screenStream.current) {
      screenStream.current.getTracks().forEach((track) => track.stop());
    }

    // Close audio context
    if (audioContext.current) {
      audioContext.current.close();
    }

    // Close peer connection
    if (peerConnection.current) {
      peerConnection.current.close();
    }

    // Remove socket listeners
    removeSocketListeners();

    setLocalStream(null);
    setRemoteStream(null);
  };

  return {
    localStream,
    remoteStream,
    isAudioEnabled,
    isVideoEnabled,
    isSpeakerEnabled,
    isScreenSharing,
    callStatus,
    connectionQuality,
    networkType,
    audioLevel,
    videoQuality,
    toggleAudio,
    toggleVideo,
    toggleSpeaker,
    toggleScreenShare,
    switchDevice,
    adjustVideoQuality,
    endCall
  };
};

export default useWebRTCEnhanced;
