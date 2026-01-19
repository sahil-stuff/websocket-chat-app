import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
// Note: socketService path should be relative to shared folder
// In RN, this will need to be imported from the app's services
import socketService from '../../client/src/services/socketService';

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
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  
  // Refs for WebRTC
  const peerConnections = useRef(new Map());
  const audioContext = useRef(null);
  const analyserNode = useRef(null);
  const speakingCheckInterval = useRef(null);

  // Cleanup on unmount or channelId change
  useEffect(() => {
    return () => {
      leaveRoom();
    };
  }, [channelId]);

  /**
   * Join the voice room
   */
  const joinRoom = useCallback(async () => {
    if (!channelId || !user) {
      setError('Missing channel ID or user information');
      return;
    }

    setIsConnecting(true);
    setError(null);

    try {
      // Get microphone access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000
        },
        video: false
      });

      setLocalAudioStream(stream);

      // Setup audio analysis
      setupAudioAnalysis(stream);

      // Setup socket listeners
      setupSocketListeners();

      // Join the voice room via socket
      if (socketService.socket) {
        socketService.socket.emit('voice:join-room', { 
          channelId, 
          userId: user._id,
          userName: user.name || user.username 
        });
      }

      setIsConnecting(false);
    } catch (err) {
      console.error('Error joining voice room:', err);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Microphone permission denied. Please allow access to your microphone.');
      } else if (err.name === 'NotFoundError') {
        setError('No microphone found. Please connect a microphone.');
      } else {
        setError('Failed to access microphone: ' + err.message);
      }
      
      setIsConnecting(false);
    }
  }, [channelId, user]);

  /**
   * Leave the voice room
   */
  const leaveRoom = useCallback(() => {
    // Stop local stream
    if (localAudioStream) {
      localAudioStream.getTracks().forEach(track => track.stop());
      setLocalAudioStream(null);
    }

    // Close all peer connections
    peerConnections.current.forEach((pc) => {
      pc.close();
    });
    peerConnections.current.clear();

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
      socketService.socket.emit('voice:leave-room', { 
        channelId, 
        userId: user?._id 
      });
    }

    // Remove socket listeners
    removeSocketListeners();

    // Clear state
    setParticipants([]);
    setError(null);
    setIsConnecting(false);
  }, [localAudioStream, channelId, user]);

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
            userId: user._id,
            isMuted: !audioTrack.enabled
          });
        }
      }
    }
  }, [localAudioStream, channelId, user]);

  /**
   * Toggle speaker (mute all remote audio)
   */
  const toggleSpeaker = useCallback(() => {
    const newSpeakerStatus = !speakerEnabled;
    setSpeakerEnabled(newSpeakerStatus);

    // Mute/unmute all remote audio elements
    setParticipants(prev => prev.map(participant => ({
      ...participant,
      stream: participant.stream // Stream reference stays same
    })));
  }, [speakerEnabled]);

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
          userId: user._id,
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

    socketService.socket.on('voice:user-joined', handleUserJoined);
    socketService.socket.on('voice:user-left', handleUserLeft);
    socketService.socket.on('voice:offer', handleOffer);
    socketService.socket.on('voice:answer', handleAnswer);
    socketService.socket.on('voice:ice-candidate', handleIceCandidate);
    socketService.socket.on('voice:mute-status', handleMuteStatus);
    socketService.socket.on('voice:speaking-status', handleSpeakingStatus);
  };

  /**
   * Remove socket event listeners
   */
  const removeSocketListeners = () => {
    if (!socketService.socket) return;

    socketService.socket.off('voice:user-joined', handleUserJoined);
    socketService.socket.off('voice:user-left', handleUserLeft);
    socketService.socket.off('voice:offer', handleOffer);
    socketService.socket.off('voice:answer', handleAnswer);
    socketService.socket.off('voice:ice-candidate', handleIceCandidate);
    socketService.socket.off('voice:mute-status', handleMuteStatus);
    socketService.socket.off('voice:speaking-status', handleSpeakingStatus);
  };

  /**
   * Handle new user joining the room
   */
  const handleUserJoined = async ({ userId, userName }) => {
    if (userId === user._id) return; // Skip self

    try {
      // Create peer connection for this user
      const peerConnection = new RTCPeerConnection(ICE_SERVERS);
      peerConnections.current.set(userId, peerConnection);

      // Add local audio track to connection
      if (localAudioStream) {
        localAudioStream.getAudioTracks().forEach(track => {
          peerConnection.addTrack(track, localAudioStream);
        });
      }

      // Handle remote stream
      peerConnection.ontrack = (event) => {
        setParticipants(prev => {
          const exists = prev.find(p => p.userId === userId);
          if (exists) {
            return prev.map(p => 
              p.userId === userId 
                ? { ...p, stream: event.streams[0] }
                : p
            );
          }
          return [...prev, {
            userId,
            userName,
            stream: event.streams[0],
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
        if (peerConnection.connectionState === 'failed') {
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

    } catch (err) {
      console.error('Error handling user joined:', err);
      setError('Failed to connect to user: ' + err.message);
    }
  };

  /**
   * Handle user leaving the room
   */
  const handleUserLeft = ({ userId }) => {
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
  const handleOffer = async ({ offer, fromUserId, fromUserName }) => {
    try {
      let peerConnection = peerConnections.current.get(fromUserId);

      // Create peer connection if it doesn't exist
      if (!peerConnection) {
        peerConnection = new RTCPeerConnection(ICE_SERVERS);
        peerConnections.current.set(fromUserId, peerConnection);

        // Add local audio track
        if (localAudioStream) {
          localAudioStream.getAudioTracks().forEach(track => {
            peerConnection.addTrack(track, localAudioStream);
          });
        }

        // Handle remote stream
        peerConnection.ontrack = (event) => {
          setParticipants(prev => {
            const exists = prev.find(p => p.userId === fromUserId);
            if (exists) {
              return prev.map(p => 
                p.userId === fromUserId 
                  ? { ...p, stream: event.streams[0] }
                  : p
              );
            }
            return [...prev, {
              userId: fromUserId,
              userName: fromUserName,
              stream: event.streams[0],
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
              targetUserId: fromUserId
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
          targetUserId: fromUserId
        });
      }

    } catch (err) {
      console.error('Error handling offer:', err);
      setError('Failed to process connection offer: ' + err.message);
    }
  };

  /**
   * Handle incoming WebRTC answer
   */
  const handleAnswer = async ({ answer, fromUserId }) => {
    try {
      const peerConnection = peerConnections.current.get(fromUserId);
      if (peerConnection) {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      }
    } catch (err) {
      console.error('Error handling answer:', err);
      setError('Failed to process connection answer: ' + err.message);
    }
  };

  /**
   * Handle incoming ICE candidate
   */
  const handleIceCandidate = async ({ candidate, fromUserId }) => {
    try {
      const peerConnection = peerConnections.current.get(fromUserId);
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
    participants,
    isMuted,
    speakerEnabled,
    isConnecting,
    error,
    audioLevel: getAudioLevel(),
    analyserNode: analyserNode.current,
    toggleMute,
    toggleSpeaker,
    joinRoom,
    leaveRoom
  };
};

export default useVoiceRoom;
