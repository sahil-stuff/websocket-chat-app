import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';
import audioManager from '../utils/audioManager';
import toast from 'react-hot-toast';
import { ICE_SERVERS } from '../config/webrtc';
import useSFU from './useSFU';

// WebRTC configuration with bandwidth and quality constraints
const RTC_CONFIGURATION = {
  ...ICE_SERVERS,
  // Enable unified plan for better codec control
  sdpSemantics: 'unified-plan',
  // Bundle policy for better performance
  bundlePolicy: 'max-bundle',
  // RTC policy for better connectivity
  rtcpMuxPolicy: 'require',
};

const SPEAKING_THRESHOLD = 0.02; // Volume threshold for detecting speech
const SPEAKING_INTERVAL = 100; // Check speaking status every 100ms

const useVoiceRoom = (channelId) => {
  const { user } = useSelector((state) => state.auth);
  
  // State management
  const [localAudioStream, setLocalAudioStream] = useState(null);
  const [localVideoStream, setLocalVideoStream] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [audioDevices, setAudioDevices] = useState({ inputs: [], outputs: [] });
  const [videoDevices, setVideoDevices] = useState([]);
  const [selectedAudioInput, setSelectedAudioInput] = useState(null);
  const [selectedAudioOutput, setSelectedAudioOutput] = useState(null);
  const [selectedVideoInput, setSelectedVideoInput] = useState(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenShareStream, setScreenShareStream] = useState(null);
  const [screenShareUserId, setScreenShareUserId] = useState(null);
  const [remoteVideoStreams, setRemoteVideoStreams] = useState(new Map());
  
  // Refs for WebRTC
  const peerConnections = useRef(new Map());
  const screenSharePeerConnections = useRef(new Map());
  const audioContext = useRef(null);
  const analyserNode = useRef(null);
  const speakingCheckInterval = useRef(null);
  const localAudioStreamRef = useRef(null); // Ref to avoid state timing issues

  // SFU state — topology is determined at join time
  const [sfuTopology, setSfuTopology] = useState(null); // 'sfu' | 'p2p' | null
  const sfu = useSFU(socketService.socket, channelId);
  const sfuInitializedRef = useRef(false);

  // Cleanup on unmount or channelId change
  useEffect(() => {
    return () => {
      leaveRoom();
    };
  }, [channelId]);

  // Enumerate audio devices on mount
  useEffect(() => {
    enumerateAudioDevices();
    
    // Listen for device changes
    navigator.mediaDevices.addEventListener('devicechange', enumerateAudioDevices);
    
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', enumerateAudioDevices);
    };
  }, []);

  /**
   * Enumerate available audio and video devices
   */
  const enumerateAudioDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      
      const audioInputs = devices.filter(device => device.kind === 'audioinput');
      const audioOutputs = devices.filter(device => device.kind === 'audiooutput');
      const videoInputs = devices.filter(device => device.kind === 'videoinput');
      
      setAudioDevices({
        inputs: audioInputs,
        outputs: audioOutputs
      });
      setVideoDevices(videoInputs);

      // Set default devices if not already set
      if (!selectedAudioInput && audioInputs.length > 0) {
        setSelectedAudioInput(audioInputs[0].deviceId);
      }
      if (!selectedAudioOutput && audioOutputs.length > 0) {
        setSelectedAudioOutput(audioOutputs[0].deviceId);
      }
      if (!selectedVideoInput && videoInputs.length > 0) {
        setSelectedVideoInput(videoInputs[0].deviceId);
      }
    } catch (err) {
      console.error('Error enumerating devices:', err);
    }
  };

  /**
   * Join the voice room
   */
  const joinRoom = useCallback(async (options = {}) => {
    console.log('[useVoiceRoom] 🚀 joinRoom called with options:', options);
    console.log('[useVoiceRoom] 🚀 channelId:', channelId, 'user:', user?._id);
    
    if (!channelId || !user) {
      console.error('[useVoiceRoom] ❌ Missing required params:', { channelId, user: user?._id });
      setError('Missing channel ID or user information');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      console.log('[useVoiceRoom] 📞 Requesting microphone access...');
      
      // Get microphone and camera access
      const constraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000
        },
        video: options.enableVideo ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 }
        } : false
      };

      // Use selected devices if available
      if (selectedAudioInput) {
        constraints.audio.deviceId = { exact: selectedAudioInput };
      }
      if (options.enableVideo && selectedVideoInput) {
        constraints.video.deviceId = { exact: selectedVideoInput };
      }

      console.log('[useVoiceRoom] 📞 getUserMedia constraints:', constraints);
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('[useVoiceRoom] 📞 getUserMedia returned stream:', stream?.id);
      
      console.log('[useVoiceRoom] 🎤 Audio stream captured:', {
        streamId: stream.id,
        audioTracks: stream.getAudioTracks().map(t => ({
          id: t.id,
          label: t.label,
          enabled: t.enabled,
          muted: t.muted,
          readyState: t.readyState
        })),
        videoTracks: stream.getVideoTracks().length
      });

      // Store in ref immediately for synchronous access
      localAudioStreamRef.current = stream;
      setLocalAudioStream(stream);
      
      console.log('[useVoiceRoom] ✅ Audio stream stored in ref and state:', {
        streamId: stream.id,
        refSet: !!localAudioStreamRef.current,
        audioTracks: stream.getAudioTracks().length
      });
      
      // Set video stream if enabled
      if (options.enableVideo) {
        setLocalVideoStream(stream);
        setIsVideoEnabled(true);
      }

      // Setup audio analysis
      setupAudioAnalysis(stream);

      // Setup socket listeners BEFORE joining
      setupSocketListeners();

      // ─── Topology Detection ─────────────────────────────────────────────
      // Ask server: should we use SFU or P2P for this channel?
      const topology = await new Promise((resolve) => {
        const socket = socketService.socket;
        if (!socket) { resolve('p2p'); return; }

        const timer = setTimeout(() => resolve('p2p'), 5000);

        socket.once('sfu:topology', ({ topology: t }) => {
          clearTimeout(timer);
          resolve(t);
        });

        socket.emit('sfu:get-topology', { channelId });
      });

      setSfuTopology(topology);
      console.log(`[useVoiceRoom] 🔀 Topology: ${topology}`);

      if (topology === 'sfu' && sfu.isSFUAvailable()) {
        // ─── SFU Path ────────────────────────────────────────────────────
        const initialized = await sfu.initialize();
        if (initialized) {
          sfuInitializedRef.current = true;

          // Produce audio track via SFU
          const audioTracks = stream.getAudioTracks();
          if (audioTracks.length > 0) {
            await sfu.produceTrack(audioTracks[0]);
          }

          // Produce video track if enabled
          if (options.enableVideo) {
            const videoTracks = stream.getVideoTracks();
            if (videoTracks.length > 0) {
              await sfu.produceTrack(videoTracks[0]);
            }
          }

          // Join the voice channel socket room
          if (socketService.socket) {
            socketService.socket.emit('voice-channel:join-room', channelId);
            socketService.socket.emit('voice:join', {
              channelId,
              hasVideo: options.enableVideo || false,
              mode: 'sfu'
            });
          }
        } else {
          // SFU init failed — fallback to P2P
          console.warn('[useVoiceRoom] SFU init failed, falling back to P2P');
          setSfuTopology('p2p');
          sfuInitializedRef.current = false;
          if (socketService.socket) {
            socketService.socket.emit('voice-channel:join-room', channelId);
            socketService.socket.emit('voice:join', { channelId, hasVideo: options.enableVideo || false });
          }
        }
      } else {
        // ─── P2P Path (existing mesh topology) ───────────────────────────
        if (socketService.socket) {
          socketService.socket.emit('voice-channel:join-room', channelId);
          socketService.socket.emit('voice:join', {
            channelId,
            hasVideo: options.enableVideo || false
          });
        }
      }

      setIsConnecting(false);
    } catch (err) {
      console.error('Error joining voice room:', err);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Camera/microphone permission denied. Please allow access.');
      } else if (err.name === 'NotFoundError') {
        setError('No camera/microphone found. Please connect a device.');
      } else {
        setError('Failed to access camera/microphone: ' + err.message);
      }
      
      setIsConnecting(false);
    }
  }, [channelId, user, selectedAudioInput, selectedVideoInput]);

  /**
   * Leave the voice room
   */
  const leaveRoom = useCallback(() => {
    // Stop all audio playback
    audioManager.stopAll();

    // Stop local streams
    if (localAudioStream) {
      localAudioStream.getTracks().forEach(track => track.stop());
      setLocalAudioStream(null);
      localAudioStreamRef.current = null; // Clear ref too
    }
    
    if (localVideoStream) {
      localVideoStream.getTracks().forEach(track => track.stop());
      setLocalVideoStream(null);
      setIsVideoEnabled(false);
    }

    // Stop screen sharing if active
    if (isScreenSharing) {
      stopScreenShare();
    }

    // Close all peer connections (P2P path cleanup)
    peerConnections.current.forEach((pc) => {
      pc.close();
    });
    peerConnections.current.clear();

    // Close all screen share peer connections
    screenSharePeerConnections.current.forEach((pc) => {
      pc.close();
    });
    screenSharePeerConnections.current.clear();

    // SFU cleanup (if we were using SFU path)
    if (sfuInitializedRef.current) {
      sfu.close();
      sfuInitializedRef.current = false;
    }

    // Stop audio analysis
    if (speakingCheckInterval.current) {
      clearInterval(speakingCheckInterval.current);
      speakingCheckInterval.current = null;
    }

    if (audioContext.current) {
      audioContext.current.close();
      audioContext.current = null;
    }

    // Leave socket room
    if (socketService.socket && channelId) {
      socketService.socket.emit('voice-channel:leave-room', channelId);
      socketService.socket.emit('voice:leave', { 
        channelId
      });
    }

    // Remove socket listeners
    removeSocketListeners();

    // Clear state
    setParticipants([]);
    setRemoteVideoStreams(new Map());
    setError(null);
    setIsConnecting(false);
  }, [localAudioStream, localVideoStream, channelId, user, isScreenSharing]);

  /**
   * Toggle microphone mute
   */
  const toggleMute = useCallback(() => {
    if (localAudioStream) {
      const audioTrack = localAudioStream.getAudioTracks()[0];
      if (audioTrack) {
        const newMutedState = audioTrack.enabled; // toggles to !enabled
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(newMutedState);

        // Notify SFU if in SFU mode
        if (sfuTopology === 'sfu' && sfu.isInitialized) {
          if (newMutedState) {
            sfu.pauseProducer('audio');
          } else {
            sfu.resumeProducer('audio');
          }
        }

        // Notify other participants
        if (socketService.socket && channelId) {
          socketService.socket.emit('voice:mute-status', {
            channelId,
            isMuted: newMutedState
          });
        }
      }
    }
  }, [localAudioStream, channelId, sfuTopology, sfu]);

  /**
   * Toggle video camera
   */
  const toggleVideo = useCallback(async () => {
    try {
      if (isVideoEnabled) {
        // Disable video
        if (localVideoStream) {
          const videoTrack = localVideoStream.getVideoTracks()[0];
          if (videoTrack) {
            videoTrack.stop();
            
            // Remove video track from all peer connections
            peerConnections.current.forEach((pc) => {
              const sender = pc.getSenders().find(s => s.track?.kind === 'video');
              if (sender) {
                pc.removeTrack(sender);
              }
            });
          }
        }
        setIsVideoEnabled(false);
        setLocalVideoStream(null);
        
        // Notify other participants
        if (socketService.socket && channelId) {
          socketService.socket.emit('voice:video-status', {
            channelId,
            isVideoEnabled: false
          });
        }
        
        toast.success('Video disabled');
      } else {
        // Enable video
        const constraints = {
          video: {
            deviceId: selectedVideoInput ? { exact: selectedVideoInput } : undefined,
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30, max: 30 }
          }
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        setLocalVideoStream(stream);
        setIsVideoEnabled(true);

        // Add video track to all peer connections and renegotiate
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          for (const [userId, pc] of peerConnections.current.entries()) {
            try {
              // Add the video track
              pc.addTrack(videoTrack, stream);
              
              // Create new offer to renegotiate
              const offer = await pc.createOffer();
              const modifiedOffer = {
                ...offer,
                sdp: modifySDP(offer.sdp, true)
              };
              await pc.setLocalDescription(modifiedOffer);
              
              // Send the new offer
              if (socketService.socket) {
                socketService.socket.emit('voice:offer', {
                  channelId,
                  offer: modifiedOffer,
                  targetUserId: userId
                });
              }
              
              console.log('[useVoiceRoom] 📹 Video track added and renegotiation started for:', userId);
            } catch (err) {
              console.error('[useVoiceRoom] Error adding video track to peer:', userId, err);
            }
          }
        }

        // Notify other participants
        if (socketService.socket && channelId) {
          socketService.socket.emit('voice:video-status', {
            channelId,
            isVideoEnabled: true
          });
        }

        toast.success('Video enabled');
      }
    } catch (err) {
      console.error('Error toggling video:', err);
      toast.error('Failed to toggle video');
      setError('Failed to toggle video: ' + err.message);
    }
  }, [isVideoEnabled, localVideoStream, channelId, selectedVideoInput]);

  /**
   * Toggle speaker (mute all remote audio)
   */
  const toggleSpeaker = useCallback(() => {
    const newSpeakerStatus = !speakerEnabled;
    setSpeakerEnabled(newSpeakerStatus);

    // Mute/unmute all remote audio elements
    participants.forEach(participant => {
      audioManager.setMuted(participant.userId, !newSpeakerStatus);
    });
  }, [speakerEnabled, participants]);

  /**
   * Switch audio input device
   */
  const switchAudioInput = useCallback(async (deviceId) => {
    try {
      setSelectedAudioInput(deviceId);

      // If already in a call, restart the stream with new device
      if (localAudioStream && channelId) {
        // Stop current stream
        localAudioStream.getTracks().forEach(track => track.stop());

        // Get new stream with selected device
        const constraints = {
          audio: {
            deviceId: { exact: deviceId },
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            sampleRate: 48000
          },
          video: false
        };

        const newStream = await navigator.mediaDevices.getUserMedia(constraints);
        setLocalAudioStream(newStream);

        // Update audio analysis
        setupAudioAnalysis(newStream);

        // Replace tracks in all peer connections
        const audioTrack = newStream.getAudioTracks()[0];
        peerConnections.current.forEach((pc) => {
          const sender = pc.getSenders().find(s => s.track?.kind === 'audio');
          if (sender) {
            sender.replaceTrack(audioTrack);
          }
        });

        toast.success('Microphone switched');
      }
    } catch (err) {
      console.error('Error switching audio input:', err);
      toast.error('Failed to switch microphone');
      setError('Failed to switch microphone: ' + err.message);
    }
  }, [localAudioStream, channelId]);

  /**
   * Switch audio output device
   */
  const switchAudioOutput = useCallback(async (deviceId) => {
    try {
      setSelectedAudioOutput(deviceId);

      // Update all audio elements to use new output device
      participants.forEach(participant => {
        const audioElement = audioManager.getAudioElement(participant.userId);
        if (audioElement && audioElement.setSinkId) {
          audioElement.setSinkId(deviceId).catch(err => {
            console.error('Error setting sink ID:', err);
          });
        }
      });

      toast.success('Speaker switched');
    } catch (err) {
      console.error('Error switching audio output:', err);
      toast.error('Failed to switch speaker');
    }
  }, [participants]);

  /**
   * Setup audio analysis for speaking detection
   */
  const setupAudioAnalysis = (stream) => {
    try {
      audioContext.current = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioContext.current.createMediaStreamSource(stream);
      analyserNode.current = audioContext.current.createAnalyser();
      analyserNode.current.fftSize = 256;
      source.connect(analyserNode.current);

      // Start checking for speaking
      startSpeakingDetection();
    } catch (err) {
      console.error('Error setting up audio analysis:', err);
    }
  };

  /**
   * Modify SDP to set bandwidth constraints and codec preferences for stable video
   */
  const modifySDP = (sdp, isVideo = true) => {
    if (!isVideo) return sdp;

    let modifiedSDP = sdp;

    // Set bandwidth constraints for video (in kbps)
    // This prevents aggressive bitrate changes that cause flickering
    const videoBandwidth = 2500; // 2.5 Mbps max for stable HD video
    const minVideoBandwidth = 500; // 500 kbps minimum

    // Add bandwidth constraints to video media section
    modifiedSDP = modifiedSDP.replace(
      /(m=video.*\r\n)/g,
      `$1b=AS:${videoBandwidth}\r\nb=TIAS:${videoBandwidth * 1000}\r\n`
    );

    // Prefer VP9 codec for better quality and stability
    // VP9 has better compression and handles bandwidth changes more gracefully
    const vp9Payload = modifiedSDP.match(/a=rtpmap:(\d+) VP9/);
    if (vp9Payload) {
      const vp9PayloadType = vp9Payload[1];
      modifiedSDP = modifiedSDP.replace(
        /(m=video \d+ [^\r\n]+)/,
        (match) => {
          const parts = match.split(' ');
          const payloads = parts.slice(3);
          // Move VP9 to front
          const reordered = [vp9PayloadType, ...payloads.filter(p => p !== vp9PayloadType)];
          return `${parts.slice(0, 3).join(' ')} ${reordered.join(' ')}`;
        }
      );
    }

    // Add video quality parameters to reduce flickering
    // These parameters help maintain consistent quality
    if (modifiedSDP.includes('VP9')) {
      modifiedSDP = modifiedSDP.replace(
        /(a=rtpmap:\d+ VP9.*\r\n)/,
        `$1a=fmtp:${vp9Payload ? vp9Payload[1] : '96'} x-google-min-bitrate=${minVideoBandwidth};x-google-max-bitrate=${videoBandwidth};x-google-start-bitrate=1000\r\n`
      );
    }

    return modifiedSDP;
  };

  /**
   * Start detecting when user is speaking
   */
  const startSpeakingDetection = () => {
    if (speakingCheckInterval.current) return;

    speakingCheckInterval.current = setInterval(() => {
      if (!analyserNode.current) return;

      const bufferLength = analyserNode.current.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyserNode.current.getByteFrequencyData(dataArray);

      // Calculate average volume
      const average = dataArray.reduce((a, b) => a + b) / bufferLength / 255;
      const isSpeaking = average > SPEAKING_THRESHOLD;

      // Update local participant speaking status
      if (socketService.socket && channelId && !isMuted) {
        socketService.socket.emit('voice:speaking-status', {
          channelId,
          isSpeaking
        });
      }
    }, SPEAKING_INTERVAL);
  };

  /**
   * Setup socket event listeners
   */
  const setupSocketListeners = () => {
    if (!socketService.socket) return;

    socketService.socket.on('voice:joined', handleVoiceJoined);
    socketService.socket.on('voice:user-joined', handleUserJoined);
    socketService.socket.on('voice:user-left', handleUserLeft);
    socketService.socket.on('voice:offer', handleOffer);
    socketService.socket.on('voice:answer', handleAnswer);
    socketService.socket.on('voice:ice-candidate', handleIceCandidate);
    socketService.socket.on('voice:user-muted', handleMuteStatus);
    socketService.socket.on('voice:speaking-status', handleSpeakingStatus);
    socketService.socket.on('voice:video-status', handleVideoStatus);
    socketService.socket.on('webrtc:screen-share-started', handleScreenShareStarted);
    socketService.socket.on('webrtc:screen-share-stopped', handleScreenShareStopped);
    socketService.socket.on('webrtc:admin-force-stop-screenshare', handleAdminForceStopScreenShare);
  };

  /**
   * Remove socket event listeners
   */
  const removeSocketListeners = () => {
    if (!socketService.socket) return;

    socketService.socket.off('voice:joined', handleVoiceJoined);
    socketService.socket.off('voice:user-joined', handleUserJoined);
    socketService.socket.off('voice:user-left', handleUserLeft);
    socketService.socket.off('voice:offer', handleOffer);
    socketService.socket.off('voice:answer', handleAnswer);
    socketService.socket.off('voice:ice-candidate', handleIceCandidate);
    socketService.socket.off('voice:user-muted', handleMuteStatus);
    socketService.socket.off('voice:speaking-status', handleSpeakingStatus);
    socketService.socket.off('voice:video-status', handleVideoStatus);
    socketService.socket.off('webrtc:screen-share-started', handleScreenShareStarted);
    socketService.socket.off('webrtc:screen-share-stopped', handleScreenShareStopped);
    socketService.socket.off('webrtc:admin-force-stop-screenshare', handleAdminForceStopScreenShare);
  };

  /**
   * Handle successful join with existing participants
   */
  const handleVoiceJoined = ({ channel, participants: channelParticipants, connectedUsers }) => {
    console.log('[useVoiceRoom] Successfully joined voice channel', {
      channelId: channel?._id,
      participantCount: channelParticipants?.length,
      connectedCount: connectedUsers?.length
    });

    const myId = String(user?._id || user?.id || '');
    const myName = user?.name || user?.handle || 'Me';
    const myAvatar = user?.avatar;

    const participantMap = new Map();

    // 1. Always add self first
    if (myId) {
      participantMap.set(myId, {
        userId: myId,
        userName: myName,
        avatar: myAvatar,
        isSelf: true,
        isMuted: isMuted,
        isSpeaking: false,
        hasVideo: isVideoEnabled,
        stream: localAudioStreamRef.current
      });
    }

    // 2. Add existing connected WebRTC users / channel participants
    const userList = (connectedUsers && connectedUsers.length > 0) ? connectedUsers : (channelParticipants || []);
    userList.forEach(u => {
      const rawUser = u.user || u;
      const uId = String(rawUser.userId || rawUser._id || rawUser.id || u.userId || u._id || u.id || '');
      if (uId && uId !== myId && !participantMap.has(uId)) {
        participantMap.set(uId, {
          userId: uId,
          userName: rawUser.userName || rawUser.name || rawUser.handle || u.userName || 'Participant',
          avatar: rawUser.avatar || u.avatar,
          isSelf: false,
          isMuted: Boolean(u.isMuted),
          isSpeaking: Boolean(u.isSpeaking),
          hasVideo: Boolean(u.hasVideo),
          stream: null
        });
      }
    });

    console.log('[useVoiceRoom] Initialized participants list:', Array.from(participantMap.values()));
    setParticipants(Array.from(participantMap.values()));
  };

  /**
   * Handle new user joining the room
   */
  const handleUserJoined = async ({ userId, userName, avatar, participants: allParticipants }) => {
    const myId = String(user?._id || user?.id || '');
    const targetId = String(userId || '');
    if (!targetId || targetId === myId) return; // Skip self

    console.log('[useVoiceRoom] User joined event received:', { userId: targetId, userName, avatar });

    try {
      // Upsert participant into state list
      setParticipants(prev => {
        const exists = prev.some(p => String(p.userId) === targetId);
        if (exists) {
          return prev.map(p => String(p.userId) === targetId ? { ...p, userName: userName || p.userName, avatar: avatar || p.avatar } : p);
        }
        return [...prev, {
          userId: targetId,
          userName: userName || 'Participant',
          avatar,
          stream: null,
          isMuted: false,
          isSpeaking: false,
          hasVideo: false
        }];
      });

      // Check if peer connection already exists
      if (peerConnections.current.has(userId)) {
        const existingPc = peerConnections.current.get(userId);
        const state = existingPc.connectionState;
        
        console.log('[useVoiceRoom] Peer connection already exists for:', userId, 'state:', state);
        
        // Only recreate if connection is failed or closed
        if (state === 'failed' || state === 'closed') {
          console.log('[useVoiceRoom] Closing failed/closed peer connection:', state);
          existingPc.close();
          peerConnections.current.delete(userId);
          // Continue to create new connection below
        } else {
          // Connection exists and is good, skip
          console.log('[useVoiceRoom] Peer connection already exists in good state:', state);
          return;
        }
      }

      // Use polite/impolite pattern to avoid offer collision
      // Lower userId is "polite" and waits, higher userId is "impolite" and creates offer
      const isPolite = user._id < userId;
      
      if (isPolite) {
        console.log('[useVoiceRoom] Polite peer, creating peer connection but waiting for offer from:', userId);
        
        // Check for audio stream - use ref for immediate access
        const audioStream = localAudioStreamRef.current || localAudioStream;
        
        if (!audioStream) {
          console.error('[useVoiceRoom] ❌ No audio stream available for polite peer, skipping:', userId);
          return;
        }

        // Create peer connection for polite peer (will wait for offer)
        const peerConnection = new RTCPeerConnection(RTC_CONFIGURATION);
        peerConnections.current.set(userId, peerConnection);

        // Add local audio track
        const audioTracks = audioStream.getAudioTracks();
        console.log('[useVoiceRoom] 🎤 [Polite] Adding local audio tracks to peer connection:', {
          userId,
          trackCount: audioTracks.length,
          tracks: audioTracks.map(t => ({
            id: t.id,
            label: t.label,
            enabled: t.enabled,
            muted: t.muted,
            readyState: t.readyState
          }))
        });
        audioTracks.forEach(track => {
          const sender = peerConnection.addTrack(track, audioStream);
          console.log('[useVoiceRoom] 🎤 [Polite] Added audio track, sender:', {
            trackId: sender.track?.id,
            trackKind: sender.track?.kind
          });
        });
        
        // Add local video track if enabled
        if (isVideoEnabled && localVideoStream) {
          localVideoStream.getVideoTracks().forEach(track => {
            peerConnection.addTrack(track, localVideoStream);
          });
        }

        // Handle remote stream
        peerConnection.ontrack = (event) => {
          const stream = event.streams[0];
          const track = event.track;
          
          console.log('[useVoiceRoom] [Polite] Received remote track:', {
            kind: track.kind,
            from: userId,
            trackId: track.id,
            enabled: track.enabled,
            muted: track.muted,
            readyState: track.readyState,
            streamId: stream.id,
            streamAudioTracks: stream.getAudioTracks().length,
            streamVideoTracks: stream.getVideoTracks().length
          });
          
          if (track.kind === 'audio') {
            console.log('[useVoiceRoom] 🔊 [Polite] Playing audio stream for:', userId);
            audioManager.playStream(userId, stream);
          } else if (track.kind === 'video') {
            console.log('[useVoiceRoom] 📹 [Polite] Storing video stream for:', userId);
            
            // Monitor track state
            track.onended = () => {
              console.log('[useVoiceRoom] ⚠️ Video track ended for:', userId);
            };
            
            track.onmute = () => {
              console.log('[useVoiceRoom] ⚠️ Video track muted for:', userId);
            };
            
            track.onunmute = () => {
              console.log('[useVoiceRoom] ✅ Video track unmuted for:', userId);
            };
            
            // Check if this user is screen sharing
            // Use a ref or check participants to see if they're sharing
            setRemoteVideoStreams(prev => {
              const newMap = new Map(prev);
              // Store at both keys - regular and screen share
              // The UI will decide which one to use based on screenShareUserId
              newMap.set(userId, stream);
              newMap.set(`${userId}-screen`, stream);
              console.log('[useVoiceRoom] 📹 Video stream stored at both keys, Map size:', newMap.size);
              return newMap;
            });
          }
          
          setParticipants(prev => {
            const targetId = String(userId);
            const exists = prev.some(p => String(p.userId) === targetId);
            if (exists) {
              return prev.map(p => 
                String(p.userId) === targetId 
                  ? { ...p, stream, hasVideo: track.kind === 'video' || p.hasVideo, avatar: avatar || p.avatar }
                  : p
              );
            }
            return [...prev, {
              userId: targetId,
              userName: userName || 'Participant',
              avatar,
              stream,
              hasVideo: track.kind === 'video',
              isMuted: false,
              isSpeaking: false
            }];
          });
        };

        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
          if (event.candidate && socketService.socket) {
            socketService.socket.emit('voice:ice-candidate', {
              channelId,
              candidate: event.candidate,
              targetUserId: userId
            });
          }
        };

        // Handle connection state changes
        peerConnection.onconnectionstatechange = () => {
          console.log('[useVoiceRoom] [Polite] Connection state changed:', {
            userId,
            connectionState: peerConnection.connectionState
          });
          
          if (peerConnection.connectionState === 'connected') {
            console.log('[useVoiceRoom] ✅ [Polite] Peer connection established with:', userId);
          } else if (peerConnection.connectionState === 'failed') {
            console.error('[useVoiceRoom] ❌ [Polite] Connection failed with:', userId);
            setError(`Connection failed with ${userName}`);
          }
        };

        // Polite peer waits for offer, doesn't create one
        console.log('[useVoiceRoom] [Polite] Peer connection created, waiting for offer from:', userId);
        return;
      }

      // Impolite peer: create offer and send it
      console.log('[useVoiceRoom] Impolite peer, creating offer for:', userId);

      // Check for audio stream - use ref for immediate access
      const audioStream = localAudioStreamRef.current || localAudioStream;
      
      if (!audioStream) {
        console.error('[useVoiceRoom] ❌ No audio stream available for impolite peer, skipping:', userId);
        return;
      }

      // Create peer connection for this user
      const peerConnection = new RTCPeerConnection(RTC_CONFIGURATION);
      peerConnections.current.set(userId, peerConnection);

      // Add local audio track to connection
      const audioTracks = audioStream.getAudioTracks();
      console.log('[useVoiceRoom] 🎤 [Impolite] Adding local audio tracks to peer connection:', {
        userId,
        trackCount: audioTracks.length,
        tracks: audioTracks.map(t => ({
          id: t.id,
          label: t.label,
          enabled: t.enabled,
          muted: t.muted,
          readyState: t.readyState
        }))
      });
      audioTracks.forEach(track => {
        const sender = peerConnection.addTrack(track, audioStream);
        console.log('[useVoiceRoom] 🎤 [Impolite] Added audio track, sender:', {
          trackId: sender.track?.id,
          trackKind: sender.track?.kind
        });
      });
      
      // Add local video track if enabled
      if (isVideoEnabled && localVideoStream) {
        localVideoStream.getVideoTracks().forEach(track => {
          peerConnection.addTrack(track, localVideoStream);
        });
      }

      // Handle remote stream
      peerConnection.ontrack = (event) => {
        const stream = event.streams[0];
        const track = event.track;
        
        console.log('[useVoiceRoom] [Impolite] Received remote track:', {
          kind: track.kind,
          from: userId,
          trackId: track.id,
          enabled: track.enabled,
          muted: track.muted,
          readyState: track.readyState,
          streamId: stream.id,
          streamAudioTracks: stream.getAudioTracks().length,
          streamVideoTracks: stream.getVideoTracks().length
        });
        
        if (track.kind === 'audio') {
          console.log('[useVoiceRoom] 🔊 [Impolite] Playing audio stream for:', userId);
          audioManager.playStream(userId, stream);
        } else if (track.kind === 'video') {
          console.log('[useVoiceRoom] 📹 [Impolite] Storing video stream for:', userId);
          
          // Monitor track state
          track.onended = () => {
            console.log('[useVoiceRoom] ⚠️ Video track ended for:', userId);
          };
          
          track.onmute = () => {
            console.log('[useVoiceRoom] ⚠️ Video track muted for:', userId);
          };
          
          track.onunmute = () => {
            console.log('[useVoiceRoom] ✅ Video track unmuted for:', userId);
          };
          
          // Store at both keys - regular and screen share
          // The UI will decide which one to use based on screenShareUserId
          setRemoteVideoStreams(prev => {
            const newMap = new Map(prev);
            newMap.set(userId, stream);
            newMap.set(`${userId}-screen`, stream);
            console.log('[useVoiceRoom] 📹 Video stream stored at both keys, Map size:', newMap.size);
            return newMap;
          });
        }
        
        setParticipants(prev => 
          prev.map(p => 
            p.userId === userId 
              ? { ...p, stream, hasVideo: track.kind === 'video' || p.hasVideo, avatar: avatar || p.avatar }
              : p
          )
        );
      };

      // Handle ICE candidates
      peerConnection.onicecandidate = (event) => {
        if (event.candidate && socketService.socket) {
          socketService.socket.emit('voice:ice-candidate', {
            channelId,
            candidate: event.candidate,
            targetUserId: userId
          });
        }
      };

      // Handle connection state changes
      peerConnection.onconnectionstatechange = () => {
        console.log('[useVoiceRoom] [Impolite] Connection state changed:', {
          userId,
          connectionState: peerConnection.connectionState
        });
        
        if (peerConnection.connectionState === 'connected') {
          console.log('[useVoiceRoom] ✅ [Impolite] Peer connection established with:', userId);
        } else if (peerConnection.connectionState === 'failed') {
          console.error('[useVoiceRoom] ❌ [Impolite] Connection failed with:', userId);
          setError(`Connection failed with ${userName}`);
        }
      };

      // Create and send offer
      const offer = await peerConnection.createOffer();
      
      // Modify SDP to add bandwidth constraints and codec preferences
      const modifiedOffer = {
        ...offer,
        sdp: modifySDP(offer.sdp, isVideoEnabled)
      };
      
      await peerConnection.setLocalDescription(modifiedOffer);

      if (socketService.socket) {
        socketService.socket.emit('voice:offer', {
          channelId,
          offer: modifiedOffer,
          targetUserId: userId
        });
      }

      console.log('[useVoiceRoom] [Impolite] Offer sent to:', userId);

    } catch (err) {
      console.error('Error handling user joined:', err);
      setError('Failed to connect to user: ' + err.message);
    }
  };

  /**
   * Handle user leaving the room
   */
  const handleUserLeft = ({ userId }) => {
    // Stop audio playback
    audioManager.stopStream(userId);
    
    // Close and remove peer connection
    const peerConnection = peerConnections.current.get(userId);
    if (peerConnection) {
      peerConnection.close();
      peerConnections.current.delete(userId);
    }

    // Remove from participants
    setParticipants(prev => prev.filter(p => p.userId !== userId));
  };

  /**
   * Handle incoming WebRTC offer
   */
  const handleOffer = async ({ offer, fromUserId, fromUserName, fromUserAvatar, isScreenShare }) => {
    console.log('[useVoiceRoom] Received offer from:', fromUserId, 'isScreenShare:', isScreenShare);
    
    try {
      // Handle screen share offers separately
      if (isScreenShare) {
        return await handleScreenShareOffer({ offer, fromUserId, fromUserName });
      }

      let peerConnection = peerConnections.current.get(fromUserId);

      // Create peer connection if it doesn't exist
      if (!peerConnection) {
        console.log('[useVoiceRoom] Creating new peer connection for:', fromUserId);
        peerConnection = new RTCPeerConnection(RTC_CONFIGURATION);
        peerConnections.current.set(fromUserId, peerConnection);

        // Add local audio track
        if (localAudioStream) {
          localAudioStream.getAudioTracks().forEach(track => {
            peerConnection.addTrack(track, localAudioStream);
          });
        }
        
        // Add local video track if enabled
        if (isVideoEnabled && localVideoStream) {
          localVideoStream.getVideoTracks().forEach(track => {
            peerConnection.addTrack(track, localVideoStream);
          });
        }

        // Handle remote stream
        peerConnection.ontrack = (event) => {
          const stream = event.streams[0];
          const track = event.track;
          
          console.log('[useVoiceRoom] Received remote track:', track.kind, 'from:', fromUserId);
          
          if (track.kind === 'audio') {
            // Play the audio stream
            console.log('[useVoiceRoom] 🔊 Playing audio stream for:', fromUserId);
            audioManager.playStream(fromUserId, stream);
          } else if (track.kind === 'video') {
            // Store video stream at both keys
            console.log('[useVoiceRoom] 📹 Storing video stream for:', fromUserId);
            setRemoteVideoStreams(prev => {
              const newMap = new Map(prev);
              newMap.set(fromUserId, stream);
              newMap.set(`${fromUserId}-screen`, stream);
              return newMap;
            });
          }
          
          setParticipants(prev => {
            const exists = prev.find(p => p.userId === fromUserId);
            if (exists) {
              return prev.map(p => 
                p.userId === fromUserId 
                  ? { ...p, stream, hasVideo: track.kind === 'video' || p.hasVideo, avatar: fromUserAvatar || p.avatar }
                  : p
              );
            }
            // Add participant with avatar if they don't exist yet
            return [...prev, {
              userId: fromUserId,
              userName: fromUserName,
              avatar: fromUserAvatar,
              stream,
              isMuted: false,
              isSpeaking: false,
              hasVideo: track.kind === 'video'
            }];
          });
        };

        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
          if (event.candidate && socketService.socket) {
            socketService.socket.emit('voice:ice-candidate', {
              channelId,
              candidate: event.candidate,
              targetUserId: fromUserId
            });
          }
        };

        // Handle connection state changes
        peerConnection.onconnectionstatechange = () => {
          console.log('[useVoiceRoom] Connection state:', peerConnection.connectionState, 'for user:', fromUserId);
        };
      }

      // Check current signaling state
      const currentState = peerConnection.signalingState;
      console.log('[useVoiceRoom] Current signaling state:', currentState);
      
      // Handle offer collision using perfect negotiation pattern
      // If we're in have-local-offer state, we have a collision
      if (currentState === 'have-local-offer') {
        console.log('[useVoiceRoom] ⚠️ Offer collision detected! Implementing polite peer behavior...');
        
        // Determine who is "polite" based on user ID comparison
        // The peer with the smaller ID is polite and rolls back their offer
        const isPolite = user._id < fromUserId;
        
        if (isPolite) {
          console.log('[useVoiceRoom] 🤝 We are polite peer, rolling back our offer...');
          
          // Rollback by setting remote description with type 'rollback' first
          try {
            await peerConnection.setLocalDescription({ type: 'rollback' });
            console.log('[useVoiceRoom] ✅ Rolled back local offer, state now:', peerConnection.signalingState);
          } catch (rollbackErr) {
            console.warn('[useVoiceRoom] Rollback failed (might already be stable):', rollbackErr.message);
          }
          
          // Now set remote offer and create answer
          await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
          console.log('[useVoiceRoom] ✅ Set remote description, state now:', peerConnection.signalingState);
          
          const answer = await peerConnection.createAnswer();
          await peerConnection.setLocalDescription(answer);
          console.log('[useVoiceRoom] ✅ Set local answer, state now:', peerConnection.signalingState);

          // Send answer
          if (socketService.socket) {
            socketService.socket.emit('voice:answer', {
              channelId,
              answer,
              targetUserId: fromUserId
            });
          }
          
          console.log('[useVoiceRoom] ✅ Sent answer to:', fromUserId, '(after rollback)');
        } else {
          console.log('[useVoiceRoom] 💪 We are impolite peer, ignoring incoming offer');
          // Impolite peer ignores the incoming offer and waits for answer to their offer
          return;
        }
      } else if (currentState === 'stable') {
        // Normal case: we're in stable state, can accept offer
        console.log('[useVoiceRoom] ✅ In stable state, accepting offer');
        
        await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
        console.log('[useVoiceRoom] ✅ Set remote description, state now:', peerConnection.signalingState);
        
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        console.log('[useVoiceRoom] ✅ Set local answer, state now:', peerConnection.signalingState);

        // Send answer
        if (socketService.socket) {
          socketService.socket.emit('voice:answer', {
            channelId,
            answer,
            targetUserId: fromUserId
          });
        }
        
        console.log('[useVoiceRoom] ✅ Sent answer to:', fromUserId);
      } else if (currentState === 'have-remote-offer') {
        // Already have a remote offer, this might be a duplicate
        console.log('[useVoiceRoom] ⚠️ Already have remote offer, creating answer anyway');
        
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        console.log('[useVoiceRoom] ✅ Set local answer, state now:', peerConnection.signalingState);

        // Send answer
        if (socketService.socket) {
          socketService.socket.emit('voice:answer', {
            channelId,
            answer,
            targetUserId: fromUserId
          });
        }
        
        console.log('[useVoiceRoom] ✅ Sent answer to:', fromUserId);
      } else {
        console.warn('[useVoiceRoom] ⚠️ Cannot handle offer in state:', currentState);
        // If in wrong state, close and recreate connection
        console.log('[useVoiceRoom] 🔄 Closing and recreating peer connection...');
        peerConnection.close();
        peerConnections.current.delete(fromUserId);
        
        // Recreate and try again
        const newPc = new RTCPeerConnection(RTC_CONFIGURATION);
        peerConnections.current.set(fromUserId, newPc);
        
        // Add tracks
        if (localAudioStream) {
          localAudioStream.getAudioTracks().forEach(track => {
            newPc.addTrack(track, localAudioStream);
          });
        }
        if (isVideoEnabled && localVideoStream) {
          localVideoStream.getVideoTracks().forEach(track => {
            newPc.addTrack(track, localVideoStream);
          });
        }
        
        // Setup handlers (reuse same logic)
        newPc.ontrack = peerConnection.ontrack;
        newPc.onicecandidate = peerConnection.onicecandidate;
        newPc.onconnectionstatechange = peerConnection.onconnectionstatechange;
        
        // Now handle the offer
        await newPc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await newPc.createAnswer();
        await newPc.setLocalDescription(answer);

        if (socketService.socket) {
          socketService.socket.emit('voice:answer', {
            channelId,
            answer,
            targetUserId: fromUserId
          });
        }
        
        console.log('[useVoiceRoom] ✅ Sent answer to:', fromUserId, '(after recreation)');
      }

      // Add to participants list if not already there (with avatar)
      setParticipants(prev => {
        const exists = prev.find(p => p.userId === fromUserId);
        if (!exists) {
          return [...prev, {
            userId: fromUserId,
            userName: fromUserName,
            avatar: fromUserAvatar,
            stream: null,
            isMuted: false,
            isSpeaking: false,
            hasVideo: false
          }];
        }
        return prev;
      });

    } catch (err) {
      console.error('[useVoiceRoom] Error handling offer:', err);
      setError('Failed to process connection offer: ' + err.message);
    }
  };

  /**
   * Handle incoming screen share offer
   */
  const handleScreenShareOffer = async ({ offer, fromUserId, fromUserName }) => {
    console.log('[useVoiceRoom] Handling screen share offer from:', fromUserId);
    
    try {
      let peerConnection = screenSharePeerConnections.current.get(fromUserId);

      // Create peer connection if it doesn't exist
      if (!peerConnection) {
        peerConnection = new RTCPeerConnection(RTC_CONFIGURATION);
        screenSharePeerConnections.current.set(fromUserId, peerConnection);

        // Handle remote screen share stream
        peerConnection.ontrack = (event) => {
          const stream = event.streams[0];
          console.log('[useVoiceRoom] Received remote screen share stream from:', fromUserId);
          
          // Store screen share stream with special key
          setRemoteVideoStreams(prev => {
            const newMap = new Map(prev);
            newMap.set(`${fromUserId}-screen`, stream);
            return newMap;
          });
          
          // Set screen share user ID
          setScreenShareUserId(fromUserId);
        };

        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
          if (event.candidate && socketService.socket) {
            socketService.socket.emit('voice:ice-candidate', {
              channelId,
              candidate: event.candidate,
              targetUserId: fromUserId,
              isScreenShare: true
            });
          }
        };
      }

      // Set remote description and create answer
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      // Send answer
      if (socketService.socket) {
        socketService.socket.emit('voice:answer', {
          channelId,
          answer,
          targetUserId: fromUserId,
          isScreenShare: true
        });
      }

      console.log('[useVoiceRoom] Sent screen share answer to:', fromUserId);
    } catch (err) {
      console.error('[useVoiceRoom] Error handling screen share offer:', err);
      toast.error('Failed to receive screen share');
    }
  };

  /**
   * Handle incoming WebRTC answer
   */
  const handleAnswer = async ({ answer, fromUserId, isScreenShare }) => {
    try {
      const peerConnection = isScreenShare 
        ? screenSharePeerConnections.current.get(fromUserId)
        : peerConnections.current.get(fromUserId);
        
      if (!peerConnection) {
        console.warn('[useVoiceRoom] No peer connection found for answer from:', fromUserId);
        return;
      }

      const state = peerConnection.signalingState;
      console.log('[useVoiceRoom] Peer connection state before setting answer:', state);

      // Only set remote description if we're in the correct state
      if (state === 'have-local-offer') {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
        console.log('[useVoiceRoom] Set remote description from answer:', fromUserId);
      } else if (state === 'stable') {
        // Ignore answer if we're already stable (renegotiation completed or collision resolved)
        console.log('[useVoiceRoom] Ignoring answer in stable state (already completed):', fromUserId);
      } else {
        console.warn('[useVoiceRoom] Cannot set answer in state:', state, 'from:', fromUserId);
      }
    } catch (err) {
      // Silently ignore InvalidStateError - connection likely already completed
      if (err.name === 'InvalidStateError') {
        console.log('[useVoiceRoom] Answer arrived after connection already stable, ignoring:', fromUserId);
      } else {
        console.error('[useVoiceRoom] Error handling answer:', err);
      }
    }
  };

  /**
   * Handle incoming ICE candidate
   */
  const handleIceCandidate = async ({ candidate, fromUserId, isScreenShare }) => {
    try {
      const peerConnection = isScreenShare
        ? screenSharePeerConnections.current.get(fromUserId)
        : peerConnections.current.get(fromUserId);
        
      if (peerConnection) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      }
    } catch (err) {
      console.error('Error handling ICE candidate:', err);
    }
  };

  /**
   * Handle mute status updates from other participants
   */
  const handleMuteStatus = ({ userId, isMuted }) => {
    setParticipants(prev => 
      prev.map(p => 
        p.userId === userId 
          ? { ...p, isMuted }
          : p
      )
    );
  };

  /**
   * Handle speaking status updates from other participants
   */
  const handleSpeakingStatus = ({ userId, isSpeaking }) => {
    setParticipants(prev => 
      prev.map(p => 
        p.userId === userId 
          ? { ...p, isSpeaking }
          : p
      )
    );
  };

  /**
   * Handle video status updates from other participants
   */
  const handleVideoStatus = ({ userId, isVideoEnabled }) => {
    setParticipants(prev => 
      prev.map(p => 
        p.userId === userId 
          ? { ...p, hasVideo: isVideoEnabled }
          : p
      )
    );
  };

  /**
   * Handle screen share started by another user
   */
  const handleScreenShareStarted = ({ userId }) => {
    console.log('[useVoiceRoom] 🖥️ Screen share started by:', userId);
    setScreenShareUserId(userId);
    
    // The screen share track will arrive via ontrack event
    // We'll handle it there by checking if screenShareUserId is set
    
    const participant = participants.find(p => p.userId === userId);
    const userName = participant?.userName || 'Someone';
    toast(`${userName} started sharing screen`, { icon: '🖥️', duration: 3000 });
  };

  /**
   * Handle screen share stopped by another user
   */
  const handleScreenShareStopped = ({ userId }) => {
    console.log('[useVoiceRoom] 🖥️ Screen share stopped by:', userId);
    if (screenShareUserId === userId) {
      setScreenShareUserId(null);
      
      // Remove the screen share stream from remoteVideoStreams
      setRemoteVideoStreams(prev => {
        const newMap = new Map(prev);
        newMap.delete(`${userId}-screen`);
        console.log('[useVoiceRoom] 🖥️ Removed screen share stream for user:', userId);
        return newMap;
      });
      
      // Close the screen share peer connection
      const screenSharePc = screenSharePeerConnections.current.get(userId);
      if (screenSharePc) {
        screenSharePc.close();
        screenSharePeerConnections.current.delete(userId);
        console.log('[useVoiceRoom] 🖥️ Closed screen share peer connection for user:', userId);
      }
      
      toast('Screen sharing stopped', { icon: '🖥️' });
    }
  };

  const handleAdminForceStopScreenShare = useCallback(({ adminId }) => {
    console.log('[useVoiceRoom] 🛑 Admin force stopped screen share');
    // If I am the one sharing, stop my local stream gracefully
    stopScreenShare();
  }, []);

  /**
   * Start screen sharing
   */
  const startScreenShare = useCallback(async () => {
    if (isScreenSharing) {
      toast.error('Already sharing screen');
      return;
    }

    try {
      // Check if getDisplayMedia is supported
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        toast.error('Screen sharing is not supported in your browser');
        setError('Screen sharing not supported');
        return;
      }

      console.log('[useVoiceRoom] 🖥️ Starting screen share...');

      // Show warning about not sharing the meeting tab
      toast('⚠️ Don\'t share this tab/window to avoid feedback loop!', {
        duration: 5000,
        icon: '⚠️',
        style: {
          background: '#f59e0b',
          color: '#fff'
        }
      });

      // Get screen share stream with constraints to prefer other windows/screens
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always',
          displaySurface: 'monitor', // Prefer monitor over window/browser
          logicalSurface: true
        },
        audio: false,
        preferCurrentTab: false // Hint to avoid current tab
      });

      const screenTrack = stream.getVideoTracks()[0];
      console.log('[useVoiceRoom] 🖥️ Screen share track obtained:', {
        id: screenTrack.id,
        label: screenTrack.label,
        enabled: screenTrack.enabled
      });

      setScreenShareStream(stream);
      setIsScreenSharing(true);
      setScreenShareUserId(user._id);

      // Handle when user stops sharing via browser UI
      screenTrack.onended = () => {
        console.log('[useVoiceRoom] 🖥️ Screen share track ended (user clicked stop)');
        stopScreenShare();
      };

      // Replace video track with screen share track in all existing peer connections
      console.log('[useVoiceRoom] 🖥️ Replacing video tracks in peer connections...');
      let replacedCount = 0;
      
      for (const [peerId, peerConnection] of peerConnections.current.entries()) {
        if (peerConnection && peerConnection.connectionState !== 'closed') {
          try {
            const senders = peerConnection.getSenders();
            const videoSender = senders.find(sender => sender.track?.kind === 'video');
            
            if (videoSender) {
              await videoSender.replaceTrack(screenTrack);
              console.log('[useVoiceRoom] ✅ Replaced video track with screen share for peer:', peerId);
              replacedCount++;
              
              // CRITICAL: Trigger renegotiation after replacing track
              const offer = await peerConnection.createOffer();
              await peerConnection.setLocalDescription(offer);
              
              if (socketService.socket) {
                socketService.socket.emit('voice:offer', {
                  channelId,
                  offer,
                  targetUserId: peerId
                });
              }
              console.log('[useVoiceRoom] 🖥️ Sent renegotiation offer for screen share to:', peerId);
            } else {
              // No video sender exists, add screen share track
              peerConnection.addTrack(screenTrack, stream);
              console.log('[useVoiceRoom] ✅ Added screen share track to peer:', peerId);
              replacedCount++;
              
              // Trigger renegotiation
              const offer = await peerConnection.createOffer();
              await peerConnection.setLocalDescription(offer);
              
              if (socketService.socket) {
                socketService.socket.emit('voice:offer', {
                  channelId,
                  offer,
                  targetUserId: peerId
                });
              }
              console.log('[useVoiceRoom] 🖥️ Sent offer with screen share track to:', peerId);
            }
          } catch (error) {
            console.error('[useVoiceRoom] ❌ Failed to replace track for peer:', peerId, error);
          }
        }
      }

      console.log('[useVoiceRoom] 🖥️ Screen share tracks replaced in', replacedCount, 'peer connections');

      // Notify other participants
      if (socketService.socket && channelId) {
        socketService.socket.emit('webrtc:screen-share-start', {
          channelId
        });
        console.log('[useVoiceRoom] 🖥️ Notified other participants about screen share');
      }

      toast.success('Screen sharing started');
    } catch (err) {
      console.error('[useVoiceRoom] ❌ Error starting screen share:', err);
      
      if (err.name === 'NotAllowedError') {
        toast.error('Screen sharing permission denied');
        setError('Screen sharing permission denied');
      } else if (err.name === 'NotFoundError') {
        toast.error('No screen available to share');
        setError('No screen available');
      } else {
        toast.error('Failed to start screen sharing');
        setError('Failed to start screen sharing: ' + err.message);
      }
      
      setIsScreenSharing(false);
      setScreenShareStream(null);
    }
  }, [isScreenSharing, channelId, user]);

  /**
   * Stop screen sharing
   */
  const stopScreenShare = useCallback(() => {
    if (!isScreenSharing) return;

    console.log('[useVoiceRoom] 🖥️ Stopping screen share...');

    // Stop screen share stream
    if (screenShareStream) {
      screenShareStream.getTracks().forEach(track => {
        track.stop();
        console.log('[useVoiceRoom] 🖥️ Stopped screen share track:', track.id);
      });
      setScreenShareStream(null);
    }

    // Restore camera video track in all peer connections
    const restoreCameraTracks = async () => {
      if (isVideoEnabled && localVideoStream) {
        console.log('[useVoiceRoom] 📹 Restoring camera video tracks...');
        const videoTrack = localVideoStream.getVideoTracks()[0];
        
        if (videoTrack) {
          let restoredCount = 0;
          
          for (const [peerId, peerConnection] of peerConnections.current.entries()) {
            if (peerConnection && peerConnection.connectionState !== 'closed') {
              try {
                const senders = peerConnection.getSenders();
                const videoSender = senders.find(sender => sender.track?.kind === 'video');
                
                if (videoSender) {
                  await videoSender.replaceTrack(videoTrack);
                  console.log('[useVoiceRoom] ✅ Restored camera track for peer:', peerId);
                  restoredCount++;
                  
                  // Trigger renegotiation
                  const offer = await peerConnection.createOffer();
                  await peerConnection.setLocalDescription(offer);
                  
                  if (socketService.socket) {
                    socketService.socket.emit('voice:offer', {
                      channelId,
                      offer,
                      targetUserId: peerId
                    });
                  }
                  console.log('[useVoiceRoom] 📹 Sent renegotiation offer to restore camera for:', peerId);
                }
              } catch (error) {
                console.error('[useVoiceRoom] ❌ Failed to restore camera track for peer:', peerId, error);
              }
            }
          }
          console.log('[useVoiceRoom] 📹 Camera tracks restored in', restoredCount, 'peer connections');
        }
      } else {
        console.log('[useVoiceRoom] 📹 No camera to restore (video disabled or no stream)');
      }
    };
    
    restoreCameraTracks();

    // Notify other participants
    if (socketService.socket && channelId) {
      socketService.socket.emit('webrtc:screen-share-stop', {
        channelId
      });
      console.log('[useVoiceRoom] 🖥️ Notified other participants that screen share stopped');
    }

    setIsScreenSharing(false);
    setScreenShareUserId(null);
    toast('Screen sharing stopped', { icon: '🖥️' });
  }, [isScreenSharing, screenShareStream, channelId, isVideoEnabled, localVideoStream]);

  /**
   * Create peer connection for screen sharing
   */
  const createScreenSharePeerConnection = async (targetUserId, stream) => {
    try {
      const peerConnection = new RTCPeerConnection(RTC_CONFIGURATION);
      screenSharePeerConnections.current.set(targetUserId, peerConnection);

      // Add screen share track to connection
      stream.getVideoTracks().forEach(track => {
        peerConnection.addTrack(track, stream);
      });

      // Handle ICE candidates
      peerConnection.onicecandidate = (event) => {
        if (event.candidate && socketService.socket) {
          socketService.socket.emit('voice:ice-candidate', {
            channelId,
            candidate: event.candidate,
            targetUserId,
            isScreenShare: true
          });
        }
      };

      // Create and send offer
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      if (socketService.socket) {
        socketService.socket.emit('voice:offer', {
          channelId,
          offer,
          targetUserId,
          isScreenShare: true
        });
      }
    } catch (err) {
      console.error('Error creating screen share peer connection:', err);
      toast.error('Failed to share screen with participant');
    }
  };

  // Calculate current audio level
  const getAudioLevel = useCallback(() => {
    if (!analyserNode.current) return 0;
    const bufferLength = analyserNode.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserNode.current.getByteFrequencyData(dataArray);
    return dataArray.reduce((a, b) => a + b) / bufferLength / 255;
  }, []);

  return {
    localAudioStream,
    localVideoStream,
    participants,
    isMuted,
    isVideoEnabled,
    speakerEnabled,
    isConnecting,
    error,
    audioDevices,
    videoDevices,
    selectedAudioInput,
    selectedAudioOutput,
    selectedVideoInput,
    analyserNode: analyserNode.current,
    isScreenSharing,
    screenShareStream,
    screenShareUserId,
    remoteVideoStreams,
    sfuTopology,
    sfuRemoteStreams: sfu.remoteStreams,
    sfuActiveSpeakerId: sfu.activeSpeakerPeerId,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    switchAudioInput,
    switchAudioOutput,
    enumerateAudioDevices,
    joinRoom,
    leaveRoom,
    startScreenShare,
    stopScreenShare
  };
};

export default useVoiceRoom;
