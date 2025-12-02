// incoming-call-handler.js - Global incoming call notification handler
// This file should be included on all pages to handle incoming calls

(function() {
    'use strict';
    
    // Wait for DOM to be ready
    function initializeCallHandler() {
        // Only initialize if socket is available and user is logged in
        if (typeof io === 'undefined') {
            console.warn('Socket.io not available, incoming call handler disabled');
            return;
        }
        
        const chatHandle = localStorage.getItem('chatHandle');
        if (!chatHandle) {
            // User not logged in, no need for call handler
            console.log('Incoming call handler: User not logged in, skipping initialization');
            return;
        }
        
        console.log('Incoming call handler: Initializing for user:', chatHandle);
        
        // Initialize socket connection if not already connected
        // Try to reuse existing socket from other scripts
        let socket;
        let socketIsNew = false;
        
        if (typeof window.socket !== 'undefined') {
            socket = window.socket;
            console.log('Incoming call handler: Using existing window.socket');
        } else if (typeof window.chatSocket !== 'undefined') {
            socket = window.chatSocket;
            window.socket = socket; // Store reference
            console.log('Incoming call handler: Using existing window.chatSocket');
        } else {
            socket = io({
                reconnection: true,
                reconnectionDelay: 1000,
                reconnectionDelayMax: 5000,
                reconnectionAttempts: 5
            });
            window.socket = socket;
            socketIsNew = true;
            console.log('Incoming call handler: Created new socket connection');
        }
        
        // If socket is already connected, register immediately
        if (socket.connected) {
            console.log('Incoming call handler: Socket already connected, registering user as online');
            socket.emit('online', chatHandle);
        }
        
        // Register user as online when socket connects
        socket.on('connect', () => {
            console.log('Incoming call handler: Socket connected, registering user as online');
            socket.emit('online', chatHandle);
        });
        
        // Re-register on reconnection
        socket.on('reconnect', () => {
            console.log('Incoming call handler: Socket reconnected, re-registering user');
            socket.emit('online', chatHandle);
        });
        
        let currentCallOverlay = null;
        let currentRingtone = null;
        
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
        // Try to load ringtone file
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
        if (caller === chatHandle) return;
        
        // Remove any existing call overlay
        removeCallOverlay();
        
        // Create incoming call overlay
        const overlay = document.createElement('div');
        overlay.className = 'incoming-call-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.95);
            z-index: 999999;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            animation: flashingBorder 1s infinite;
        `;
        
        overlay.innerHTML = `
            <style>
                @keyframes flashingBorder {
                    0%, 100% { box-shadow: inset 0 0 0 0px rgba(74, 222, 128, 0.8); }
                    50% { box-shadow: inset 0 0 0 8px rgba(74, 222, 128, 0.8); }
                }
                @keyframes pulse {
                    0%, 100% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                }
                .incoming-call-overlay .call-icon {
                    animation: pulse 1.5s ease-in-out infinite;
                }
                .incoming-call-overlay button:hover {
                    transform: scale(1.1);
                    transition: transform 0.2s;
                }
                .incoming-call-overlay button:active {
                    transform: scale(0.95);
                }
            </style>
            <div style="text-align: center; color: white;">
                <div class="call-icon" style="font-size: 100px; margin-bottom: 30px;">${callType === 'voice' ? '📞' : '📹'}</div>
                <div style="font-size: 32px; font-weight: bold; margin-bottom: 15px; color: #4ade80;">${caller}</div>
                <div style="font-size: 22px; color: #9ca3af; margin-bottom: 50px;">Incoming ${callType} call...</div>
                <div style="display: flex; gap: 40px; justify-content: center;">
                    <button id="declineIncomingCall" style="
                        padding: 18px 45px;
                        font-size: 18px;
                        background: #ef4444;
                        color: white;
                        border: none;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: bold;
                        box-shadow: 0 4px 14px rgba(239, 68, 68, 0.4);
                        transition: all 0.2s;
                    ">
                        <span style="display: inline-flex; align-items: center; gap: 8px;">
                            ✕ Decline
                        </span>
                    </button>
                    <button id="acceptIncomingCall" style="
                        padding: 18px 45px;
                        font-size: 18px;
                        background: #22c55e;
                        color: white;
                        border: none;
                        border-radius: 50px;
                        cursor: pointer;
                        font-weight: bold;
                        box-shadow: 0 4px 14px rgba(34, 197, 94, 0.4);
                        transition: all 0.2s;
                    ">
                        <span style="display: inline-flex; align-items: center; gap: 8px;">
                            ✓ Accept
                        </span>
                    </button>
                </div>
                <div style="margin-top: 30px; font-size: 14px; color: #6b7280;">
                    Call will automatically end in <span id="callTimer">30</span> seconds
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
        
        // Decline button handler
        overlay.querySelector('#declineIncomingCall').addEventListener('click', () => {
            clearTimeout(timeout);
            clearInterval(countdownInterval);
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
        
        // Accept button handler
        overlay.querySelector('#acceptIncomingCall').addEventListener('click', () => {
            clearTimeout(timeout);
            clearInterval(countdownInterval);
            socket.emit('acceptCall', {
                caller: caller,
                recipient: chatHandle,
                roomId: roomId,
                callType: callType
            });
            removeCallOverlay();
            
            // Open appropriate call window based on call type
            // Note: Voice calls can use voice-room.html or create a dedicated voice-call.html
            const callPage = callType === 'voice' ? 'video-call.html' : 'video-call.html';
            const windowFeatures = callType === 'voice' 
                ? 'width=600,height=700,menubar=no,toolbar=no,location=no,status=no'
                : 'width=1200,height=800,menubar=no,toolbar=no,location=no,status=no';
            
            window.open(`/${callPage}?room=${roomId}&with=${caller}&type=${callType}`, '_blank', windowFeatures);
            showToast(`✓ Joined ${callType} call with ${caller}`, 'success');
        });
    }
    
    // Listen for incoming calls
    socket.on('incomingCall', (data) => {
        console.log('Incoming call handler: Received incomingCall event', data);
        showIncomingCall(data);
    });
    
    // Listen for recipient offline notification
    socket.on('recipientOffline', (data) => {
        console.log('Incoming call handler: Recipient is offline', data);
        showToast(`❌ ${data.recipient} is not available`, 'error');
    });
    
    // Listen for call accepted (for caller)
    socket.on('callAccepted', (data) => {
        console.log('Incoming call handler: Call accepted', data);
        const { recipient, roomId, callType } = data;
        showToast(`✓ ${recipient} accepted your ${callType} call`, 'success');
    });
    
    // Listen for call declined (for caller)
    socket.on('callDeclined', (data) => {
        console.log('Incoming call handler: Call declined', data);
        const { recipient, callType } = data;
        showToast(`📵 ${recipient} declined your ${callType} call`, 'warning');
    });
    
    // Listen for missed call notification
    socket.on('callMissedNotification', (data) => {
        const { caller, recipient, callType } = data;
        if (recipient === chatHandle) {
            showToast(`📵 Missed ${callType} call from ${caller}`, 'warning');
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
        
        console.log('Incoming call handler initialized for user:', chatHandle);
    }
    
    // Initialize when DOM is ready or immediately if already loaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeCallHandler);
    } else {
        // DOM is already ready, but wait a bit for other scripts to load
        setTimeout(initializeCallHandler, 100);
    }
})();
