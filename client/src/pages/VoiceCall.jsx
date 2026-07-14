import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  PhoneXMarkIcon,
  MicrophoneIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
  EllipsisVerticalIcon
} from '@heroicons/react/24/solid';
import useWebRTC from '../hooks/useWebRTC.enhanced';
import api from '../services/api';
import socketService from '../services/socketService';
import { getAvatarUrl, getFallbackAvatarUrl } from '../utils/avatarUtils';

/**
 * VoiceCall Component
 * Audio-only call interface with mute/unmute controls
 * Enhanced with production-ready WebRTC features
 */
const VoiceCall = () => {
  const { callId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const localAudioRef = useRef(null);
  const remoteAudioRef = useRef(null);
  
  const {
    localStream,
    remoteStream,
    isAudioEnabled,
    isSpeakerEnabled,
    callStatus: webrtcStatus,
    connectionQuality,
    networkType,
    audioLevel,
    toggleAudio,
    toggleSpeaker,
    endCall
  } = useWebRTC(callId, { audioOnly: true });

  const [callDuration, setCallDuration] = useState(0);
  const [callStatus, setCallStatus] = useState('connecting'); // connecting, ringing, connected
  const [otherUser, setOtherUser] = useState(null);
  const [chatIdFromCall, setChatIdFromCall] = useState(null);
  const [connectionError, setConnectionError] = useState(null);

  // Local reconnect attempt counter — mirrors internal hook logic for display purposes.
  // useWebRTC.enhanced.js tracks this internally but does not export it.
  const reconnectAttemptsRef = useRef(0);

  // Fetch call details first to get chatId and other info
  useEffect(() => {
    const fetchCallDetails = async () => {
      try {
        console.log('[VoiceCall] Fetching call details for callId:', callId);
        const response = await api.get(`/calls/${callId}`);
        console.log('[VoiceCall] Call details response:', response);
        console.log('[VoiceCall] response.data:', response.data);
        console.log('[VoiceCall] response.success:', response.success);
        
        if (response.success && response.data) {
          const call = response.data;
          console.log('[VoiceCall] Call object:', call);
          console.log('[VoiceCall] call.caller:', call.caller);
          console.log('[VoiceCall] call.receiver:', call.receiver);
          console.log('[VoiceCall] user._id:', user._id);
          
          setChatIdFromCall(call.chat);
          
          // Determine the other user (caller or receiver)
          const isUserCaller = call.caller._id === user._id || call.caller === user._id;
          const otherUserData = isUserCaller ? call.receiver : call.caller;
          
          console.log('[VoiceCall] isUserCaller:', isUserCaller);
          console.log('[VoiceCall] Other user from call:', otherUserData);
          setOtherUser(otherUserData);
        }
      } catch (error) {
        console.error('[VoiceCall] Error fetching call details:', error);
        console.error('[VoiceCall] Error response:', error.response);
        // Fallback: try to get chatId from URL params
        const chatIdParam = searchParams.get('chatId');
        if (chatIdParam) {
          console.log('[VoiceCall] Using chatId from URL params:', chatIdParam);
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
        console.log('[VoiceCall] Fetching chat details for chatId:', chatIdFromCall);
        const response = await api.get(`/chats/${chatIdFromCall}`);
        console.log('[VoiceCall] Chat details response:', response);
        
        if (response.success && response.data?.chat) {
          const chat = response.data.chat;
          // Find the other participant
          const otherParticipant = chat.participants?.find(p => p._id !== user._id);
          console.log('[VoiceCall] Other participant from chat:', otherParticipant);
          setOtherUser(otherParticipant);
        }
      } catch (error) {
        console.error('[VoiceCall] Error fetching chat details:', error);
      }
    };

    fetchChatDetails();
  }, [chatIdFromCall, otherUser, user]);

  useEffect(() => {
    if (localStream && localAudioRef.current) {
      localAudioRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteStream && remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = remoteStream;
      setCallStatus('connected');
    }
  }, [remoteStream]);

  // Monitor WebRTC status for errors and track reconnect attempt count for display
  useEffect(() => {
    if (webrtcStatus === 'failed') {
      setConnectionError('Connection failed. Please check your internet and try again.');
      reconnectAttemptsRef.current = 0;
    } else if (webrtcStatus === 'disconnected') {
      setConnectionError('Connection lost. Reconnecting...');
    } else if (webrtcStatus === 'reconnecting') {
      reconnectAttemptsRef.current += 1;
      setConnectionError('Connection lost. Reconnecting...');
    } else if (webrtcStatus === 'connected') {
      setConnectionError(null);
      reconnectAttemptsRef.current = 0;
    }
  }, [webrtcStatus]);

  useEffect(() => {
    let interval;
    if (callStatus === 'connected') {
      interval = setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [callStatus]);

  // Listen for call ended event
  useEffect(() => {
    const handleCallEnded = (data) => {
      console.log('[VoiceCall] Received call:ended event:', data);
      if (data.callId === callId) {
        console.log('[VoiceCall] This call was ended, navigating back');
        navigate(-1);
      }
    };

    if (socketService.socket) {
      console.log('[VoiceCall] Setting up call:ended listener');
      socketService.socket.on('call:ended', handleCallEnded);
    }

    return () => {
      if (socketService.socket) {
        console.log('[VoiceCall] Removing call:ended listener');
        socketService.socket.off('call:ended', handleCallEnded);
      }
    };
  }, [callId, navigate]);

  const handleEndCall = () => {
    endCall();
    navigate(-1);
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

  const getStatusText = () => {
    switch (callStatus) {
      case 'connecting':
        return 'Connecting...';
      case 'ringing':
        return 'Ringing...';
      case 'connected':
        return formatDuration(callDuration);
      default:
        return 'Call';
    }
  };

  const userAvatar = otherUser ? (getAvatarUrl(otherUser) || getFallbackAvatarUrl(otherUser)) : `https://ui-avatars.com/api/?name=User`;

  console.log('[VoiceCall] Rendering with otherUser:', otherUser);
  console.log('[VoiceCall] userAvatar:', userAvatar);

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 dark:from-black dark:via-gray-900 dark:to-black flex flex-col">
      {/* Hidden Audio Elements */}
      <audio ref={localAudioRef} autoPlay muted />
      <audio ref={remoteAudioRef} autoPlay />

      {/* Header */}
      <div className="p-6 flex items-center justify-between">
        <div>
          <h2 className="text-white text-lg font-semibold">Voice Call</h2>
          <p className="text-gray-400 dark:text-gray-500 text-sm">{getStatusText()}</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Connection Quality Indicator */}
          {callStatus === 'connected' && (
            <div className="flex items-center gap-2 bg-white/10 dark:bg-white/5 px-3 py-1.5 rounded-full">
              {connectionQuality === 'good' && (
                <>
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-green-400 text-xs font-medium">Excellent</span>
                </>
              )}
              {connectionQuality === 'fair' && (
                <>
                  <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                  <span className="text-yellow-400 text-xs font-medium">Fair</span>
                </>
              )}
              {connectionQuality === 'poor' && (
                <>
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                  <span className="text-red-400 text-xs font-medium">Poor</span>
                </>
              )}
            </div>
          )}
          {/* Network Type */}
          {networkType && networkType !== 'unknown' && (
            <div className="text-gray-400 text-xs uppercase bg-white/5 px-2 py-1 rounded">
              {networkType}
            </div>
          )}
          <button className="p-2 hover:bg-white/10 dark:hover:bg-white/20 rounded-full transition-colors">
            <EllipsisVerticalIcon className="w-6 h-6 text-white" />
          </button>
        </div>
      </div>

      {/* Connection Error Banner */}
      {connectionError && (
        <div className="absolute top-24 left-1/2 transform -translate-x-1/2 z-30 w-full max-w-md px-6">
          <div className={`${
            webrtcStatus === 'failed' ? 'bg-red-500' : 'bg-yellow-500'
          } text-white px-6 py-3 rounded-lg shadow-2xl flex items-center gap-3 animate-fade-in`}>
            <span className="material-symbols-outlined text-2xl">
              {webrtcStatus === 'failed' ? 'error' : 'warning'}
            </span>
            <div className="flex-1">
              <p className="font-medium">{connectionError}</p>
              {webrtcStatus === 'reconnecting' && (
                <p className="text-sm opacity-90 mt-1">Attempt {reconnectAttemptsRef.current || 1} of 5</p>
              )}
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

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6">
        {/* User Avatar */}
        <div className="relative mb-8">
          <div
            className="w-48 h-48 rounded-full bg-cover bg-center border-8 border-white/10 shadow-2xl"
            style={{ backgroundImage: `url(${userAvatar})` }}
          />
          {callStatus === 'ringing' && (
            <div className="absolute inset-0 rounded-full border-8 border-blue-500 animate-ping"></div>
          )}
          {callStatus === 'connected' && (
            <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2">
              <div className="bg-green-500 dark:bg-green-600 px-4 py-1 rounded-full flex items-center gap-2">
                <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                <span className="text-white text-xs font-medium">Connected</span>
              </div>
            </div>
          )}
        </div>

        {/* User Info */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-white mb-2">
            {otherUser?.name || 'Unknown User'}
          </h1>
          <p className="text-gray-400 dark:text-gray-500">
            {!isAudioEnabled && <span className="text-red-400">Muted • </span>}
            {callStatus === 'connected' ? formatDuration(callDuration) : getStatusText()}
          </p>
        </div>

        {/* Microphone Status Indicator */}
        {!isAudioEnabled && (
          <div className="mb-8 bg-red-500/20 dark:bg-red-600/20 border border-red-500/50 dark:border-red-600/50 rounded-full px-6 py-3">
            <p className="text-red-400 dark:text-red-300 text-sm font-medium flex items-center gap-2">
              <span className="material-symbols-outlined text-lg">mic_off</span>
              Your microphone is muted
            </p>
          </div>
        )}

        {/* Audio Level Visualizer */}
        {isAudioEnabled && callStatus === 'connected' && (
          <div className="mb-8 w-64">
            <div className="bg-white/10 dark:bg-white/5 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-green-500 to-blue-500 h-full transition-all duration-100 rounded-full"
                style={{ width: `${audioLevel}%` }}
              ></div>
            </div>
            <p className="text-gray-400 text-xs text-center mt-2">Audio Level</p>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="p-8 bg-gradient-to-t from-black/50 dark:from-black/70 to-transparent">
        <div className="flex items-center justify-center gap-6 max-w-md mx-auto">
          {/* Speaker Toggle */}
          <button
            onClick={toggleSpeaker}
            className={`p-5 rounded-full transition-all transform hover:scale-110 ${
              isSpeakerEnabled
                ? 'bg-gray-700 dark:bg-gray-800 hover:bg-gray-600 dark:hover:bg-gray-700'
                : 'bg-red-600 dark:bg-red-700 hover:bg-red-500 dark:hover:bg-red-600'
            }`}
            title={isSpeakerEnabled ? 'Mute Speaker' : 'Unmute Speaker'}
          >
            {isSpeakerEnabled ? (
              <SpeakerWaveIcon className="w-7 h-7 text-white" />
            ) : (
              <SpeakerXMarkIcon className="w-7 h-7 text-white" />
            )}
          </button>

          {/* Microphone Toggle */}
          <button
            onClick={toggleAudio}
            className={`p-6 rounded-full transition-all transform hover:scale-110 shadow-2xl ${
              isAudioEnabled
                ? 'bg-gray-700 dark:bg-gray-800 hover:bg-gray-600 dark:hover:bg-gray-700'
                : 'bg-red-600 dark:bg-red-700 hover:bg-red-500 dark:hover:bg-red-600 animate-pulse'
            }`}
            title={isAudioEnabled ? 'Mute' : 'Unmute'}
          >
            <MicrophoneIcon className="w-8 h-8 text-white" />
          </button>

          {/* End Call */}
          <button
            onClick={handleEndCall}
            className="p-5 rounded-full bg-red-600 dark:bg-red-700 hover:bg-red-500 dark:hover:bg-red-600 transition-all transform hover:scale-110 shadow-2xl"
            title="End Call"
          >
            <PhoneXMarkIcon className="w-7 h-7 text-white" />
          </button>
        </div>

        {/* Control Labels */}
        <div className="flex items-center justify-center gap-6 max-w-md mx-auto mt-4">
          <span className="text-gray-400 dark:text-gray-500 text-xs w-20 text-center">
            {isSpeakerEnabled ? 'Speaker' : 'Muted'}
          </span>
          <span className="text-gray-400 dark:text-gray-500 text-xs w-20 text-center">
            {isAudioEnabled ? 'Mute' : 'Unmute'}
          </span>
          <span className="text-gray-400 dark:text-gray-500 text-xs w-20 text-center">
            End Call
          </span>
        </div>
      </div>

      {/* CSS Animations */}
      <style>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translate(-50%, -10px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }
        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default VoiceCall;
