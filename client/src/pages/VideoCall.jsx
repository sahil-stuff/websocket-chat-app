import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  PhoneXMarkIcon,
  MicrophoneIcon,
  VideoCameraIcon,
  VideoCameraSlashIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  ArrowsPointingOutIcon,
  ComputerDesktopIcon,
  EllipsisVerticalIcon
} from '@heroicons/react/24/solid';
import useWebRTC from '../hooks/useWebRTC.enhanced';
import api from '../services/api';
import socketService from '../services/socketService';
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils';

/**
 * VideoCall Component
 * Enhanced with production-ready WebRTC features
 */
const VideoCall = () => {
  const { callId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  
  const {
    localStream,
    remoteStream,
    isAudioEnabled,
    isVideoEnabled,
    isSpeakerEnabled,
    isScreenSharing,
    callStatus: webrtcStatus,
    connectionQuality,
    networkType,
    videoQuality,
    toggleAudio,
    toggleVideo,
    toggleSpeaker,
    toggleScreenShare,
    endCall
  } = useWebRTC(callId);

  const [callDuration, setCallDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [otherUser, setOtherUser] = useState(null);
  const [chatIdFromCall, setChatIdFromCall] = useState(null);
  const [connectionError, setConnectionError] = useState(null);

  // Fetch call details first to get chatId and other info
  useEffect(() => {
    const fetchCallDetails = async () => {
      try {
        console.log('[VideoCall] Fetching call details for callId:', callId);
        const response = await api.get(`/calls/${callId}`);
        console.log('[VideoCall] Call details response:', response);
        console.log('[VideoCall] response.data:', response.data);
        
        if (response.success && response.data) {
          const call = response.data;
          console.log('[VideoCall] Call object:', call);
          console.log('[VideoCall] call.caller:', call.caller);
          console.log('[VideoCall] call.receiver:', call.receiver);
          
          setChatIdFromCall(call.chat);
          
          // Determine the other user (caller or receiver)
          const isUserCaller = call.caller._id === user._id || call.caller === user._id;
          const otherUserData = isUserCaller ? call.receiver : call.caller;
          
          console.log('[VideoCall] Other user from call:', otherUserData);
          setOtherUser(otherUserData);
        }
      } catch (error) {
        console.error('[VideoCall] Error fetching call details:', error);
        // Fallback: try to get chatId from URL params
        const chatIdParam = searchParams.get('chatId');
        if (chatIdParam) {
          console.log('[VideoCall] Using chatId from URL params:', chatIdParam);
          setChatIdFromCall(chatIdParam);
        }
      }
    };

    if (callId && user) {
      fetchCallDetails();
    }
  }, [callId, user, searchParams]);

  // Fetch chat details if we have chatId but no user info yet
  useEffect(() => {
    const fetchChatDetails = async () => {
      if (!chatIdFromCall || otherUser) return;
      
      try {
        console.log('[VideoCall] Fetching chat details for chatId:', chatIdFromCall);
        const response = await api.get(`/chats/${chatIdFromCall}`);
        console.log('[VideoCall] Chat details response:', response);
        
        if (response.success && response.data?.chat) {
          const chat = response.data.chat;
          // Find the other participant
          const otherParticipant = chat.participants?.find(p => p._id !== user._id);
          console.log('[VideoCall] Other participant from chat:', otherParticipant);
          setOtherUser(otherParticipant);
        }
      } catch (error) {
        console.error('[VideoCall] Error fetching chat details:', error);
      }
    };

    fetchChatDetails();
  }, [chatIdFromCall, otherUser, user]);

  useEffect(() => {
    if (localStream && localVideoRef.current) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteStream && remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Monitor WebRTC status for errors
  useEffect(() => {
    if (webrtcStatus === 'failed') {
      setConnectionError('Connection failed. Please check your internet and try again.');
    } else if (webrtcStatus === 'disconnected' || webrtcStatus === 'reconnecting') {
      setConnectionError('Connection lost. Reconnecting...');
    } else if (webrtcStatus === 'connected') {
      setConnectionError(null);
    }
  }, [webrtcStatus]);

  // Listen for call ended event
  useEffect(() => {
    const handleCallEnded = (data) => {
      console.log('[VideoCall] Received call:ended event:', data);
      if (data.callId === callId) {
        console.log('[VideoCall] This call was ended, navigating back');
        navigate(-1);
      }
    };

    if (socketService.socket) {
      console.log('[VideoCall] Setting up call:ended listener');
      socketService.socket.on('call:ended', handleCallEnded);
    }

    return () => {
      if (socketService.socket) {
        console.log('[VideoCall] Removing call:ended listener');
        socketService.socket.off('call:ended', handleCallEnded);
      }
    };
  }, [callId, navigate]);

  useEffect(() => {
    let timeout;
    if (showControls) {
      timeout = setTimeout(() => setShowControls(false), 3000);
    }
    return () => clearTimeout(timeout);
  }, [showControls]);

  const handleEndCall = () => {
    endCall();
    navigate(-1);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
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

  return (
    <div 
      className="fixed inset-0 bg-gray-900 dark:bg-black flex flex-col"
      onMouseMove={() => setShowControls(true)}
    >
      {/* Header */}
      <div
        className={`absolute top-0 left-0 right-0 z-20 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="bg-gradient-to-b from-black/50 dark:from-black/70 to-transparent p-4">
          <div className="flex items-center justify-between text-white">
            <div>
              <h2 className="text-lg font-semibold">Video Call</h2>
              <p className="text-sm text-gray-300 dark:text-gray-400">{formatDuration(callDuration)}</p>
            </div>
            <div className="flex items-center gap-3">
              {/* Connection Quality */}
              {connectionQuality && (
                <div className="flex items-center gap-2 bg-black/30 px-3 py-1.5 rounded-full">
                  {connectionQuality === 'good' && (
                    <>
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-green-400 text-xs font-medium">HD</span>
                    </>
                  )}
                  {connectionQuality === 'fair' && (
                    <>
                      <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                      <span className="text-yellow-400 text-xs font-medium">SD</span>
                    </>
                  )}
                  {connectionQuality === 'poor' && (
                    <>
                      <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                      <span className="text-red-400 text-xs font-medium">Low</span>
                    </>
                  )}
                </div>
              )}
              {/* Video Quality */}
              {videoQuality && (
                <div className="text-gray-300 text-xs uppercase bg-black/30 px-2 py-1 rounded">
                  {videoQuality === 'high' && '1080p'}
                  {videoQuality === 'medium' && '720p'}
                  {videoQuality === 'low' && '480p'}
                </div>
              )}
              {/* Network Type */}
              {networkType && networkType !== 'unknown' && (
                <div className="text-gray-300 text-xs uppercase bg-black/30 px-2 py-1 rounded">
                  {networkType}
                </div>
              )}
              <button className="p-2 hover:bg-white/10 dark:hover:bg-white/20 rounded-full">
                <EllipsisVerticalIcon className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Remote Video (Main) */}
      <div className="flex-1 relative bg-gray-800 dark:bg-gray-950 flex items-center justify-center">
        {remoteStream ? (
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="text-center">
            <div className="w-24 h-24 bg-gray-700 dark:bg-gray-800 rounded-full mx-auto mb-4 flex items-center justify-center">
              <span className="text-3xl text-white font-semibold">
                {user?.name?.[0]?.toUpperCase() || 'U'}
              </span>
            </div>
            <p className="text-white text-lg">Waiting for others to join...</p>
          </div>
        )}

        {/* Connection Error Banner */}
        {connectionError && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-30 w-full max-w-md px-6">
            <div className={`${
              webrtcStatus === 'failed' ? 'bg-red-500' : 'bg-yellow-500'
            } text-white px-6 py-3 rounded-lg shadow-2xl flex items-center gap-3 animate-fade-in`}>
              <span className="material-symbols-outlined text-2xl">
                {webrtcStatus === 'failed' ? 'error' : 'warning'}
              </span>
              <div className="flex-1">
                <p className="font-medium">{connectionError}</p>
              </div>
              {webrtcStatus === 'failed' && (
                <button 
                  onClick={() => window.location.reload()}
                  className="ml-2 bg-white text-red-500 px-4 py-1.5 rounded-md font-medium hover:bg-gray-100 transition-colors"
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        )}

        {/* Local Video (PiP) */}
        <div className="absolute top-4 right-4 w-48 h-36 bg-gray-800 dark:bg-gray-900 rounded-lg overflow-hidden shadow-2xl border-2 border-gray-700 dark:border-gray-600">
          {localStream ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-contain mirror"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gray-700 dark:bg-gray-800">
              <VideoCameraSlashIcon className="w-12 h-12 text-gray-400 dark:text-gray-500" />
            </div>
          )}
          {!isVideoEnabled && (
            <div className="absolute inset-0 bg-gray-800 dark:bg-gray-900 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 bg-gray-700 dark:bg-gray-800 rounded-full mx-auto mb-2 flex items-center justify-center">
                  <span className="text-xl text-white font-semibold">
                    {user?.name?.[0]?.toUpperCase() || 'Y'}
                  </span>
                </div>
                <p className="text-white text-xs">Camera Off</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div
        className={`absolute bottom-0 left-0 right-0 z-20 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="bg-gradient-to-t from-black/50 dark:from-black/70 to-transparent p-6">
          <div className="flex items-center justify-center gap-4 max-w-2xl mx-auto">
            {/* Microphone */}
            <button
              onClick={toggleAudio}
              className={`p-4 rounded-full transition-colors ${
                isAudioEnabled
                  ? 'bg-gray-700 dark:bg-gray-800 hover:bg-gray-600 dark:hover:bg-gray-700'
                  : 'bg-red-600 dark:bg-red-700 hover:bg-red-500 dark:hover:bg-red-600'
              }`}
              title={isAudioEnabled ? 'Mute' : 'Unmute'}
            >
              <MicrophoneIcon className="w-6 h-6 text-white" />
            </button>

            {/* Video */}
            <button
              onClick={toggleVideo}
              className={`p-4 rounded-full transition-colors ${
                isVideoEnabled
                  ? 'bg-gray-700 dark:bg-gray-800 hover:bg-gray-600 dark:hover:bg-gray-700'
                  : 'bg-red-600 dark:bg-red-700 hover:bg-red-500 dark:hover:bg-red-600'
              }`}
              title={isVideoEnabled ? 'Stop Video' : 'Start Video'}
            >
              {isVideoEnabled ? (
                <VideoCameraIcon className="w-6 h-6 text-white" />
              ) : (
                <VideoCameraSlashIcon className="w-6 h-6 text-white" />
              )}
            </button>

            {/* Screen Share - Only show on desktop */}
            {navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && (
              <button
                onClick={toggleScreenShare}
                className={`p-4 rounded-full transition-colors ${
                  isScreenSharing
                    ? 'bg-blue-600 dark:bg-blue-700 hover:bg-blue-500 dark:hover:bg-blue-600'
                    : 'bg-gray-700 dark:bg-gray-800 hover:bg-gray-600 dark:hover:bg-gray-700'
                }`}
                title={isScreenSharing ? 'Stop Sharing' : 'Share Screen'}
              >
                <ComputerDesktopIcon className="w-6 h-6 text-white" />
              </button>
            )}

            {/* Speaker */}
            <button
              onClick={toggleSpeaker}
              className={`p-4 rounded-full transition-colors ${
                isSpeakerEnabled
                  ? 'bg-gray-700 dark:bg-gray-800 hover:bg-gray-600 dark:hover:bg-gray-700'
                  : 'bg-red-600 dark:bg-red-700 hover:bg-red-500 dark:hover:bg-red-600'
              }`}
              title={isSpeakerEnabled ? 'Mute Speaker' : 'Unmute Speaker'}
            >
              {isSpeakerEnabled ? (
                <SpeakerWaveIcon className="w-6 h-6 text-white" />
              ) : (
                <SpeakerXMarkIcon className="w-6 h-6 text-white" />
              )}
            </button>

            {/* Fullscreen */}
            <button
              onClick={toggleFullscreen}
              className="p-4 rounded-full bg-gray-700 dark:bg-gray-800 hover:bg-gray-600 dark:hover:bg-gray-700 transition-colors"
              title="Toggle Fullscreen"
            >
              <ArrowsPointingOutIcon className="w-6 h-6 text-white" />
            </button>

            {/* End Call */}
            <button
              onClick={handleEndCall}
              className="p-4 px-6 rounded-full bg-red-600 dark:bg-red-700 hover:bg-red-500 dark:hover:bg-red-600 transition-colors flex items-center gap-2"
              title="End Call"
            >
              <PhoneXMarkIcon className="w-6 h-6 text-white" />
              <span className="text-white font-medium">End</span>
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        .mirror {
          transform: scaleX(-1);
        }
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default VideoCall;
