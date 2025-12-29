// video-call-adapter.js - Adapts the new UI to work with existing WebRTC functionality

// Auth helper
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// Check authentication
const chatHandle = localStorage.getItem('chatHandle');
if (!chatHandle) {
    window.location.href = '/login.html';
}

// Get URL parameters
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('room') || 'default-room';
const recipientHandle = urlParams.get('with');
let callType = urlParams.get('type') || 'video';
const autoStartFlag = urlParams.get('autoStart') !== 'false';
const permissionBlockedFlag = urlParams.get('permissionError') === '1';
const fallbackFlag = urlParams.get('fallback') === 'true';
if (fallbackFlag && callType === 'video') {
    // If server told us to fallback, prefer voice mode
    callType = 'voice';
}

// Socket connection
const token = localStorage.getItem('token');
const socket = io({
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
    auth: { token: token }
});

// WebRTC Configuration
const rtcConfig = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
    ]
};

// State
let localStream = null;
let remoteStream = null;
let peerConnection = null;
let isVideoEnabled = true;
let isAudioEnabled = true;
let callStartTime = null;
let timerInterval = null;
let isCallConnected = false;
let hasJoinedRoom = false;

// DOM Elements
const statusBadge = document.getElementById('statusBadge');
const videoGrid = document.getElementById('videoGrid'); // NEW: Use video grid
const remoteVideo = document.getElementById('remoteVideo'); // Legacy fallback
const localVideoPip = document.getElementById('localVideoPip'); // Legacy fallback
const remoteUserName = document.getElementById('remoteUserName');
const callCard = document.getElementById('callCard');
const videoCallContainer = document.getElementById('videoCallContainer');
const remoteVideoLayer = document.getElementById('remoteVideoLayer');
const muteBtn = document.getElementById('muteBtn');
const cameraBtn = document.getElementById('cameraBtn');
const endCallBtn = document.getElementById('endCallBtn');

function joinVideoRoom() {
    if (hasJoinedRoom) {
        return;
    }

    socket.emit('joinVideoCall', {
        roomId,
        handle: chatHandle,
        recipientHandle
    });

    hasJoinedRoom = true;

    if (statusBadge) {
        statusBadge.textContent = 'Connecting...';
        statusBadge.className = 'status-badge';
    }
}

function activateVideoLayout() {
    if (callCard && !callCard.classList.contains('video-mode')) {
        callCard.classList.add('video-mode');
    }
    if (videoCallContainer) {
        videoCallContainer.classList.add('video-mode');
    }
    if (remoteVideoLayer) {
        remoteVideoLayer.classList.add('active');
    }
}

function deactivateVideoLayout() {
    if (callCard) {
        callCard.classList.remove('video-mode');
    }
    if (videoCallContainer) {
        videoCallContainer.classList.remove('video-mode');
    }
    if (remoteVideoLayer) {
        remoteVideoLayer.classList.remove('active');
    }
}

function swapVideoFeeds() {
    if (!localVideoPip || !remoteVideo) return;
    const pipVideo = localVideoPip.querySelector('video');
    if (!pipVideo) return;

    const remoteStream = remoteVideo.srcObject;
    const pipStream = pipVideo.srcObject;
    if (!remoteStream || !pipStream) return;

    remoteVideo.srcObject = pipStream;
    pipVideo.srcObject = remoteStream;
}

if (localVideoPip) {
    localVideoPip.addEventListener('click', swapVideoFeeds);
}

// Initialize
async function init() {
    console.log('[VIDEO CALL] Initializing...', { chatHandle, recipientHandle, roomId, callType });
    
    try {
        // Update UI with recipient info
        if (recipientHandle) {
            if (remoteUserName) remoteUserName.textContent = recipientHandle;
            const userNameEl = document.getElementById('userName');
            if (userNameEl) userNameEl.textContent = recipientHandle;
        }

        // Set call type UI with guards for missing elements
        const voiceBtnEl = document.getElementById('voiceCallBtn');
        const videoBtnEl = document.getElementById('videoCallBtn');
        if (callType === 'voice') {
            if (voiceBtnEl && voiceBtnEl.classList) voiceBtnEl.classList.add('active');
            if (videoBtnEl && videoBtnEl.classList) videoBtnEl.classList.remove('active');
            deactivateVideoLayout();
            hideVideoControls();
        } else {
            if (videoBtnEl && videoBtnEl.classList) videoBtnEl.classList.add('active');
            if (voiceBtnEl && voiceBtnEl.classList) voiceBtnEl.classList.remove('active');
            activateVideoLayout();
            showVideoControls();
        }
        
        // Check for cached stream from opener window (caller side)
        if (!localStream && window.opener && window.opener._pendingCallStreams && window.opener._pendingCallStreams[roomId]) {
            localStream = window.opener._pendingCallStreams[roomId];
            console.log('[VIDEO CALL] Using cached stream from opener window');
            // Remove from opener's cache to avoid cleanup
            delete window.opener._pendingCallStreams[roomId];
            if (window.opener._pendingCallStreamCleanup && window.opener._pendingCallStreamCleanup[roomId]) {
                clearTimeout(window.opener._pendingCallStreamCleanup[roomId]);
                delete window.opener._pendingCallStreamCleanup[roomId];
            }
        }
        
        // Get local media. Wait a short time to allow the page to provide an external stream
        // via window.handleLocalStream or via opener._pendingCallStreams to avoid duplicate permission prompts.
        if (!localStream) {
            // give the page a chance to call window.handleLocalStream
            await new Promise(resolve => setTimeout(resolve, 400));
        }

        // If opener provided a cached stream but arrived slightly later, poll briefly for it
        if (!localStream && window.opener) {
            const maxWait = 1500; // ms
            const interval = 100; // ms
            let waited = 0;
            while (!localStream && waited < maxWait) {
                try {
                            if (window.opener && window.opener._pendingCallStreams && window.opener._pendingCallStreams[roomId]) {
                                localStream = window.opener._pendingCallStreams[roomId];
                                try { localStream._claimed = true; } catch(e){}
                                console.log('[VIDEO CALL] Found pending stream from opener (poll)');
                                // Remove cleanup timer in opener if present
                                try { delete window.opener._pendingCallStreams[roomId]; } catch(e){}
                                break;
                            }
                } catch (e) {
                    console.warn('[VIDEO CALL] Error checking opener for pending stream', e);
                }
                await new Promise(r => setTimeout(r, interval));
                waited += interval;
            }
        }

        if (!localStream) {
            if (!autoStartFlag || permissionBlockedFlag) {
                console.log('[VIDEO CALL] Skipping automatic media start (awaiting user permission).');
                if (statusBadge) {
                    statusBadge.textContent = 'Enable camera/microphone to join';
                    statusBadge.className = 'status-badge';
                    statusBadge.style.background = 'linear-gradient(135deg, #f97316 0%, #ea580c 100%)';
                }
                if (typeof window.showEnableMediaUI === 'function') {
                    window.showEnableMediaUI();
                }
                return; // Wait until user manually enables media
            }
            await startLocalStream();
        } else {
            console.log('[VIDEO CALL] Using externally provided localStream');
        }
        
        // Join the room
        joinVideoRoom();
        
    } catch (error) {
        console.error('[VIDEO CALL] Init error:', error);
        if (statusBadge) {
            statusBadge.textContent = 'Error';
            try { statusBadge.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'; } catch(e){}
        }
        const msg = (error && error.message) ? error.message : String(error);
        // Use a user-friendly message and log full error to console
        alert('Failed to access camera/microphone. Please check permissions. ' + msg);
    }
}

// Add video element to grid (matching video-call.js implementation)
function addVideoElement(id, handle, stream, isLocal = false) {
    if (!videoGrid) {
        console.warn('[VIDEO CALL] videoGrid not found, using fallback');
        return;
    }
    
    // Remove existing video if any
    const existing = document.getElementById(`video-${id}`);
    if (existing) {
        existing.remove();
    }

    const container = document.createElement('div');
    container.className = 'video-container' + (isLocal ? ' local-video' : '');
    container.id = `video-${id}`;

    // Create avatar fallback (shown when video is off)
    const avatarFallback = document.createElement('div');
    avatarFallback.className = 'avatar-fallback';
    avatarFallback.innerHTML = `
        <div class="avatar-circle">${handle.charAt(0).toUpperCase()}</div>
        <div class="avatar-name">${handle}${isLocal ? ' (You)' : ''}</div>
        <div class="avatar-status">Camera off</div>
    `;
    avatarFallback.style.display = 'none'; // Hidden by default when video is on

    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;
    video.muted = isLocal; // Mute local video to prevent feedback
    
    // Mirror front camera for local video
    if (isLocal) {
        video.style.transform = 'scaleX(-1)';
    }
    
    // Monitor video track status to show/hide avatar
    const updateVideoVisibility = () => {
        const videoTrack = stream.getVideoTracks()[0];
        if (videoTrack && videoTrack.enabled && videoTrack.readyState === 'live') {
            video.style.display = 'block';
            avatarFallback.style.display = 'none';
        } else {
            video.style.display = 'none';
            avatarFallback.style.display = 'flex';
        }
    };
    
    // Force play on metadata load
    video.onloadedmetadata = () => {
        console.log(`[VIDEO CALL] Video metadata loaded for ${handle}`);
        updateVideoVisibility();
        video.play().then(() => {
            console.log(`[VIDEO CALL] ✅ Video playing for ${handle}`);
        }).catch(e => {
            console.error(`[VIDEO CALL] ❌ Autoplay failed for ${handle}:`, e);
            video.style.display = 'none';
            avatarFallback.style.display = 'flex';
        });
    };
    
    // Monitor track status
    stream.getTracks().forEach(track => {
        console.log(`[VIDEO CALL] Stream ${id} - ${track.kind}: ${track.enabled ? 'enabled' : 'disabled'}, readyState: ${track.readyState}`);
        
        track.onended = () => {
            console.log(`[VIDEO CALL] Track ended for ${handle}:`, track.kind);
            updateVideoVisibility();
        };
    });

    const userInfo = document.createElement('div');
    userInfo.className = 'user-info';
    userInfo.innerHTML = `
        <span class="status-indicator"></span>
        <span>${handle}${isLocal ? ' (You)' : ''}</span>
    `;

    container.appendChild(avatarFallback);
    container.appendChild(video);
    container.appendChild(userInfo);
    videoGrid.appendChild(container);
    
    // Initial visibility check
    setTimeout(updateVideoVisibility, 100);
    
    console.log(`[VIDEO CALL] Added video element for ${handle} (${isLocal ? 'local' : 'remote'})`);
}

// Start local media stream
async function startLocalStream() {
    try {
        // Lower default resolution to reduce bandwidth and latency
        const constraints = {
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            },
            video: callType === 'video' ? {
                width: { ideal: 640 },
                height: { ideal: 360 },
                frameRate: { ideal: 15, max: 24 }
            } : false
        };
        
        localStream = await navigator.mediaDevices.getUserMedia(constraints);
        
        // Show local video using new videoGrid system
        if (callType === 'video' && videoGrid) {
            addVideoElement('local', chatHandle, localStream, true);
            activateVideoLayout();
            showVideoControls();
        } else if (callType === 'video' && localVideoPip) {
            // Fallback to legacy pip if videoGrid not available
            const existing = document.getElementById('localVideo');
            if (existing) {
                try {
                    existing.srcObject = localStream;
                    existing.autoplay = true;
                    existing.muted = true;
                    existing.playsInline = true;
                } catch (e) {
                    console.warn('[VIDEO CALL] Failed to attach stream to existing local video', e);
                }
            } else {
                const localVideo = document.createElement('video');
                localVideo.srcObject = localStream;
                localVideo.autoplay = true;
                localVideo.muted = true;
                localVideo.playsInline = true;
                localVideo.style.width = '100%';
                localVideo.style.height = '100%';
                localVideo.style.objectFit = 'cover';
                localVideo.style.borderRadius = '12px';
                localVideoPip.innerHTML = '';
                localVideoPip.appendChild(localVideo);
            }
            localVideoPip.classList.add('active');
            localVideoPip.style.display = 'block';
            activateVideoLayout();
            showVideoControls();
        }
        
        console.log('[VIDEO CALL] Local stream started');
    } catch (error) {
        console.error('[VIDEO CALL] Error accessing media:', error);
        // If permission denied for video, try audio-only fallback automatically
        try {
            const name = error && error.name ? error.name : '';
            if ((name === 'NotAllowedError' || name === 'SecurityError' || /Permission/.test(error && error.message)) && callType === 'video') {
                console.log('[VIDEO CALL] Permission denied for video, attempting audio-only fallback');
                try {
                    const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
                    localStream = audioStream;
                    callType = 'voice';
                    console.log('[VIDEO CALL] Audio-only fallback succeeded');

                    deactivateVideoLayout();
                    hideVideoControls();

                    if (localVideoPip) {
                        localVideoPip.innerHTML = '';
                        localVideoPip.style.display = 'none';
                        localVideoPip.classList.remove('active');
                    }

                    // Continue without throwing
                    return;
                } catch (audioErr) {
                    console.error('[VIDEO CALL] Audio fallback failed:', audioErr);
                }
            }
        } catch (e) {
            console.warn('Fallback handling error', e);
        }

        // If we reach here, no fallback available — show UI guidance instead of alert
        if (statusBadge) {
            statusBadge.textContent = 'Camera/microphone blocked';
            statusBadge.className = 'status-badge';
            statusBadge.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
        }
        if (typeof window.showEnableMediaUI === 'function') {
            window.showEnableMediaUI();
        }
        throw error;
    }
}

// Allow external code to attach an existing local stream (so only one getUserMedia is called)
window.handleLocalStream = function(stream) {
    try {
        if (!stream) return;
        localStream = stream;

        // Attach to existing local video element if available
        if (callType === 'video' && localVideoPip) {
            const existing = document.getElementById('localVideo');
            if (existing) {
                try {
                    existing.srcObject = localStream;
                    existing.autoplay = true;
                    existing.muted = true;
                    existing.playsInline = true;
                } catch (e) {
                    console.warn('[VIDEO CALL] Failed to attach provided stream to local video element', e);
                }
            } else {
                const localVideo = document.createElement('video');
                localVideo.srcObject = localStream;
                localVideo.autoplay = true;
                localVideo.muted = true;
                localVideo.playsInline = true;
                localVideo.style.width = '100%';
                localVideo.style.height = '100%';
                localVideo.style.objectFit = 'cover';
                localVideo.style.borderRadius = '12px';
                localVideoPip.innerHTML = '';
                localVideoPip.appendChild(localVideo);
            }
            localVideoPip.classList.add('active');
            localVideoPip.style.display = 'block';
            activateVideoLayout();
            showVideoControls();
        }

        console.log('[VIDEO CALL] Local stream attached via external handler');

        // Join the room now that we have a local stream
        joinVideoRoom();
    } catch (err) {
        console.error('[VIDEO CALL] handleLocalStream error:', err);
    }
};

// Create peer connection
function createPeerConnection(socketId) {
    const pc = new RTCPeerConnection(rtcConfig);
    
    // Add local stream tracks
    if (localStream) {
        localStream.getTracks().forEach(track => {
            pc.addTrack(track, localStream);
        });
    }
    
    // Handle incoming stream
    pc.ontrack = (event) => {
        console.log('[VIDEO CALL] Received remote track:', event.track.kind);
        remoteStream = event.streams[0];
        
        if (event.track && event.track.kind === 'video') {
            // Use new videoGrid system
            if (videoGrid) {
                const remoteName = recipientHandle || 'Remote User';
                addVideoElement('remote', remoteName, remoteStream, false);
                activateVideoLayout();
            } else if (remoteVideo) {
                // Legacy fallback
                remoteVideo.srcObject = remoteStream;
                remoteVideo.style.display = 'block';
                activateVideoLayout();
            }
        }
        
        // Also attach audio to hidden audio element to improve autoplay behavior
        try {
            const remoteAudioEl = document.getElementById('remoteAudio');
            if (remoteAudioEl && remoteStream.getAudioTracks().length > 0) {
                remoteAudioEl.srcObject = remoteStream;
                // attempt to play (may be blocked until user gesture)
                remoteAudioEl.play().catch(e => console.warn('[VIDEO CALL] remoteAudio play blocked', e));
            }
        } catch (e) {
            console.warn('[VIDEO CALL] Error attaching remote audio', e);
        }
        
        if (!isCallConnected) {
            isCallConnected = true;
            statusBadge.textContent = '00:00';
            statusBadge.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
            startCallTimer();
        }
    };
    
    // Handle ICE candidates
    pc.onicecandidate = (event) => {
        if (event.candidate) {
            socket.emit('ice-candidate', {
                roomId,
                candidate: event.candidate,
                to: socketId
            });
        }
    };
    
    pc.onconnectionstatechange = () => {
        console.log('[VIDEO CALL] Connection state:', pc.connectionState);
        if (pc.connectionState === 'connected') {
            console.log('[VIDEO CALL] Peer connected!');
            // Try to set sender encodings to limit bandwidth
            try {
                const senders = pc.getSenders();
                for (const sender of senders) {
                    if (sender.track && sender.track.kind === 'video' && sender.getParameters) {
                        const params = sender.getParameters();
                        if (!params.encodings || params.encodings.length === 0) {
                            params.encodings = [{ maxBitrate: 400000 }]; // ~400kbps
                        } else {
                            params.encodings = params.encodings.map(e => ({ ...e, maxBitrate: e.maxBitrate || 400000 }));
                        }
                        sender.setParameters(params).catch(e => console.warn('[VIDEO CALL] setParameters failed', e));
                    }
                }
            } catch (e) {
                console.warn('[VIDEO CALL] Error setting sender parameters', e);
            }
        } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
            console.log('[VIDEO CALL] Peer disconnected');
            statusBadge.textContent = 'Disconnected';
            statusBadge.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
        }
    };
    
    return pc;
}

// Start call timer
function startCallTimer() {
    callStartTime = Date.now();
    timerInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - callStartTime) / 1000);
        const minutes = Math.floor(elapsed / 60).toString().padStart(2, '0');
        const seconds = (elapsed % 60).toString().padStart(2, '0');
        statusBadge.textContent = `${minutes}:${seconds}`;
    }, 1000);
}

// Toggle mute
window.toggleMute = function() {
    if (localStream) {
        const audioTrack = localStream.getAudioTracks()[0];
        if (audioTrack) {
            audioTrack.enabled = !audioTrack.enabled;
            isAudioEnabled = audioTrack.enabled;
            muteBtn.style.background = isAudioEnabled ? 
                'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)' :
                'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
            document.getElementById('muteIcon').style.opacity = isAudioEnabled ? '1' : '0.5';
            
            // Notify peer of mute status
            socket.emit('mediaState', {
                roomId,
                handle: chatHandle,
                audioEnabled: isAudioEnabled
            });
            
            console.log('[VIDEO CALL] Microphone', isAudioEnabled ? 'enabled' : 'muted');
        }
    }
};

// Toggle camera (can enable video even in voice call)
window.toggleCamera = async function() {
    if (!localStream) return;
    
    const videoTrack = localStream.getVideoTracks()[0];
    
    if (videoTrack) {
        // Video track exists, just toggle it
        videoTrack.enabled = !videoTrack.enabled;
        isVideoEnabled = videoTrack.enabled;
        
        cameraBtn.style.background = isVideoEnabled ? 
            'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)' :
            'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
        document.getElementById('cameraIcon').style.opacity = isVideoEnabled ? '1' : '0.5';
        
        if (localVideoPip) {
            if (isVideoEnabled) {
                localVideoPip.style.display = 'block';
                localVideoPip.classList.add('active');
                activateVideoLayout();
                showVideoControls();
            } else {
                localVideoPip.style.display = 'none';
                localVideoPip.classList.remove('active');
            }
        }
        
        // Show video UI if camera is enabled
        if (isVideoEnabled) {
            activateVideoLayout();
        }
        
        // Notify peer of camera status
        socket.emit('mediaState', {
            roomId,
            handle: chatHandle,
            videoEnabled: isVideoEnabled
        });
        
        console.log('[VIDEO CALL] Camera', isVideoEnabled ? 'enabled' : 'disabled');
    } else {
        // No video track, need to add one (voice call -> video upgrade)
        try {
            const newStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                }
            });
            
            const videoTrack = newStream.getVideoTracks()[0];
            localStream.addTrack(videoTrack);
            callType = 'video';
            
            // Add track to peer connection
            if (peerConnection) {
                const sender = peerConnection.addTrack(videoTrack, localStream);
                console.log('[VIDEO CALL] Added video track to peer connection');
            }
            
            // Show local video in PIP
            if (localVideoPip) {
                const localVideo = document.createElement('video');
                localVideo.srcObject = localStream;
                localVideo.autoplay = true;
                localVideo.muted = true;
                localVideo.playsInline = true;
                localVideo.style.width = '100%';
                localVideo.style.height = '100%';
                localVideo.style.objectFit = 'cover';
                localVideo.style.borderRadius = '12px';
                localVideoPip.innerHTML = '';
                localVideoPip.appendChild(localVideo);
                localVideoPip.style.display = 'block';
                localVideoPip.classList.add('active');
            }
            
            isVideoEnabled = true;
            cameraBtn.style.background = 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)';
            document.getElementById('cameraIcon').style.opacity = '1';
            activateVideoLayout();
            showVideoControls();
            
        } catch (error) {
            console.error('[VIDEO CALL] Error enabling camera:', error);
            alert('Failed to access camera. Please check permissions.');
        }
    }
};

// Check if screen share is supported
function isScreenShareSupported() {
    // Check if getDisplayMedia is available
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        return false;
    }
    
    // Detect mobile devices (screen share not supported on mobile)
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    return !isMobile;
}

// Show video-specific controls
function showVideoControls() {
    // Show screen share button only if supported
    const screenShareBtn = document.getElementById('screenShareBtn');
    if (screenShareBtn) {
        if (isScreenShareSupported()) {
            screenShareBtn.style.display = 'flex';
        } else {
            screenShareBtn.style.display = 'none';
            console.log('[VIDEO CALL] Screen sharing not supported on this device');
        }
    }
}

// Hide video-specific controls
function hideVideoControls() {
    const screenShareBtn = document.getElementById('screenShareBtn');
    if (screenShareBtn) {
        screenShareBtn.style.display = 'none';
    }
}

// End call
window.endCall = function() {
    console.log('[VIDEO CALL] Ending call');
    
    // Stop timer
    if (timerInterval) {
        clearInterval(timerInterval);
    }
    
    // Stop local stream
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
    }
    
    // Close peer connection
    if (peerConnection) {
        peerConnection.close();
    }
    
    // Notify others that call is ending
    socket.emit('endCall', { roomId, handle: chatHandle, recipientHandle });
    
    // Leave room
    socket.emit('leaveVideoCall', { roomId, handle: chatHandle });
    
    // Close window or redirect
    window.close();
    setTimeout(() => {
        window.location.href = '/chat-list.html';
    }, 100);
};

// Socket event handlers
socket.on('videoUserJoined', async (data) => {
    console.log('[VIDEO CALL] User joined:', data.handle, data.socketId);
    
    // Create peer connection
    peerConnection = createPeerConnection(data.socketId);
    
    // Create and send offer
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);
    
    socket.emit('webrtc-offer', {
        roomId,
        offer,
        to: data.socketId
    });
});

socket.on('videoCallJoined', (data) => {
    console.log('[VIDEO CALL] Joined call, participants:', data.participants);
});

socket.on('webrtc-offer', async (data) => {
    console.log('[VIDEO CALL] Received offer');
    
    peerConnection = createPeerConnection(data.from);
    await peerConnection.setRemoteDescription(data.offer);
    
    const answer = await peerConnection.createAnswer();
    await peerConnection.setLocalDescription(answer);
    
    socket.emit('webrtc-answer', {
        roomId,
        answer,
        to: data.from
    });
});

socket.on('webrtc-answer', async (data) => {
    console.log('[VIDEO CALL] Received answer');
    await peerConnection.setRemoteDescription(data.answer);
});

socket.on('ice-candidate', async (data) => {
    if (peerConnection && data.candidate) {
        await peerConnection.addIceCandidate(data.candidate);
    }
});

socket.on('user-left', (data) => {
    console.log('[VIDEO CALL] User left:', data.handle);
    statusBadge.textContent = 'Call Ended';
    statusBadge.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
    
    if (remoteVideo) {
        remoteVideo.srcObject = null;
    }
    
    // Close this window after a brief delay
    setTimeout(() => {
        window.endCall();
    }, 1500);
});

socket.on('callEnded', (data) => {
    console.log('[VIDEO CALL] Call ended by peer:', data.handle);
    statusBadge.textContent = 'Call Ended';
    statusBadge.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
    
    // Close immediately
    setTimeout(() => {
        window.close();
        setTimeout(() => {
            window.location.href = '/chat-list.html';
        }, 100);
    }, 1000);
});

// Voice/Video mode switch
window.switchToVoice = function() {
    // Already in a call, can't switch
    alert('Cannot switch call type during an active call');
};

window.switchToVideo = function() {
    // Already in a call, can't switch
    alert('Cannot switch call type during an active call');
};

// Speaker toggle (loudspeaker on/off)
let isSpeakerOn = true;
window.toggleSpeaker = function() {
    isSpeakerOn = !isSpeakerOn;
    const speakerBtn = document.getElementById('speakerBtn');
    
    if (speakerBtn) {
        speakerBtn.style.background = isSpeakerOn ? 
            'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)' :
            'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
    }
    
    // In web, speaker is always on. This is more of a UI feedback
    console.log('Speaker:', isSpeakerOn ? 'ON' : 'OFF');
};

// Keypad (for DTMF tones)
window.showKeypad = function() {
    alert('Keypad feature: Press numbers to send DTMF tones (Coming soon)');
};

// In-call messaging
let messagingSidebarOpen = false;
window.toggleMessaging = function() {
    messagingSidebarOpen = !messagingSidebarOpen;
    const sidebar = document.getElementById('messagingSidebar');
    const messageBtn = document.getElementById('messageBtn');
    
    if (sidebar) {
        if (messagingSidebarOpen) {
            sidebar.classList.add('open');
            if (messageBtn) {
                messageBtn.style.background = 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)';
            }
            const badge = document.getElementById('messageBadge');
            if (badge) {
                badge.textContent = '0';
                badge.classList.remove('show');
            }
        } else {
            sidebar.classList.remove('open');
            if (messageBtn) {
                messageBtn.style.background = 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)';
            }
        }
    }
};

// Screen sharing
let isScreenSharing = false;
let screenTrack = null;
let originalVideoTrack = null;

window.toggleScreenShare = async function() {
    const screenShareBtn = document.getElementById('screenShareBtn');
    
    // Check support first
    if (!isScreenShareSupported()) {
        alert('Screen sharing is not supported on this device. Please use a desktop browser.');
        return;
    }

    if (!isScreenSharing) {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: 'always',
                    displaySurface: 'monitor'
                },
                audio: false
            });
            
            screenTrack = screenStream.getVideoTracks()[0];
            
            // Save original video track
            if (localStream) {
                originalVideoTrack = localStream.getVideoTracks()[0];
            }
            
            // Replace video track in peer connection
            if (peerConnection) {
                const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
                if (sender) {
                    await sender.replaceTrack(screenTrack);
                    console.log('[VIDEO CALL] Replaced peer connection track with screen share');
                }
            }
            
            // Show screen in local PIP (small preview)
            if (localVideoPip) {
                let preview = localVideoPip.querySelector('video');
                if (!preview) {
                    preview = document.createElement('video');
                    preview.autoplay = true;
                    preview.muted = true;
                    preview.playsInline = true;
                    preview.style.width = '100%';
                    preview.style.height = '100%';
                    preview.style.objectFit = 'contain';
                    preview.style.borderRadius = '12px';
                    preview.style.background = '#000';
                    localVideoPip.innerHTML = '';
                    localVideoPip.appendChild(preview);
                }
                preview.srcObject = screenStream;
                preview.style.objectFit = 'contain';
                localVideoPip.style.display = 'block';
                localVideoPip.classList.add('active');
            }
            
            // Notify peer that screen sharing started
            socket.emit('screenShareStatus', {
                roomId,
                handle: chatHandle,
                sharing: true
            });
            
            // Handle screen share stop
            screenTrack.onended = () => {
                stopScreenShare();
            };
            
            isScreenSharing = true;
            if (screenShareBtn) {
                screenShareBtn.style.background = 'linear-gradient(135deg, #10b981 0%, #059669 100%)';
            }
            
            console.log('[VIDEO CALL] Screen sharing started');
            
        } catch (error) {
            console.error('[VIDEO CALL] Screen share error:', error);
            if (error.name !== 'NotAllowedError' && error.name !== 'NotSupportedError') {
                alert('Failed to share screen: ' + error.message);
            }
        }
    } else {
        stopScreenShare();
    }
};

function stopScreenShare() {
    if (screenTrack) {
        screenTrack.stop();
    }
    
    // Restore camera track
    if (peerConnection) {
        const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender && originalVideoTrack) {
            sender.replaceTrack(originalVideoTrack).then(() => {
                console.log('[VIDEO CALL] Restored camera track');
            }).catch(err => {
                console.error('[VIDEO CALL] Error restoring camera:', err);
            });
        }
    }
    
    // Restore camera in PIP
    if (localVideoPip) {
        const preview = localVideoPip.querySelector('video');
        if (preview) {
            if (originalVideoTrack && localStream) {
                preview.srcObject = localStream;
                preview.style.objectFit = 'cover';
                localVideoPip.classList.add('active');
                localVideoPip.style.display = 'block';
            } else {
                preview.srcObject = null;
                localVideoPip.classList.remove('active');
                localVideoPip.style.display = 'none';
            }
        }
    }
    
    // Notify peer that screen sharing stopped
    socket.emit('screenShareStatus', {
        roomId,
        handle: chatHandle,
        sharing: false
    });

    isScreenSharing = false;
    originalVideoTrack = null;
}

window.showEnableMediaUI = function() {
    if (document.getElementById('enableMediaOverlay')) {
        return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'enableMediaOverlay';
    overlay.style.position = 'fixed';
    overlay.style.left = '0';
    overlay.style.top = '0';
    overlay.style.right = '0';
    overlay.style.bottom = '0';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.background = 'rgba(9, 9, 15, 0.72)';
    overlay.style.backdropFilter = 'blur(12px)';
    overlay.style.zIndex = '9999';

    const button = document.createElement('button');
    button.id = 'enableMediaBtn';
    button.textContent = 'Enable Camera & Microphone';
    button.style.padding = '14px 28px';
    button.style.fontSize = '16px';
    button.style.fontWeight = '600';
    button.style.borderRadius = '12px';
    button.style.border = 'none';
    button.style.cursor = 'pointer';
    button.style.background = 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)';
    button.style.color = '#fff';
    button.style.boxShadow = '0 18px 40px rgba(99, 102, 241, 0.35)';

    button.addEventListener('click', async () => {
        button.disabled = true;
        button.textContent = 'Requesting permissions...';

        try {
            await startLocalStream();
            if (callType === 'video') {
                activateVideoLayout();
                showVideoControls();
            }
            joinVideoRoom();
            overlay.remove();
        } catch (error) {
            console.error('[VIDEO CALL] Manual permission request failed', error);
            button.disabled = false;
            button.textContent = 'Enable Camera & Microphone';
            alert('We could not access the camera or microphone. Please allow permissions and try again.');
        }
    });

    overlay.appendChild(button);
    document.body.appendChild(overlay);
};

// Add participant to call
window.addCall = function() {
    alert('Add participant feature: Invite another person to join this call (Coming soon)');
};

// Picture-in-Picture mode
window.enablePIP = async function() {
    if (remoteVideo && document.pictureInPictureEnabled) {
        try {
            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
            } else {
                await remoteVideo.requestPictureInPicture();
                console.log('[VIDEO CALL] PIP mode enabled');
            }
        } catch (error) {
            console.error('[VIDEO CALL] PIP error:', error);
            alert('Picture-in-Picture not supported or failed');
        }
    }
};

// In-call messaging
window.sendMessage = function() {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();
    
    if (message && socket) {
        // Add to local UI
        addMessage(message, true, chatHandle);
        
        // Send via socket
        socket.emit('inCallMessage', {
            roomId,
            message,
            sender: chatHandle
        });
        
        input.value = '';
    }
};

window.handleMessageKeyPress = function(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
};

function addMessage(text, isSent = false, sender = 'User') {
    const container = document.getElementById('messagesContainer');
    if (!container) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `chat-message ${isSent ? 'sent' : 'received'}`;
    
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    
    messageDiv.innerHTML = `
        ${!isSent ? `<div class="message-sender">${sender}</div>` : ''}
        <div>${text}</div>
        <div class="message-time">${timeStr}</div>
    `;
    
    container.appendChild(messageDiv);
    container.scrollTop = container.scrollHeight;
    
    // Update unread badge if sidebar is closed
    if (!messagingSidebarOpen && !isSent) {
        const badge = document.getElementById('messageBadge');
        if (badge) {
            const count = parseInt(badge.textContent) || 0;
            badge.textContent = count + 1;
            badge.classList.add('show');
        }
    }
}

// Receive in-call messages
socket.on('inCallMessage', (data) => {
    console.log('[VIDEO CALL] Received in-call message:', data);
    if (data.sender !== chatHandle) {
        addMessage(data.message, false, data.sender);
    }
});

// Handle peer screen share status
socket.on('screenShareStatus', (data) => {
    console.log('[VIDEO CALL] Peer screen share status:', data);
    const { handle, sharing } = data;
    
    if (handle !== chatHandle) {
        if (sharing) {
            // Peer started sharing - adjust remote video to contain mode for better visibility
            if (remoteVideo) {
                remoteVideo.style.objectFit = 'contain';
                remoteVideo.style.background = '#000';
            }
            const statusEl = document.getElementById('remoteUserStatus');
            if (statusEl) {
                statusEl.textContent = '🖥️ Sharing screen';
            }
            console.log('[VIDEO CALL] Peer is now sharing screen');
        } else {
            // Peer stopped sharing - restore normal video display
            if (remoteVideo) {
                remoteVideo.style.objectFit = 'cover';
                remoteVideo.style.background = '';
            }
            const statusEl = document.getElementById('remoteUserStatus');
            if (statusEl) {
                statusEl.textContent = 'In call';
            }
            console.log('[VIDEO CALL] Peer stopped sharing screen');
        }
    }
});

// Handle peer media state changes (mute/camera)
socket.on('mediaState', (data) => {
    console.log('[VIDEO CALL] Peer media state:', data);
    const { handle, audioEnabled, videoEnabled } = data;
    
    if (handle !== chatHandle) {
        // Create or update media state indicator on remote video
        let indicator = document.getElementById('peerMediaStateIndicator');
        if (!indicator) {
            indicator = document.createElement('div');
            indicator.id = 'peerMediaStateIndicator';
            indicator.style.position = 'absolute';
            indicator.style.top = '20px';
            indicator.style.right = '20px';
            indicator.style.zIndex = '10';
            indicator.style.display = 'flex';
            indicator.style.gap = '8px';
            indicator.style.padding = '8px 12px';
            indicator.style.borderRadius = '12px';
            indicator.style.background = 'rgba(0, 0, 0, 0.7)';
            indicator.style.backdropFilter = 'blur(10px)';
            indicator.style.fontSize = '1.2rem';
            
            const overlay = document.getElementById('remoteVideoLayer');
            if (overlay) {
                overlay.appendChild(indicator);
            }
        }
        
        let icons = [];
        if (audioEnabled === false) {
            icons.push('🔇');
        }
        if (videoEnabled === false) {
            icons.push('📹❌');
        }
        
        if (icons.length > 0) {
            indicator.textContent = icons.join(' ');
            indicator.style.display = 'flex';
        } else {
            indicator.style.display = 'none';
        }
        
        console.log('[VIDEO CALL] Peer audio:', audioEnabled, 'video:', videoEnabled);
    }
});

// Initialize on load
window.addEventListener('DOMContentLoaded', init);
