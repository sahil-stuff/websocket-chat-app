/**
 * Meeting Component
 * 
 * Active meeting room interface with full backend integration
 * Design: screens/meetings/active_meeting_room/code.html
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import useVoiceRoom from '../../hooks/useVoiceRoom';
import useVideoEffects from '../../hooks/useVideoEffects';
import useLocalRecording from '../../hooks/useLocalRecording';
import meetingsAPI from '../../services/meetingsAPI';
import socketService from '../../services/socketService';
import EndMeetingModal from '../../components/meetings/EndMeetingModal';
import { getAvatarUrl } from '../../utils/avatarUtils';
import AudioLevelIndicator from '../../components/meetings/AudioLevelIndicator';
import GlassModal from '../../components/ui/GlassModal';
import MoreOptionsMenu from '../../components/meetings/MoreOptionsMenu';
import SettingsModal from '../../components/meetings/SettingsModal';
import BreakoutRoomsView from '../../components/meetings/BreakoutRoomsView';
import InviteModal from '../../components/meetings/InviteModal';
import PollsPanel from '../../components/meetings/PollsPanel';
import QAPanel from '../../components/meetings/QAPanel';
import WhiteboardCanvas from '../../whiteboard/components/WhiteboardCanvas';
import ChatSidebar from '../../components/meetings/ChatSidebar';
import VideoEffectsPanel from '../../components/meetings/VideoEffectsPanel';
import toast from 'react-hot-toast';

// A dedicated component to prevent video srcObject jittering on re-renders
const ScreenShareVideo = ({ stream, isMuted, className }) => {
  const videoRef = import('react').then(react => react.useRef(null)); // will use from scope
  
  return (
    <video
      ref={(video) => {
        if (video && stream && video.srcObject !== stream) {
          video.srcObject = stream;
        }
      }}
      autoPlay
      playsInline
      muted={isMuted}
      className={className}
    />
  );
};

const Meeting = () => {
  const { channelId: meetingId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const {
    isMuted,
    isVideoEnabled: hookVideoEnabled,
    speakerEnabled,
    isConnecting,
    error,
    participants: voiceParticipants,
    localVideoStream,
    remoteVideoStreams,
    isScreenSharing,
    screenShareStream,
    screenShareUserId,
    toggleMute,
    toggleVideo,
    toggleSpeaker,
    joinRoom,
    leaveRoom,
    startScreenShare,
    stopScreenShare
  } = useVoiceRoom(meetingId);

  const [meetingInfo, setMeetingInfo] = useState(null);
  const [showChat, setShowChat] = useState(false);
  const [sessionDuration, setSessionDuration] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState('');
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [showBreakoutRooms, setShowBreakoutRooms] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [showPolls, setShowPolls] = useState(false);
  const [showQA, setShowQA] = useState(false);
  const [loadingMeeting, setLoadingMeeting] = useState(true);
  const [actionLoading, setActionLoading] = useState(null); // 'recording', 'leaving', etc.
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [usersInBreakoutRooms, setUsersInBreakoutRooms] = useState(new Set()); // Track users in breakout rooms
  const [showVideoEffects, setShowVideoEffects] = useState(false);
  const [socketReady, setSocketReady] = useState(false);
  const [showEndMeetingModal, setShowEndMeetingModal] = useState(false);

  // Local Recording hook
  const { isRecordingLocally, startLocalRecording, stopLocalRecording } = useLocalRecording();

  // Check socket readiness
  useEffect(() => {
    const checkSocket = () => {
      const socket = socketService.getSocket();
      const isReady = socket && socket.connected;
      console.log('[Meeting] Socket readiness check:', {
        socketExists: !!socket,
        socketConnected: socket?.connected,
        isReady
      });
      setSocketReady(isReady);
    };

    // Check immediately
    checkSocket();

    // Check periodically until ready
    const interval = setInterval(() => {
      if (!socketReady) {
        checkSocket();
      }
    }, 500);

    // Listen for socket reconnection
    const handleReconnect = () => {
      console.log('[Meeting] Socket reconnected, updating readiness');
      checkSocket();
    };
    window.addEventListener('socket:reconnected', handleReconnect);

    return () => {
      clearInterval(interval);
      window.removeEventListener('socket:reconnected', handleReconnect);
    };
  }, [socketReady]);

  // Video effects processing
  const {
    outputStream: processedVideoStream,
    enableBackgroundBlur,
    disableBackgroundBlur,
    setBlurIntensity,
    isEffectActive
  } = useVideoEffects(localVideoStream);

  // Use processed stream when effects are active, otherwise use raw stream
  const videoStreamToUse = isEffectActive('background-blur') 
    ? processedVideoStream 
    : localVideoStream;

  // Fetch meeting info and messages on mount
  useEffect(() => {
    console.log('[Meeting] 🎯 useEffect triggered - calling joinRoom()');
    console.log('[Meeting] 🎯 meetingId:', meetingId);
    joinRoom();
    fetchMeetingInfo();
    fetchMessages();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meetingId]); // Only depend on meetingId, not joinRoom

  // Session duration timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionDuration(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // WebSocket listeners for real-time updates
  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket) {
      console.log('[Meeting] ⚠️ Socket not available yet, will retry when ready');
      return;
    }
    
    if (!socket.connected) {
      console.log('[Meeting] ⚠️ Socket exists but not connected yet, will retry when connected');
      return;
    }
    
    console.log('[Meeting] ✅ Socket is ready, registering listeners');

    // Chat message received
    const handleNewMessage = (data) => {
      if (data.meetingId === meetingId) {
        setMessages(prev => [...prev, data.message]);
      }
    };

    // Message deleted
    const handleMessageDeleted = (data) => {
      if (data.meetingId === meetingId) {
        setMessages(prev => prev.filter(m => m._id !== data.messageId));
      }
    };

    // Chat cleared
    const handleChatCleared = (data) => {
      if (data.meetingId === meetingId) {
        setMessages([]);
        toast.info('Chat has been cleared by moderator');
      }
    };

    // Recording started
    const handleRecordingStarted = (data) => {
      if (data.meetingId === meetingId) {
        setIsRecording(true);
        toast.success('Recording started');
      }
    };

    // Recording stopped
    const handleRecordingStopped = (data) => {
      if (data.meetingId === meetingId) {
        setIsRecording(false);
        toast.success('Recording stopped');
      }
    };

    // Participant kicked
    const handleKicked = (data) => {
      if (data.meetingId === meetingId && data.userId === user._id) {
        toast.error('You have been removed from the meeting');
        setTimeout(() => {
          navigate('/meetings/discover');
        }, 2000);
      }
    };

    // Participant muted
    const handleForceMuted = (data) => {
      if (data.meetingId === meetingId && data.userId === user._id) {
        toast.warning('You have been muted by the host');
      }
    };

    // Participant returned from breakout room
    const handleParticipantReturned = (data) => {
      if (data.meetingId === meetingId) {
        toast(`${data.userName} returned to main session`, { icon: '🔙' });
        // Remove from breakout room tracking
        setUsersInBreakoutRooms(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.userId);
          return newSet;
        });
        // Refresh meeting info to update participant list
        fetchMeetingInfo();
      }
    };

    // Meeting ended by host
    const handleMeetingEnded = (data) => {
      if (data.meetingId === meetingId) {
        toast.error(data.message || 'The meeting has ended');
        leaveRoom();
        setTimeout(() => {
          navigate('/meetings/discover');
        }, 2000);
      }
    };

    // Participant joined breakout room
    const handleParticipantJoinedBreakout = (data) => {
      if (data.meetingId === meetingId) {
        // Add to breakout room tracking
        setUsersInBreakoutRooms(prev => {
          const newSet = new Set(prev);
          newSet.add(data.userId);
          return newSet;
        });
      }
    };

    // Whiteboard invitation received
    const handleWhiteboardInvite = (data) => {
      console.log('[Meeting] ✅ Received whiteboard:invited event:', data);
      console.log('[Meeting] Event data structure:', JSON.stringify(data, null, 2));
      
      const invitedBy = data.invitedBy || data;
      
      toast((t) => (
        <div className="flex flex-col gap-3">
          <p className="font-medium text-white">
            {invitedBy.name} invited you to the whiteboard
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => {
                toast.dismiss(t.id);
                setShowWhiteboard(true);
                toast.success('Joined whiteboard', { duration: 2000 });
              }}
              className="flex-1 px-4 py-2 bg-green-500 hover:bg-green-600 rounded-lg text-white text-sm font-medium transition-colors"
            >
              Accept
            </button>
            <button
              onClick={() => {
                toast.dismiss(t.id);
                toast('Invitation declined', { icon: '❌', duration: 2000 });
              }}
              className="flex-1 px-4 py-2 bg-red-500 hover:bg-red-600 rounded-lg text-white text-sm font-medium transition-colors"
            >
              Decline
            </button>
          </div>
        </div>
      ), { 
        duration: 30000, // 30 seconds to respond
        icon: '🎨'
      });
    };

    console.log('[Meeting] 🎯 Registering whiteboard:invited listener');
    console.log('[Meeting] Socket exists:', !!socket);
    console.log('[Meeting] Socket connected:', socket?.connected);
    console.log('[Meeting] User ID:', user._id);

    // Register listeners
    socket.on('meeting:message', handleNewMessage);
    socket.on('meeting:message-deleted', handleMessageDeleted);
    socket.on('meeting:chat-cleared', handleChatCleared);
    socket.on('meeting:recording-started', handleRecordingStarted);
    socket.on('meeting:recording-stopped', handleRecordingStopped);
    socket.on('meeting:kicked', handleKicked);
    socket.on('meeting:force-muted', handleForceMuted);
    socket.on('breakout:participant-returned', handleParticipantReturned);
    socket.on('breakout:participant-joined', handleParticipantJoinedBreakout);
    socket.on('whiteboard:invited', handleWhiteboardInvite);
    socket.on('meeting:ended', handleMeetingEnded);

    console.log('[Meeting] All listeners registered, including whiteboard:invited');

    // Test: Manually trigger a test event after 2 seconds to verify listener works
    const testTimeout = setTimeout(() => {
      console.log('[Meeting] 🧪 Testing whiteboard:invited listener with fake event...');
      handleWhiteboardInvite({
        meetingId: meetingId,
        invitedBy: {
          id: 'test-id',
          name: 'Test User',
          handle: 'test_user',
          avatar: null
        }
      });
    }, 2000);

    // Cleanup
    return () => {
      clearTimeout(testTimeout);
      socket.off('meeting:message', handleNewMessage);
      socket.off('meeting:message-deleted', handleMessageDeleted);
      socket.off('meeting:chat-cleared', handleChatCleared);
      socket.off('meeting:recording-started', handleRecordingStarted);
      socket.off('meeting:recording-stopped', handleRecordingStopped);
      socket.off('meeting:kicked', handleKicked);
      socket.off('meeting:force-muted', handleForceMuted);
      socket.off('breakout:participant-returned', handleParticipantReturned);
      socket.off('breakout:participant-joined', handleParticipantJoinedBreakout);
      socket.off('whiteboard:invited', handleWhiteboardInvite);
      socket.off('meeting:ended', handleMeetingEnded);
    };
  }, [meetingId, user._id, navigate, socketReady]); // Added socketReady dependency

  const fetchMeetingInfo = async () => {
    try {
      setLoadingMeeting(true);
      console.log('[Meeting] Fetching meeting info for ID:', meetingId);
      const response = await meetingsAPI.getMeeting(meetingId);
      console.log('[Meeting] API Response:', response);
      
      // IMPORTANT: api.js response interceptor returns response.data
      // Backend sends: { success: true, data: { channel: {...} } }
      // Axios gets: response.data = { success: true, data: { channel: {...} } }
      // Interceptor returns: response.data (the object above)
      // So we receive: { success: true, data: { channel: {...} } }
      
      // Check for 'meeting' (new API structure) or 'channel' (legacy structure)
      const channel = response.meeting || response.data?.meeting || response.channel || response.data?.channel;
      
      if (channel) {
        console.log('[Meeting] Setting meeting info:', {
          id: channel._id,
          name: channel.name,
          creator: channel.creator,
          participants: channel.participants?.length || 0
        });
        setMeetingInfo(channel);
      } else {
        console.error('[Meeting] No channel in response');
        console.error('[Meeting] Full response:', JSON.stringify(response, null, 2));
        toast.error('Failed to load meeting information');
      }
    } catch (error) {
      console.error('[Meeting] Error fetching meeting info:', error);
      console.error('[Meeting] Error response:', error.response?.data);
      console.error('[Meeting] Error status:', error.response?.status);
      toast.error('Failed to load meeting information');
    } finally {
      setLoadingMeeting(false);
    }
  };

  const fetchMessages = async () => {
    try {
      setLoadingMessages(true);
      const response = await meetingsAPI.getMessages(meetingId);
      if (response.data?.success && response.data?.data?.messages) {
        setMessages(response.data.data.messages);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      // Silently fail as meeting messages may be ephemeral and the endpoint may not exist
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    const tempMessage = {
      _id: `temp-${Date.now()}`,
      sender: {
        _id: user._id,
        name: user.name || user.handle,
        avatar: user.avatar
      },
      content: messageInput,
      createdAt: new Date().toISOString(),
      sending: true
    };

    // Optimistic update
    setMessages(prev => [...prev, tempMessage]);
    const messageText = messageInput;
    setMessageInput('');

    try {
      const response = await meetingsAPI.sendMessage(meetingId, messageText);
      if (response.data?.success) {
        // Remove temp message, real one will come via WebSocket
        setMessages(prev => prev.filter(m => m._id !== tempMessage._id));
      }
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
      // Remove temp message on error
      setMessages(prev => prev.filter(m => m._id !== tempMessage._id));
      // Restore message input
      setMessageInput(messageText);
    }
  };

  const handleStartRecording = async () => {
    try {
      setActionLoading('recording');
      const response = await meetingsAPI.startRecording(meetingId);
      if (response.data?.success) {
        setIsRecording(true);
        toast.success('Recording started');
      }
    } catch (error) {
      console.error('Error starting recording:', error);
      toast.error(error.response?.data?.message || 'Failed to start recording');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStopRecording = async () => {
    try {
      setActionLoading('recording');
      const response = await meetingsAPI.stopRecording(meetingId);
      if (response.data?.success) {
        setIsRecording(false);
        toast.success('Recording stopped');
      }
    } catch (error) {
      console.error('Error stopping recording:', error);
      toast.error(error.response?.data?.message || 'Failed to stop recording');
    } finally {
      setActionLoading(null);
    }
  };

  const handleToggleLocalRecording = () => {
    if (isRecordingLocally) {
      stopLocalRecording();
    } else {
      startLocalRecording();
    }
  };

  // Show modal instead of leaving directly
  const handleLeaveMeetingClick = () => {
    setShowEndMeetingModal(true);
  };

  // Actual leave logic
  const handleLeaveMeeting = async () => {
    try {
      setActionLoading('leaving');
      await meetingsAPI.leaveMeeting(meetingId);
      leaveRoom();
      setShowEndMeetingModal(false);
      navigate('/meetings/discover');
      toast.success('Left meeting');
    } catch (error) {
      console.error('Error leaving meeting:', error);
      leaveRoom();
      navigate('/meetings/discover');
    } finally {
      setActionLoading(null);
    }
  };

  // End meeting for all
  const handleEndMeeting = async () => {
    try {
      setActionLoading('ending');
      await meetingsAPI.endMeeting(meetingId);
      leaveRoom();
      setShowEndMeetingModal(false);
      navigate('/meetings/discover');
      toast.success('Meeting ended for all participants');
    } catch (error) {
      console.error('Error ending meeting:', error);
      toast.error(error.response?.data?.message || 'Failed to end meeting');
    } finally {
      setActionLoading(null);
    }
  };

  const handleForceStopScreenShare = () => {
    if (!window.confirm('Are you sure you want to stop the current screen share?')) return;
    
    // Emit to backend to force stop
    socketService.getSocket().emit('meeting:admin-stop-screen-share', { meetingId });
    toast.success('Requested to stop screen share');
  };

  const handleKickParticipant = async (participantId) => {
    if (!window.confirm('Are you sure you want to remove this participant?')) return;
    
    try {
      await meetingsAPI.kickParticipant(meetingId, participantId);
      toast.success('Participant removed');
      fetchMeetingInfo(); // Refresh participant list
    } catch (error) {
      console.error('Error kicking participant:', error);
      toast.error(error.response?.data?.message || 'Failed to remove participant');
    }
  };

  const handleMuteParticipant = async (participantId) => {
    try {
      await meetingsAPI.muteParticipant(meetingId, participantId);
      toast.success('Participant muted');
      fetchMeetingInfo(); // Refresh participant list
    } catch (error) {
      console.error('Error muting participant:', error);
      toast.error(error.response?.data?.message || 'Failed to mute participant');
    }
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

  const allParticipants = useMemo(() => {
    const participantsList = [];
    
    // Add current user (only if not in breakout room)
    if (!usersInBreakoutRooms.has(user._id)) {
      const currentUserVoice = voiceParticipants.find(p => p.userId === user._id);
      participantsList.push({
        id: user._id,
        name: user.name || user.handle || 'You',
        avatar: user.avatar,
        isMuted: isMuted,
        audioLevel: 0,
        isMe: true,
        isSpeaking: currentUserVoice?.isSpeaking || false,
        hasVideo: hookVideoEnabled,
        videoStream: localVideoStream
      });
    }
    
    // Add voice participants (users actually in the voice room, excluding those in breakout rooms)
    voiceParticipants.forEach((vp) => {
      if (vp.userId === user._id) return; // Skip self
      if (usersInBreakoutRooms.has(vp.userId)) return; // Skip users in breakout rooms
      
      const videoStream = remoteVideoStreams.get(vp.userId);
      
      participantsList.push({
        id: vp.userId,
        name: vp.userName || 'Unknown User',
        avatar: vp.avatar || null, // Use avatar from voice participant
        isMuted: vp.isMuted || false,
        audioLevel: 0,
        isMe: false,
        isSpeaking: vp.isSpeaking || false,
        hasVideo: vp.hasVideo || false,
        videoStream: videoStream || null
      });
    });
    
    // Merge with meeting participants to get avatar info
    if (meetingInfo?.participants) {
      meetingInfo.participants.forEach((p) => {
        const participantUser = p.user;
        const participantUserId = participantUser?._id || participantUser;
        
        // Find in existing list
        const existing = participantsList.find(pp => pp.id === participantUserId);
        if (existing && participantUser?.avatar) {
          existing.avatar = participantUser.avatar;
          existing.name = participantUser.name || participantUser.handle || existing.name;
        }
      });
    }
    
    return participantsList;
  }, [meetingInfo, user, isMuted, voiceParticipants, hookVideoEnabled, localVideoStream, remoteVideoStreams, usersInBreakoutRooms]);

  const creatorId = meetingInfo?.creator?._id || meetingInfo?.creator;
  // Convert both to strings for comparison (handles ObjectId vs string)
  const isHost = String(creatorId) === String(user._id);

  // Debug logging for breakout rooms visibility
  useEffect(() => {
    console.log('[Meeting] Host Calculation Debug:', {
      meetingInfo: meetingInfo,
      meetingInfoExists: !!meetingInfo,
      creatorId: creatorId,
      creatorIdString: String(creatorId),
      userId: user._id,
      userIdString: String(user._id),
      isHost: isHost,
      creatorObject: meetingInfo?.creator,
      creatorType: typeof creatorId,
      userType: typeof user._id,
      comparison: `"${String(creatorId)}" === "${String(user._id)}"`,
      result: String(creatorId) === String(user._id)
    });
    
    if (meetingInfo) {
      console.log('[Meeting] Full Meeting Info:', JSON.stringify(meetingInfo, null, 2));
    } else {
      console.log('[Meeting] ⚠️ Meeting Info is NULL - breakout rooms will not show');
    }
  }, [meetingInfo, creatorId, user._id, isHost]);

  // No dynamic imports needed - components are imported at top

  return (
    <div className="bg-background-light dark:bg-background-dark font-display text-slate-900 dark:text-slate-100 h-screen overflow-hidden flex flex-col">
      {/* Breakout Rooms View */}
      {showBreakoutRooms && (
        <BreakoutRoomsView
          meetingId={meetingId}
          participants={allParticipants}
          onClose={() => setShowBreakoutRooms(false)}
        />
      )}

      {/* Polls Panel */}
      {showPolls && (
        <PollsPanel
          meetingId={meetingId}
          isHost={isHost}
          onClose={() => setShowPolls(false)}
        />
      )}

      {/* Q&A Panel */}
      {showQA && (
        <QAPanel
          meetingId={meetingId}
          isHost={isHost}
          onClose={() => setShowQA(false)}
        />
      )}

      {/* Meeting Info Modal */}
      <GlassModal
        isOpen={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        title="Meeting Information"
        size="md"
      >
        <div className="space-y-4">
          <div className="p-4 bg-slate-800/50 rounded-xl space-y-2">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Meeting Name</h3>
            <p className="text-lg font-semibold">{meetingInfo?.name || 'Unnamed Meeting'}</p>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-xl space-y-2">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Category</h3>
            <div className="inline-block px-3 py-1 bg-primary/20 text-primary rounded-full text-sm font-medium">
              {meetingInfo?.category || 'General'}
            </div>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-xl space-y-2">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Description</h3>
            <p className="text-slate-300">{meetingInfo?.description || 'No description provided.'}</p>
          </div>
          <div className="p-4 bg-slate-800/50 rounded-xl space-y-2">
            <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Join Link</h3>
            <div className="flex gap-2">
              <input 
                type="text" 
                readOnly 
                value={window.location.href}
                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-300 outline-none"
              />
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  toast.success('Link copied!');
                }}
                className="px-3 py-2 bg-primary hover:bg-primary-hover text-white rounded-lg transition-colors"
              >
                Copy
              </button>
            </div>
          </div>
        </div>
      </GlassModal>

      {/* Participants Panel */}
      <GlassModal
        isOpen={showParticipants}
        onClose={() => setShowParticipants(false)}
        title={`Participants (${allParticipants.length})`}
        size="md"
      >
        <div className="space-y-2 max-h-[60vh] overflow-y-auto">
          {loadingMeeting ? (
            // Skeleton loaders
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-slate-800/50 animate-pulse">
                <div className="w-10 h-10 rounded-full bg-slate-700"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-700 rounded w-24"></div>
                  <div className="h-3 bg-slate-700 rounded w-16"></div>
                </div>
              </div>
            ))
          ) : allParticipants.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-slate-500 py-8">
              <span className="material-symbols-outlined text-5xl mb-2">person_off</span>
              <p className="text-sm">No participants yet</p>
            </div>
          ) : (
            allParticipants.map((participant) => (
              <div
                key={participant.id}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-800/50 hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {participant.avatar ? (
                    <img
                      className="w-10 h-10 rounded-full object-cover"
                      src={getAvatarUrl(participant.avatar)}
                      alt={participant.name}
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-sm font-bold text-white">
                      {participant.name?.[0]?.toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-medium text-sm">
                      {participant.name}
                      {participant.isMe && <span className="text-slate-400 ml-1">(You)</span>}
                      {participant.id === creatorId && (
                        <span className="ml-2 text-xs bg-primary/20 text-primary px-2 py-0.5 rounded-full border border-primary/30">
                          Host
                        </span>
                      )}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="material-symbols-outlined text-xs">
                        {participant.isMuted ? 'mic_off' : 'mic'}
                      </span>
                      <AudioLevelIndicator 
                        isSpeaking={participant.isSpeaking} 
                        isMuted={participant.isMuted}
                        size="sm"
                      />
                      {participant.isSpeaking && (
                        <span className="text-green-400 font-medium">Speaking</span>
                      )}
                    </div>
                  </div>
                </div>
                
                {isHost && !participant.isMe && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleMuteParticipant(participant.id)}
                      className="p-2 rounded-lg hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                      title="Mute participant"
                    >
                      <span className="material-symbols-outlined text-sm">mic_off</span>
                    </button>
                    <button
                      onClick={() => handleKickParticipant(participant.id)}
                      className="p-2 rounded-lg hover:bg-red-500/20 text-slate-400 hover:text-red-500 transition-colors"
                      title="Remove participant"
                    >
                      <span className="material-symbols-outlined text-sm">person_remove</span>
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </GlassModal>
      {/* Top Utility Bar */}
      <header className="h-16 flex items-center justify-between px-6 backdrop-blur-md bg-background-dark/80 border-b border-white/10 z-20">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <span className="material-symbols-outlined text-white text-sm">grid_view</span>
            </div>
            <h1 className="font-bold text-lg tracking-tight">{meetingInfo?.name || 'Meeting'}</h1>
          </div>
          <div className="h-4 w-px bg-slate-700 mx-2"></div>
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-800/50 rounded-full border border-slate-700">
            <span className="material-symbols-outlined text-sm text-slate-400">lock</span>
            <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">End-to-End Encrypted</span>
          </div>
        </div>
        
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-3">
          <span className="font-mono text-xl tracking-wider font-semibold">{formatDuration(sessionDuration)}</span>
        </div>
        
        <div className="flex items-center gap-6">
          {isRecording && (
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
              <span className="text-xs font-bold uppercase tracking-widest text-red-500">REC</span>
            </div>
          )}
          {screenShareUserId && (
            <div className="flex items-center gap-2 px-3 py-1 bg-primary/20 rounded-full border border-primary/30">
              <span className="material-symbols-outlined text-sm text-primary">screen_share</span>
              <span className="text-xs font-medium text-primary uppercase tracking-widest">
                {screenShareUserId === user._id ? 'You are sharing' : 'Screen being shared'}
              </span>
              {isHost && screenShareUserId !== user._id && (
                <button 
                  onClick={handleForceStopScreenShare}
                  className="ml-2 px-2 py-0.5 bg-red-500/20 hover:bg-red-500/40 text-red-500 text-[10px] rounded border border-red-500/30 uppercase tracking-wider font-bold transition-colors"
                  title="Force stop this screen share"
                >
                  Stop
                </button>
              )}
            </div>
          )}
          <div className="flex items-center -space-x-2">
            {allParticipants.slice(0, 3).map((p, i) => (
              p.avatar ? (
                <img
                  key={i}
                  className="w-8 h-8 rounded-full border-2 border-background-dark object-cover"
                  src={getAvatarUrl(p.avatar)}
                  alt={p.name}
                />
              ) : (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-background-dark bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-xs font-bold text-white">
                  {p.name?.[0]?.toUpperCase()}
                </div>
              )
            ))}
            {allParticipants.length > 3 && (
              <div className="w-8 h-8 rounded-full border-2 border-background-dark bg-slate-800 flex items-center justify-center text-[10px] font-bold">
                +{allParticipants.length - 3}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Screen Share View */}
        {screenShareUserId && (
          <div className="flex-1 flex flex-col bg-slate-900">
            {/* Screen Share Display */}
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="relative w-full h-full max-w-7xl max-h-full rounded-xl overflow-hidden bg-black border-2 border-primary/30 shadow-2xl">
                {(() => {
                  // Get the screen share stream
                  const screenStream = screenShareUserId === user._id 
                    ? screenShareStream 
                    : remoteVideoStreams.get(`${screenShareUserId}-screen`);
                  
                  return screenStream ? (
                    <video
                      autoPlay
                      playsInline
                      muted={screenShareUserId === user._id}
                      className="w-full h-full object-contain"
                      ref={(video) => {
                        // Prevent jittering by only assigning if different
                        if (video && screenStream && video.srcObject !== screenStream) {
                          video.srcObject = screenStream;
                        }
                      }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <div className="text-center">
                        <span className="material-symbols-outlined text-6xl text-primary mb-4 block">screen_share</span>
                        <p className="text-xl font-semibold text-white mb-2">
                          {allParticipants.find(p => p.id === screenShareUserId)?.name || 'Someone'} is sharing their screen
                        </p>
                        <p className="text-sm text-slate-400">Connecting to screen share...</p>
                      </div>
                    </div>
                  );
                })()}
                
                {/* Screen Share Info Overlay */}
                <div className="absolute top-4 left-4 backdrop-blur-md bg-black/70 px-4 py-2 rounded-lg border border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">screen_share</span>
                    <span className="font-medium text-white">
                      {screenShareUserId === user._id ? 'You are presenting' : `${allParticipants.find(p => p.id === screenShareUserId)?.name || 'Participant'} is presenting`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Participant Thumbnails Strip */}
            <div className="h-32 border-t border-slate-800 bg-slate-900/50 backdrop-blur-md p-3">
              <div className="flex gap-3 overflow-x-auto h-full">
                {allParticipants.slice(0, 12).map((participant) => (
                  <div
                    key={participant.id}
                    className={`relative flex-shrink-0 w-40 h-full rounded-lg overflow-hidden group bg-slate-800 ${
                      participant.isSpeaking ? 'ring-2 ring-green-500' : ''
                    }`}
                  >
                    {participant.hasVideo && participant.videoStream ? (
                      <video
                        autoPlay
                        playsInline
                        muted={participant.isMe}
                        ref={(video) => {
                          if (video && participant.videoStream) {
                            if (video.srcObject !== participant.videoStream) {
                              console.log('[Meeting] [Filmstrip] Setting video srcObject for:', participant.name);
                              video.srcObject = participant.videoStream;
                              
                              // Ensure video plays
                              video.play().catch(err => {
                                console.error('[Meeting] [Filmstrip] Error playing video:', err);
                              });
                              
                              video.onloadedmetadata = () => {
                                video.play().catch(err => console.error('[Meeting] [Filmstrip] Play after metadata failed:', err));
                              };
                            }
                          }
                        }}
                        className="w-full h-full object-cover"
                        style={{ transform: 'translateZ(0)' }}
                      />
                    ) : participant.avatar ? (
                      <img
                        className="w-full h-full object-cover"
                        src={getAvatarUrl(participant.avatar)}
                        alt={participant.name}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center text-lg font-bold text-white">
                          {participant.name?.[0]?.toUpperCase()}
                        </div>
                      </div>
                    )}
                    
                    <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between backdrop-blur-md bg-black/70 px-2 py-1 rounded">
                      <span className="text-xs font-medium text-white truncate flex-1">
                        {participant.isMe ? 'You' : participant.name}
                      </span>
                      <span className="material-symbols-outlined text-white text-xs ml-1">
                        {participant.isMuted ? 'mic_off' : 'mic'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Video Grid Area (shown when no screen share) */}
        {!screenShareUserId && (
          <div className={`flex-1 p-4 ${
          allParticipants.length === 1 ? 'flex items-center justify-center' :
          allParticipants.length === 2 ? 'grid grid-cols-2 gap-4' :
          allParticipants.length <= 4 ? 'grid grid-cols-2 grid-rows-2 gap-4' :
          allParticipants.length <= 6 ? 'grid grid-cols-3 grid-rows-2 gap-4' :
          allParticipants.length <= 9 ? 'grid grid-cols-3 grid-rows-3 gap-3' :
          'grid grid-cols-4 grid-rows-3 gap-3'
        }`}>
          {allParticipants.slice(0, 12).map((participant) => (
            <div
              key={participant.id}
              className={`relative rounded-xl overflow-hidden group bg-slate-900 ${
                participant.isSpeaking ? 'ring-2 ring-green-500 border-2 border-green-500/50' : ''
              } ${allParticipants.length === 1 ? 'max-w-2xl w-full aspect-video' : 'aspect-video'}`}
            >
              {participant.hasVideo && participant.videoStream ? (
                <video
                  autoPlay
                  playsInline
                  muted={participant.isMe}
                  ref={(video) => {
                    if (video && participant.videoStream) {
                      if (video.srcObject !== participant.videoStream) {
                        console.log('[Meeting] Setting video srcObject for:', participant.name, {
                          streamId: participant.videoStream.id,
                          videoTracks: participant.videoStream.getVideoTracks().map(t => ({
                            id: t.id,
                            enabled: t.enabled,
                            muted: t.muted,
                            readyState: t.readyState
                          }))
                        });
                        video.srcObject = participant.videoStream;
                        
                        // Ensure video plays
                        video.play().catch(err => {
                          console.error('[Meeting] Error playing video for:', participant.name, err);
                        });
                        
                        // Add event listeners to track video state
                        video.onloadedmetadata = () => {
                          console.log('[Meeting] Video metadata loaded for:', participant.name);
                          video.play().catch(err => console.error('[Meeting] Play after metadata failed:', err));
                        };
                        
                        video.onplay = () => {
                          console.log('[Meeting] Video playing for:', participant.name);
                        };
                        
                        video.onpause = () => {
                          console.log('[Meeting] Video paused for:', participant.name);
                        };
                      }
                    }
                  }}
                  className="w-full h-full object-cover"
                  style={{ transform: 'translateZ(0)' }}
                />
              ) : participant.avatar ? (
                <img
                  className="w-full h-full object-cover"
                  src={getAvatarUrl(participant.avatar)}
                  alt={participant.name}
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                  <div className={`rounded-full bg-gradient-to-br from-primary to-purple-600 flex items-center justify-center font-bold text-white ${
                    allParticipants.length === 1 ? 'w-48 h-48 text-7xl' :
                    allParticipants.length <= 4 ? 'w-32 h-32 text-5xl' :
                    allParticipants.length <= 9 ? 'w-24 h-24 text-4xl' :
                    'w-20 h-20 text-3xl'
                  }`}>
                    {participant.name?.[0]?.toUpperCase()}
                  </div>
                </div>
              )}
              
              <div className="absolute bottom-2 left-2 flex items-center gap-2 backdrop-blur-md bg-black/70 px-2.5 py-1.5 rounded-lg">
                <span className={`font-medium text-white truncate max-w-[120px] ${
                  allParticipants.length <= 4 ? 'text-sm' : 'text-xs'
                }`}>
                  {participant.isMe ? 'You' : participant.name}
                </span>
                <span className={`material-symbols-outlined text-white ${
                  allParticipants.length <= 4 ? 'text-base' : 'text-sm'
                }`}>
                  {participant.isMuted ? 'mic_off' : 'mic'}
                </span>
                <AudioLevelIndicator 
                  isSpeaking={participant.isSpeaking} 
                  isMuted={participant.isMuted}
                  size="sm"
                />
              </div>
              
              {participant.isSpeaking && (
                <div className="absolute top-2 right-2">
                  <div className={`bg-green-500/20 text-green-400 px-2 py-0.5 rounded border border-green-500/30 font-bold uppercase ${
                    allParticipants.length <= 4 ? 'text-xs' : 'text-[10px]'
                  }`}>
                    Speaking
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
        )}

        {/* Chat Sidebar */}
        {showChat && (
          <aside className="w-80 border-l border-slate-800 backdrop-blur-md bg-black/40 flex flex-col">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-bold flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">chat_bubble_outline</span>
                Meeting Chat
              </h2>
              <button
                onClick={() => setShowChat(false)}
                className="text-slate-400 hover:text-white"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loadingMessages ? (
                <div className="flex items-center justify-center h-full">
                  <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent"></div>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-slate-500 text-sm">
                  No messages yet. Start the conversation!
                </div>
              ) : (
                messages.map((msg) => (
                  <div key={msg._id} className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary">
                        {msg.sender?.name || msg.sender?.handle || 'Unknown'}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(msg.createdAt).toLocaleTimeString()}
                      </span>
                      {msg.sending && (
                        <span className="text-[10px] text-slate-400">Sending...</span>
                      )}
                    </div>
                    <div className="bg-slate-800/50 p-3 rounded-lg rounded-tl-none border border-slate-700/50">
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="p-4 border-t border-slate-800">
              <form onSubmit={handleSendMessage} className="relative backdrop-blur-md bg-white/5 rounded-xl border border-slate-700 focus-within:border-primary/50 transition-colors">
                <textarea
                  className="w-full bg-transparent border-none focus:ring-0 text-sm p-3 resize-none outline-none text-white"
                  placeholder="Type a message..."
                  rows="2"
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                />
                <div className="flex items-center justify-between p-2 pt-0">
                  <div className="flex items-center gap-1">
                    <button type="button" className="text-slate-400 hover:text-primary p-1 rounded-md transition-colors">
                      <span className="material-symbols-outlined text-xl">sentiment_satisfied</span>
                    </button>
                    <button type="button" className="text-slate-400 hover:text-primary p-1 rounded-md transition-colors">
                      <span className="material-symbols-outlined text-xl">attach_file</span>
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={!messageInput.trim()}
                    className="bg-primary hover:bg-primary/90 text-white w-8 h-8 rounded-lg flex items-center justify-center transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-sm">send</span>
                  </button>
                </div>
              </form>
            </div>
          </aside>
        )}
      </main>

      {/* Bottom Controls Bar */}
      <footer className="h-24 backdrop-blur-md bg-black/40 border-t border-white/10 z-20 flex items-center justify-center relative">
        <div className="flex items-center gap-4 bg-slate-900/80 p-2 rounded-2xl border border-white/5 shadow-2xl">
          <div className="flex items-center gap-2 pr-2">
            <button
              onClick={toggleMute}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-all"
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              <span className="material-symbols-outlined">{isMuted ? 'mic_off' : 'mic'}</span>
            </button>
            <button
              onClick={toggleVideo}
              className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all ${
                hookVideoEnabled 
                  ? 'bg-slate-800 hover:bg-slate-700 text-white' 
                  : 'bg-red-500/20 text-red-500 border border-red-500/30'
              }`}
              title={hookVideoEnabled ? 'Turn off video' : 'Turn on video'}
            >
              <span className="material-symbols-outlined">
                {hookVideoEnabled ? 'videocam' : 'videocam_off'}
              </span>
            </button>
          </div>
          
          <div className="w-px h-8 bg-slate-700"></div>
          
          <div className="flex items-center gap-2 px-2">
            <button 
              onClick={isScreenSharing ? stopScreenShare : startScreenShare}
              className={`h-12 px-6 flex items-center gap-2 rounded-xl shadow-lg transition-all font-semibold ${
                isScreenSharing
                  ? 'bg-red-500/20 text-red-500 border border-red-500/30 hover:bg-red-500/30'
                  : 'bg-primary text-white shadow-primary/20 hover:shadow-primary/40'
              }`}
              title={isScreenSharing ? 'Stop Sharing' : 'Share Screen'}
            >
              <span className="material-symbols-outlined">
                {isScreenSharing ? 'stop_screen_share' : 'screen_share'}
              </span>
              <span className="text-sm">{isScreenSharing ? 'Stop Sharing' : 'Share'}</span>
            </button>
            <button
              onClick={() => setShowVideoEffects(true)}
              className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all ${
                isEffectActive('background-blur')
                  ? 'bg-primary/20 text-primary border border-primary/20'
                  : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title="Video Effects"
            >
              <span className="material-symbols-outlined">auto_fix_high</span>
            </button>
            <button
              onClick={() => setShowChat(!showChat)}
              className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all relative ${
                showChat ? 'bg-primary/20 text-primary border border-primary/20' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title="Toggle Chat"
            >
              <span className="material-symbols-outlined">chat</span>
              {messages.length > 0 && !showChat && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                  {messages.length > 9 ? '9+' : messages.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setShowParticipants(!showParticipants)}
              className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all relative ${
                showParticipants ? 'bg-primary/20 text-primary border border-primary/20' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title="Participants"
            >
              <span className="material-symbols-outlined">people</span>
              <span className="absolute -top-1 -right-1 bg-primary text-[9px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-background-dark font-bold">
                {allParticipants.length}
              </span>
            </button>
            
            {/* Breakout rooms - visible to all participants */}
            <button
              onClick={() => {
                console.log('[Meeting] Breakout Rooms button clicked');
                setShowBreakoutRooms(true);
              }}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-all"
              title="Breakout Rooms"
            >
              <span className="material-symbols-outlined">grid_view</span>
            </button>
            
            {/* Whiteboard - Available to ALL participants */}
            <button
              onClick={() => setShowWhiteboard(true)}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-all"
              title="Whiteboard"
            >
              <span className="material-symbols-outlined">draw</span>
            </button>
            
            {/* Host-only features */}
            {isHost && (
              <>
                <button
                  onClick={() => setShowPolls(true)}
                  className="w-12 h-12 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-all"
                  title="Polls"
                >
                  <span className="material-symbols-outlined">poll</span>
                </button>
                <button
                  onClick={() => setShowQA(true)}
                  className="w-12 h-12 flex items-center justify-center rounded-xl bg-slate-800 hover:bg-slate-700 text-white transition-all"
                  title="Q&A"
                >
                  <span className="material-symbols-outlined">question_answer</span>
                </button>
                <button
                  onClick={isRecording ? handleStopRecording : handleStartRecording}
                  disabled={actionLoading === 'recording'}
                  className={`w-12 h-12 flex items-center justify-center rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
                    isRecording 
                      ? 'bg-red-500/20 text-red-500 border border-red-500/30' 
                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                  }`}
                  title={isRecording ? 'Stop Recording' : 'Start Recording'}
                >
                  {actionLoading === 'recording' ? (
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-current border-t-transparent"></div>
                  ) : (
                    <span className="material-symbols-outlined">
                      {isRecording ? 'stop_circle' : 'fiber_manual_record'}
                    </span>
                  )}
                </button>
              </>
            )}
              <div className="relative">
                <button 
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  className={`p-3 md:p-4 rounded-xl flex items-center justify-center transition-all duration-300 ${
                    showMoreMenu ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'bg-slate-800/80 hover:bg-slate-700/80 text-white'
                  }`}
                  title="More Options"
                >
                  <span className="material-symbols-outlined text-[20px] md:text-[24px]">more_vert</span>
                </button>
                <MoreOptionsMenu 
                  isOpen={showMoreMenu} 
                  onClose={() => setShowMoreMenu(false)}
                  onOpenSettings={() => setShowSettings(true)}
                  onOpenInvite={() => setShowInviteModal(true)}
                  isHost={isHost}
                  meetingId={meetingId}
                  isRecordingLocally={isRecordingLocally}
                  onToggleRecording={handleToggleLocalRecording}
                  onOpenInfo={() => setShowInfoModal(true)}
                />
              </div>
          </div>
          
          <div className="w-px h-8 bg-slate-700"></div>
          
          <div className="pl-2">
            <button
              onClick={handleLeaveMeetingClick}
              disabled={actionLoading === 'leaving' || actionLoading === 'ending'}
              className="h-12 px-6 flex items-center gap-2 rounded-xl bg-red-500 hover:bg-red-600 text-white transition-all font-bold disabled:opacity-50 disabled:cursor-not-allowed"
              title="Leave Meeting"
            >
              {(actionLoading === 'leaving' || actionLoading === 'ending') ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  <span className="text-sm">{actionLoading === 'ending' ? 'Ending...' : 'Leaving...'}</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined">call_end</span>
                  <span className="text-sm">Leave</span>
                </>
              )}
            </button>
          </div>
        </div>
        
        <div className="absolute right-8 flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-tighter text-slate-500 font-bold">Connection</span>
            <div className="flex items-center gap-1">
              <div className="w-1 h-2 bg-primary rounded-full"></div>
              <div className="w-1 h-3 bg-primary rounded-full"></div>
              <div className="w-1 h-4 bg-primary rounded-full"></div>
              <div className="w-1 h-5 bg-primary rounded-full"></div>
            </div>
          </div>
          <button 
            className="w-10 h-10 rounded-full border border-slate-700 flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800"
            title="Settings"
            onClick={() => setShowSettings(true)}
          >
            <span className="material-symbols-outlined text-lg">settings</span>
          </button>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        isHost={isHost}
      />

      {/* Invite Modal */}
      <InviteModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        meetingId={meetingId}
        meetingTitle={meetingInfo?.name}
      />

      {/* Interactive Whiteboard */}
      {showWhiteboard && (
        <WhiteboardCanvas
          meetingId={meetingId}
          participants={allParticipants}
          onClose={() => setShowWhiteboard(false)}
        />
      )}

      {/* Chat Sidebar */}
      {showChat && (
        <ChatSidebar
          meetingId={meetingId}
          currentUser={user}
          isHost={isHost}
          onClose={() => setShowChat(false)}
        />
      )}

      {/* Video Effects Panel */}
      <VideoEffectsPanel
        isOpen={showVideoEffects}
        onClose={() => setShowVideoEffects(false)}
        onEnableBlur={enableBackgroundBlur}
        onDisableBlur={disableBackgroundBlur}
        onSetBlurIntensity={setBlurIntensity}
        isBlurActive={isEffectActive('background-blur')}
      />

      {/* End Meeting Modal */}
      <EndMeetingModal
        isOpen={showEndMeetingModal}
        onClose={() => setShowEndMeetingModal(false)}
        onLeaveMeeting={handleLeaveMeeting}
        onEndMeeting={handleEndMeeting}
        isHost={isHost}
      />
    </div>
  );
};

export default Meeting;
