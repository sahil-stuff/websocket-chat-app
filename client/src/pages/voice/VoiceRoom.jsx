import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  MicrophoneIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  PhoneXMarkIcon,
  UserPlusIcon,
  Cog6ToothIcon,
  Bars3Icon,
  XMarkIcon,
  ShieldCheckIcon,
  EllipsisVerticalIcon,
  UserMinusIcon,
  NoSymbolIcon,
  SpeakerXMarkIcon as MuteIcon,
  ComputerDesktopIcon,
  StopIcon,
  VideoCameraIcon,
  ChatBubbleLeftIcon
} from '@heroicons/react/24/solid';
import useVoiceRoom from '../../hooks/useVoiceRoom';
import useVideoStream from '../../hooks/useVideoStream';
import socketService from '../../services/socketService';
import { voiceChannelAPI } from '../../services/api';
import { getAvatarUrl } from '../../utils/avatarUtils';
import ConfirmModal from '../../components/common/ConfirmModal';
import ChannelSettingsModal from '../../components/voice/ChannelSettingsModal';
import ActivityLog from '../../components/voice/ActivityLog';
import RecordingControls from '../../components/voice/RecordingControls';
import HandRaiseButton from '../../components/voice/HandRaiseButton';
import ReactionsPanel from '../../components/voice/ReactionsPanel';
import ChatSidebar from '../../components/voice/ChatSidebar';
import ConnectionQualityIndicator from '../../components/voice/ConnectionQualityIndicator';
import KeyboardShortcutsModal from '../../components/voice/KeyboardShortcutsModal';
import SpatialRoomCanvas from '../../components/voice/SpatialRoomCanvas';
import GiftAnimationOverlay from '../../components/voice/GiftAnimationOverlay';
import MobileVoiceBottomSheet from '../../components/voice/MobileVoiceBottomSheet';
import MobileVoiceControls from '../../components/voice/MobileVoiceControls';
import toast from 'react-hot-toast';

const VoiceRoom = () => {
  const { channelId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const canvasRef = useRef(null);
  const remoteAudioRefs = useRef(new Map());

  const {
    localAudioStream,
    participants,
    isMuted,
    speakerEnabled,
    isConnecting,
    error,
    audioLevel,
    sfuTopology,
    sfuActiveSpeakerId,
    toggleMute,
    toggleSpeaker,
    joinRoom,
    leaveRoom
  } = useVoiceRoom(channelId);

  // Video stream hook
  const {
    videoStream,
    isVideoEnabled,
    toggleVideo
  } = useVideoStream();

  const isAudioEnabled = !isMuted;
  const isSpeakerEnabled = speakerEnabled;
  const isConnected = !isConnecting && !error;

  const [channelInfo, setChannelInfo] = useState(null);
  const [showSidebar, setShowSidebar] = useState(true);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showModMenu, setShowModMenu] = useState(null);
  const [showEndChannelModal, setShowEndChannelModal] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [screenStream, setScreenStream] = useState(null);
  const screenVideoRef = useRef(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showActivityLog, setShowActivityLog] = useState(false);
  
  // New feature states
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [raisedHands, setRaisedHands] = useState(new Set());
  const [pendingAccessRequests, setPendingAccessRequests] = useState([]);
  const [showChat, setShowChat] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [showKeyboardShortcuts, setShowKeyboardShortcuts] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'spatial'
  const [activeGift, setActiveGift] = useState(null);
  const [showMobileBottomSheet, setShowMobileBottomSheet] = useState(false);
  
  // Confirmation modals
  const [confirmModal, setConfirmModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    confirmText: 'Confirm',
    confirmButtonClass: 'bg-red-500 hover:bg-red-600'
  });

  // Join voice room on mount
  useEffect(() => {
    joinRoom();
  }, [joinRoom]);

  // Setup WebSocket listeners for new features
  useEffect(() => {
    const socket = socketService.socket;
    if (!socket) return;

    // Hand raise events
    const handleHandRaised = ({ userId, userName }) => {
      setRaisedHands(prev => new Set([...prev, userId]));
      toast(`${userName} raised their hand`, { icon: '✋' });
    };

    const handleHandLowered = ({ userId }) => {
      setRaisedHands(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    };

    // Reaction events
    const handleReaction = ({ userId, userName, emoji }) => {
      toast(`${userName} reacted ${emoji}`, { duration: 2000 });
    };

    const handleGiftReceived = (data) => {
      setActiveGift(data);
      setTimeout(() => {
        setActiveGift(null);
      }, 4500);
    };

    // Access request events (Host notification)
    const handleAccessRequested = ({ userId, userName }) => {
      setPendingAccessRequests(prev => {
        if (prev.some(r => r.userId === userId)) return prev;
        return [...prev, { userId, userName, requestedAt: Date.now() }];
      });
      toast(`${userName} requested stage access 🎭`, { duration: 4000, icon: '✋' });
    };

    const handleRoleUpdated = ({ userId, newRole, channel }) => {
      if (channel) setChannelInfo(channel);
      toast.success(`Role updated to ${newRole}`);
    };

    // Chat message events
    const handleChatMessage = (message) => {
      setChatMessages(prev => [...prev, message]);
    };

    // Recording events
    const handleRecordingStarted = ({ startedByName }) => {
      setIsRecording(true);
      setIsPaused(false);
      toast.success(`Recording started by ${startedByName}`);
    };

    const handleRecordingStopped = ({ stoppedByName }) => {
      setIsRecording(false);
      setIsPaused(false);
      setRecordingDuration(0);
      toast.success(`Recording stopped by ${stoppedByName}`);
    };

    // Video status events
    const handleVideoStatus = ({ userId, isVideoEnabled }) => {
      console.log(`User ${userId} video: ${isVideoEnabled}`);
    };

    socket.on('voice:hand-raised', handleHandRaised);
    socket.on('voice:hand-lowered', handleHandLowered);
    socket.on('voice:reaction', handleReaction);
    socket.on('voice-room:gift-received', handleGiftReceived);
    socket.on('voice:access-requested', handleAccessRequested);
    socket.on('voice:role-updated', handleRoleUpdated);
    socket.on('voice:chat-message', handleChatMessage);
    socket.on('voice:recording-started', handleRecordingStarted);
    socket.on('voice:recording-stopped', handleRecordingStopped);
    socket.on('voice:video-status', handleVideoStatus);

    return () => {
      socket.off('voice:hand-raised', handleHandRaised);
      socket.off('voice:hand-lowered', handleHandLowered);
      socket.off('voice:reaction', handleReaction);
      socket.off('voice-room:gift-received', handleGiftReceived);
      socket.off('voice:access-requested', handleAccessRequested);
      socket.off('voice:role-updated', handleRoleUpdated);
      socket.off('voice:chat-message', handleChatMessage);
      socket.off('voice:recording-started', handleRecordingStarted);
      socket.off('voice:recording-stopped', handleRecordingStopped);
      socket.off('voice:video-status', handleVideoStatus);
    };
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ctrl+D: Toggle mute
      if (e.ctrlKey && e.key === 'd') {
        e.preventDefault();
        toggleMute();
      }
      // Ctrl+E: Toggle video
      else if (e.ctrlKey && e.key === 'e') {
        e.preventDefault();
        toggleVideo();
      }
      // Ctrl+Shift+H: Toggle hand raise
      else if (e.ctrlKey && e.shiftKey && e.key === 'H') {
        e.preventDefault();
        handleToggleHandRaise();
      }
      // Ctrl+Shift+C: Toggle chat
      else if (e.ctrlKey && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        setShowChat(prev => !prev);
      }
      // ?: Show keyboard shortcuts
      else if (e.key === '?' && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        setShowKeyboardShortcuts(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleMute, toggleVideo]);

  // Setup WebSocket listeners for voice channel updates
  useEffect(() => {
    const socket = socketService.socket;
    if (!socket) return;

    // Listen for voice:joined event (initial channel data)
    const handleVoiceJoined = ({ channel, participants: channelParticipants }) => {
      console.log('[VoiceRoom] voice:joined event received:', {
        channelName: channel?.name,
        participantCount: channelParticipants?.length || 0,
        participants: channelParticipants
      });
      
      if (channel) {
        setChannelInfo(channel);
        const creatorId = typeof channel.creator === 'object' ? channel.creator._id : channel.creator;
        setIsAdmin(creatorId === user._id);
      }
    };

    // Listen for voice:user-joined event (new user joined) - CRITICAL FIX
    const handleUserJoinedChannel = ({ userId, participants: channelParticipants, channel }) => {
      console.log('[VoiceRoom] voice:user-joined event received:', {
        newUserId: userId,
        participantCount: channelParticipants?.length || 0,
        fullChannel: channel
      });
      
      // CRITICAL: Update channelInfo with the new channel data
      // This ensures ALL users see the updated participant list
      if (channel) {
        console.log('[VoiceRoom] Updating channelInfo with new participant data');
        setChannelInfo(channel); // This will trigger re-render with new participants
      }
    };

    // Listen for voice:user-left event (user left)
    const handleUserLeft = ({ userId, channel }) => {
      console.log('[VoiceRoom] voice:user-left event received:', { userId });
      if (channel) {
        setChannelInfo(channel);
      }
    };

    // Listen for channel deleted event
    const handleChannelDeleted = ({ channelId: deletedChannelId }) => {
      console.log('[VoiceRoom] voice-channel:deleted event received:', { deletedChannelId });
      if (deletedChannelId === channelId) {
        toast.error('Channel has been ended by the owner');
        navigate('/channels');
      }
    };

    socket.on('voice:joined', handleVoiceJoined);
    socket.on('voice:user-joined', handleUserJoinedChannel);
    socket.on('voice:user-left', handleUserLeft);
    socket.on('voice-channel:deleted', handleChannelDeleted);

    // Emit voice:join to get initial channel data
    socket.emit('voice:join', { channelId });
    console.log('[VoiceRoom] Emitted voice:join for channel:', channelId);

    return () => {
      socket.off('voice:joined', handleVoiceJoined);
      socket.off('voice:user-joined', handleUserJoinedChannel);
      socket.off('voice:user-left', handleUserLeft);
      socket.off('voice-channel:deleted', handleChannelDeleted);
    };
  }, [channelId, user._id, navigate]);

  // Close moderation menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showModMenu && !event.target.closest('.mod-menu-container')) {
        setShowModMenu(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showModMenu]);

  // Fetch channel info
  useEffect(() => {
    fetchChannelInfo();
  }, [channelId]);

  // Update session duration
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionDuration(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Setup audio visualizer
  useEffect(() => {
    if (!canvasRef.current || !localAudioStream) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = audioContext.createAnalyser();
    const source = audioContext.createMediaStreamSource(localAudioStream);
    source.connect(analyser);
    analyser.fftSize = 256;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      requestAnimationFrame(draw);

      analyser.getByteFrequencyData(dataArray);

      ctx.fillStyle = 'rgb(249, 250, 251)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let barHeight;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        barHeight = (dataArray[i] / 255) * canvas.height * 0.8;

        const gradient = ctx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
        gradient.addColorStop(0, '#8b5cf6');
        gradient.addColorStop(1, '#6366f1');

        ctx.fillStyle = gradient;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

        x += barWidth + 1;
      }
    };

    draw();

    return () => {
      audioContext.close();
    };
  }, [localAudioStream]);

  // Setup remote audio elements
  useEffect(() => {
    participants.forEach((participant) => {
      const userId = participant.userId;
      if (participant.stream) {
        let audio = remoteAudioRefs.current.get(userId);
        if (!audio) {
          audio = new Audio();
          audio.autoplay = true;
          remoteAudioRefs.current.set(userId, audio);
        }
        audio.srcObject = participant.stream;
        audio.muted = !isSpeakerEnabled;
      }
    });

    // Cleanup removed participants
    const activeUserIds = new Set(participants.map(p => p.userId));
    remoteAudioRefs.current.forEach((audio, userId) => {
      if (!activeUserIds.has(userId)) {
        audio.pause();
        audio.srcObject = null;
        remoteAudioRefs.current.delete(userId);
      }
    });
  }, [participants, isSpeakerEnabled]);

  const fetchChannelInfo = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/voice-channels/${channelId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      
      console.log('[VoiceRoom] Fetched channel data:', data);
      
      if (data.success && data.data && data.data.channel) {
        const channel = data.data.channel;
        setChannelInfo(channel);
        
        // Check if current user is the creator (owner)
        const creatorId = typeof channel.creator === 'object' ? channel.creator._id : channel.creator;
        setIsAdmin(creatorId === user._id);
        
        console.log('[VoiceRoom] Channel info set:', {
          channelName: channel.name,
          creatorId,
          currentUserId: user._id,
          isAdmin: creatorId === user._id,
          participantCount: channel.participants?.length || 0
        });
      }
    } catch (error) {
      console.error('Error fetching channel info:', error);
      toast.error('Failed to load channel information');
    }
  };

  const handleLeaveRoom = () => {
    leaveRoom();
    navigate(-1);
    toast.success('Left voice room');
  };

  /**
   * Toggle hand raise
   */
  const handleToggleHandRaise = () => {
    const socket = socketService.socket;
    if (!socket) return;

    if (isHandRaised) {
      socket.emit('voice:hand-lower', { channelId });
      setIsHandRaised(false);
      setRaisedHands(prev => {
        const newSet = new Set(prev);
        newSet.delete(user._id);
        return newSet;
      });
    } else {
      socket.emit('voice:hand-raise', { channelId });
      setIsHandRaised(true);
      setRaisedHands(prev => new Set([...prev, user._id]));
    }
  };

  /**
   * Send reaction
   */
  const handleReaction = (emoji) => {
    const socket = socketService.socket;
    if (!socket) return;

    socket.emit('voice:reaction', { channelId, emoji });
  };

  /**
   * Send chat message
   */
  const handleSendChatMessage = (message) => {
    const socket = socketService.socket;
    if (!socket) return;

    socket.emit('voice:chat-message', { channelId, message });
  };

  /**
   * Send file in chat
   */
  const handleSendChatFile = async (file) => {
    // TODO: Implement file upload
    toast.error('File upload coming soon');
  };

  /**
   * Recording handlers
   */
  const handleStartRecording = async () => {
    try {
      await voiceChannelAPI.startRecording(channelId);
      const socket = socketService.socket;
      if (socket) {
        socket.emit('voice:recording-started', { channelId });
      }
      setIsRecording(true);
      setIsPaused(false);
      toast.success('Recording started');
    } catch (error) {
      console.error('Start recording error:', error);
      toast.error('Failed to start recording');
    }
  };

  const handlePauseRecording = async () => {
    try {
      await voiceChannelAPI.pauseRecording(channelId);
      setIsPaused(true);
      toast.success('Recording paused');
    } catch (error) {
      console.error('Pause recording error:', error);
      toast.error('Failed to pause recording');
    }
  };

  const handleResumeRecording = async () => {
    try {
      await voiceChannelAPI.resumeRecording(channelId);
      setIsPaused(false);
      toast.success('Recording resumed');
    } catch (error) {
      console.error('Resume recording error:', error);
      toast.error('Failed to resume recording');
    }
  };

  const handleStopRecording = async () => {
    try {
      await voiceChannelAPI.stopRecording(channelId);
      const socket = socketService.socket;
      if (socket) {
        socket.emit('voice:recording-stopped', { channelId });
      }
      setIsRecording(false);
      setIsPaused(false);
      setRecordingDuration(0);
      toast.success('Recording stopped');
    } catch (error) {
      console.error('Stop recording error:', error);
      toast.error('Failed to stop recording');
    }
  };

  /**
   * Toggle video
   */
  const handleToggleVideo = async () => {
    try {
      await toggleVideo();
      const socket = socketService.socket;
      if (socket) {
        socket.emit('voice:video-status', { 
          channelId, 
          isVideoEnabled: !isVideoEnabled 
        });
      }
    } catch (error) {
      console.error('Toggle video error:', error);
      toast.error('Failed to toggle video');
    }
  };

  const handleInviteMembers = () => {
    console.log('[VoiceRoom] Invite members clicked');
    toast('Invite members feature coming soon!', { icon: '👥' });
  };

  const handleChannelSettings = () => {
    console.log('[VoiceRoom] Channel settings clicked');
    setShowSettingsModal(true);
  };

  /**
   * Handle channel update from settings modal
   */
  const handleChannelUpdate = (updatedChannel) => {
    console.log('[VoiceRoom] Channel updated:', updatedChannel);
    setChannelInfo(updatedChannel);
    toast.success('Channel settings updated');
  };

  /**
   * Handle channel deletion from settings modal
   */
  const handleChannelDelete = () => {
    console.log('[VoiceRoom] Channel deleted, navigating away');
    navigate('/channels');
  };

  /**
   * Start screen sharing
   */
  const handleStartScreenShare = async () => {
    try {
      console.log('[VoiceRoom] Starting screen share...');
      
      // Request screen share
      const stream = await navigator.mediaDevices.getDisplayMedia({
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

      setScreenStream(stream);
      setIsScreenSharing(true);

      // Display screen share in video element
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = stream;
      }

      // Notify other participants via WebSocket
      if (socketService.socket) {
        socketService.socket.emit('voice:screen-share-status', {
          channelId,
          isSharing: true
        });
      }

      // Handle when user stops sharing via browser button
      stream.getVideoTracks()[0].onended = () => {
        handleStopScreenShare();
      };

      toast.success('Screen sharing started');
      console.log('[VoiceRoom] Screen share started successfully');
    } catch (error) {
      console.error('[VoiceRoom] Screen share error:', error);
      
      if (error.name === 'NotAllowedError') {
        toast.error('Screen sharing permission denied');
      } else {
        toast.error('Failed to start screen sharing');
      }
    }
  };

  /**
   * Stop screen sharing
   */
  const handleStopScreenShare = () => {
    console.log('[VoiceRoom] Stopping screen share...');
    
    if (screenStream) {
      // Stop all tracks
      screenStream.getTracks().forEach(track => {
        track.stop();
      });
      
      setScreenStream(null);
      setIsScreenSharing(false);

      // Clear video element
      if (screenVideoRef.current) {
        screenVideoRef.current.srcObject = null;
      }

      // Notify other participants
      if (socketService.socket) {
        socketService.socket.emit('voice:screen-share-status', {
          channelId,
          isSharing: false
        });
      }

      toast.success('Screen sharing stopped');
      console.log('[VoiceRoom] Screen share stopped');
    }
  };

  // Moderation functions
  const handleKickUser = (participantId, participantName) => {
    console.log('[VoiceRoom] Kick user clicked:', { participantId, participantName });
    setConfirmModal({
      isOpen: true,
      title: 'Kick User',
      message: `Are you sure you want to kick ${participantName} from the channel?`,
      confirmText: 'Kick',
      confirmButtonClass: 'bg-red-500 hover:bg-red-600',
      onConfirm: async () => {
        try {
          console.log('[VoiceRoom] Calling kick API...');
          await voiceChannelAPI.kickUser(channelId, participantId, 'Kicked by owner');
          toast.success(`${participantName} has been kicked`);
          setShowModMenu(null);
        } catch (error) {
          console.error('[VoiceRoom] Kick error:', error);
          toast.error('Failed to kick user');
        }
      }
    });
  };

  const handleMuteUser = (participantId, participantName) => {
    console.log('[VoiceRoom] Mute user clicked:', { participantId, participantName });
    setConfirmModal({
      isOpen: true,
      title: 'Mute User',
      message: `Mute ${participantName}? They won't be able to unmute themselves.`,
      confirmText: 'Mute',
      confirmButtonClass: 'bg-orange-500 hover:bg-orange-600',
      onConfirm: async () => {
        try {
          console.log('[VoiceRoom] Calling mute API...');
          await voiceChannelAPI.muteUser(channelId, participantId, 'Muted by owner');
          toast.success(`${participantName} has been muted`);
          setShowModMenu(null);
        } catch (error) {
          console.error('[VoiceRoom] Mute error:', error);
          toast.error('Failed to mute user');
        }
      }
    });
  };

  const handleBanUser = (participantId, participantName) => {
    console.log('[VoiceRoom] Ban user clicked:', { participantId, participantName });
    setConfirmModal({
      isOpen: true,
      title: 'Ban User',
      message: `Ban ${participantName} from the channel? They won't be able to rejoin.`,
      confirmText: 'Ban',
      confirmButtonClass: 'bg-red-600 hover:bg-red-700',
      onConfirm: async () => {
        try {
          console.log('[VoiceRoom] Calling ban API...');
          await voiceChannelAPI.banUser(channelId, participantId, 'Banned by owner');
          toast.success(`${participantName} has been banned`);
          setShowModMenu(null);
        } catch (error) {
          console.error('[VoiceRoom] Ban error:', error);
          toast.error('Failed to ban user');
        }
      }
    });
  };

  const handleMuteAll = () => {
    console.log('[VoiceRoom] Mute all clicked');
    setConfirmModal({
      isOpen: true,
      title: 'Mute All Participants',
      message: 'Mute all participants in the channel?',
      confirmText: 'Mute All',
      confirmButtonClass: 'bg-orange-500 hover:bg-orange-600',
      onConfirm: async () => {
        try {
          console.log('[VoiceRoom] Muting all participants:', allParticipants.filter(p => !p.isMe));
          const mutePromises = allParticipants
            .filter(p => !p.isMe)
            .map(p => {
              console.log('[VoiceRoom] Muting:', p.name, p.id);
              return voiceChannelAPI.muteUser(channelId, p.id, 'Muted all by owner');
            });
          
          await Promise.all(mutePromises);
          toast.success('All participants muted');
        } catch (error) {
          console.error('[VoiceRoom] Mute all error:', error);
          toast.error('Failed to mute all participants');
        }
      }
    });
  };

  const handleEndChannel = () => {
    console.log('[VoiceRoom] End channel clicked');
    setConfirmModal({
      isOpen: true,
      title: 'End Channel',
      message: 'End this channel for everyone? This will kick all participants and delete the channel permanently.',
      confirmText: 'End Channel',
      confirmButtonClass: 'bg-red-600 hover:bg-red-700',
      onConfirm: async () => {
        try {
          console.log('[VoiceRoom] Deleting channel...');
          await voiceChannelAPI.delete(channelId);
          toast.success('Channel ended');
          navigate('/channels');
        } catch (error) {
          console.error('[VoiceRoom] End channel error:', error);
          toast.error('Failed to end channel');
        }
      }
    });
  };

  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Build participants list from channelInfo (real data from backend)
  const allParticipants = useMemo(() => {
    const participantsList = [];
    
    const myParticipant = channelInfo?.participants?.find(p => (p.user?._id || p.user) === user._id);
    const myRole = myParticipant?.role || (isAdmin ? 'host' : 'speaker');

    // Add current user first
    participantsList.push({
      id: user._id,
      name: user.name || user.handle || 'You',
      handle: user.handle,
      avatar: user.avatar,
      isMuted: !isAudioEnabled,
      audioLevel: audioLevel || 0,
      role: myRole,
      isMe: true,
      isOwner: isAdmin
    });
    
    // Add other participants from channelInfo
    if (channelInfo?.participants) {
      channelInfo.participants.forEach((p) => {
        const participantUser = p.user;
        const participantUserId = participantUser?._id || participantUser;
        
        // Skip if it's the current user
        if (participantUserId === user._id) return;
        
        participantsList.push({
          id: participantUserId,
          name: participantUser?.name || participantUser?.handle || 'Unknown User',
          handle: participantUser?.handle || 'unknown',
          avatar: participantUser?.avatar,
          isMuted: p.isMuted || false,
          role: p.role || 'speaker',
          audioLevel: sfuActiveSpeakerId === participantUserId ? 1 : 0,
          isSpeaking: sfuActiveSpeakerId === participantUserId,
          isMe: false,
          isOwner: false
        });
      });
    }
    
    return participantsList;
  }, [channelInfo, user, isAudioEnabled, audioLevel, isAdmin, sfuActiveSpeakerId]);

  const stageParticipants = useMemo(() => {
    return allParticipants.filter(p => p.role !== 'listener');
  }, [allParticipants]);

  const audienceParticipants = useMemo(() => {
    return allParticipants.filter(p => p.role === 'listener');
  }, [allParticipants]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 dark:from-violet-900 dark:via-purple-900 dark:to-indigo-950">
      {/* Animated Gift Overlay */}
      <GiftAnimationOverlay activeGift={activeGift} />

      {/* Header */}
      <div className="backdrop-blur-xl bg-gradient-to-r from-[#0d59f2]/20 to-purple-900/20 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => setShowSidebar(!showSidebar)}
                  className="lg:hidden p-2 backdrop-blur-md bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg transition-all"
                >
                  {showSidebar ? (
                    <XMarkIcon className="w-6 h-6" />
                  ) : (
                    <Bars3Icon className="w-6 h-6" />
                  )}
                </button>
                <div>
                  <h1 className="text-2xl font-bold text-white flex items-center space-x-2">
                    <span>🎙️</span>
                    <span>{channelInfo?.name || 'Voice Room'}</span>
                    {sfuTopology === 'sfu' && (
                      <span className="ml-2 px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                        SFU Active
                      </span>
                    )}
                  </h1>
                  {channelInfo?.description && (
                    <p className="text-sm text-white/70 mt-1">{channelInfo.description}</p>
                  )}
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 sm:space-x-3">
              {/* View Mode Switcher */}
              <div className="flex items-center bg-slate-900/80 p-1 rounded-xl border border-white/10">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    viewMode === 'grid'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Grid View
                </button>
                <button
                  onClick={() => setViewMode('spatial')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    viewMode === 'spatial'
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Spatial 2D View
                </button>
              </div>

              <div className="hidden sm:flex items-center px-3 py-2 backdrop-blur-md bg-white/10 border border-white/20 rounded-lg">
                <span className="text-white/80 text-sm font-medium">
                  {formatDuration(sessionDuration)}
                </span>
              </div>
              {isAdmin && (
                <>
                  <button
                    onClick={handleMuteAll}
                    className="hidden md:flex items-center space-x-2 px-3 py-2 backdrop-blur-md bg-orange-500/90 hover:bg-orange-600 border border-orange-400/50 text-white rounded-lg transition-all transform hover:scale-105 text-sm font-medium shadow-lg shadow-orange-500/30"
                    title="Mute All Participants"
                  >
                    <MuteIcon className="w-4 h-4" />
                    <span>Mute All</span>
                  </button>
                  <button
                    onClick={handleInviteMembers}
                    className="p-2.5 backdrop-blur-md bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg transition-all transform hover:scale-105"
                    title="Invite Members"
                  >
                    <UserPlusIcon className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleChannelSettings}
                    className="p-2.5 backdrop-blur-md bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg transition-all transform hover:scale-105"
                    title="Channel Settings"
                  >
                    <Cog6ToothIcon className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleEndChannel}
                    className="hidden md:flex items-center space-x-2 px-3 py-2 backdrop-blur-md bg-red-600/90 hover:bg-red-700 border border-red-500/50 text-white rounded-lg transition-all transform hover:scale-105 text-sm font-medium shadow-lg shadow-red-600/30"
                    title="End Channel for Everyone"
                  >
                    <NoSymbolIcon className="w-4 h-4" />
                    <span>End Channel</span>
                  </button>
                </>
              )}
              <button
                onClick={handleLeaveRoom}
                className="px-4 py-2.5 backdrop-blur-md bg-red-500/90 hover:bg-red-600 border border-red-400/50 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg shadow-red-500/30"
              >
                Leave Room
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-80px-80px)]"> {/* Adjusted for header and bottom panel */}
        {/* Main Content */}
        <div className="flex-1 flex flex-col items-center justify-center p-3 sm:p-6 lg:p-12 pb-24 md:pb-12 overflow-y-auto">
          {viewMode === 'spatial' ? (
            <div className="w-full max-w-5xl">
              <SpatialRoomCanvas
                participants={allParticipants}
                currentUserId={user._id}
                socket={socketService.socket}
                roomId={channelId}
              />
            </div>
          ) : (
            <>
              {/* Connection Status */}
              {!isConnected && (
                <div className="mb-8 px-6 py-3 backdrop-blur-md bg-yellow-500/30 border border-yellow-400/50 text-yellow-200 rounded-full font-medium shadow-lg shadow-yellow-500/20">
                  Connecting to voice room...
                </div>
              )}

          {/* Stage Access Requests Banner (Host Only) */}
          {isAdmin && pendingAccessRequests.length > 0 && (
            <div className="w-full max-w-6xl mb-6 backdrop-blur-xl bg-amber-500/20 border border-amber-500/40 rounded-2xl p-4 shadow-xl text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="text-2xl animate-bounce">🎭</span>
                  <div>
                    <h4 className="font-bold text-amber-200">Pending Stage Requests ({pendingAccessRequests.length})</h4>
                    <p className="text-xs text-amber-100/80">Audience members requesting to speak on stage</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {pendingAccessRequests.map(req => (
                  <div key={req.userId} className="flex items-center bg-black/40 border border-amber-500/30 rounded-xl px-3 py-1.5 space-x-2 text-sm">
                    <span className="font-semibold text-white">{req.userName}</span>
                    <button
                      onClick={() => {
                        const socket = socketService.socket;
                        if (socket) socket.emit('voice:approve-access', { channelId, targetUserId: req.userId, approvedRole: 'speaker' });
                        setPendingAccessRequests(prev => prev.filter(r => r.userId !== req.userId));
                        toast.success(`Approved ${req.userName} to speak`);
                      }}
                      className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => setPendingAccessRequests(prev => prev.filter(r => r.userId !== req.userId))}
                      className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-bold transition-all"
                    >
                      Ignore
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Partitioned Stage & Audience Layout */}
          <div className="w-full max-w-6xl space-y-8 mb-8">
            {/* 👑 Section 1: Stage & Podium (Speakers / Host) */}
            <div className="backdrop-blur-xl bg-gradient-to-br from-slate-900/90 via-indigo-950/60 to-purple-950/40 border border-violet-500/30 rounded-3xl p-6 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex items-center justify-between mb-5 border-b border-white/10 pb-3">
                <h3 className="text-white text-lg font-extrabold flex items-center gap-2">
                  <span className="text-xl">👑</span>
                  <span className="bg-gradient-to-r from-violet-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">Stage & Podium</span>
                  <span className="bg-violet-500/30 text-violet-200 text-xs px-3 py-0.5 rounded-full font-bold border border-violet-400/30 shadow-sm">
                    {stageParticipants.length} Stage Members
                  </span>
                </h3>

                {/* Request Stage Access button for Audience */}
                {!isAdmin && (
                  <button
                    onClick={() => {
                      const socket = socketService.socket;
                      if (socket) {
                        socket.emit('voice:request-access', { channelId });
                        toast.success('Requested stage access from Host ✋');
                      }
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold rounded-xl shadow-lg transition-all transform hover:scale-105 flex items-center space-x-1.5"
                  >
                    <span>✋</span>
                    <span>Request Stage Access</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {stageParticipants.map((p) => {
                  const isSpeaking = p.isSpeaking || sfuActiveSpeakerId === p.id || (p.isMe && audioLevel > 0.1);
                  const initials = (p.name || 'User').substring(0, 2).toUpperCase();

                  return (
                    <div
                      key={p.id}
                      className={`relative backdrop-blur-xl bg-slate-900/80 border rounded-2xl p-5 flex flex-col items-center justify-center min-h-[180px] transition-all duration-300 shadow-xl ${
                        isSpeaking
                          ? 'border-emerald-400 ring-4 ring-emerald-500/30 shadow-emerald-500/30 bg-emerald-950/30 scale-[1.02]'
                          : 'border-white/10 hover:border-violet-500/40'
                      }`}
                    >
                      {/* Avatar with speaking wave glow */}
                      <div className="relative mb-3">
                        {p.avatar ? (
                          <img
                            src={getAvatarUrl(p.avatar)}
                            alt={p.name}
                            className={`w-20 h-20 rounded-full object-cover border-2 ${
                              isSpeaking ? 'border-emerald-400 ring-4 ring-emerald-400/40' : 'border-slate-700'
                            }`}
                          />
                        ) : (
                          <div
                            className={`w-20 h-20 rounded-full flex items-center justify-center text-xl font-bold border-2 ${
                              isSpeaking
                                ? 'bg-gradient-to-br from-emerald-500 to-teal-700 text-white border-emerald-400'
                                : 'bg-gradient-to-br from-indigo-700 to-violet-800 text-slate-100 border-indigo-500/40'
                            }`}
                          >
                            {initials}
                          </div>
                        )}

                        {/* Soundwave animation overlay when speaking */}
                        {isSpeaking && (
                          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 flex items-end gap-1 bg-emerald-500 px-2 py-0.5 rounded-full shadow-lg">
                            <span className="w-1 h-3 bg-white rounded-full animate-bounce"></span>
                            <span className="w-1 h-4 bg-white rounded-full animate-bounce [animation-delay:0.15s]"></span>
                            <span className="w-1 h-2 bg-white rounded-full animate-bounce [animation-delay:0.3s]"></span>
                          </div>
                        )}
                      </div>

                      {/* Participant Name */}
                      <div className="flex items-center gap-1.5 max-w-full">
                        <span className="text-white font-bold text-sm truncate max-w-[120px]">
                          {p.name || 'User'}
                        </span>
                        {p.isMe && (
                          <span className="text-[10px] bg-blue-500/30 text-blue-300 px-1.5 py-0.2 rounded font-bold border border-blue-400/30">
                            YOU
                          </span>
                        )}
                        {p.isOwner && (
                          <span className="text-[10px] bg-amber-500/30 text-amber-300 px-1.5 py-0.2 rounded font-bold border border-amber-400/30">
                            HOST 👑
                          </span>
                        )}
                      </div>

                      {/* Mic Status Badge */}
                      <div className="absolute top-3 right-3">
                        {p.isMuted ? (
                          <div className="w-7 h-7 rounded-full bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400 shadow" title="Muted">
                            <SpeakerXMarkIcon className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shadow animate-pulse" title="Microphone Active">
                            <MicrophoneIcon className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 👥 Section 2: Audience & Listeners */}
            <div className="backdrop-blur-xl bg-slate-900/60 border border-white/10 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
                <h3 className="text-white text-md font-bold flex items-center gap-2">
                  <span className="text-xl">👥</span>
                  <span className="text-white/90">Audience & Listeners</span>
                  <span className="bg-slate-800 text-slate-300 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-white/10">
                    {audienceParticipants.length} Listeners
                  </span>
                </h3>
              </div>

              {audienceParticipants.length === 0 ? (
                <div className="py-6 text-center text-white/50 text-xs font-medium">
                  No audience members currently.
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5 sm:gap-4">
                  {audienceParticipants.map((p) => {
                    const initials = (p.name || 'User').substring(0, 2).toUpperCase();
                    const hasHandRaised = raisedHands.has(p.id);

                    return (
                      <div
                        key={p.id}
                        className="relative backdrop-blur-md bg-white/5 border border-white/10 rounded-2xl p-3 flex flex-col items-center justify-center transition-all hover:bg-white/10"
                      >
                        {p.avatar ? (
                          <img
                            src={getAvatarUrl(p.avatar)}
                            alt={p.name}
                            className="w-12 h-12 rounded-full object-cover border border-slate-700 mb-2"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center text-sm font-bold border border-slate-700 mb-2">
                            {initials}
                          </div>
                        )}
                        <span className="text-white/80 text-xs font-medium truncate max-w-[80px]">
                          {p.name}
                        </span>
                        {hasHandRaised && (
                          <span className="absolute -top-1 -right-1 text-lg animate-bounce">✋</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Screen Share Display */}
          {isScreenSharing && (
            <div className="w-full max-w-4xl mb-8">
              <div className="backdrop-blur-xl bg-black/50 rounded-xl p-4 border border-white/20 shadow-2xl">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white font-semibold flex items-center space-x-2">
                    <ComputerDesktopIcon className="w-5 h-5" />
                    <span>Your Screen Share</span>
                  </h3>
                  <button
                    onClick={handleStopScreenShare}
                    className="px-3 py-1.5 backdrop-blur-md bg-red-500/90 hover:bg-red-600 border border-red-400/50 text-white rounded-lg text-sm font-medium transition-all transform hover:scale-105 flex items-center space-x-1 shadow-lg shadow-red-500/30"
                  >
                    <StopIcon className="w-4 h-4" />
                    <span>Stop Sharing</span>
                  </button>
                </div>
                <video
                  ref={screenVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full rounded-lg bg-black"
                />
              </div>
            </div>
          )}

            </>
          )}
        </div>

        {/* Desktop Bottom Control Panel */}
        <div className="hidden md:block fixed bottom-0 left-0 right-0 z-40">
          <div className="backdrop-blur-xl bg-gradient-to-t from-[#0d59f2]/20 via-purple-900/30 to-transparent border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 py-4">
              {/* Main Controls Row */}
              <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
                {/* Audio Controls Group */}
                <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md rounded-xl p-2 border border-white/10">
                  {/* Speaker Toggle */}
                  <button
                    onClick={toggleSpeaker}
                    className={`
                      p-2.5 sm:p-3 rounded-lg backdrop-blur-md transition-all transform hover:scale-105
                      ${isSpeakerEnabled
                        ? 'bg-white/10 hover:bg-white/20 border border-white/20'
                        : 'bg-red-500/30 hover:bg-red-500/40 border border-red-400/40'
                      }
                    `}
                    title={isSpeakerEnabled ? 'Mute Speaker' : 'Unmute Speaker'}
                  >
                    {isSpeakerEnabled ? (
                      <SpeakerWaveIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                    ) : (
                      <SpeakerXMarkIcon className="w-5 h-5 sm:w-6 sm:h-6 text-red-300" />
                    )}
                  </button>

                  {/* Mute Toggle - Primary Action */}
                  <button
                    onClick={toggleMute}
                    className={`
                      px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg backdrop-blur-md font-semibold transition-all transform hover:scale-105 
                      flex items-center gap-2 border shadow-lg
                      ${isAudioEnabled
                        ? 'bg-green-500/90 hover:bg-green-600 border-green-400/50 text-white shadow-green-500/30'
                        : 'bg-red-500/90 hover:bg-red-600 border-red-400/50 text-white shadow-red-500/30'
                      }
                    `}
                  >
                    <MicrophoneIcon className="w-5 h-5" />
                    <span className="hidden sm:inline">{isAudioEnabled ? 'Mute' : 'Unmute'}</span>
                  </button>
                </div>

                {/* Video & Screen Share Group */}
                <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md rounded-xl p-2 border border-white/10">
                  {/* Video Toggle */}
                  <button
                    onClick={handleToggleVideo}
                    className={`
                      p-2.5 sm:p-3 rounded-lg backdrop-blur-md transition-all transform hover:scale-105 border
                      ${isVideoEnabled
                        ? 'bg-[#0d59f2]/90 hover:bg-[#0d59f2] border-[#0d59f2]/50 shadow-lg shadow-[#0d59f2]/30'
                        : 'bg-white/10 hover:bg-white/20 border-white/20'
                      }
                    `}
                    title={isVideoEnabled ? 'Turn Off Camera' : 'Turn On Camera'}
                  >
                    <VideoCameraIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </button>

                  {/* Screen Share Toggle */}
                  <button
                    onClick={isScreenSharing ? handleStopScreenShare : handleStartScreenShare}
                    className={`
                      p-2.5 sm:p-3 rounded-lg backdrop-blur-md transition-all transform hover:scale-105 border
                      ${isScreenSharing
                        ? 'bg-[#0d59f2]/90 hover:bg-[#0d59f2] border-[#0d59f2]/50 shadow-lg shadow-[#0d59f2]/30'
                        : 'bg-white/10 hover:bg-white/20 border-white/20'
                      }
                    `}
                    title={isScreenSharing ? 'Stop Screen Share' : 'Share Screen'}
                  >
                    {isScreenSharing ? (
                      <StopIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                    ) : (
                      <ComputerDesktopIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                    )}
                  </button>
                </div>

                {/* Interactive Features Group */}
                <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md rounded-xl p-2 border border-white/10">
                  {/* Hand Raise */}
                  <HandRaiseButton
                    isHandRaised={isHandRaised}
                    onToggle={handleToggleHandRaise}
                  />

                  {/* Reactions */}
                  <ReactionsPanel onReaction={handleReaction} />

                  {/* Chat Toggle */}
                  <button
                    onClick={() => setShowChat(!showChat)}
                    className={`
                      p-2.5 sm:p-3 rounded-lg backdrop-blur-md transition-all transform hover:scale-105 border
                      ${showChat
                        ? 'bg-violet-500/90 hover:bg-violet-600 border-violet-400/50 shadow-lg shadow-violet-500/30'
                        : 'bg-white/10 hover:bg-white/20 border-white/20'
                      }
                    `}
                    title="Toggle Chat"
                  >
                    <ChatBubbleLeftIcon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </button>
                </div>

                {/* Recording Controls (Admin Only) */}
                {isAdmin && (
                  <div className="bg-white/5 backdrop-blur-md rounded-xl p-2 border border-white/10">
                    <RecordingControls
                      channelId={channelId}
                      isRecording={isRecording}
                      isPaused={isPaused}
                      recordingDuration={recordingDuration}
                      onStartRecording={handleStartRecording}
                      onPauseRecording={handlePauseRecording}
                      onResumeRecording={handleResumeRecording}
                      onStopRecording={handleStopRecording}
                    />
                  </div>
                )}

                {/* Admin Controls Group */}
                {isAdmin && (
                  <div className="flex items-center gap-2 bg-white/5 backdrop-blur-md rounded-xl p-2 border border-white/10">
                    <button
                      onClick={handleMuteAll}
                      className="px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg backdrop-blur-md bg-orange-500/90 hover:bg-orange-600 border border-orange-400/50 text-white transition-all transform hover:scale-105 flex items-center gap-2 shadow-lg shadow-orange-500/30"
                      title="Mute All Participants"
                    >
                      <MuteIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="hidden md:inline text-sm font-medium">Mute All</span>
                    </button>

                    <button
                      onClick={handleEndChannel}
                      className="px-3 sm:px-4 py-2.5 sm:py-3 rounded-lg backdrop-blur-md bg-red-600/90 hover:bg-red-700 border border-red-500/50 text-white transition-all transform hover:scale-105 flex items-center gap-2 shadow-lg shadow-red-600/30"
                      title="End Channel for Everyone"
                    >
                      <NoSymbolIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                      <span className="hidden md:inline text-sm font-medium">End Channel</span>
                    </button>
                  </div>
                )}

                {/* Leave Room - Always Visible */}
                <button
                  onClick={handleLeaveRoom}
                  className="px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg backdrop-blur-md bg-red-500/90 hover:bg-red-600 border border-red-400/50 text-white font-semibold transition-all transform hover:scale-105 shadow-lg shadow-red-500/30"
                >
                  <span className="hidden sm:inline">Leave Room</span>
                  <span className="sm:hidden">Leave</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Voice Controls */}
        <MobileVoiceControls
          isAudioEnabled={isAudioEnabled}
          toggleMute={toggleMute}
          isSpeakerEnabled={isSpeakerEnabled}
          toggleSpeaker={toggleSpeaker}
          isVideoEnabled={isVideoEnabled}
          onToggleVideo={handleToggleVideo}
          isScreenSharing={isScreenSharing}
          onStartScreenShare={handleStartScreenShare}
          onStopScreenShare={handleStopScreenShare}
          isHandRaised={isHandRaised}
          onToggleHandRaise={handleToggleHandRaise}
          onReaction={handleReaction}
          showChat={showChat}
          onToggleChat={() => setShowChat(!showChat)}
          onOpenBottomSheet={() => setShowMobileBottomSheet(true)}
          onLeaveRoom={handleLeaveRoom}
          viewMode={viewMode}
          onToggleViewMode={(mode) => setViewMode(mode)}
          isAdmin={isAdmin}
          onMuteAll={handleMuteAll}
          onEndChannel={handleEndChannel}
          channelId={channelId}
          isRecording={isRecording}
          isPaused={isPaused}
          recordingDuration={recordingDuration}
          onStartRecording={handleStartRecording}
          onPauseRecording={handlePauseRecording}
          onResumeRecording={handleResumeRecording}
          onStopRecording={handleStopRecording}
          sessionDuration={sessionDuration}
          formatDuration={formatDuration}
        />

        {/* Mobile Bottom Sheet for Participants & RBAC */}
        <MobileVoiceBottomSheet
          isOpen={showMobileBottomSheet}
          onClose={() => setShowMobileBottomSheet(false)}
          channelId={channelId}
          allParticipants={allParticipants}
          stageParticipants={stageParticipants}
          audienceParticipants={audienceParticipants}
          currentUserId={user._id}
          isAdmin={isAdmin}
          channelInfo={channelInfo}
          raisedHands={raisedHands}
          onMuteUser={handleMuteUser}
          onKickUser={handleKickUser}
          onBanUser={handleBanUser}
        />

        {/* Participants Sidebar */}
        <div
          className={`fixed lg:static inset-y-0 right-0 w-80 backdrop-blur-xl bg-black/40 dark:bg-black/60 border-l border-white/10 overflow-y-auto transition-transform transform ${
            showSidebar ? 'translate-x-0' : 'translate-x-full'
          } lg:translate-x-0 z-30`}
        >
          <div className="p-6">
            {/* Tabs */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowActivityLog(false)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-all transform hover:scale-105 ${
                    !showActivityLog
                      ? 'backdrop-blur-md bg-white/20 border border-white/30 text-white shadow-lg'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  👥 Participants
                </button>
                <button
                  onClick={() => setShowActivityLog(true)}
                  className={`px-4 py-2 rounded-lg font-semibold transition-all transform hover:scale-105 ${
                    showActivityLog
                      ? 'backdrop-blur-md bg-white/20 border border-white/30 text-white shadow-lg'
                      : 'text-white/70 hover:text-white hover:bg-white/10'
                  }`}
                >
                  📋 Activity
                </button>
              </div>
              <button
                onClick={() => setShowSidebar(false)}
                className="lg:hidden p-1.5 backdrop-blur-md bg-white/10 hover:bg-white/20 border border-white/20 text-white/70 hover:text-white rounded-lg transition-all"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            {showActivityLog ? (
              /* Activity Log Tab */
              <ActivityLog channelId={channelId} limit={20} refreshInterval={30000} />
            ) : (
              /* Participants Tab */
              <>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-white flex items-center space-x-2">
                    <span>👥</span>
                    <span>Participants ({allParticipants.length})</span>
                  </h2>
                </div>

                <div className="space-y-3">
              {allParticipants.map((participant) => {
                // Determine if this participant is the channel owner
                const creatorId = channelInfo?.creator?._id || channelInfo?.creator;
                const isChannelOwner = creatorId === participant.id;
                const hasHandRaised = raisedHands.has(participant.id);
                
                return (
                  <div
                    key={participant.id}
                    className={`p-4 rounded-xl backdrop-blur-md border transition-all transform hover:scale-[1.02] ${
                      participant.isMe
                        ? 'bg-gradient-to-br from-green-500/30 to-green-600/30 border-green-400/50 shadow-lg shadow-green-500/20'
                        : hasHandRaised
                        ? 'bg-gradient-to-br from-yellow-500/30 to-yellow-600/30 border-yellow-400/50 shadow-lg shadow-yellow-500/20'
                        : 'bg-white/10 hover:bg-white/15 border-white/20'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      {/* Avatar */}
                      <div className="relative">
                        {participant.avatar ? (
                          <img
                            src={getAvatarUrl(participant.avatar)}
                            alt={participant.name}
                            className={`w-12 h-12 rounded-full object-cover ${
                              participant.isMe ? 'ring-2 ring-green-400' : ''
                            }`}
                          />
                        ) : (
                          <div
                            className={`w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold ${
                              participant.isMe
                                ? 'bg-green-500 text-white'
                                : 'bg-indigo-500 text-white'
                            }`}
                          >
                            {participant.name?.[0]?.toUpperCase() || 'U'}
                          </div>
                        )}
                        {/* Enhanced Speaking Indicator */}
                        {!participant.isMuted && participant.audioLevel > 0.1 && (
                          <>
                            <div className="absolute -inset-2 rounded-full border-4 border-green-400 animate-ping opacity-75" />
                            <div className="absolute -inset-1 rounded-full border-3 border-green-400 shadow-[0_0_20px_rgba(74,222,128,0.8)] animate-pulse" />
                            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-400 rounded-full border-2 border-white shadow-[0_0_15px_rgba(74,222,128,0.9)] animate-pulse" />
                          </>
                        )}
                        {/* Hand Raised Indicator */}
                        {hasHandRaised && (
                          <div className="absolute -top-2 -right-2 text-2xl animate-bounce">
                            ✋
                          </div>
                        )}
                      </div>

                      {/* User Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-1.5">
                          <p className="font-semibold text-white truncate">
                            {participant.isMe ? 'You' : participant.name}
                          </p>
                          {!participant.isMe && participant.handle && (
                            <span className="text-xs text-white/60">@{participant.handle}</span>
                          )}
                          {isChannelOwner && (
                            <span className="px-2 py-0.5 bg-yellow-500/90 text-yellow-900 text-xs font-bold rounded">
                              Owner
                            </span>
                          )}
                          {/* Connection Quality */}
                          <ConnectionQualityIndicator quality="good" />
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                          <span className={`text-xs font-medium ${participant.isMuted ? 'text-red-300' : 'text-green-300'}`}>
                            {participant.isMuted ? 'Muted' : 'Active'}
                          </span>
                          {!participant.isMuted && (
                            <div className="flex-1 h-2.5 bg-white/20 rounded-full overflow-hidden shadow-inner">
                              <div
                                className="h-full bg-gradient-to-r from-green-400 to-green-500 transition-all duration-100 shadow-[0_0_10px_rgba(74,222,128,0.6)]"
                                style={{ width: `${Math.min(participant.audioLevel * 100, 100)}%` }}
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Mute Icon or Moderation Menu */}
                      {isAdmin && !participant.isMe && !isChannelOwner ? (
                        <div className="relative mod-menu-container">
                          <button
                            onClick={() => setShowModMenu(showModMenu === participant.id ? null : participant.id)}
                            className="p-2 backdrop-blur-md bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg transition-all transform hover:scale-105"
                            title="Moderation Options"
                          >
                            <EllipsisVerticalIcon className="w-5 h-5 text-white" />
                          </button>
                          
                          {/* Moderation Dropdown */}
                          {showModMenu === participant.id && (
                            <div className="absolute right-0 top-full mt-1 w-48 backdrop-blur-xl bg-gray-900/95 rounded-lg shadow-2xl border border-white/20 z-50 overflow-hidden">
                              <button
                                onClick={() => handleMuteUser(participant.id, participant.name)}
                                className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-orange-500/30 flex items-center space-x-2 transition-all"
                              >
                                <MuteIcon className="w-4 h-4" />
                                <span>Mute User</span>
                              </button>
                              <button
                                onClick={() => handleKickUser(participant.id, participant.name)}
                                className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-red-500/30 flex items-center space-x-2 transition-all"
                              >
                                <UserMinusIcon className="w-4 h-4" />
                                <span>Kick User</span>
                              </button>
                              <button
                                onClick={() => handleBanUser(participant.id, participant.name)}
                                className="w-full px-4 py-2.5 text-left text-sm text-white hover:bg-red-600/30 flex items-center space-x-2 transition-all border-t border-white/10"
                              >
                                <NoSymbolIcon className="w-4 h-4" />
                                <span>Ban User</span>
                              </button>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-2xl">
                          {participant.isMuted ? '🔇' : '🎤'}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {allParticipants.length === 1 && (
              <div className="mt-8 text-center text-white/60 text-sm">
                <div className="text-4xl mb-3">👋</div>
                <p>You're the only one here.</p>
                <p className="mt-1">Invite others to join!</p>
              </div>
            )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {showSidebar && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* Confirmation Modal */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmButtonClass={confirmModal.confirmButtonClass}
      />

      {/* Channel Settings Modal */}
      <ChannelSettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        channel={channelInfo}
        onUpdate={handleChannelUpdate}
        onDelete={handleChannelDelete}
      />

      {/* Chat Sidebar */}
      {showChat && (
        <div className="fixed inset-y-0 right-0 w-full sm:w-96 z-50 shadow-2xl flex flex-col animate-slide-left">
          <div className="flex justify-end p-2 bg-slate-950 sm:hidden">
            <button
              onClick={() => setShowChat(false)}
              className="p-2 bg-slate-800 text-white rounded-lg flex items-center gap-1 text-xs font-bold"
            >
              <XMarkIcon className="w-4 h-4" />
              <span>Close Chat</span>
            </button>
          </div>
          <ChatSidebar
            channelId={channelId}
            messages={chatMessages}
            onSendMessage={handleSendChatMessage}
            onSendFile={handleSendChatFile}
            isStageMember={isAdmin || (channelInfo?.participants?.find(p => (p.user?._id || p.user) === user._id)?.role !== 'listener')}
          />
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcutsModal
        isOpen={showKeyboardShortcuts}
        onClose={() => setShowKeyboardShortcuts(false)}
      />
    </div>
  );
};

export default VoiceRoom;
