import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import socketService from '../services/socketService';
import IncomingCall from '../components/call/IncomingCall';
import toast from 'react-hot-toast';

// Module-level log to verify file is loaded
console.log('[CallContext.jsx] ===== MODULE LOADED =====');
console.log('[CallContext.jsx] Timestamp:', new Date().toISOString());

const CallContext = createContext();

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) {
    throw new Error('useCall must be used within CallProvider');
  }
  return context;
};

export const CallProvider = ({ children }) => {
  // CRITICAL: Log FIRST before any hooks
  console.log('[CallProvider] ===== COMPONENT EXECUTING =====');
  console.log('[CallProvider] Timestamp:', new Date().toISOString());
  
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [incomingCall, setIncomingCall] = useState(null);
  const [activeCall, setActiveCall] = useState(null);
  const [socketReady, setSocketReady] = useState(false);
  const isInitiatingRef = useRef(false);

  // Log after hooks
  console.log('[CallProvider] ===== AFTER HOOKS =====');
  console.log('[CallProvider] isAuthenticated:', isAuthenticated);
  console.log('[CallProvider] user:', user?._id);
  console.log('[CallProvider] socketService exists:', !!socketService);
  console.log('[CallProvider] socketService.socket:', socketService?.socket ? 'exists' : 'null');
  console.log('[CallProvider] socketService.connected:', socketService?.connected);
  console.log('[CallProvider] socketReady state:', socketReady);

  // Monitor socket connection and set up listeners
  useEffect(() => {
    console.log('[CallContext] ===== useEffect TRIGGERED =====');
    console.log('[CallContext] isAuthenticated:', isAuthenticated);
    console.log('[CallContext] socketService:', !!socketService);
    console.log('[CallContext] socketService.socket:', !!socketService?.socket);
    console.log('[CallContext] socketService.connected:', socketService?.connected);
    
    if (!isAuthenticated) {
      console.log('[CallContext] ❌ Not authenticated, skipping setup');
      setSocketReady(false);
      return;
    }
    
    // Check if socket is available
    const checkSocket = () => {
      if (socketService && socketService.socket) {
        console.log('[CallContext] ✅ Socket is available');
        console.log('[CallContext] Socket connected:', socketService.socket.connected);
        console.log('[CallContext] Socket ID:', socketService.socket.id);
        setSocketReady(true);
        return true;
      }
      console.log('[CallContext] ⏳ Socket not available yet');
      setSocketReady(false);
      return false;
    };

    // Try immediately
    if (!checkSocket()) {
      // If socket not ready, set up a retry mechanism
      console.log('[CallContext] Setting up socket check interval');
      const interval = setInterval(() => {
        console.log('[CallContext] Checking for socket...');
        if (checkSocket()) {
          clearInterval(interval);
        }
      }, 500);

      return () => {
        console.log('[CallContext] Cleaning up socket check interval');
        clearInterval(interval);
      };
    }
  }, [isAuthenticated]);

  // Set up event listeners when socket is ready
  useEffect(() => {
    console.log('[CallContext] ===== EVENT LISTENER SETUP useEffect =====');
    console.log('[CallContext] socketReady:', socketReady);
    console.log('[CallContext] isAuthenticated:', isAuthenticated);
    
    if (!socketReady || !isAuthenticated) {
      console.log('[CallContext] Not ready for event listeners');
      return;
    }

    if (!socketService || !socketService.socket) {
      console.log('[CallContext] Socket service or socket not available');
      return;
    }

    console.log('[CallContext] ✅ Setting up call event listeners');
    console.log('[CallContext] Socket ID:', socketService.socket.id);

    // Debug: Listen to ALL events (only for debugging typing issues)
    // DISABLED: This creates too much console noise
    // const anyEventHandler = (eventName, ...args) => {
    //   console.log('[CallContext] 📡 ANY EVENT:', eventName, args);
    // };
    // socketService.socket.onAny(anyEventHandler);

    // Listen for incoming calls
    const handleIncomingCall = (data) => {
      console.log('[CallContext] ===== INCOMING CALL EVENT =====');
      console.log('[CallContext] Incoming call data:', data);
      console.log('[CallContext] Current activeCall:', activeCall);
      
      // Don't show if already in a call
      if (activeCall) {
        console.log('[CallContext] Already in a call, rejecting with busy');
        socketService.emit('call:reject', {
          callId: data.callId,
          reason: 'busy'
        });
        return;
      }

      console.log('[CallContext] Setting incoming call state');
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

    console.log('[CallContext] ✅ All event listeners registered successfully');
    console.log('[CallContext] Listening for: call:incoming, call:accepted, call:rejected, call:ended, call:missed');

    return () => {
      console.log('[CallContext] Cleaning up event listeners');
      if (socketService.socket) {
        // anyEventHandler was disabled, so don't try to remove it
        socketService.socket.off('call:incoming', handleIncomingCall);
        socketService.socket.off('call:accepted', handleCallAccepted);
        socketService.socket.off('call:rejected', handleCallRejected);
        socketService.socket.off('call:ended', handleCallEnded);
        socketService.socket.off('call:missed', handleMissedCall);
      }
    };
  }, [socketReady, isAuthenticated, activeCall]);

  const initiateCall = (recipientId, callType, recipientInfo) => {
    if (!socketService.socket) {
      toast.error('Not connected to server');
      return;
    }

    // Prevent double-click initiating multiple calls
    if (isInitiatingRef.current || activeCall) {
      return;
    }
    isInitiatingRef.current = true;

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

    // Reset guard after response window
    setTimeout(() => { isInitiatingRef.current = false; }, 3000);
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

  // Make call context available globally for debugging
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.callContext = {
        incomingCall,
        activeCall,
        socketReady,
        isAuthenticated
      };
      console.log('[CallProvider] Global window.callContext updated:', window.callContext);
    }
  }, [incomingCall, activeCall, socketReady, isAuthenticated]);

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
