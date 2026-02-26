import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';
import audioManager from '../utils/audioManager';
import toast from 'react-hot-toast';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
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
    if (!channelId || !user) {
      setError('Missing channel ID or user information');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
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
          frameRate: { ideal: 30 }
        } : false
      };

      // Use selected devices if available
      if (selectedAudioInput) {
        constraints.audio.deviceId = { exact: selectedAudioInput };
      }
      if (options.enableVideo && selectedVideoInput) {
        constraints.video.deviceId = { exact: selectedVideoInput };
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints);

      setLocalAudioStream(stream);
      
      // Set video stream if enabled
      if (options.enableVideo) {
        setLocalVideoStream(stream);
        setIsVideoEnabled(true);
      }

      // Setup audio analysis
      setupAudioAnalysis(stream);

      // Setup socket listeners
      setupSocketListeners();

      // Join the voice channel room for real-time events
      if (socketService.socket) {
        socketService.socket.emit('voice-channel:join-room', channelId);
        
        // Also emit voice:join for WebRTC setup
        socketService.socket.emit('voice:join', { 
          channelId,
          hasVideo: options.enableVideo || false
        });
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

    // Close all peer connections
    peerConnections.current.forEach((pc) => {
      pc.close();
    });
    peerConnections.current.clear();

    // Close all screen share peer connections
    screenSharePeerConnections.current.forEach((pc) => {
      pc.close();
    });
    screenSharePeerConnections.current.clear();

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
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);

        // Notify other participants
        if (socketService.socket && channelId) {
          socketService.socket.emit('voice:mute-status', {
            channelId,
            isMuted: !audioTrack.enabled
          });
        }
      }
    }
  }, [localAudioStream, channelId]);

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
            frameRate: { ideal: 30 }
          }
        };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        setLocalVideoStream(stream);
        setIsVideoEnabled(true);

        // Add video track to all peer connections
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack) {
          peerConnections.current.forEach((pc) => {
            pc.addTrack(videoTrack, stream);
          });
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
  };

  /**
   * Handle successful join with existing participants
   */
  const handleVoiceJoined = ({ channel, participants, connectedUsers }) => {
    console.log('[useVoiceRoom] Successfully joined voice channel', {
      channelId: channel._id,
      participantCount: participants?.length,
      connectedCount: connectedUsers?.length
    });

    // connectedUsers are the users currently in WebRTC (not just in the meeting)
    // These are the users we need to establish peer connections with
    if (connectedUsers && connectedUsers.length > 0) {
      console.log('[useVoiceRoom] Found existing connected users:', connectedUsers);
      // The backend will send individual voice:user-joined events for each
      // so we don't need to do anything here
    }
  };

  /**
   * Handle new user joining the room
   */
  const handleUserJoined = async ({ userId, userName, participants: allParticipants }) => {
    if (userId === user._id) return; // Skip self

    console.log('[useVoiceRoom] User joined:', { userId, userName });

    try {
      // Check if peer connection already exists
      if (peerConnections.current.has(userId)) {
        console.log('[useVoiceRoom] Peer connection already exists for user:', userId);
        return;
      }

      // Create peer connection for this user
      const peerConnection = new RTCPeerConnection(ICE_SERVERS);
      peerConnections.current.set(userId, peerConnection);

      // Add local audio track to connection
      if (localAudioStream) {
        const audioTracks = localAudioStream.getAudioTracks();
        console.log('[useVoiceRoom] 🎤 Adding local audio tracks to peer connection:', {
          userId,
          trackCount: audioTracks.length,
          tracks: audioTracks.map(t => ({ id: t.id, enabled: t.enabled, muted: t.muted, readyState: t.readyState }))
        });
        audioTracks.forEach(track => {
          const sender = peerConnection.addTrack(track, localAudioStream);
          console.log('[useVoiceRoom] Audio track added, sender:', sender);
        });
      } else {
        console.warn('[useVoiceRoom] ⚠️ No local audio stream available when creating peer connection for:', userId);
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
        
        console.log('[useVoiceRoom] ✅ Received remote track:', {
          kind: track.kind,
          from: userId,
          streamId: stream.id,
          trackId: track.id,
          enabled: track.enabled,
          muted: track.muted,
          readyState: track.readyState
        });
        
        if (track.kind === 'audio') {
          console.log('[useVoiceRoom] 🔊 Playing audio stream for user:', userId);
          // Play the audio stream
          const audioElement = audioManager.playStream(userId, stream);
          console.log('[useVoiceRoom] Audio element created:', {
            userId,
            srcObject: audioElement.srcObject !== null,
            autoplay: audioElement.autoplay,
            volume: audioElement.volume,
            muted: audioElement.muted,
            paused: audioElement.paused
          });
        } else if (track.kind === 'video') {
          console.log('[useVoiceRoom] 📹 Storing video stream for user:', userId);
          // Store video stream
          setRemoteVideoStreams(prev => {
            const newMap = new Map(prev);
            newMap.set(userId, stream);
            return newMap;
          });
        }
        
        setParticipants(prev => {
          const exists = prev.find(p => p.userId === userId);
          if (exists) {
            return prev.map(p => 
              p.userId === userId 
                ? { ...p, stream, hasVideo: track.kind === 'video' || p.hasVideo }
                : p
            );
          }
          return [...prev, {
            userId,
            userName,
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
            targetUserId: userId
          });
        }
      };

      // Handle connection state changes
      peerConnection.onconnectionstatechange = () => {
        console.log('[useVoiceRoom] 🔗 Connection state changed:', {
          userId,
          connectionState: peerConnection.connectionState,
          iceConnectionState: peerConnection.iceConnectionState,
          iceGatheringState: peerConnection.iceGatheringState,
          signalingState: peerConnection.signalingState
        });
        
        if (peerConnection.connectionState === 'connected') {
          console.log('[useVoiceRoom] ✅ Peer connection established with:', userId);
          // Log all tracks
          const receivers = peerConnection.getReceivers();
          console.log('[useVoiceRoom] Remote tracks received:', receivers.map(r => ({
            kind: r.track?.kind,
            id: r.track?.id,
            enabled: r.track?.enabled,
            muted: r.track?.muted,
            readyState: r.track?.readyState
          })));
        } else if (peerConnection.connectionState === 'failed') {
          console.error('[useVoiceRoom] ❌ Connection failed with:', userId);
          setError(`Connection failed with ${userName}`);
        }
      };

      // Create and send offer
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      if (socketService.socket) {
        socketService.socket.emit('voice:offer', {
          channelId,
          offer,
          targetUserId: userId
        });
      }

      // Add to participants list immediately (optimistic update)
      setParticipants(prev => {
        const exists = prev.find(p => p.userId === userId);
        if (!exists) {
          return [...prev, {
            userId,
            userName,
            stream: null,
            isMuted: false,
            isSpeaking: false
          }];
        }
        return prev;
      });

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
  const handleOffer = async ({ offer, fromUserId, fromUserName, isScreenShare }) => {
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
        peerConnection = new RTCPeerConnection(ICE_SERVERS);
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
            audioManager.playStream(fromUserId, stream);
          } else if (track.kind === 'video') {
            // Store video stream
            setRemoteVideoStreams(prev => {
              const newMap = new Map(prev);
              newMap.set(fromUserId, stream);
              return newMap;
            });
          }
          
          setParticipants(prev => {
            const exists = prev.find(p => p.userId === fromUserId);
            if (exists) {
              return prev.map(p => 
                p.userId === fromUserId 
                  ? { ...p, stream, hasVideo: track.kind === 'video' || p.hasVideo }
                  : p
              );
            }
            return [...prev, {
              userId: fromUserId,
              userName: fromUserName,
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
      console.log('[useVoiceRoom] Current signaling state:', peerConnection.signalingState);
      
      // Only set remote description if we're in the right state
      if (peerConnection.signalingState === 'stable' || peerConnection.signalingState === 'have-local-offer') {
        // Set remote description and create answer
        await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);

        // Send answer
        if (socketService.socket) {
          socketService.socket.emit('voice:answer', {
            channelId,
            answer,
            targetUserId: fromUserId
          });
        }
        
        console.log('[useVoiceRoom] Sent answer to:', fromUserId);
      } else {
        console.warn('[useVoiceRoom] Cannot handle offer in state:', peerConnection.signalingState);
      }

      // Add to participants list if not already there
      setParticipants(prev => {
        const exists = prev.find(p => p.userId === fromUserId);
        if (!exists) {
          return [...prev, {
            userId: fromUserId,
            userName: fromUserName,
            stream: null,
            isMuted: false,
            isSpeaking: false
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
        peerConnection = new RTCPeerConnection(ICE_SERVERS);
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
        
      if (peerConnection) {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
        console.log('[useVoiceRoom] Set remote description from answer:', fromUserId, 'isScreenShare:', isScreenShare);
      }
    } catch (err) {
      console.error('Error handling answer:', err);
      setError('Failed to process connection answer: ' + err.message);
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
    console.log('[useVoiceRoom] Screen share started by:', userId);
    setScreenShareUserId(userId);
    toast.info(`${participants.find(p => p.userId === userId)?.userName || 'Someone'} started sharing screen`);
  };

  /**
   * Handle screen share stopped by another user
   */
  const handleScreenShareStopped = ({ userId }) => {
    console.log('[useVoiceRoom] Screen share stopped by:', userId);
    if (screenShareUserId === userId) {
      setScreenShareUserId(null);
      // Clear the remote screen share stream
      setRemoteVideoStreams(prev => {
        const newMap = new Map(prev);
        newMap.delete(`${userId}-screen`);
        return newMap;
      });
      toast.info('Screen sharing stopped');
    }
  };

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

      // Get screen share stream
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always',
          displaySurface: 'monitor'
        },
        audio: false
      });

      setScreenShareStream(stream);
      setIsScreenSharing(true);
      setScreenShareUserId(user._id);

      // Handle when user stops sharing via browser UI
      stream.getVideoTracks()[0].onended = () => {
        stopScreenShare();
      };

      // Notify other participants
      if (socketService.socket && channelId) {
        socketService.socket.emit('webrtc:screen-share-start', {
          channelId
        });
      }

      // Create peer connections for screen share with existing participants
      participants.forEach(async (participant) => {
        await createScreenSharePeerConnection(participant.userId, stream);
      });

      toast.success('Screen sharing started');
    } catch (err) {
      console.error('Error starting screen share:', err);
      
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
  }, [isScreenSharing, channelId, user, participants]);

  /**
   * Stop screen sharing
   */
  const stopScreenShare = useCallback(() => {
    if (!isScreenSharing) return;

    // Stop screen share stream
    if (screenShareStream) {
      screenShareStream.getTracks().forEach(track => track.stop());
      setScreenShareStream(null);
    }

    // Close all screen share peer connections
    screenSharePeerConnections.current.forEach((pc) => {
      pc.close();
    });
    screenSharePeerConnections.current.clear();

    // Notify other participants
    if (socketService.socket && channelId) {
      socketService.socket.emit('webrtc:screen-share-stop', {
        channelId
      });
    }

    setIsScreenSharing(false);
    setScreenShareUserId(null);
    toast.success('Screen sharing stopped');
  }, [isScreenSharing, screenShareStream, channelId]);

  /**
   * Create peer connection for screen sharing
   */
  const createScreenSharePeerConnection = async (targetUserId, stream) => {
    try {
      const peerConnection = new RTCPeerConnection(ICE_SERVERS);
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
