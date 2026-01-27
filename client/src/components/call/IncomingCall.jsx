import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { PhoneIcon, PhoneXMarkIcon, VideoCameraIcon } from '@heroicons/react/24/solid';
import { getAvatarUrl, getFallbackAvatarUrl } from '../../utils/avatarUtils';
import socketService from '../../services/socketService';

/**
 * IncomingCall Component
 * Displays incoming call notification with accept/decline options
 */
const IncomingCall = ({ call, onAccept, onDecline }) => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [ringing, setRinging] = useState(true);

  useEffect(() => {
    // Play ringtone (optional - you can add audio element)
    const audio = new Audio('/sounds/ringtone.mp3');
    audio.loop = true;
    audio.play().catch(err => console.log('Audio play failed:', err));

    return () => {
      audio.pause();
      audio.currentTime = 0;
    };
  }, []);

  const handleAccept = () => {
    setRinging(false);
    if (onAccept) onAccept(call);
    
    // Navigate to call page with chatId if available
    const chatIdParam = call.chatId ? `&chatId=${call.chatId}` : '';
    
    if (call.callType === 'voice') {
      navigate(`/call/${call.callId}?audio=true&video=false${chatIdParam}`);
    } else {
      navigate(`/video-call/${call.callId}?${chatIdParam}`);
    }
  };

  const handleDecline = () => {
    setRinging(false);
    if (onDecline) onDecline(call);
    
    // Emit decline event
    socketService.emit('call:reject', {
      callId: call.callId,
      reason: 'declined'
    });
  };

  const callerAvatar = call.callerAvatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(call.callerName || 'User')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-gray-900 to-gray-800 dark:from-black dark:to-gray-900 rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4 border border-white/10">
        {/* Call Type Badge */}
        <div className="flex justify-center mb-6">
          <div className="bg-blue-500/20 dark:bg-blue-600/20 px-4 py-2 rounded-full">
            <p className="text-blue-400 dark:text-blue-300 text-sm font-medium flex items-center gap-2">
              {call.callType === 'voice' ? (
                <>
                  <PhoneIcon className="w-4 h-4" />
                  Voice Call
                </>
              ) : (
                <>
                  <VideoCameraIcon className="w-4 h-4" />
                  Video Call
                </>
              )}
            </p>
          </div>
        </div>

        {/* Caller Avatar */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div
              className="w-32 h-32 rounded-full bg-cover bg-center border-4 border-white/20 shadow-xl"
              style={{ backgroundImage: `url(${callerAvatar})` }}
            />
            {ringing && (
              <div className="absolute inset-0 rounded-full border-4 border-blue-500 animate-ping"></div>
            )}
          </div>
        </div>

        {/* Caller Info */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">
            {call.callerName || 'Unknown User'}
          </h2>
          <p className="text-gray-400 dark:text-gray-500 text-sm">
            {ringing ? 'Incoming call...' : 'Connecting...'}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-6">
          {/* Decline Button */}
          <button
            onClick={handleDecline}
            className="group flex flex-col items-center gap-2 transition-transform hover:scale-110"
          >
            <div className="w-16 h-16 rounded-full bg-red-600 dark:bg-red-700 hover:bg-red-500 dark:hover:bg-red-600 flex items-center justify-center shadow-lg transition-colors">
              <PhoneXMarkIcon className="w-8 h-8 text-white" />
            </div>
            <span className="text-sm text-gray-400 dark:text-gray-500 group-hover:text-white transition-colors">
              Decline
            </span>
          </button>

          {/* Accept Button */}
          <button
            onClick={handleAccept}
            className="group flex flex-col items-center gap-2 transition-transform hover:scale-110"
          >
            <div className="w-16 h-16 rounded-full bg-green-600 dark:bg-green-700 hover:bg-green-500 dark:hover:bg-green-600 flex items-center justify-center shadow-lg transition-colors animate-pulse">
              <PhoneIcon className="w-8 h-8 text-white" />
            </div>
            <span className="text-sm text-gray-400 dark:text-gray-500 group-hover:text-white transition-colors">
              Accept
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default IncomingCall;
