import { createContext, useContext, useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';
import IncomingCall from '../components/call/IncomingCall';
import toast from 'react-hot-toast';

const CallContext = createContext();

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within CallProvider');
  }
  return context;
};

export const CallProvider = ({ children }) => {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);

  useEffect(() => {
    if (!isAuthenticated || !socketService.socket) return;

    // Listen for incoming calls
    const handleIncomingCall = (data) => {
      console.log('[CallContext] Incoming call:', data);
      
      // Don't show if already in a call
      if (activeCall) {
        socketService.emit('call:reject', {
          callId: data.callId,
          reason: 'busy'
        });
        return;
      }

      setIncomingCall(data);
      
      // Play notification sound
      try {
        const audio = new Audio('/sounds/incoming-call.mp3');
        audio.play().catch(err => console.log('Audio play failed:', err));
      } catch (err) {
        console.log('Audio error:', err);
      }
    };

    // Listen for call accepted
    const handleCallAccepted = (data) => {
      console.log('[CallContext] Call accepted:', data);
      setActiveCall(data);
      toast.success('Call connected');
    };

    // Listen for call rejected
    const handleCallRejected = (data) => {
      console.log('[CallContext] Call rejected:', data);
      setIncomingCall(null);
      setActiveCall(null);
      toast.error('Call declined');
    };

    // Listen for call ended
    const handleCallEnded = (data) => {
      console.log('[CallContext] Call ended:', data);
      setIncomingCall(null);
      setActiveCall(null);
      
      if (data.duration) {
        toast.success(`Call ended. Duration: ${formatDuration(data.duration)}`);
      } else {
        toast('Call ended');
      }
    };

    // Listen for missed call
    const handleMissedCall = (data) => {
      console.log('[CallContext] Missed call:', data);
      toast.error(`Missed call from ${data.callerName}`);
    };

    socketService.socket.on('call:incoming', handleIncomingCall);
    socketService.socket.on('call:accepted', handleCallAccepted);
    socketService.socket.on('call:rejected', handleCallRejected);
    socketService.socket.on('call:ended', handleCallEnded);
    socketService.socket.on('call:missed', handleMissedCall);

    return () => {
      if (socketService.socket) {
        socketService.socket.off('call:incoming', handleIncomingCall);
        socketService.socket.off('call:accepted', handleCallAccepted);
        socketService.socket.off('call:rejected', handleCallRejected);
        socketService.socket.off('call:ended', handleCallEnded);
        socketService.socket.off('call:missed', handleMissedCall);
      }
    };
  }, [isAuthenticated, activeCall]);

  const initiateCall = (recipientId, callType, recipientInfo) => {
    if (!socketService.socket) {
      toast.error('Not connected to server');
      return;
    }

    console.log('[CallContext] Initiating call:', { recipientId, callType, recipientInfo });

    socketService.emit('call:initiate', {
      recipientId,
      callType,
      recipientInfo,
      chatId: recipientInfo?.chatId
    });

    setActiveCall({
      recipientId,
      callType,
      status: 'calling'
    });
  };

  const acceptCall = (call) => {
    console.log('[CallContext] Accepting call:', call);
    
    socketService.emit('call:accept', {
      callId: call.callId
    });

    setIncomingCall(null);
    setActiveCall(call);
  };

  const declineCall = (call) => {
    console.log('[CallContext] Declining call:', call);
    
    socketService.emit('call:reject', {
      callId: call.callId,
      reason: 'declined'
    });

    setIncomingCall(null);
  };

  const endCall = (callId) => {
    console.log('[CallContext] Ending call:', callId);
    
    if (socketService.socket) {
      socketService.emit('call:end', { callId });
    }

    setIncomingCall(null);
    setActiveCall(null);
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <CallContext.Provider
      value={{
        incomingCall,
        activeCall,
        initiateCall,
        acceptCall,
        declineCall,
        endCall
      }}
    >
      {children}
      
      {/* Incoming Call Modal */}
      {incomingCall && (
        <IncomingCall
          call={incomingCall}
          onAccept={acceptCall}
          onDecline={declineCall}
        />
      )}
    </CallContext.Provider>
  );
};

export default CallContext;
