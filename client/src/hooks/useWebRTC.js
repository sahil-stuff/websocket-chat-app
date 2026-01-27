import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};

const useWebRTC = (callId, options = {}) => {
  const { audioOnly = false } = options;
  const { user } = useSelector((state) => state.auth);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isVideoEnabled, setIsVideoEnabled] = useState(!audioOnly);
  const [isSpeakerEnabled, setIsSpeakerEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [callStatus, setCallStatus] = useState('connecting'); // connecting, ringing, connected, ended
  
  const peerConnection = useRef(null);
  const screenStream = useRef(null);

  useEffect(() => {
    initializeCall();
    return () => {
      cleanup();
    };
  }, [callId]);

  const initializeCall = async () => {
    try {
      // Get local media stream
      const constraints = {
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      };

      if (!audioOnly) {
        constraints.video = { width: 1280, height: 720 };
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setLocalStream(stream);

      // Initialize peer connection
      peerConnection.current = new RTCPeerConnection(ICE_SERVERS);

      // Add local tracks to peer connection
      stream.getTracks().forEach((track) => {
        peerConnection.current.addTrack(track, stream);
      });

      // Handle remote stream
      peerConnection.current.ontrack = (event) => {
        setRemoteStream(event.streams[0]);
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

      // Setup socket event listeners using existing socketService
      setupSocketListeners();

      // Join the call room
      if (socketService.socket) {
        socketService.socket.emit('call:join', { callId, userId: user._id });
      }
      
    } catch (error) {
      console.error('Error initializing call:', error);
      alert('Failed to access camera/microphone. Please check permissions.');
    }
  };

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
      console.error('Error handling offer:', error);
    }
  };

  const handleAnswer = async ({ answer }) => {
    try {
      await peerConnection.current.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (error) {
      console.error('Error handling answer:', error);
    }
  };

  const handleIceCandidate = async ({ candidate }) => {
    try {
      await peerConnection.current.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('Error handling ICE candidate:', error);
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
      console.error('Error creating offer:', error);
    }
  };

  const handleUserLeft = ({ userId }) => {
    setRemoteStream(null);
  };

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
    // In a real implementation, you would control the audio output device here
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        // Start screen sharing
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { cursor: 'always' },
          audio: false
        });
        
        screenStream.current = stream;
        const videoTrack = stream.getVideoTracks()[0];

        // Replace video track in peer connection
        const sender = peerConnection.current
          .getSenders()
          .find((s) => s.track.kind === 'video');
        
        if (sender) {
          sender.replaceTrack(videoTrack);
        }

        // Handle screen share stop
        videoTrack.onended = () => {
          stopScreenShare();
        };

        setIsScreenSharing(true);
      } else {
        stopScreenShare();
      }
    } catch (error) {
      console.error('Error toggling screen share:', error);
    }
  };

  const stopScreenShare = () => {
    if (screenStream.current) {
      screenStream.current.getTracks().forEach((track) => track.stop());
    }

    // Restore camera video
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
    console.log('[useWebRTC] Ending call:', callId);
    if (socketService.socket) {
      socketService.socket.emit('call:end', { callId });
    }
    cleanup();
  };

  const cleanup = () => {
    // Stop all local streams
    if (localStream) {
      localStream.getTracks().forEach((track) => track.stop());
    }
    if (screenStream.current) {
      screenStream.current.getTracks().forEach((track) => track.stop());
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
    toggleAudio,
    toggleVideo,
    toggleSpeaker,
    toggleScreenShare,
    endCall
  };
};

export default useWebRTC;
