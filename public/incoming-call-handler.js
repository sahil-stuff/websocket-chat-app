// incoming-call-handler.js - Global incoming call notification handler
// This file should be included on all pages to handle incoming calls

(function() {
    'use strict';
    
    // Only initialize if socket is available and user is logged in
    if (typeof io === 'undefined') {
        console.warn('Socket.io not available, incoming call handler disabled');
        return;
    }
    
    const chatHandle = localStorage.getItem('chatHandle');
    if (!chatHandle) {
        // User not logged in, no need for call handler
        return;
    }
    
    // Initialize socket connection if not already connected
    let socket;
    let socketIsShared = false; // Track if we're reusing an existing socket
    
    if (typeof window.socket !== 'undefined') {
        socket = window.socket;
        socketIsShared = true;
        console.log('📞 Incoming call handler: Using existing window.socket', socket.id);
    } else if (typeof window.chatSocket !== 'undefined') {
        socket = window.chatSocket;
        window.socket = socket;
        socketIsShared = true;
        console.log('📞 Incoming call handler: Using existing window.chatSocket', socket.id);
    } else {
        console.log('📞 Incoming call handler: Creating NEW socket connection');
        const token = localStorage.getItem('token');
        socket = io({
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000,
            reconnectionAttempts: 5,
            auth: {
                token: token
            }
        });
        window.socket = socket;
        window.chatSocket = socket;
    }
    
    // Only register as online if this is a NEW socket we created
    // If we're reusing an existing socket, chat.js already registered the user
    if (!socketIsShared) {
        if (socket.connected) {
            console.log('📞 Socket already connected, registering user:', chatHandle, 'Socket ID:', socket.id);
            socket.emit('online', chatHandle);
            console.log('✅ Emitted "online" event for user:', chatHandle);
        } else {
            console.log('⏳ Socket not yet connected, waiting for connect event...');
        }
        
        // Register user as online when socket connects
        socket.on('connect', () => {
            console.log('📞 Incoming call handler: Socket connected!', socket.id);
            console.log('📡 Registering user as online:', chatHandle);
            socket.emit('online', chatHandle);
            console.log('✅ Emitted "online" event for user:', chatHandle);
        });
        
        // Re-register on reconnection
        socket.on('reconnect', () => {
            console.log('🔄 Incoming call handler: Socket reconnected');
            console.log('📡 Re-registering user:', chatHandle);
            socket.emit('online', chatHandle);
        });
    } else {
        console.log('📞 Incoming call handler: Skipping online registration (using shared socket already registered by chat.js)');
    }
    
    socket.on('connect_error', (error) => {
        console.error('❌ Incoming call handler: Socket connection error:', error);
    });
    
    let currentCallOverlay = null;
    let currentRingtone = null;
    // Track calls we've already accepted locally to avoid emitting decline after accept
    const locallyAcceptedRooms = new Set();
    // Track auto-decline timeouts by room to allow clearing on accept
    const autoDeclineTimeouts = new Map();
    // Shared store for pre-acquired media streams so the popup can reuse them
    const pendingCallStreams = (() => {
        try {
            window._pendingCallStreams = window._pendingCallStreams || {};
            return window._pendingCallStreams;
        } catch (e) {
            console.warn('Unable to access global pending call streams store', e);
            return {};
        }
    })();
    const pendingCallStreamCleanup = (() => {
        try {
            window._pendingCallStreamCleanup = window._pendingCallStreamCleanup || {};
            return window._pendingCallStreamCleanup;
        } catch (e) {
            console.warn('Unable to access global pending call stream cleanup store', e);
            return {};
        }
    })();
    function cachePendingStream(roomId, stream) {
        if (!roomId || !stream) return;
        try {
            pendingCallStreams[roomId] = stream;
            if (pendingCallStreamCleanup[roomId]) {
                clearTimeout(pendingCallStreamCleanup[roomId]);
            }
            pendingCallStreamCleanup[roomId] = setTimeout(() => {
                try {
                    // Only stop stream if it hasn't been claimed by a popup
                    if (pendingCallStreams[roomId] && !pendingCallStreams[roomId]._claimed) {
                        pendingCallStreams[roomId].getTracks().forEach(track => track.stop());
                    }
                } catch (e) {
                    console.warn('Error stopping stale pending stream', e);
                }
                delete pendingCallStreams[roomId];
                delete pendingCallStreamCleanup[roomId];
            }, 10000); // give the popup 10s to claim the stream
        } catch (e) {
            console.warn('Failed to cache pending stream', e);
        }
    }
    // Also expose accepted rooms globally for cross-script checks
    try { window._acceptedCallRooms = window._acceptedCallRooms || new Set(); } catch(e) {}
    
    console.log('Incoming call handler initialized for user:', chatHandle);
    
    // Toast notification function
    function showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast-notification ${type}`;
        
        const icons = {
            success: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>',
            error: '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>',
            warning: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line>',
            info: '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>'
        };
        
        toast.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                ${icons[type] || icons.info}
            </svg>
            <span>${message}</span>
        `;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }
    
    // Play ringtone
    function playRingtone() {
        console.log('🔔 Playing ringtone...');
        
        // Use NotificationHelper if available
        if (window.NotificationHelper) {
            window.NotificationHelper.playSound('call');
            // Return a dummy object for compatibility
            return { pause: () => window.NotificationHelper.stopCallSound && window.NotificationHelper.stopCallSound() };
        }
        
        // Fallback to original implementation
        const ringtone = new Audio('/ringtone.mp3');
        ringtone.loop = true;
        ringtone.volume = 0.7;
        
        // Try to play, fallback to oscillator if no file
        ringtone.play().catch(() => {
            console.log('Ringtone file not found, using beep sound');
            // Fallback to beep sound using Web Audio API
            try {
                const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.frequency.value = 800;
                oscillator.type = 'sine';
                gainNode.gain.value = 0.3;
                
                oscillator.start();
                
                // Create repeating beep pattern
                const beepInterval = setInterval(() => {
                    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                    gainNode.gain.setValueAtTime(0, audioContext.currentTime + 0.2);
                }, 1000);
                
                return {
                    pause: () => {
                        clearInterval(beepInterval);
                        oscillator.stop();
                    }
                };
            } catch (e) {
                console.error('Could not play ringtone:', e);
                return { pause: () => {} };
            }
        });
        
        currentRingtone = ringtone;
        return ringtone;
    }
    
    // Stop ringtone
    function stopRingtone() {
        if (currentRingtone) {
            try {
                currentRingtone.pause();
                currentRingtone.currentTime = 0;
            } catch (e) {
                console.error('Error stopping ringtone:', e);
            }
            currentRingtone = null;
        }
    }
    
    // Remove current call overlay
    function removeCallOverlay() {
        if (currentCallOverlay) {
            currentCallOverlay.remove();
            currentCallOverlay = null;
        }
        stopRingtone();
    }
    
    // Show incoming call notification
    function showIncomingCall(data) {
        const { caller, roomId, callType, chatId } = data;
        
        // Don't show notification for our own calls
        if (caller === chatHandle) {
            console.log('🚫 Ignoring own call notification from:', caller);
            return;
        }
        
        console.log('📞 Showing incoming call from:', caller, 'Type:', callType, 'Current user:', chatHandle);
        
        // Use NotificationHelper for additional notifications
        if (window.NotificationHelper) {
            window.NotificationHelper.notify({
                title: `Incoming ${callType} call`,
                message: `${caller} is calling you...`,
                type: 'call',
                sender: caller,
                sound: false, // We handle call sound separately
                desktop: true,
                toast: false // We show full screen overlay
            });
        }
        
        // Remove any existing call overlay
        removeCallOverlay();
        
        // Create incoming call overlay with modern Tailwind design
        const overlay = document.createElement('div');
        overlay.className = 'incoming-call-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: linear-gradient(135deg, #101622 0%, #1a2332 100%);
            z-index: 999999;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            font-family: 'Spline Sans', sans-serif;
        `;
        
        overlay.innerHTML = `
            <style>
                @keyframes pulseRing {
                    0% { transform: scale(0.95); opacity: 1; }
                    50% { transform: scale(1.05); opacity: 0.7; }
                    100% { transform: scale(0.95); opacity: 1; }
                }
                @keyframes fadeInUp {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .call-avatar {
                    animation: pulseRing 2s ease-in-out infinite;
                }
                .call-content {
                    animation: fadeInUp 0.5s ease-out;
                }
                .incoming-call-overlay button:hover {
                    transform: scale(1.1);
                    transition: transform 0.2s;
                }
                .incoming-call-overlay button:active {
                    transform: scale(0.95);
                }
            </style>
            <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet"/>
            <div class="call-content" style="text-align: center; color: white; max-width: 480px; padding: 40px;">
                <div class="call-avatar" style="
                    width: 140px;
                    height: 140px;
                    margin: 0 auto 30px;
                    border-radius: 50%;
                    background: linear-gradient(135deg, #0d59f2 0%, #667eea 100%);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 20px 60px rgba(13, 89, 242, 0.4);
                ">
                    <span class="material-symbols-outlined" style="font-size: 72px; color: white;">${callType === 'voice' ? 'call' : 'videocam'}</span>
                </div>
                <h1 style="font-size: 36px; font-weight: 700; margin-bottom: 12px; color: white;">${caller}</h1>
                <p style="font-size: 18px; color: #90a4cb; margin-bottom: 50px; font-weight: 500;">Incoming ${callType} call...</p>
                <div style="display: flex; gap: 30px; justify-content: center; margin-bottom: 30px;">
                    <button id="declineIncomingCall" style="
                        width: 80px;
                        height: 80px;
                        background: #ef4444;
                        color: white;
                        border: none;
                        border-radius: 50%;
                        cursor: pointer;
                        box-shadow: 0 8px 24px rgba(239, 68, 68, 0.4);
                        transition: all 0.3s ease;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    " onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
                        <span class="material-symbols-outlined" style="font-size: 36px;">call_end</span>
                    </button>
                    <button id="acceptIncomingCall" style="
                        width: 80px;
                        height: 80px;
                        background: #22c55e;
                        color: white;
                        border: none;
                        border-radius: 50%;
                        cursor: pointer;
                        box-shadow: 0 8px 24px rgba(34, 197, 94, 0.4);
                        transition: all 0.3s ease;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    " onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
                        <span class="material-symbols-outlined" style="font-size: 36px;">call</span>
                    </button>
                </div>
                <div style="display: flex; justify-content: center; gap: 16px; margin-bottom: 30px;">
                    <div style="text-align: center;">
                        <div style="color: #90a4cb; font-size: 12px; margin-bottom: 4px;">Decline</div>
                    </div>
                    <div style="width: 100px;"></div>
                    <div style="text-align: center;">
                        <div style="color: #90a4cb; font-size: 12px; margin-bottom: 4px;">Accept</div>
                    </div>
                </div>
                <div style="font-size: 14px; color: #6b7280; background: rgba(255,255,255,0.05); padding: 12px 20px; border-radius: 12px; backdrop-filter: blur(10px);">
                    Auto-decline in <span id="callTimer" style="color: #0d59f2; font-weight: 600;">30</span>s
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        currentCallOverlay = overlay;
        
        // Play ringtone
        playRingtone();
        
        // Show browser notification if supported and permitted
        if ('Notification' in window && Notification.permission === 'granted') {
            const notification = new Notification(`Incoming ${callType} call`, {
                body: `${caller} is calling you...`,
                icon: '/favicon.ico',
                tag: 'incoming-call',
                requireInteraction: true
            });
            
            notification.onclick = () => {
                window.focus();
                notification.close();
            };
        }
        
        // Countdown timer
        let timeLeft = 30;
        const timerElement = overlay.querySelector('#callTimer');
        const countdownInterval = setInterval(() => {
            timeLeft--;
            if (timerElement) {
                timerElement.textContent = timeLeft;
            }
            if (timeLeft <= 0) {
                clearInterval(countdownInterval);
            }
        }, 1000);
        
            // Auto-decline after 30 seconds
            const timeout = setTimeout(() => {
            clearInterval(countdownInterval);
            console.log('Auto-decline timer fired', { caller, recipient: chatHandle, roomId, callType, chatId });
            // If we already accepted this room locally, do nothing
                if (locallyAcceptedRooms.has(roomId) || (window._acceptedCallRooms && window._acceptedCallRooms.has(roomId))) {
                console.log('Auto-decline skipped because call was already accepted locally', { roomId });
                return;
            }
            console.log('Auto-declining call after timeout', { caller, recipient: chatHandle, roomId, callType, chatId });
            socket.emit('callMissed', {
                caller: caller,
                recipient: chatHandle,
                roomId: roomId,
                callType: callType,
                chatId: chatId
            });
            removeCallOverlay();
            showToast(`📵 Missed ${callType} call from ${caller}`, 'warning');
        }, 30000);
            // Store timeout so accept path can clear it
            try { if (roomId) autoDeclineTimeouts.set(roomId, timeout); } catch(e) {}
        
        // Decline button handler
            overlay.querySelector('#declineIncomingCall').addEventListener('click', () => {
            clearTimeout(timeout);
            try { if (roomId) autoDeclineTimeouts.delete(roomId); } catch(e) {}
            clearInterval(countdownInterval);
            console.log('User clicked declineIncomingCall', { caller, recipient: chatHandle, roomId, callType, chatId });
            // If we already accepted locally, do not emit decline
            if (locallyAcceptedRooms.has(roomId) || (window._acceptedCallRooms && window._acceptedCallRooms.has(roomId))) {
                console.log('Manual decline skipped because call was already accepted locally', { roomId });
                removeCallOverlay();
                return;
            }
            socket.emit('declineCall', {
                caller: caller,
                recipient: chatHandle,
                roomId: roomId,
                callType: callType,
                chatId: chatId
            });
            removeCallOverlay();
            showToast(`📵 ${callType} call declined`, 'info');
        });
        
        // Accept button handler with pre-permission request
        overlay.querySelector('#acceptIncomingCall').addEventListener('click', async () => {
            clearTimeout(timeout);
            clearInterval(countdownInterval);

            console.log('🎤 Accept button clicked. Preparing call window...');

            const callPage = 'video-call.html';
            const windowFeatures = callType === 'voice'
                ? 'width=600,height=700,menubar=no,toolbar=no,location=no,status=no'
                : 'width=1200,height=800,menubar=no,toolbar=no,location=no,status=no';

            const popup = window.open('', '_blank', windowFeatures);
            if (!popup) {
                console.error('Popup blocked by browser');
                showToast('Popup blocked. Please allow popups for this site.', 'error');
                socket.emit('declineCall', {
                    caller: caller,
                    recipient: chatHandle,
                    roomId: roomId,
                    callType: callType,
                    chatId: chatId
                });
                removeCallOverlay();
                return;
            }

            let effectiveCallType = callType;
            let fallbackUsed = false;
            let permissionBlocked = false;
            let acquiredStream = null;

            try {
                const constraints = { audio: true, video: callType === 'video' };
                console.log('Requesting media in parent window (post-popup)...', constraints);
                acquiredStream = await navigator.mediaDevices.getUserMedia(constraints);
                console.log('✅ Permissions granted in parent window');
            } catch (error) {
                console.error('❌ Primary permission request failed:', error);
                if (callType === 'video') {
                    console.log('Attempting audio-only fallback for incoming call...');
                    try {
                        acquiredStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                        effectiveCallType = 'voice';
                        fallbackUsed = true;
                        console.log('✅ Audio-only fallback permissions granted');
                    } catch (audioErr) {
                        console.error('Audio fallback failed:', audioErr);
                        permissionBlocked = true;
                    }
                } else {
                    permissionBlocked = true;
                }
            }

            // Mark call as accepted locally regardless of permission outcome
            try {
                locallyAcceptedRooms.add(roomId);
                if (window._acceptedCallRooms && roomId) window._acceptedCallRooms.add(roomId);
            } catch (e) {}

            try {
                if (roomId && autoDeclineTimeouts.has(roomId)) {
                    clearTimeout(autoDeclineTimeouts.get(roomId));
                    autoDeclineTimeouts.delete(roomId);
                    console.log('Cleared auto-decline timeout for room on accept', { roomId });
                }
            } catch (e) {}

            // Cache the acquired stream so the popup can reuse without re-requesting permissions
            if (acquiredStream) {
                cachePendingStream(roomId, acquiredStream);
                try { popup._pendingCallRoomId = roomId; } catch (e) {}
            }

            console.log(new Date().toISOString(), '⤴️ Emitting acceptCall to server', { caller, recipient: chatHandle, roomId, callType: effectiveCallType, fallbackUsed, permissionBlocked });
            socket.emit('acceptCall', {
                caller: caller,
                recipient: chatHandle,
                roomId: roomId,
                callType: effectiveCallType,
                fallback: fallbackUsed,
                permissionBlocked
            });

            removeCallOverlay();

            // Build call URL with context flags
            let callUrl = `/${callPage}?room=${encodeURIComponent(roomId)}&with=${encodeURIComponent(caller)}&type=${encodeURIComponent(effectiveCallType)}&autoStart=${permissionBlocked ? 'false' : 'true'}`;
            if (fallbackUsed) {
                callUrl += '&fallback=true';
            }
            if (permissionBlocked) {
                callUrl += '&permissionError=1';
            }

            try {
                popup.location = callUrl;
            } catch (navErr) {
                console.error('Failed to navigate popup to call URL:', navErr);
            }

            if (permissionBlocked) {
                showToast('Call accepted. Enable your microphone/camera in the call window.', 'warning');
            } else if (fallbackUsed) {
                showToast(`✓ Joined audio-only call with ${caller}`, 'success');
            } else {
                showToast(`✓ Joined ${effectiveCallType} call with ${caller}`, 'success');
            }

            console.log(new Date().toISOString(), '✅ acceptCall emitted and popup navigated', {
                roomId,
                caller,
                recipient: chatHandle,
                effectiveCallType,
                permissionBlocked,
                fallbackUsed
            });
        });
    }
    
    // Listen for incoming calls
    socket.on('incomingCall', (data) => {
        console.log('🔔🔔🔔 INCOMING CALL EVENT RECEIVED 🔔🔔🔔');
        console.log('📞 Call data:', data);
        console.log('👤 Current user:', chatHandle);
        console.log('📡 Socket ID:', socket.id);
        console.log('🔌 Socket connected:', socket.connected);
        showIncomingCall(data);
    });
    
    // Listen for recipient offline notification
    socket.on('recipientOffline', (data) => {
        console.log('❌ Recipient offline:', data);
        if (window.NotificationHelper) {
            window.NotificationHelper.notify({
                title: 'Call Failed',
                message: `${data.recipient} is not available`,
                type: 'error',
                sender: data.recipient,
                sound: true,
                desktop: true,
                toast: true
            });
        } else {
            showToast(`❌ ${data.recipient} is not available`, 'error');
        }
    });
    
    // Listen for call accepted (for caller)
    socket.on('callAccepted', (data) => {
        console.log(new Date().toISOString(), '✅ callAccepted received (incoming handler):', data);
        const { recipient, roomId, callType } = data;
        if (window.NotificationHelper) {
            window.NotificationHelper.notify({
                title: 'Call Accepted',
                message: `${recipient} accepted your ${callType} call`,
                type: 'success',
                sender: recipient,
                sound: true,
                desktop: true,
                toast: true
            });
        } else {
            showToast(`✓ ${recipient} accepted your ${callType} call`, 'success');
        }
    });
    
    // Listen for call declined (for caller)
    socket.on('callDeclined', (data) => {
        console.log(new Date().toISOString(), '❌ callDeclined received (incoming handler):', data);
        const { recipient, callType } = data;
        if (window.NotificationHelper) {
            window.NotificationHelper.notify({
                title: 'Call Declined',
                message: `${recipient} declined your ${callType} call`,
                type: 'warning',
                sender: recipient,
                sound: true,
                desktop: true,
                toast: true
            });
        } else {
            showToast(`📵 ${recipient} declined your ${callType} call`, 'warning');
        }
    });
    
    // Listen for missed call notification
    socket.on('callMissedNotification', (data) => {
        const { caller, recipient, callType } = data;
        if (recipient === chatHandle) {
            if (window.NotificationHelper) {
                window.NotificationHelper.notify({
                    title: 'Missed Call',
                    message: `Missed ${callType} call`,
                    type: 'warning',
                    sender: caller,
                    sound: true,
                    desktop: true,
                    toast: true
                });
            } else {
                showToast(`📵 Missed ${callType} call from ${caller}`, 'warning');
            }
        }
    });
    
    // Request notification permission on first load
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                console.log('Notification permission granted');
            }
        });
    }
    
    // Verify socket listeners are attached
    console.log('✅ Incoming call handler initialized for user:', chatHandle);
    console.log('📡 Socket ID:', socket.id);
    console.log('🔌 Socket connected:', socket.connected);
    console.log('👂 Event listeners registered: incomingCall, callAccepted, callDeclined, callMissedNotification');
    
    // Outgoing Call UI
    let currentOutgoingCallOverlay = null;
    let outgoingCallTimeout = null;
    
    window.showOutgoingCallUI = function(recipientHandle, callType, roomId) {
        // Remove any existing outgoing call overlay
        if (currentOutgoingCallOverlay) {
            currentOutgoingCallOverlay.remove();
            currentOutgoingCallOverlay = null;
        }
        
        if (outgoingCallTimeout) {
            clearTimeout(outgoingCallTimeout);
        }
        
        // Create outgoing call overlay
        const overlay = document.createElement('div');
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: linear-gradient(135deg, rgba(13, 89, 242, 0.95) 0%, rgba(102, 126, 234, 0.95) 100%);
            backdrop-filter: blur(20px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            font-family: 'Spline Sans', sans-serif;
        `;
        
        const callIcon = callType === 'video' ? 'videocam' : 'call';
        const callLabel = callType === 'video' ? 'Video Call' : 'Voice Call';
        
        overlay.innerHTML = `
            <div style="text-align: center; animation: fadeInUp 0.5s ease-out;">
                <div style="width: 140px; height: 140px; margin: 0 auto 24px; border-radius: 50%; background: linear-gradient(135deg, rgba(255,255,255,0.2), rgba(255,255,255,0.1)); display: flex; align-items: center; justify-content: center; animation: pulseRing 2s infinite; border: 3px solid rgba(255,255,255,0.3);">
                    <span class="material-symbols-outlined" style="font-size: 64px; color: white;">${callIcon}</span>
                </div>
                <div style="margin-bottom: 12px;">
                    <h2 style="font-size: 36px; font-weight: 700; color: white; margin: 0;">Calling...</h2>
                </div>
                <div style="margin-bottom: 40px;">
                    <p style="font-size: 20px; color: rgba(255,255,255,0.9); margin: 0;">${recipientHandle}</p>
                    <p style="font-size: 14px; color: rgba(255,255,255,0.7); margin-top: 8px;">${callLabel}</p>
                </div>
                <div style="display: flex; justify-content: center; gap: 24px; margin-bottom: 24px;">
                    <button id="endOutgoingCallBtn" style="
                        width: 80px;
                        height: 80px;
                        background: rgba(239, 68, 68, 1);
                        color: white;
                        border: none;
                        border-radius: 50%;
                        cursor: pointer;
                        box-shadow: 0 8px 24px rgba(239, 68, 68, 0.4);
                        transition: all 0.3s ease;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                    " onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
                        <span class="material-symbols-outlined" style="font-size: 36px;">call_end</span>
                    </button>
                </div>
                <div style="font-size: 14px; color: rgba(255,255,255,0.8); background: rgba(0,0,0,0.2); padding: 12px 20px; border-radius: 12px; backdrop-filter: blur(10px);">
                    Waiting for ${recipientHandle} to answer...
                </div>
            </div>
        `;
        
        document.body.appendChild(overlay);
        currentOutgoingCallOverlay = overlay;
        
        // End call button handler
        document.getElementById('endOutgoingCallBtn').onclick = () => {
            console.log('User cancelled outgoing call');
            
            // Emit call cancellation to server
            if (socket) {
                socket.emit('cancelCall', {
                    caller: chatHandle,
                    recipient: recipientHandle,
                    roomId: roomId
                });
            }
            
            // Close overlay
            if (currentOutgoingCallOverlay) {
                currentOutgoingCallOverlay.remove();
                currentOutgoingCallOverlay = null;
            }
            
            if (outgoingCallTimeout) {
                clearTimeout(outgoingCallTimeout);
            }
            
            showToast('Call cancelled');
        };
        
        // Auto-cancel after 30 seconds
        outgoingCallTimeout = setTimeout(() => {
            if (currentOutgoingCallOverlay) {
                currentOutgoingCallOverlay.remove();
                currentOutgoingCallOverlay = null;
                showToast('No answer', 'warning');
            }
        }, 30000);
    };
    
    // Close outgoing call overlay when call is accepted
    socket.on('callAccepted', (data) => {
        if (currentOutgoingCallOverlay) {
            currentOutgoingCallOverlay.remove();
            currentOutgoingCallOverlay = null;
        }
        if (outgoingCallTimeout) {
            clearTimeout(outgoingCallTimeout);
        }
    });
    
    // Close outgoing call overlay when call is declined
    socket.on('callDeclined', (data) => {
        if (currentOutgoingCallOverlay) {
            currentOutgoingCallOverlay.remove();
            currentOutgoingCallOverlay = null;
        }
        if (outgoingCallTimeout) {
            clearTimeout(outgoingCallTimeout);
        }
    });
    
    // Make socket globally accessible for debugging
    window._incomingCallSocket = socket;
    window._incomingCallHandler = {
        chatHandle: chatHandle,
        testIncomingCall: function(caller, callType) {
            console.log('🧪 Testing incoming call notification...');
            showIncomingCall({
                caller: caller || 'TestCaller',
                roomId: 'test-room',
                callType: callType || 'video',
                chatId: 'test-chat'
            });
        },
        testOutgoingCall: function(recipient, callType) {
            console.log('🧪 Testing outgoing call UI...');
            window.showOutgoingCallUI(recipient || 'TestRecipient', callType || 'video', 'test-room');
        }
    };
    console.log('🧪 Test functions available:');
    console.log('   window._incomingCallHandler.testIncomingCall("CallerName", "video")');
    console.log('   window._incomingCallHandler.testOutgoingCall("RecipientName", "voice")');
})();
