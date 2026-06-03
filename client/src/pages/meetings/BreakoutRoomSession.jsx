/**
 * BreakoutRoomSession Component
 * 
 * Dedicated interface for breakout room participants
 * Provides full meeting controls in isolated room context
 */

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import useBreakoutRoom from '../../hooks/useBreakoutRoom';
import meetingsAPI from '../../services/meetingsAPI';
import socketService from '../../services/socketService';
import { getAvatarUrl } from '../../utils/avatarUtils';
import ConfirmModal from '../../components/common/ConfirmModal';
import GlassModal from '../../components/ui/GlassModal';
import BreakoutRoomChat from '../../components/meetings/BreakoutRoomChat';

const BreakoutRoomSession = () => {
  const { meetingId, roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  // Room state
  const [roomInfo, setRoomInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timer, setTimer] = useState({ minutes: 14, seconds: 59 });
  const [showConfirmLeave, setShowConfirmLeave] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [isHost, setIsHost] = useState(false);
  const [showConfirmClose, setShowConfirmClose] = useState(false);
  const [showExtendTime, setShowExtendTime] = useState(false);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState('');

  // Use breakout room WebRTC hook
  const {
    localAudioStream,
    localVideoStream,
    participants,
    isMuted,
    isVideoEnabled,
    isScreenSharing,
    screenShareUserId,
    remoteVideoStreams,
    isConnecting,
    error,
    toggleMute,
    toggleVideo,
    startScreenShare,
    stopScreenShare,
    joinRoom,
    leaveRoom
  } = useBreakoutRoom(meetingId, roomId);

  // Fetch room info on mount
  useEffect(() => {
    fetchRoomInfo();
  }, [meetingId, roomId]);

  // Check if current user is host
  useEffect(() => {
    const checkHostStatus = async () => {
      try {
        const response = await meetingsAPI.getMeeting(meetingId);
        const meeting = response.data || response;
        setIsHost(meeting.host?._id === user._id || meeting.host === user._id);
      } catch (error) {
        console.error('[BreakoutRoomSession] Error checking host status:', error);
      }
    };
    
    if (user) {
      checkHostStatus();
    }
  }, [meetingId, user]);

  // Join room on mount
  useEffect(() => {
    if (roomInfo && user) {
      console.log('[BreakoutRoomSession] Joining room:', roomId);
      console.log('[BreakoutRoomSession] Current user:', user._id, user.name || user.handle);
      
      // Emit join event to notify main session
      const socket = socketService.getSocket();
      if (socket) {
        socket.emit('breakout:join-room', {
          meetingId,
          roomId,
          userId: user._id,
          userName: user.name || user.handle
        });
      }
      
      joinRoom({ enableVideo: false });
    }
  }, [roomInfo, user]);

  // Log participant changes (only on mount and when count changes)
  const prevParticipantCount = useRef(0);
  useEffect(() => {
    if (prevParticipantCount.current !== participants.length) {
      console.log('[BreakoutRoomSession] Participants updated:', participants.length);
      console.log('[BreakoutRoomSession] Participants:', participants.map(p => ({ id: p.userId, name: p.userName })));
      prevParticipantCount.current = participants.length;
    }
  }, [participants.length]); // Only depend on length, not the whole array

  // Timer countdown
  useEffect(() => {
    const interval = setInterval(() => {
      setTimer(prev => {
        if (prev.seconds === 0) {
          if (prev.minutes === 0) {
            clearInterval(interval);
            toast('Breakout session time is up!', { icon: '⏰' });
            handleReturnToMain();
            return prev;
          }
          return { minutes: prev.minutes - 1, seconds: 59 };
        }
        return { ...prev, seconds: prev.seconds - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // WebSocket listeners for room events
  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket) return;

    const handleRoomClosed = (data) => {
      if (data.roomId === roomId) {
        toast.error('Breakout room has been closed by the host');
        handleReturnToMain();
      }
    };

    const handleParticipantJoined = (data) => {
      if (data.roomId === roomId) {
        toast(`${data.userName} joined the room`, { icon: '👋' });
      }
    };

    const handleParticipantLeft = (data) => {
      if (data.roomId === roomId) {
        toast(`${data.userName} left the room`, { icon: '👋' });
      }
    };

    const handleChatMessage = (data) => {
      if (data.roomId === roomId && data.message.sender._id !== user._id) {
        // Increment unread count if chat is closed
        if (!showChat) {
          setUnreadMessages(prev => prev + 1);
        }
      }
    };

    socket.on('breakout:room-closed', handleRoomClosed);
    socket.on('breakout:participant-joined', handleParticipantJoined);
    socket.on('breakout:participant-left', handleParticipantLeft);
    socket.on('breakout:chat-message', handleChatMessage);

    return () => {
      socket.off('breakout:room-closed', handleRoomClosed);
      socket.off('breakout:participant-joined', handleParticipantJoined);
      socket.off('breakout:participant-left', handleParticipantLeft);
      socket.off('breakout:chat-message', handleChatMessage);
    };
  }, [roomId, meetingId, user._id, showChat]);

  const fetchRoomInfo = async () => {
    try {
      setLoading(true);
      const response = await meetingsAPI.getBreakoutRooms(meetingId);
      
      let rooms = [];
      if (response?.success && response?.data?.rooms) {
        rooms = response.data.rooms;
      } else if (response?.rooms) {
        rooms = response.rooms;
      } else if (Array.isArray(response)) {
        rooms = response;
      }

      const room = rooms.find(r => r._id === roomId);
      if (room) {
        setRoomInfo(room);
      } else {
        toast.error('Breakout room not found');
        navigate(`/meetings/${meetingId}`);
      }
    } catch (error) {
      console.error('[BreakoutRoomSession] Error fetching room info:', error);
      toast.error('Failed to load breakout room');
      navigate(`/meetings/${meetingId}`);
    } finally {
      setLoading(false);
    }
  };

  const handleReturnToMain = async () => {
    try {
      // Leave WebRTC room
      await leaveRoom();

      // Leave room via API
      await meetingsAPI.leaveBreakoutRoom(meetingId, roomId);

      // Emit WebSocket event
      const socket = socketService.getSocket();
      if (socket) {
        socket.emit('breakout:leave-room', {
          meetingId,
          roomId,
          userId: user._id,
          userName: user.name || user.handle
        });
      }

      toast.success('Returned to main session');
      navigate(`/meetings/${meetingId}`);
    } catch (error) {
      console.error('[BreakoutRoomSession] Error leaving room:', error);
      toast.error('Failed to leave room');
      // Navigate anyway
      navigate(`/meetings/${meetingId}`);
    }
  };

  const handleToggleScreenShare = () => {
    if (isScreenSharing) {
      stopScreenShare();
    } else {
      startScreenShare();
    }
  };

  const handleCloseRoom = async () => {
    try {
      const socket = socketService.getSocket();
      if (socket) {
        socket.emit('breakout:close-room', {
          meetingId,
          roomId
        });
      }
      
      toast.success('Breakout room closed');
      navigate(`/meetings/${meetingId}`);
    } catch (error) {
      console.error('[BreakoutRoomSession] Error closing room:', error);
      toast.error('Failed to close room');
    }
  };

  const handleExtendTime = () => {
    const socket = socketService.getSocket();
    if (socket) {
      socket.emit('breakout:extend-time', {
        meetingId,
        roomId,
        additionalMinutes: 5
      });
      
      setTimer(prev => ({ ...prev, minutes: prev.minutes + 5 }));
      toast.success('Time extended by 5 minutes');
    }
    setShowExtendTime(false);
  };

  const handleBroadcastMessage = () => {
    if (!broadcastMessage.trim()) {
      toast.error('Please enter a message');
      return;
    }

    const socket = socketService.getSocket();
    if (socket) {
      socket.emit('breakout:broadcast-message', {
        meetingId,
        roomId,
        message: broadcastMessage.trim()
      });
      
      toast.success('Message broadcasted');
      setBroadcastMessage('');
      setShowBroadcastModal(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Loading breakout room...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 flex items-center justify-center">
        <div className="text-center">
          <span className="material-symbols-outlined text-6xl text-red-500 mb-4">error</span>
          <h2 className="text-2xl font-bold text-white mb-2">Connection Error</h2>
          <p className="text-slate-400 mb-6">{error}</p>
          <button
            onClick={handleReturnToMain}
            className="px-6 py-3 rounded-lg bg-primary text-white font-bold hover:bg-primary/90 transition-all"
          >
            Return to Main Session
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0d59f2]/20 via-purple-900/40 to-indigo-950/60 flex flex-col">
      {/* Room Header */}
      <header className="backdrop-blur-[16px] bg-[rgba(15,22,35,0.85)] border-b border-amber-500/30 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Room Info */}
          <div className="flex items-center gap-4">
            <div className="bg-amber-500/20 p-2 rounded-xl border border-amber-500/30">
              <span className="material-symbols-outlined text-amber-500 leading-none">meeting_room</span>
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-lg font-bold tracking-tight text-white">{roomInfo?.name || 'Breakout Room'}</h1>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500 text-xs font-bold border border-amber-500/30">
                  BREAKOUT SESSION
                </span>
                {isHost && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-500 text-xs font-bold border border-blue-500/30">
                    HOST
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <p className="text-slate-400 text-xs font-medium">
                  {participants.length + 1} Participant{participants.length + 1 !== 1 ? 's' : ''} in Room
                </p>
              </div>
            </div>
          </div>

          {/* Timer & Return Button */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-3 bg-amber-500/10 border border-amber-500/20 px-4 py-2 rounded-xl">
              <span className="material-symbols-outlined text-amber-500 text-sm">timer</span>
              <div className="flex gap-1 font-mono text-xl font-bold tracking-wider text-amber-500">
                <span>{String(timer.minutes).padStart(2, '0')}</span>
                <span className="animate-pulse">:</span>
                <span>{String(timer.seconds).padStart(2, '0')}</span>
              </div>
            </div>

            <button
              onClick={() => setShowConfirmLeave(true)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-white font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
            >
              <span className="material-symbols-outlined text-sm">exit_to_app</span>
              Return to Main Session
            </button>
          </div>
        </div>
      </header>

      {/* Main Content - Video Grid or Full Screen Share */}
      <main className="flex-1 p-6 overflow-hidden">
        <div className="h-full max-w-7xl mx-auto">
          {isConnecting ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-white text-lg">Connecting to room...</p>
              </div>
            </div>
          ) : screenShareUserId && screenShareUserId !== user._id ? (
            // Full Screen View for Remote Screen Share
            <div className="h-full flex flex-col gap-4">
              {/* Main Screen Share - Full Screen */}
              <div className="flex-1 relative backdrop-blur-[12px] bg-black/80 rounded-xl overflow-hidden border border-primary/30 flex items-center justify-center">
                {(() => {
                  const sharingParticipant = participants.find(p => p.userId === screenShareUserId);
                  const videoStream = remoteVideoStreams.get(screenShareUserId);
                  
                  return videoStream ? (
                    <>
                      <video
                        autoPlay
                        playsInline
                        ref={(video) => {
                          if (video && videoStream && video.srcObject !== videoStream) {
                            video.srcObject = videoStream;
                          }
                        }}
                        className="w-full h-full object-contain"
                      />
                      {/* Screen Share Info Badge */}
                      <div className="absolute top-4 left-4 flex items-center gap-3 bg-black/80 backdrop-blur-sm px-4 py-2 rounded-xl border border-primary/30">
                        <span className="material-symbols-outlined text-primary text-lg">screen_share</span>
                        <div>
                          <p className="text-white text-sm font-bold">{sharingParticipant?.userName || 'Unknown'}</p>
                          <p className="text-slate-400 text-xs">is sharing their screen</p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center">
                      <span className="material-symbols-outlined text-6xl text-slate-600 mb-4">screen_share</span>
                      <p className="text-white text-lg">Loading screen share...</p>
                    </div>
                  );
                })()}
              </div>

              {/* Participant Thumbnails Strip */}
              <div className="flex gap-3 overflow-x-auto pb-2">
                {/* Local Video Thumbnail */}
                <div className="relative flex-shrink-0 w-40 h-28 backdrop-blur-[12px] bg-white/5 rounded-lg overflow-hidden border border-white/10 flex items-center justify-center">
                  {isVideoEnabled && localVideoStream ? (
                    <video
                      autoPlay
                      muted
                      playsInline
                      ref={(video) => {
                        if (video && localVideoStream) {
                          video.srcObject = localVideoStream;
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mb-1">
                        {user.avatar ? (
                          <img
                            src={getAvatarUrl(user.avatar)}
                            alt={user.name || user.handle}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          <span className="text-lg font-bold text-primary">
                            {(user.name || user.handle)?.[0]?.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <p className="text-white text-xs font-medium">You</p>
                    </div>
                  )}
                  {isMuted && (
                    <div className="absolute top-1 right-1 bg-red-500 p-1 rounded">
                      <span className="material-symbols-outlined text-white text-xs">mic_off</span>
                    </div>
                  )}
                </div>

                {/* Remote Participants Thumbnails */}
                {participants.filter(p => p.userId).map((participant) => {
                  const videoStream = remoteVideoStreams.get(participant.userId);
                  const isSharing = screenShareUserId === participant.userId;

                  return (
                    <div
                      key={participant.userId}
                      className={`relative flex-shrink-0 w-40 h-28 backdrop-blur-[12px] bg-white/5 rounded-lg overflow-hidden border ${
                        isSharing ? 'border-primary/50 ring-2 ring-primary/30' : 'border-white/10'
                      } flex items-center justify-center`}
                    >
                      {participant.hasVideo && videoStream ? (
                        <video
                          autoPlay
                          playsInline
                          ref={(video) => {
                            if (video && videoStream) {
                              video.srcObject = videoStream;
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-slate-700 flex items-center justify-center mb-1 overflow-hidden">
                            {participant.avatar ? (
                              <img
                                src={getAvatarUrl(participant.avatar)}
                                alt={participant.userName}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-lg font-bold text-white">
                                {participant.userName?.[0]?.toUpperCase()}
                              </span>
                            )}
                          </div>
                          <p className="text-white text-xs font-medium truncate max-w-[120px]">{participant.userName}</p>
                        </div>
                      )}

                      {participant.isMuted && (
                        <div className="absolute top-1 right-1 bg-red-500 p-1 rounded">
                          <span className="material-symbols-outlined text-white text-xs">mic_off</span>
                        </div>
                      )}

                      {participant.isSpeaking && !participant.isMuted && (
                        <div className="absolute inset-0 border-2 border-green-500 rounded-lg pointer-events-none"></div>
                      )}

                      {isSharing && (
                        <div className="absolute top-1 left-1 bg-primary p-1 rounded">
                          <span className="material-symbols-outlined text-white text-xs">screen_share</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            // Normal Grid View (No Screen Share or You're Sharing)
            <div className="h-full grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr">
              {/* Local Video */}
              <div className="relative backdrop-blur-[12px] bg-white/5 rounded-xl overflow-hidden border border-white/10 flex items-center justify-center">
                {isVideoEnabled && localVideoStream ? (
                  <video
                    autoPlay
                    muted
                    playsInline
                    ref={(video) => {
                      if (video && localVideoStream) {
                        video.srcObject = localVideoStream;
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                      {user.avatar ? (
                        <img
                          src={getAvatarUrl(user.avatar)}
                          alt={user.name || user.handle}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        <span className="text-3xl font-bold text-primary">
                          {(user.name || user.handle)?.[0]?.toUpperCase()}
                        </span>
                      )}
                    </div>
                    <p className="text-white font-medium">{user.name || user.handle}</p>
                    <p className="text-slate-400 text-sm">(You)</p>
                  </div>
                )}
                
                {/* Muted Indicator */}
                {isMuted && (
                  <div className="absolute top-3 right-3 bg-red-500 p-2 rounded-lg">
                    <span className="material-symbols-outlined text-white text-sm">mic_off</span>
                  </div>
                )}

                {/* Name Badge */}
                <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-lg">
                  <p className="text-white text-sm font-medium">{user.name || user.handle} (You)</p>
                </div>
              </div>

              {/* Remote Participants */}
              {participants.filter(p => p.userId).map((participant) => {
                const videoStream = remoteVideoStreams.get(participant.userId);
                const isSharing = screenShareUserId === participant.userId;

                return (
                  <div
                    key={participant.userId}
                    className="relative backdrop-blur-[12px] bg-white/5 rounded-xl overflow-hidden border border-white/10 flex items-center justify-center"
                  >
                    {participant.hasVideo && videoStream ? (
                      <video
                        autoPlay
                        playsInline
                        ref={(video) => {
                          if (video && videoStream) {
                            video.srcObject = videoStream;
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center">
                        <div className="w-20 h-20 rounded-full bg-slate-700 flex items-center justify-center mb-3 overflow-hidden">
                          {participant.avatar ? (
                            <img
                              src={getAvatarUrl(participant.avatar)}
                              alt={participant.userName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-3xl font-bold text-white">
                              {participant.userName?.[0]?.toUpperCase()}
                            </span>
                          )}
                        </div>
                        <p className="text-white font-medium">{participant.userName}</p>
                      </div>
                    )}

                    {/* Muted Indicator */}
                    {participant.isMuted && (
                      <div className="absolute top-3 right-3 bg-red-500 p-2 rounded-lg">
                        <span className="material-symbols-outlined text-white text-sm">mic_off</span>
                      </div>
                    )}

                    {/* Speaking Indicator */}
                    {participant.isSpeaking && !participant.isMuted && (
                      <div className="absolute inset-0 border-4 border-green-500 rounded-xl pointer-events-none"></div>
                    )}

                    {/* Screen Share Indicator */}
                    {isSharing && (
                      <div className="absolute top-3 left-3 bg-primary p-2 rounded-lg">
                        <span className="material-symbols-outlined text-white text-sm">screen_share</span>
                      </div>
                    )}

                    {/* Name Badge */}
                    <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-3 py-1 rounded-lg">
                      <p className="text-white text-sm font-medium">{participant.userName}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Controls */}
      <footer className="backdrop-blur-[16px] bg-[rgba(15,22,35,0.85)] border-t border-white/5 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          {/* Left: Host Controls */}
          <div className="flex items-center gap-2">
            {isHost && (
              <>
                <button
                  onClick={() => setShowConfirmClose(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 transition-all text-white font-medium"
                  title="Close Room"
                >
                  <span className="material-symbols-outlined text-sm">meeting_room</span>
                  <span className="hidden md:inline">Close Room</span>
                </button>
                
                <button
                  onClick={() => setShowExtendTime(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 transition-all text-white font-medium"
                  title="Extend Time"
                >
                  <span className="material-symbols-outlined text-sm">schedule</span>
                  <span className="hidden md:inline">+5 Min</span>
                </button>
                
                <button
                  onClick={() => setShowBroadcastModal(true)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 transition-all text-white font-medium"
                  title="Broadcast Message"
                >
                  <span className="material-symbols-outlined text-sm">campaign</span>
                  <span className="hidden md:inline">Broadcast</span>
                </button>
              </>
            )}
          </div>

          {/* Center: Media Controls */}
          <div className="flex items-center gap-4">
            {/* Microphone */}
            <button
              onClick={toggleMute}
              className={`p-4 rounded-full transition-all ${
                isMuted
                  ? 'bg-red-500 hover:bg-red-600'
                  : 'bg-slate-700 hover:bg-slate-600'
              }`}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              <span className="material-symbols-outlined text-white">
                {isMuted ? 'mic_off' : 'mic'}
              </span>
            </button>

            {/* Camera */}
            <button
              onClick={toggleVideo}
              className={`p-4 rounded-full transition-all ${
                !isVideoEnabled
                  ? 'bg-red-500 hover:bg-red-600'
                  : 'bg-slate-700 hover:bg-slate-600'
              }`}
              title={isVideoEnabled ? 'Stop Video' : 'Start Video'}
            >
              <span className="material-symbols-outlined text-white">
                {isVideoEnabled ? 'videocam' : 'videocam_off'}
              </span>
            </button>

            {/* Screen Share */}
            <button
              onClick={handleToggleScreenShare}
              className={`p-4 rounded-full transition-all ${
                isScreenSharing
                  ? 'bg-primary hover:bg-primary/90'
                  : 'bg-slate-700 hover:bg-slate-600'
              }`}
              title={isScreenSharing ? 'Stop Sharing' : 'Share Screen'}
            >
              <span className="material-symbols-outlined text-white">
                {isScreenSharing ? 'stop_screen_share' : 'screen_share'}
              </span>
            </button>

            {/* Chat */}
            <button
              onClick={() => {
                setShowChat(!showChat);
                if (!showChat) {
                  setUnreadMessages(0); // Clear unread when opening chat
                }
              }}
              className={`relative p-4 rounded-full transition-all ${
                showChat
                  ? 'bg-amber-500 hover:bg-amber-600'
                  : 'bg-slate-700 hover:bg-slate-600'
              }`}
              title="Toggle Chat"
            >
              <span className="material-symbols-outlined text-white">chat_bubble</span>
              {unreadMessages > 0 && !showChat && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {unreadMessages > 9 ? '9+' : unreadMessages}
                </span>
              )}
            </button>

            {/* Leave Room */}
            <button
              onClick={() => setShowConfirmLeave(true)}
              className="p-4 rounded-full bg-red-500 hover:bg-red-600 transition-all ml-4"
              title="Leave Room"
            >
              <span className="material-symbols-outlined text-white">call_end</span>
            </button>
          </div>

          {/* Right: Spacer for balance */}
          <div className="w-[200px]"></div>
        </div>
      </footer>

      {/* Confirm Leave Modal */}
      <ConfirmModal
        isOpen={showConfirmLeave}
        onClose={() => setShowConfirmLeave(false)}
        onConfirm={handleReturnToMain}
        title="Return to Main Session"
        message="Are you sure you want to leave this breakout room and return to the main meeting?"
        confirmText="Return to Main"
        cancelText="Stay in Room"
        confirmButtonClass="bg-primary hover:bg-primary/90"
      />

      {/* Confirm Close Room Modal (Host Only) */}
      {isHost && (
        <>
          <ConfirmModal
            isOpen={showConfirmClose}
            onClose={() => setShowConfirmClose(false)}
            onConfirm={handleCloseRoom}
            title="Close Breakout Room"
            message="Are you sure you want to close this breakout room? All participants will be returned to the main session."
            confirmText="Close Room"
            cancelText="Cancel"
            confirmButtonClass="bg-red-500 hover:bg-red-600"
          />

          <ConfirmModal
            isOpen={showExtendTime}
            onClose={() => setShowExtendTime(false)}
            onConfirm={handleExtendTime}
            title="Extend Time"
            message="Add 5 more minutes to the breakout session?"
            confirmText="Extend Time"
            cancelText="Cancel"
            confirmButtonClass="bg-amber-500 hover:bg-amber-600"
          />

          <GlassModal
            isOpen={showBroadcastModal}
            onClose={() => {
              setShowBroadcastModal(false);
              setBroadcastMessage('');
            }}
            title="Broadcast Message"
            size="md"
          >
            <div className="space-y-4">
              <p className="text-slate-400 text-sm">
                Send a message to all participants in this breakout room.
              </p>
              <textarea
                value={broadcastMessage}
                onChange={(e) => setBroadcastMessage(e.target.value)}
                placeholder="Enter your message..."
                rows={4}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
              />
              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => {
                    setShowBroadcastModal(false);
                    setBroadcastMessage('');
                  }}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBroadcastMessage}
                  disabled={!broadcastMessage.trim()}
                  className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-600 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Send Broadcast
                </button>
              </div>
            </div>
          </GlassModal>
        </>
      )}

      {/* Chat Panel */}
      {showChat && (
        <div className="fixed right-0 top-0 bottom-0 w-96 z-50">
          <BreakoutRoomChat
            meetingId={meetingId}
            roomId={roomId}
            currentUser={user}
            onClose={() => setShowChat(false)}
            onMessageReceived={() => setUnreadMessages(0)}
          />
        </div>
      )}
    </div>
  );
};

export default BreakoutRoomSession;
