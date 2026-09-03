/**
 * useBreakoutRoom Hook
 * 
 * WebRTC hook for breakout room sessions
 * Similar to useVoiceRoom but scoped to breakout room context
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';
import audioManager from '../utils/audioManager';
import toast from 'react-hot-toast';
import { ICE_SERVERS } from '../config/webrtc';

const SPEAKING_THRESHOLD = 0.02;
const SPEAKING_INTERVAL = 100;

const useBreakoutRoom = (meetingId, roomId) => {
  const { user } = useSelector((state) => state.auth);
  const currentUserId = (user?._id || user?.id)?.toString();
  
  // State management
  const [localAudioStream, setLocalAudioStream] = useState(null);
  const [localVideoStream, setLocalVideoStream] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenShareStream, setScreenShareStream] = useState(null);
  const [screenShareUserId, setScreenShareUserId] = useState(null);
  const [remoteVideoStreams, setRemoteVideoStreams] = useState(new Map());
  
  // Refs for WebRTC
  const peerConnections = useRef(new Map());
  const audioContext = useRef(null);
  const analyserNode = useRef(null);
  const speakingCheckInterval = useRef(null);
  const processingOffers = useRef(new Map()); // Track offers being processed to prevent duplicates
  const lastSpeakingStatus = useRef(false); // Track last speaking status to prevent spam
  const isScreenSharingRef = useRef(false); // Track screen sharing state for onended handler
  const isJoining = useRef(false); // Prevent duplicate join calls

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      leaveRoom();
    };
  }, [meetingId, roomId]);

  /**
   * Join the breakout room
   */
  const joinRoom = useCallback(async (options = {}) => {
    console.log('[useBreakoutRoom] 🚀 joinRoom called with options:', options);
    console.log('[useBreakoutRoom] 🚀 meetingId:', meetingId, 'roomId:', roomId, 'user:', user?._id);
    
    if (!meetingId || !roomId || !user) {
      console.error('[useBreakoutRoom] ❌ Missing required params:', { meetingId, roomId, user: user?._id });
      setError('Missing meeting ID, room ID, or user information');
      return;
    }

    // Prevent duplicate join calls
    if (isJoining.current) {
      console.warn('[useBreakoutRoom] ⚠️ Already joining, ignoring duplicate call');
      return;
    }

    isJoining.current = true;
    setIsConnecting(true);
    setError(null);

    try {
      console.log('[useBreakoutRoom] 📞 Requesting microphone access...');
      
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

      console.log('[useBreakoutRoom] 📞 getUserMedia constraints:', constraints);
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      console.log('[useBreakoutRoom] 📞 getUserMedia returned stream:', stream?.id);
      
      console.log('[useBreakoutRoom] 🎤 Audio stream captured:', {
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
      
      setLocalAudioStream(stream);
      
      if (options.enableVideo) {
        setLocalVideoStream(stream);
        setIsVideoEnabled(true);
      }

      // Setup audio analysis
      setupAudioAnalysis(stream);

      // Setup socket listeners
      setupSocketListeners();

      // Join the breakout room for WebRTC
      if (socketService.socket) {
        socketService.socket.emit('breakout:join-webrtc', { 
          meetingId,
          roomId,
          hasVideo: options.enableVideo || false
        });
      }

      setIsConnecting(false);
      isJoining.current = false;
      console.log('[useBreakoutRoom] Successfully joined breakout room:', roomId);
    } catch (err) {
      console.error('[useBreakoutRoom] Error joining room:', err);
      console.error('[useBreakoutRoom] Error name:', err.name);
      console.error('[useBreakoutRoom] Error message:', err.message);
      console.error('[useBreakoutRoom] Error stack:', err.stack);
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setError('Camera/microphone permission denied. Please allow access.');
      } else if (err.name === 'NotFoundError') {
        setError('No camera/microphone found. Please connect a device.');
      } else {
        setError('Failed to access camera/microphone: ' + err.message);
      }
      
      setIsConnecting(false);
      isJoining.current = false;
    }
  }, [meetingId, roomId, user]);

  /**
   * Leave the breakout room
   */
  const leaveRoom = useCallback(() => {
    console.log('[useBreakoutRoom] Leaving breakout room:', roomId);

    // Reset joining flag
    isJoining.current = false;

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
    if (socketService.socket && meetingId && roomId) {
      socketService.socket.emit('breakout:leave-webrtc', { 
        meetingId,
        roomId
      });
    }

    // Remove socket listeners
    removeSocketListeners();

    // Clear state
    setParticipants([]);
    setRemoteVideoStreams(new Map());
    setError(null);
    setIsConnecting(false);
  }, [localAudioStream, localVideoStream, meetingId, roomId, isScreenSharing]);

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
        if (socketService.socket && meetingId && roomId) {
          socketService.socket.emit('breakout:mute-status', {
            meetingId,
            roomId,
            isMuted: !audioTrack.enabled
          });
        }
      }
    }
  }, [localAudioStream, meetingId, roomId]);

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
        if (socketService.socket && meetingId && roomId) {
          socketService.socket.emit('breakout:video-status', {
            meetingId,
            roomId,
            isVideoEnabled: false
          });
        }
        
        toast.success('Video disabled');
      } else {
        // Enable video
        const constraints = {
          video: {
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
        if (socketService.socket && meetingId && roomId) {
          socketService.socket.emit('breakout:video-status', {
            meetingId,
            roomId,
            isVideoEnabled: true
          });
        }

        toast.success('Video enabled');
      }
    } catch (err) {
      console.error('[useBreakoutRoom] Error toggling video:', err);
      toast.error('Failed to toggle video');
      setError('Failed to toggle video: ' + err.message);
    }
  }, [isVideoEnabled, localVideoStream, meetingId, roomId]);

  /**
   * Setup audio analysis for speaking detection
   */
  const setupAudioAnalysis = (stream) => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioContext.current = new AudioContextClass();
      const source = audioContext.current.createMediaStreamSource(stream);
      analyserNode.current = audioContext.current.createAnalyser();
      analyserNode.current.fftSize = 256;
      source.connect(analyserNode.current);

      // Start checking for speaking
      startSpeakingDetection();
    } catch (err) {
      console.error('[useBreakoutRoom] Error setting up audio analysis:', err);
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

      // Only emit if speaking status has CHANGED (prevents spam)
      if (isSpeaking !== lastSpeakingStatus.current) {
        lastSpeakingStatus.current = isSpeaking;
        
        // Update local participant speaking status
        if (socketService.socket && meetingId && roomId && !isMuted) {
          socketService.socket.emit('breakout:speaking-status', {
            meetingId,
            roomId,
            isSpeaking
          });
        }
      }
    }, SPEAKING_INTERVAL);
  };

  /**
   * Setup socket event listeners
   */
  const setupSocketListeners = () => {
    if (!socketService.socket) return;

    socketService.socket.on('breakout:webrtc-joined', handleWebRTCJoined);
    socketService.socket.on('breakout:user-joined-webrtc', handleUserJoined);
    socketService.socket.on('breakout:user-left-webrtc', handleUserLeft);
    socketService.socket.on('breakout:offer', handleOffer);
    socketService.socket.on('breakout:answer', handleAnswer);
    socketService.socket.on('breakout:ice-candidate', handleIceCandidate);
    socketService.socket.on('breakout:user-muted', handleMuteStatus);
    socketService.socket.on('breakout:speaking-status', handleSpeakingStatus);
    socketService.socket.on('breakout:video-status', handleVideoStatus);
    socketService.socket.on('breakout:screen-share-started', handleScreenShareStarted);
    socketService.socket.on('breakout:screen-share-stopped', handleScreenShareStopped);
  };

  /**
   * Remove socket event listeners
   */
  const removeSocketListeners = () => {
    if (!socketService.socket) return;

    socketService.socket.off('breakout:webrtc-joined', handleWebRTCJoined);
    socketService.socket.off('breakout:user-joined-webrtc', handleUserJoined);
    socketService.socket.off('breakout:user-left-webrtc', handleUserLeft);
    socketService.socket.off('breakout:offer', handleOffer);
    socketService.socket.off('breakout:answer', handleAnswer);
    socketService.socket.off('breakout:ice-candidate', handleIceCandidate);
    socketService.socket.off('breakout:user-muted', handleMuteStatus);
    socketService.socket.off('breakout:speaking-status', handleSpeakingStatus);
    socketService.socket.off('breakout:video-status', handleVideoStatus);
    socketService.socket.off('breakout:screen-share-started', handleScreenShareStarted);
    socketService.socket.off('breakout:screen-share-stopped', handleScreenShareStopped);
  };

  /**
   * Handle successful join with existing participants
   */
  const handleWebRTCJoined = ({ connectedUsers }) => {
    console.log('[useBreakoutRoom] Successfully joined WebRTC, connected users:', connectedUsers?.length);
    
    // Initialize participants list with connected users
    if (connectedUsers && Array.isArray(connectedUsers)) {
      const initialParticipants = connectedUsers
        .filter(u => u.userId?.toString() !== currentUserId)
        .map(u => ({
          userId: u.userId?.toString(),
          userName: u.userName,
          avatar: u.avatar,
          stream: null,
          isMuted: false,
          isSpeaking: false,
          hasVideo: false
        }));
      
      setParticipants(initialParticipants);
      console.log('[useBreakoutRoom] Initialized participants:', initialParticipants.length);
      
      // Create peer connections for each existing user
      connectedUsers.forEach(({ userId, userName, avatar }) => {
        if (userId?.toString() !== currentUserId) {
          console.log('[useBreakoutRoom] Creating peer connection for existing user:', userId);
          handleUserJoined({ userId: userId?.toString(), userName, avatar });
        }
      });
    }
  };

  /**
   * Handle new user joining the room
   */
  const handleUserJoined = async ({ userId, userName, avatar }) => {
    const targetUserId = userId?.toString();
    if (targetUserId === currentUserId) return;

    console.log('[useBreakoutRoom] User joined:', { userId: targetUserId, userName, avatar });

    try {
      // CRITICAL FIX: Always add participant to the list first
      setParticipants(prev => {
        const exists = prev.find(p => p.userId?.toString() === targetUserId);
        if (exists) {
          console.log('[useBreakoutRoom] Participant already exists:', targetUserId);
          return prev;
        }
        console.log('[useBreakoutRoom] Adding new participant to list:', targetUserId);
        return [...prev, {
          userId: targetUserId,
          userName,
          avatar,
          stream: null,
          isMuted: false,
          isSpeaking: false,
          hasVideo: false
        }];
      });

      // Check if peer connection already exists
      if (peerConnections.current.has(targetUserId)) {
        const existingPc = peerConnections.current.get(targetUserId);
        const state = existingPc.connectionState;
        
        // Only recreate if connection is failed or closed
        if (state === 'failed' || state === 'closed') {
          console.log('[useBreakoutRoom] Closing failed/closed peer connection:', state);
          existingPc.close();
          peerConnections.current.delete(targetUserId);
        } else if (state === 'connected' || state === 'connecting') {
          // Connection is already good, check if we need to add audio tracks
          if (localAudioStream) {
            const senders = existingPc.getSenders();
            const hasAudioSender = senders.some(s => s.track?.kind === 'audio');
            
            if (!hasAudioSender) {
              console.log('[useBreakoutRoom] 🎤 Adding audio tracks to existing peer connection:', targetUserId);
              const audioTracks = localAudioStream.getAudioTracks();
              audioTracks.forEach(track => {
                existingPc.addTrack(track, localAudioStream);
              });
              
              // Renegotiate the connection
              const offer = await existingPc.createOffer();
              await existingPc.setLocalDescription(offer);
              
              if (socketService.socket) {
                socketService.socket.emit('breakout:offer', {
                  meetingId,
                  roomId,
                  offer,
                  targetUserId
                });
              }
              console.log('[useBreakoutRoom] ✅ Audio tracks added and renegotiation started');
            }
          }
          console.log('[useBreakoutRoom] Peer connection already exists in state:', state);
          return;
        }
      }

      // Use polite/impolite pattern to avoid offer collision
      // Lower userId is "polite" and waits, higher userId is "impolite" and creates offer
      const isPolite = currentUserId < targetUserId;
      
      if (isPolite) {
        console.log('[useBreakoutRoom] Polite peer, creating peer connection but waiting for offer from:', userId);
        
        // CRITICAL FIX: Polite peer still needs to create peer connection
        // It just waits for the offer instead of creating one
        if (!localAudioStream) {
          console.warn('[useBreakoutRoom] ⚠️ Audio stream not ready yet, deferring peer connection for:', userId);
          const pendingJoin = { userId, userName, avatar };
          
          const checkInterval = setInterval(() => {
            if (localAudioStream) {
              clearInterval(checkInterval);
              console.log('[useBreakoutRoom] ✅ Audio stream now available, processing deferred join for:', userId);
              handleUserJoined(pendingJoin);
            }
          }, 100);
          
          setTimeout(() => {
            clearInterval(checkInterval);
            if (!localAudioStream) {
              console.error('[useBreakoutRoom] ❌ Timeout waiting for audio stream for user:', userId);
            }
          }, 5000);
          
          return;
        }

        // Create peer connection for polite peer (will wait for offer)
        const peerConnection = new RTCPeerConnection(ICE_SERVERS);
        peerConnections.current.set(userId, peerConnection);

        // Add local audio track
        const audioTracks = localAudioStream.getAudioTracks();
        console.log('[useBreakoutRoom] 🎤 [Polite] Adding local audio tracks to peer connection:', {
          userId,
          trackCount: audioTracks.length
        });
        audioTracks.forEach(track => {
          peerConnection.addTrack(track, localAudioStream);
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
          
          console.log('[useBreakoutRoom] [Polite] Received remote track:', track.kind, 'from:', userId);
          
          if (track.kind === 'audio') {
            audioManager.playStream(userId, stream);
          } else if (track.kind === 'video') {
            setRemoteVideoStreams(prev => {
              const newMap = new Map(prev);
              newMap.set(userId, stream);
              return newMap;
            });
          }
          
          setParticipants(prev => 
            prev.map(p => 
              p.userId === userId 
                ? { ...p, stream, hasVideo: track.kind === 'video' || p.hasVideo }
                : p
            )
          );
        };

        // Handle ICE candidates
        peerConnection.onicecandidate = (event) => {
          if (event.candidate && socketService.socket) {
            socketService.socket.emit('breakout:ice-candidate', {
              meetingId,
              roomId,
              candidate: event.candidate,
              targetUserId: userId
            });
          }
        };

        // Handle connection state changes
        peerConnection.onconnectionstatechange = () => {
          console.log('[useBreakoutRoom] [Polite] Connection state changed:', peerConnection.connectionState, 'for:', userId);
          
          if (peerConnection.connectionState === 'failed') {
            console.error('[useBreakoutRoom] [Polite] Connection failed for:', userId);
            peerConnection.close();
            peerConnections.current.delete(userId);
          } else if (peerConnection.connectionState === 'disconnected') {
            console.warn('[useBreakoutRoom] [Polite] Connection disconnected for:', userId);
          }
        };

        console.log('[useBreakoutRoom] [Polite] Peer connection created, waiting for offer from:', userId);
        return; // Wait for offer from impolite peer
      }

      console.log('[useBreakoutRoom] Impolite peer, creating offer for:', userId);

      // CRITICAL FIX: If audio stream is not ready yet, defer peer connection creation
      if (!localAudioStream) {
        console.warn('[useBreakoutRoom] ⚠️ Audio stream not ready yet, deferring peer connection for:', userId);
        console.log('[useBreakoutRoom] ⏳ Will retry when audio stream becomes available');
        
        // Store the pending user join event
        const pendingJoin = { userId, userName, avatar };
        
        // Set up a one-time check when localAudioStream becomes available
        const checkInterval = setInterval(() => {
          if (localAudioStream) {
            clearInterval(checkInterval);
            console.log('[useBreakoutRoom] ✅ Audio stream now available, processing deferred join for:', userId);
            handleUserJoined(pendingJoin);
          }
        }, 100);
        
        // Timeout after 5 seconds
        setTimeout(() => {
          clearInterval(checkInterval);
          if (!localAudioStream) {
            console.error('[useBreakoutRoom] ❌ Timeout waiting for audio stream for user:', userId);
          }
        }, 5000);
        
        return;
      }

      // Create peer connection
      const peerConnection = new RTCPeerConnection(ICE_SERVERS);
      peerConnections.current.set(userId, peerConnection);

      // Add local audio track
      const audioTracks = localAudioStream.getAudioTracks();
      console.log('[useBreakoutRoom] 🎤 Adding local audio tracks to peer connection:', {
        userId,
        trackCount: audioTracks.length,
        tracks: audioTracks.map(t => ({ id: t.id, enabled: t.enabled, muted: t.muted, readyState: t.readyState }))
      });
      audioTracks.forEach(track => {
        const sender = peerConnection.addTrack(track, localAudioStream);
        console.log('[useBreakoutRoom] Audio track added, sender:', sender);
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
        
        console.log('[useBreakoutRoom] Received remote track:', track.kind, 'from:', userId);
        
        if (track.kind === 'audio') {
          audioManager.playStream(userId, stream);
        } else if (track.kind === 'video') {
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
          socketService.socket.emit('breakout:ice-candidate', {
            meetingId,
            roomId,
            candidate: event.candidate,
            targetUserId: userId
          });
        }
      };

      // Handle connection state changes
      peerConnection.onconnectionstatechange = () => {
        console.log('[useBreakoutRoom] Connection state:', peerConnection.connectionState, 'for user:', userId);
      };

      // Create and send offer
      const offer = await peerConnection.createOffer();
      await peerConnection.setLocalDescription(offer);

      if (socketService.socket) {
        socketService.socket.emit('breakout:offer', {
          meetingId,
          roomId,
          offer,
          targetUserId: userId
        });
      }

      // Add to participants list
      setParticipants(prev => {
        const exists = prev.find(p => p.userId === userId);
        if (!exists) {
          return [...prev, {
            userId,
            userName,
            avatar,
            stream: null,
            isMuted: false,
            isSpeaking: false
          }];
        }
        return prev;
      });

    } catch (err) {
      console.error('[useBreakoutRoom] Error handling user joined:', err);
      setError('Failed to connect to user: ' + err.message);
    }
  };

  /**
   * Handle user leaving the room
   */
  const handleUserLeft = ({ userId }) => {
    console.log('[useBreakoutRoom] User left:', userId);
    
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
    
    // Remove video stream
    setRemoteVideoStreams(prev => {
      const newMap = new Map(prev);
      newMap.delete(userId);
      return newMap;
    });
  };

  /**
   * Handle incoming WebRTC offer
   */
  const handleOffer = async ({ offer, fromUserId, fromUserName }) => {
    console.log('[useBreakoutRoom] Received offer from:', fromUserId);
    
    // Check if we're already processing an offer from this user
    const offerKey = `${fromUserId}-${offer.sdp.substring(0, 50)}`; // Use part of SDP as unique key
    if (processingOffers.current.has(offerKey)) {
      console.log('[useBreakoutRoom] Already processing this offer, ignoring duplicate');
      return;
    }
    
    // Mark this offer as being processed
    processingOffers.current.set(offerKey, true);
    
    // Clear the processing flag after a timeout (in case of errors)
    setTimeout(() => {
      processingOffers.current.delete(offerKey);
    }, 5000);
    
    try {
      let peerConnection = peerConnections.current.get(fromUserId);

      // Check signaling state before proceeding
      if (peerConnection) {
        const state = peerConnection.signalingState;
        console.log('[useBreakoutRoom] Existing peer connection state:', state);
        
        // If we're in have-remote-offer, we're already processing an offer
        // Ignore duplicate offers
        if (state === 'have-remote-offer') {
          console.log('[useBreakoutRoom] Already processing offer, ignoring duplicate');
          processingOffers.current.delete(offerKey);
          return;
        }
        
        // If we're in have-local-offer, we have an offer collision
        // Use polite/impolite pattern to resolve
        if (state === 'have-local-offer') {
          const isPolite = user._id < fromUserId;
          
          if (isPolite) {
            // Polite peer: rollback and accept remote offer
            console.log('[useBreakoutRoom] Offer collision - polite peer rolling back');
            await peerConnection.setLocalDescription({ type: 'rollback' });
            // Continue to process the offer below
          } else {
            // Impolite peer: ignore remote offer
            console.log('[useBreakoutRoom] Offer collision - impolite peer ignoring remote offer');
            processingOffers.current.delete(offerKey);
            return;
          }
        }
        
        // If we're in stable state and receiving a new offer, this is a renegotiation
        // Accept it (this is for screen sharing, track changes, etc.)
        if (state === 'stable') {
          console.log('[useBreakoutRoom] Renegotiation offer received in stable state');
          // Continue to process the offer - this is normal for renegotiation
        }
      }

      // Create peer connection if it doesn't exist
      if (!peerConnection) {
        peerConnection = new RTCPeerConnection(ICE_SERVERS);
        peerConnections.current.set(fromUserId, peerConnection);

        // Add local audio track
        if (localAudioStream) {
          const audioTracks = localAudioStream.getAudioTracks();
          console.log('[useBreakoutRoom] 🎤 Adding local audio tracks (offer handler):', {
            fromUserId,
            trackCount: audioTracks.length,
            tracks: audioTracks.map(t => ({ id: t.id, enabled: t.enabled, muted: t.muted, readyState: t.readyState }))
          });
          audioTracks.forEach(track => {
            peerConnection.addTrack(track, localAudioStream);
          });
        } else {
          console.warn('[useBreakoutRoom] ⚠️ No local audio stream in offer handler for:', fromUserId);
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
          
          console.log('[useBreakoutRoom] Received remote track:', track.kind, 'from:', fromUserId);
          
          if (track.kind === 'audio') {
            audioManager.playStream(fromUserId, stream);
          } else if (track.kind === 'video') {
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
              avatar: null, // Will be updated when user data is received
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
            socketService.socket.emit('breakout:ice-candidate', {
              meetingId,
              roomId,
              candidate: event.candidate,
              targetUserId: fromUserId
            });
          }
        };

        // Handle connection state changes
        peerConnection.onconnectionstatechange = () => {
          console.log('[useBreakoutRoom] Connection state:', peerConnection.connectionState, 'for user:', fromUserId);
        };
      }

      // Set remote description and create answer
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      
      // Check state again after setting remote description
      // State may have changed to stable if connection was already established
      const stateAfterRemote = peerConnection.signalingState;
      console.log('[useBreakoutRoom] State after setting remote description:', stateAfterRemote);
      
      // Only create answer if we're in the correct state
      if (stateAfterRemote === 'have-remote-offer') {
        try {
          const answer = await peerConnection.createAnswer();
          await peerConnection.setLocalDescription(answer);

          // Send answer
          if (socketService.socket) {
            socketService.socket.emit('breakout:answer', {
              meetingId,
              roomId,
              answer,
              targetUserId: fromUserId
            });
          }

          console.log('[useBreakoutRoom] Answer sent to:', fromUserId);
        } catch (setLocalError) {
          // If setLocalDescription fails due to state change, just log and continue
          // This can happen if the connection completes between createAnswer and setLocalDescription
          if (setLocalError.name === 'InvalidStateError') {
            console.log('[useBreakoutRoom] State changed during answer creation, connection likely already established');
          } else {
            throw setLocalError;
          }
        }
      } else {
        console.warn('[useBreakoutRoom] Cannot create answer in state:', stateAfterRemote);
      }
      
      // Clear the processing flag on success
      processingOffers.current.delete(offerKey);

    } catch (err) {
      console.error('[useBreakoutRoom] Error handling offer:', err);
      setError('Failed to process connection offer: ' + err.message);
      // Clear the processing flag on error
      processingOffers.current.delete(offerKey);
    }
  };

  /**
   * Handle incoming WebRTC answer
   */
  const handleAnswer = async ({ answer, fromUserId }) => {
    try {
      const peerConnection = peerConnections.current.get(fromUserId);
      if (!peerConnection) {
        console.warn('[useBreakoutRoom] No peer connection found for answer from:', fromUserId);
        return;
      }

      const state = peerConnection.signalingState;
      console.log('[useBreakoutRoom] Peer connection state before setting answer:', state);

      // Only set remote description if we're in the correct state
      if (state === 'have-local-offer') {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
        console.log('[useBreakoutRoom] Set remote description from answer:', fromUserId);
      } else if (state === 'stable') {
        // Ignore answer if we're already stable (renegotiation completed or collision resolved)
        console.log('[useBreakoutRoom] Ignoring answer in stable state (already completed):', fromUserId);
      } else {
        console.warn('[useBreakoutRoom] Cannot set answer in state:', state, 'from:', fromUserId);
      }
    } catch (err) {
      // Silently ignore InvalidStateError - connection likely already completed
      if (err.name === 'InvalidStateError') {
        console.log('[useBreakoutRoom] Answer arrived after connection already stable, ignoring:', fromUserId);
      } else {
        console.error('[useBreakoutRoom] Error handling answer:', err);
      }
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
      // Silently ignore ICE candidate errors - they're usually from race conditions
      // where the peer connection is being recreated or already connected
      if (err.name === 'OperationError' || err.name === 'InvalidStateError') {
        // Connection likely already established or being renegotiated
        return;
      }
      console.error('[useBreakoutRoom] Error handling ICE candidate:', err);
    }
  };

  /**
   * Handle mute status updates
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
   * Handle speaking status updates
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
   * Handle video status updates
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
   * Handle screen share started
   */
  const handleScreenShareStarted = ({ userId }) => {
    console.log('[useBreakoutRoom] Screen share started by:', userId);
    setScreenShareUserId(userId);
  };

  /**
   * Handle screen share stopped
   */
  const handleScreenShareStopped = ({ userId }) => {
    console.log('[useBreakoutRoom] Screen share stopped by:', userId);
    if (screenShareUserId === userId) {
      setScreenShareUserId(null);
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
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        toast.error('Screen sharing is not supported in your browser');
        return;
      }

      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: { cursor: 'always' },
        audio: false
      });

      const screenTrack = stream.getVideoTracks()[0];
      setScreenShareStream(stream);
      setIsScreenSharing(true);
      setScreenShareUserId(user._id);
      isScreenSharingRef.current = true; // Update ref for onended handler

      // Notify other participants
      if (socketService.socket) {
        socketService.socket.emit('breakout:screen-share-started', {
          meetingId,
          roomId
        });
      }

      // Handle when user stops sharing (only if still screen sharing)
      // Don't stop if track ends during renegotiation
      screenTrack.onended = () => {
        console.log('[useBreakoutRoom] Screen track ended, isScreenSharing:', isScreenSharingRef.current);
        // Only stop if we're still in screen sharing mode
        // (prevents stopping during renegotiation/track replacement)
        if (isScreenSharingRef.current) {
          console.log('[useBreakoutRoom] User stopped screen sharing via browser');
          stopScreenShare();
        }
      };

      // Replace video track in all peer connections and renegotiate
      const renegotiatePromises = [];
      peerConnections.current.forEach(async (peerConnection, userId) => {
        if (peerConnection.connectionState !== 'closed') {
          try {
            const videoSender = peerConnection.getSenders().find(s => s.track?.kind === 'video');
            
            if (videoSender) {
              // Replace the track
              await videoSender.replaceTrack(screenTrack);
              console.log('[useBreakoutRoom] Replaced video track with screen share for:', userId);
            } else {
              // Add track if no video sender exists
              peerConnection.addTrack(screenTrack, stream);
              console.log('[useBreakoutRoom] Added screen share track for:', userId);
            }
            
            // Create new offer to renegotiate
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            
            // Send new offer
            if (socketService.socket) {
              socketService.socket.emit('breakout:offer', {
                meetingId,
                roomId,
                offer,
                targetUserId: userId
              });
              console.log('[useBreakoutRoom] Sent renegotiation offer for screen share to:', userId);
            }
          } catch (err) {
            console.error('[useBreakoutRoom] Error replacing track for user:', userId, err);
          }
        }
      });

      toast.success('Screen sharing started');
    } catch (err) {
      console.error('[useBreakoutRoom] Error starting screen share:', err);
      
      if (err.name === 'NotAllowedError') {
        toast.error('Screen sharing permission denied');
      } else if (err.name === 'NotFoundError') {
        toast.error('No screen available to share');
      } else {
        toast.error('Failed to start screen sharing');
      }
      
      setIsScreenSharing(false);
    }
  }, [isScreenSharing, user, meetingId, roomId]);

  /**
   * Stop screen sharing
   */
  const stopScreenShare = useCallback(async () => {
    if (!isScreenSharing) return;

    if (screenShareStream) {
      screenShareStream.getTracks().forEach(track => track.stop());
      setScreenShareStream(null);
    }

    // Notify other participants
    if (socketService.socket) {
      socketService.socket.emit('breakout:screen-share-stopped', {
        meetingId,
        roomId
      });
    }

    // Restore camera video if enabled
    if (isVideoEnabled && localVideoStream) {
      const videoTrack = localVideoStream.getVideoTracks()[0];
      if (videoTrack) {
        peerConnections.current.forEach(async (peerConnection, userId) => {
          if (peerConnection.connectionState !== 'closed') {
            try {
              const videoSender = peerConnection.getSenders().find(s => s.track?.kind === 'video');
              if (videoSender) {
                await videoSender.replaceTrack(videoTrack);
                console.log('[useBreakoutRoom] Restored camera video for:', userId);
                
                // Renegotiate
                const offer = await peerConnection.createOffer();
                await peerConnection.setLocalDescription(offer);
                
                if (socketService.socket) {
                  socketService.socket.emit('breakout:offer', {
                    meetingId,
                    roomId,
                    offer,
                    targetUserId: userId
                  });
                }
              }
            } catch (err) {
              console.error('[useBreakoutRoom] Error restoring camera for user:', userId, err);
            }
          }
        });
      }
    }

    setIsScreenSharing(false);
    isScreenSharingRef.current = false; // Update ref
    setScreenShareUserId(null);
    toast('Screen sharing stopped', { icon: '🖥️' });
  }, [isScreenSharing, screenShareStream, isVideoEnabled, localVideoStream, meetingId, roomId]);

  return {
    localAudioStream,
    localVideoStream,
    participants,
    isMuted,
    isVideoEnabled,
    isConnecting,
    error,
    isScreenSharing,
    screenShareStream,
    screenShareUserId,
    remoteVideoStreams,
    toggleMute,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    joinRoom,
    leaveRoom
  };
};

export default useBreakoutRoom;
