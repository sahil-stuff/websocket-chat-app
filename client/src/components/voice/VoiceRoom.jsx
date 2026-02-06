/**
 * Voice Room Component
 * 
 * Main component for voice channel room with WebRTC audio streaming
 * Handles peer connections, audio controls, and participant management
 * 
 * @module components/voice/VoiceRoom
 */

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import webRTCService from '../../services/webrtc/WebRTCService';
import socketService from '../../services/socketService';
import { voiceChannelAPI } from '../../services/api';
import toast from 'react-hot-toast';
import ModerationPanel from './ModerationPanel';
import ParticipantContextMenu from './ParticipantContextMenu';

const VoiceRoom = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  
  const [channel, setChannel] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [isMuted, setIsMuted] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [connectedPeers, setConnectedPeers] = useState(new Set());
  const [speakingUsers, setSpeakingUsers] = useState(new Set());
  const [audioDevices, setAudioDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('');
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);
  const [connectionErrors, setConnectionErrors] = useState(new Map());
  const [contextMenu, setContextMenu] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  
  const audioRefs = useRef(new Map());
  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    // Get current user from localStorage
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setCurrentUser(user);

    initializeVoiceRoom();

    // Add keyboard shortcuts
    const handleKeyPress = (e) => {
      // Mute/unmute with 'M' key
      if (e.key === 'm' || e.key === 'M') {
        if (!e.target.matches('input, textarea')) {
          e.preventDefault();
          toggleMute();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);

    return () => {
      cleanup();
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [channelId]);

  /**
   * Initialize voice room and WebRTC
   */
  const initializeVoiceRoom = async () => {
    try {
      setIsConnecting(true);

      // Check WebRTC support
      const support = webRTCService.constructor.checkSupport();
      if (!support.webrtc || !support.getUserMedia) {
        throw new Error('Your browser does not support voice chat. Please use a modern browser.');
      }

      // Initialize WebRTC service
      webRTCService.initialize(socketService);

      // Set up event handlers
      webRTCService.setEventHandlers({
        onRemoteStream: handleRemoteStream,
        onPeerConnected: handlePeerConnected,
        onPeerDisconnected: handlePeerDisconnected,
        onError: handleWebRTCError,
        onSpeakingChange: handleSpeakingChange
      });

      // Request microphone permission and get local stream
      await webRTCService.initializeMedia();
      toast.success('Microphone connected');

      // Get available audio devices
      const devices = await webRTCService.getAudioDevices();
      setAudioDevices(devices);
      
      // Set default device
      const currentDevice = webRTCService.localStream?.getAudioTracks()[0]?.getSettings().deviceId;
      if (currentDevice) {
        setSelectedDevice(currentDevice);
      }

      // Set up WebSocket listeners
      setupSocketListeners();

      // Join voice channel via WebSocket
      console.log('=== EMITTING voice:join ===', { channelId });
      socketService.emit('voice:join', { channelId });
      console.log('=== voice:join EMITTED ===');

      // FALLBACK: Also fetch channel data via HTTP to ensure we have all participants
      // This is more reliable than waiting for WebSocket response
      try {
        console.log('=== FETCHING CHANNEL DATA VIA HTTP ===');
        const response = await voiceChannelAPI.getById(channelId);
        console.log('=== HTTP RESPONSE ===', response);
        
        // The axios interceptor returns response.data directly, so response IS the data
        if (response && response.data && response.data.channel) {
          const channelData = response.data.channel;
          setChannel(channelData);
          setParticipants(channelData.participants);
          console.log('=== PARTICIPANTS SET FROM HTTP ===', channelData.participants);
          
          // Create peer connections for all existing participants (except self)
          channelData.participants.forEach(participant => {
            if (participant.user._id !== currentUser?._id && participant.user._id !== socketService.socket?.userId) {
              console.log('Creating peer for participant:', participant.user._id);
              webRTCService.createPeer(participant.user._id, true, webRTCService.localStream);
            }
          });
        } else {
          console.error('Unexpected response structure:', response);
        }
      } catch (httpError) {
        console.error('Failed to fetch channel via HTTP:', httpError);
        // Continue anyway, WebSocket might still work
      }

    } catch (error) {
      console.error('Failed to initialize voice room:', error);
      toast.error(error.message || 'Failed to access microphone');
      navigate('/channels');
    } finally {
      setIsConnecting(false);
    }
  };

  /**
   * Set up WebSocket event listeners
   */
  const setupSocketListeners = () => {
    console.log('=== SETTING UP SOCKET LISTENERS ===');
    
    // Initial channel data when joining
    socketService.on('voice:joined', (data) => {
      console.log('voice:joined event received!', data);
      handleVoiceJoined(data);
    });

    // User joined channel
    socketService.on('voice:user-joined', (data) => {
      console.log('voice:user-joined event received!', data);
      handleUserJoined(data);
    });

    // User left channel
    socketService.on('voice:user-left', handleUserLeft);

    // Channel updated
    socketService.on('voice:channel-updated', handleChannelUpdated);

    // User muted/unmuted
    socketService.on('voice:user-muted', handleUserMuted);

    // User speaking status
    socketService.on('voice:speaking-status', handleRemoteSpeaking);

    // WebRTC signaling
    socketService.on('webrtc:signal', handleWebRTCSignal);
    socketService.on('webrtc:connect-request', handleConnectRequest);
    socketService.on('webrtc:peer-disconnected', handlePeerDisconnectedSignal);

    // Moderation events
    socketService.on('voice-channel:user-muted', handleModerationMute);
    socketService.on('voice-channel:user-kicked', handleModerationKick);
    socketService.on('voice-channel:user-banned', handleModerationBan);
    socketService.on('voice-channel:you-were-kicked', handleYouWereKicked);
    socketService.on('voice-channel:you-were-banned', handleYouWereBanned);
    socketService.on('voice-channel:you-were-muted', handleYouWereMuted);
    socketService.on('voice-channel:user-role-changed', handleRoleChanged);

    // Error handling
    socketService.on('voice:error', (data) => {
      console.log('voice:error event received!', data);
      handleVoiceError(data);
    });
    
    console.log('=== SOCKET LISTENERS SET UP COMPLETE ===');
  };

  /**
   * Handle initial voice channel data when joining
   */
  const handleVoiceJoined = ({ channel, participants }) => {
    console.log('=== VOICE JOINED EVENT RECEIVED ===');
    console.log('Channel:', channel);
    console.log('Participants:', participants);
    console.log('Participants count:', participants?.length);
    console.log('Current user:', currentUser);
    console.log('Socket userId:', socketService.socket?.userId);
    
    setChannel(channel);
    setParticipants(participants);

    // Create peer connections for all existing participants (except self)
    participants.forEach(participant => {
      console.log('Checking participant:', participant.user._id, 'vs current:', currentUser?._id);
      if (participant.user._id !== currentUser?._id && participant.user._id !== socketService.socket?.userId) {
        console.log('Creating peer for existing participant:', participant.user._id);
        webRTCService.createPeer(participant.user._id, true, webRTCService.localStream);
      }
    });

    toast.success(`Joined ${channel.name}`);
  };

  /**
   * Handle voice error
   */
  const handleVoiceError = ({ message }) => {
    console.error('Voice error:', message);
    toast.error(message);
  };

  /**
   * Handle user joined channel
   */
  const handleUserJoined = ({ userId, participants: updatedParticipants, channel: updatedChannel }) => {
    console.log('User joined:', userId);
    setParticipants(updatedParticipants);
    setChannel(updatedChannel);

    // Create peer connection for new user (we initiate)
    if (userId !== socketService.socket.userId) {
      webRTCService.createPeer(userId, true, webRTCService.localStream);
      toast.success(`${getUserName(userId, updatedParticipants)} joined`);
    }
  };

  /**
   * Handle user left channel
   */
  const handleUserLeft = ({ userId, participants: updatedParticipants }) => {
    console.log('User left:', userId);
    setParticipants(updatedParticipants);
    
    // Remove peer connection
    webRTCService.removePeer(userId);
    
    // Remove remote stream
    setRemoteStreams(prev => {
      const newStreams = new Map(prev);
      newStreams.delete(userId);
      return newStreams;
    });

    setConnectedPeers(prev => {
      const newPeers = new Set(prev);
      newPeers.delete(userId);
      return newPeers;
    });

    toast.info(`${getUserName(userId, updatedParticipants)} left`);
  };

  /**
   * Handle channel updated
   */
  const handleChannelUpdated = ({ channel: updatedChannel }) => {
    setChannel(updatedChannel);
    setParticipants(updatedChannel.participants);
  };

  /**
   * Handle user muted status
   */
  const handleUserMuted = ({ userId, isMuted }) => {
    setParticipants(prev => 
      prev.map(p => 
        p.user._id === userId ? { ...p, isMuted } : p
      )
    );
  };

  /**
   * Handle WebRTC signal
   */
  const handleWebRTCSignal = ({ userId, signal }) => {
    console.log('Received WebRTC signal from:', userId);
    webRTCService.handleSignal(userId, signal);
  };

  /**
   * Handle connection request
   */
  const handleConnectRequest = ({ userId, channelId: reqChannelId }) => {
    console.log('Connection request from:', userId);
    if (reqChannelId === channelId) {
      // Create peer connection (we don't initiate)
      webRTCService.createPeer(userId, false, webRTCService.localStream);
    }
  };

  /**
   * Handle peer disconnected signal
   */
  const handlePeerDisconnectedSignal = ({ userId }) => {
    console.log('Peer disconnected:', userId);
    webRTCService.removePeer(userId);
    
    setConnectedPeers(prev => {
      const newPeers = new Set(prev);
      newPeers.delete(userId);
      return newPeers;
    });
  };

  /**
   * Handle remote stream received
   */
  const handleRemoteStream = (userId, stream) => {
    console.log('Remote stream received from:', userId);
    
    setRemoteStreams(prev => {
      const newStreams = new Map(prev);
      newStreams.set(userId, stream);
      return newStreams;
    });

    // Play audio
    setTimeout(() => {
      const audioElement = audioRefs.current.get(userId);
      if (audioElement && stream) {
        audioElement.srcObject = stream;
        audioElement.play().catch(err => {
          console.error('Error playing audio:', err);
        });
      }
    }, 100);
  };

  /**
   * Handle peer connected
   */
  const handlePeerConnected = (userId) => {
    console.log('Peer connected:', userId);
    setConnectedPeers(prev => new Set(prev).add(userId));
    toast.success(`Connected to ${getUserName(userId, participants)}`);
  };

  /**
   * Handle peer disconnected
   */
  const handlePeerDisconnected = (userId) => {
    console.log('Peer disconnected:', userId);
    setConnectedPeers(prev => {
      const newPeers = new Set(prev);
      newPeers.delete(userId);
      return newPeers;
    });
  };

  /**
   * Handle WebRTC error
   */
  const handleWebRTCError = ({ type, message, userId }) => {
    console.error('WebRTC error:', type, message, userId);
    toast.error(message);

    // Track connection errors per user
    if (userId) {
      setConnectionErrors(prev => {
        const newErrors = new Map(prev);
        newErrors.set(userId, { type, message, timestamp: Date.now() });
        return newErrors;
      });
    }
  };

  /**
   * Handle speaking status change
   */
  const handleSpeakingChange = (isSpeaking) => {
    // This is for local user speaking status
    // Broadcast to other users via WebSocket
    socketService.emit('voice:speaking-status', {
      channelId,
      isSpeaking
    });
  };

  /**
   * Handle remote user speaking status
   */
  const handleRemoteSpeaking = ({ userId, isSpeaking }) => {
    setSpeakingUsers(prev => {
      const newSpeaking = new Set(prev);
      if (isSpeaking) {
        newSpeaking.add(userId);
      } else {
        newSpeaking.delete(userId);
      }
      return newSpeaking;
    });
  };

  /**
   * Handle moderation mute event
   */
  const handleModerationMute = ({ targetUserId, channel: updatedChannel }) => {
    setChannel(updatedChannel);
    setParticipants(updatedChannel.participants);
    const participant = updatedChannel.participants.find(p => p.user._id === targetUserId);
    if (participant) {
      toast.info(`${participant.user.name || participant.user.handle} was muted by a moderator`);
    }
  };

  /**
   * Handle moderation kick event
   */
  const handleModerationKick = ({ targetUserId, reason, channel: updatedChannel }) => {
    setChannel(updatedChannel);
    setParticipants(updatedChannel.participants);
    const userName = getUserName(targetUserId, participants);
    toast.warning(`${userName} was kicked${reason ? `: ${reason}` : ''}`);
  };

  /**
   * Handle moderation ban event
   */
  const handleModerationBan = ({ targetUserId, reason, channel: updatedChannel }) => {
    setChannel(updatedChannel);
    setParticipants(updatedChannel.participants);
    const userName = getUserName(targetUserId, participants);
    toast.error(`${userName} was banned${reason ? `: ${reason}` : ''}`);
  };

  /**
   * Handle you were kicked
   */
  const handleYouWereKicked = ({ reason }) => {
    toast.error(`You were kicked from the channel${reason ? `: ${reason}` : ''}`);
    setTimeout(() => {
      navigate('/channels');
    }, 2000);
  };

  /**
   * Handle you were banned
   */
  const handleYouWereBanned = ({ reason }) => {
    toast.error(`You were banned from the channel${reason ? `: ${reason}` : ''}`);
    setTimeout(() => {
      navigate('/channels');
    }, 2000);
  };

  /**
   * Handle you were muted
   */
  const handleYouWereMuted = () => {
    toast.warning('You were muted by a moderator');
    setIsMuted(true);
    webRTCService.toggleMute(); // Force mute
  };

  /**
   * Handle role changed
   */
  const handleRoleChanged = ({ targetUserId, newRole, channel: updatedChannel }) => {
    setChannel(updatedChannel);
    setParticipants(updatedChannel.participants);
    
    if (targetUserId === currentUser?._id) {
      toast.success(`Your role was changed to ${newRole}`);
    } else {
      const userName = getUserName(targetUserId, updatedChannel.participants);
      toast.info(`${userName}'s role was changed to ${newRole}`);
    }
  };

  /**
   * Handle right-click on participant
   */
  const handleParticipantContextMenu = (e, participant) => {
    e.preventDefault();
    
    // Don't show context menu for yourself
    if (participant.user._id === currentUser?._id) {
      return;
    }

    setContextMenu({
      participant,
      position: { x: e.clientX, y: e.clientY }
    });
  };

  /**
   * Refresh channel data after moderation action
   */
  const refreshChannel = async () => {
    try {
      const response = await voiceChannelAPI.getById(channelId);
      setChannel(response.data.channel);
      setParticipants(response.data.channel.participants);
    } catch (error) {
      console.error('Failed to refresh channel:', error);
    }
  };

  /**
   * Handle remote user speaking status
   */
  const handleRemoteSpeaking = ({ userId, isSpeaking }) => {
    setSpeakingUsers(prev => {
      const newSpeaking = new Set(prev);
      if (isSpeaking) {
        newSpeaking.add(userId);
      } else {
        newSpeaking.delete(userId);
      }
      return newSpeaking;
    });
  };

  /**
   * Toggle mute/unmute
   */
  const toggleMute = () => {
    const muted = webRTCService.toggleMute();
    setIsMuted(muted);
    
    // Broadcast mute status
    socketService.emit('voice:mute-status', { 
      channelId, 
      isMuted: muted 
    });

    toast.success(muted ? 'Microphone muted' : 'Microphone unmuted');
  };

  /**
   * Toggle screen share
   */
  const toggleScreenShare = async () => {
    try {
      if (isScreenSharing) {
        webRTCService.stopScreenShare();
        setIsScreenSharing(false);
        toast.success('Screen sharing stopped');
        
        // Broadcast screen share stopped
        socketService.emit('voice:screen-share-status', {
          channelId,
          isSharing: false
        });
      } else {
        await webRTCService.startScreenShare();
        setIsScreenSharing(true);
        toast.success('Screen sharing started');
        
        // Broadcast screen share started
        socketService.emit('voice:screen-share-status', {
          channelId,
          isSharing: true
        });
      }
    } catch (error) {
      console.error('Screen share error:', error);
      toast.error(error.message || 'Failed to share screen');
    }
  };

  /**
   * Switch audio input device
   */
  const switchAudioDevice = async (deviceId) => {
    try {
      await webRTCService.switchAudioDevice(deviceId);
      setSelectedDevice(deviceId);
      setShowDeviceMenu(false);
      toast.success('Audio device switched');
    } catch (error) {
      console.error('Failed to switch device:', error);
      toast.error('Failed to switch audio device');
    }
  };

  /**
   * Leave voice channel
   */
  const leaveChannel = () => {
    socketService.emit('voice:leave', { channelId });
    navigate('/channels');
  };

  /**
   * Cleanup on unmount
   */
  const cleanup = () => {
    webRTCService.destroy();
    socketService.off('voice:joined');
    socketService.off('voice:user-joined');
    socketService.off('voice:user-left');
    socketService.off('voice:channel-updated');
    socketService.off('voice:user-muted');
    socketService.off('voice:speaking-status');
    socketService.off('webrtc:signal');
    socketService.off('webrtc:connect-request');
    socketService.off('webrtc:peer-disconnected');
    socketService.off('voice:error');
  };

  /**
   * Get user name from participants
   */
  const getUserName = (userId, participantsList) => {
    const participant = participantsList.find(p => p.user._id === userId);
    return participant?.user?.displayName || participant?.user?.username || 'Unknown';
  };

  if (isConnecting) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Connecting to voice channel...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {channel?.name || 'Voice Room'}
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            {participants.length} participant{participants.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Moderation Panel */}
        {channel && currentUser && (
          <ModerationPanel 
            channel={channel} 
            currentUser={currentUser}
            onUpdate={refreshChannel}
          />
        )}

        {/* Participants Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
          {participants.map(participant => (
            <div
              key={participant.user._id}
              onContextMenu={(e) => handleParticipantContextMenu(e, participant)}
            >
              <ParticipantCard
                participant={participant}
                isConnected={connectedPeers.has(participant.user._id)}
                isSpeaking={speakingUsers.has(participant.user._id)}
                hasError={connectionErrors.has(participant.user._id)}
                audioRef={(el) => {
                  if (el) audioRefs.current.set(participant.user._id, el);
                }}
              />
            </div>
          ))}
        </div>

        {/* Context Menu */}
        {contextMenu && channel && currentUser && (
          <ParticipantContextMenu
            participant={contextMenu.participant}
            channel={channel}
            currentUser={currentUser}
            position={contextMenu.position}
            onClose={() => setContextMenu(null)}
            onUpdate={refreshChannel}
          />
        )}

        {/* Controls */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <div className="flex justify-center gap-4 flex-wrap">
            {/* Mute/Unmute Button */}
            <button
              onClick={toggleMute}
              className={`p-4 rounded-full transition-colors ${
                isMuted 
                  ? 'bg-red-500 hover:bg-red-600' 
                  : 'bg-blue-500 hover:bg-blue-600'
              } text-white shadow-lg`}
              title={isMuted ? 'Unmute (M)' : 'Mute (M)'}
            >
              <span className="material-symbols-outlined">
                {isMuted ? 'mic_off' : 'mic'}
              </span>
            </button>

            {/* Audio Device Selector */}
            {audioDevices.length > 1 && (
              <div className="relative">
                <button
                  onClick={() => setShowDeviceMenu(!showDeviceMenu)}
                  className="p-4 rounded-full bg-gray-500 hover:bg-gray-600 text-white shadow-lg transition-colors"
                  title="Select microphone"
                >
                  <span className="material-symbols-outlined">settings_voice</span>
                </button>
                
                {showDeviceMenu && (
                  <div className="absolute bottom-full mb-2 left-0 bg-white dark:bg-gray-700 rounded-lg shadow-xl p-2 min-w-[200px] z-10">
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 px-2 py-1">
                      Select Microphone
                    </p>
                    {audioDevices.map(device => (
                      <button
                        key={device.deviceId}
                        onClick={() => switchAudioDevice(device.deviceId)}
                        className={`w-full text-left px-3 py-2 rounded text-sm hover:bg-gray-100 dark:hover:bg-gray-600 ${
                          selectedDevice === device.deviceId 
                            ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' 
                            : 'text-gray-700 dark:text-gray-200'
                        }`}
                      >
                        {device.label || `Microphone ${device.deviceId.slice(0, 8)}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Screen Share Button */}
            <button
              onClick={toggleScreenShare}
              className={`p-4 rounded-full transition-colors ${
                isScreenSharing 
                  ? 'bg-green-500 hover:bg-green-600' 
                  : 'bg-gray-500 hover:bg-gray-600'
              } text-white shadow-lg`}
              title={isScreenSharing ? 'Stop sharing' : 'Share screen'}
            >
              <span className="material-symbols-outlined">
                {isScreenSharing ? 'stop_screen_share' : 'screen_share'}
              </span>
            </button>

            {/* Leave Button */}
            <button
              onClick={leaveChannel}
              className="p-4 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg transition-colors"
              title="Leave channel"
            >
              <span className="material-symbols-outlined">call_end</span>
            </button>
          </div>

          {/* Connection Info */}
          <div className="mt-4 text-center text-sm text-gray-600 dark:text-gray-400">
            <p>
              Connected: {connectedPeers.size} / {participants.length - 1} participants
            </p>
            {connectionErrors.size > 0 && (
              <p className="text-red-500 mt-1">
                {connectionErrors.size} connection error{connectionErrors.size > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Participant Card Component
 */
const ParticipantCard = ({ participant, isConnected, isSpeaking, hasError, audioRef }) => {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-md p-4 transition-all ${
      isSpeaking ? 'ring-2 ring-green-500 ring-opacity-50' : ''
    }`}>
      <div className="flex flex-col items-center">
        <div className="relative mb-3">
          <img
            src={participant.user.avatar || '/default-avatar.png'}
            alt={participant.user.displayName}
            className={`w-16 h-16 rounded-full transition-all ${
              isSpeaking ? 'ring-4 ring-green-400 ring-opacity-75' : ''
            }`}
          />
          {/* Connection status indicator */}
          {isConnected && !hasError && (
            <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white"
                 title="Connected"></div>
          )}
          {hasError && (
            <div className="absolute bottom-0 right-0 w-4 h-4 bg-red-500 rounded-full border-2 border-white"
                 title="Connection error"></div>
          )}
          {!isConnected && !hasError && (
            <div className="absolute bottom-0 right-0 w-4 h-4 bg-yellow-500 rounded-full border-2 border-white animate-pulse"
                 title="Connecting..."></div>
          )}
          
          {/* Speaking indicator */}
          {isSpeaking && (
            <div className="absolute -top-1 -right-1">
              <span className="flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
            </div>
          )}
        </div>
        
        <h3 className="font-semibold text-gray-900 dark:text-white text-center mb-1 text-sm">
          {participant.user.displayName || participant.user.username}
        </h3>
        
        <div className="flex items-center gap-2 flex-wrap justify-center">
          {participant.isMuted && (
            <span className="material-symbols-outlined text-red-500 text-sm" title="Muted">
              mic_off
            </span>
          )}
          {participant.role === 'owner' && (
            <span className="text-xs bg-yellow-500 text-white px-2 py-1 rounded">
              Owner
            </span>
          )}
          {participant.role === 'moderator' && (
            <span className="text-xs bg-blue-500 text-white px-2 py-1 rounded">
              Mod
            </span>
          )}
        </div>
      </div>
      
      {/* Hidden audio element for remote stream */}
      <audio ref={audioRef} autoPlay playsInline />
    </div>
  );
};

export default VoiceRoom;
