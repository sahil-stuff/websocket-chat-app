// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// video-call.js - Video Conferencing with WebRTC
// Check if user is logged in
const chatHandle = localStorage.getItem('chatHandle');
if (!chatHandle) {
    window.location.href = '/login.html';
}

// Get call parameters from URL
const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get('room') || 'default-room';
const recipientHandle = urlParams.get('with');

// Socket.io connection with reconnection options
const token = localStorage.getItem('token');
const socket = io({
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5,
    auth: {
        token: token
    }
});

// WebRTC Configuration
const rtcConfig = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' }
    ]
};

// State
let localStream = null;
let screenStream = null;
let peerConnections = {}; // { socketId: RTCPeerConnection }
let participants = {}; // { socketId: { handle, videoEnabled, audioEnabled } }
let isVideoEnabled = true;
let isAudioEnabled = true;
let isSharingScreen = false;
let currentFacingMode = 'user'; // 'user' for front camera, 'environment' for back camera
let callStartTime = null;
let timerInterval = null;

// DOM Elements
const videoGrid = document.getElementById('videoGrid');
const callTitle = document.getElementById('callTitle');
const participantCount = document.getElementById('participantCount');
const callTimer = document.getElementById('callTimer');
const toggleMicBtn = document.getElementById('toggleMicBtn');
const toggleVideoBtn = document.getElementById('toggleVideoBtn');
const switchCameraBtn = document.getElementById('switchCameraBtn');
const shareScreenBtn = document.getElementById('shareScreenBtn');
const showParticipantsBtn = document.getElementById('showParticipantsBtn');
const toggleChatBtn = document.getElementById('toggleChatBtn');
const endCallBtn = document.getElementById('endCallBtn');
const copyLinkBtn = document.getElementById('copyLinkBtn');
const participantsSidebar = document.getElementById('participantsSidebar');
const closeSidebarBtn = document.getElementById('closeSidebarBtn');
const participantsList = document.getElementById('participantsList');
const loadingOverlay = document.getElementById('loadingOverlay');
const incomingCallOverlay = document.getElementById('incomingCallOverlay');
const acceptCallBtn = document.getElementById('acceptCallBtn');
const declineCallBtn = document.getElementById('declineCallBtn');
const connectingOverlay = document.getElementById('connectingOverlay');
const pipBtn = document.getElementById('pipBtn');
const videoSwapBtn = document.getElementById('videoSwapBtn');

// Initialize
async function init() {
    try {
        // Set call title
        if (recipientHandle) {
            callTitle.textContent = `Video Call with ${recipientHandle}`;
        } else {
            callTitle.textContent = `Video Call - Room ${roomId}`;
        }

        // Get local media stream
        await startLocalStream();

        // Join the room
        socket.emit('joinVideoCall', {
            roomId,
            handle: chatHandle,
            recipientHandle
        });

        // Hide loading overlay and show connecting state
        setTimeout(() => {
            loadingOverlay.style.display = 'none';
            connectingOverlay.style.display = 'flex';
        }, 1000);

    } catch (error) {
        console.error('Init error:', error);
        console.error('Error name:', error.name);
        console.error('Error message:', error.message);
        let errorMessage = '❌ Failed to access camera/microphone';
        let helpText = '';
        
        // Provide more specific error messages
        if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
            errorMessage = '❌ Camera/microphone permission denied';
            helpText = 'Click the camera icon in your browser\'s address bar and allow access, then refresh this page.';
        } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
            errorMessage = '❌ No camera/microphone found';
            helpText = 'Please check that your camera and microphone are connected.';
        } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
            errorMessage = '❌ Camera/microphone already in use';
            helpText = 'Close other applications using your camera/microphone (like Zoom, Teams, etc.) and try again.';
        } else if (error.name === 'OverconstrainedError') {
            errorMessage = '❌ Camera/microphone constraints not satisfied';
            helpText = 'Your camera may not support the requested resolution. Try with a different camera.';
        } else {
            helpText = `Error: ${error.name} - ${error.message}`;
        }
        
        showNotification(errorMessage);
        loadingOverlay.innerHTML = `
            <div style="text-align:center;padding:20px;">
                <p style="font-size:1.2rem;margin-bottom:15px;">${errorMessage}</p>
                <p style="font-size:0.9rem;color:#ccc;margin-bottom:20px;">${helpText}</p>
                <button onclick="location.reload()" style="margin:10px;padding:10px 20px;background:#667eea;color:white;border:none;border-radius:4px;cursor:pointer;">Try Again</button>
                <button onclick="window.close()" style="margin:10px;padding:10px 20px;background:#e53935;color:white;border:none;border-radius:4px;cursor:pointer;">Close</button>
            </div>
        `;
    }
}

// Start local video stream
async function startLocalStream() {
    try {
        localStream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: currentFacingMode
            },
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            }
        });

        // Add local video to grid
        addVideoElement('local', chatHandle, localStream, true);

    } catch (error) {
        console.error('Error accessing media devices:', error);
        throw error;
    }
}

// Add video element to grid
function addVideoElement(id, handle, stream, isLocal = false) {
    // Remove existing video if any
    const existing = document.getElementById(`video-${id}`);
    if (existing) {
        existing.remove();
    }

    const container = document.createElement('div');
    container.className = 'video-container' + (isLocal ? ' local-video' : '');
    container.id = `video-${id}`;

    const video = document.createElement('video');
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;
    if (isLocal) {
        video.muted = true; // Mute local video to prevent feedback
    }

    const userInfo = document.createElement('div');
    userInfo.className = 'user-info';
    userInfo.innerHTML = `
        <span class="status-indicator"></span>
        <span>${handle}${isLocal ? ' (You)' : ''}</span>
    `;

    container.appendChild(video);
    container.appendChild(userInfo);
    videoGrid.appendChild(container);

    // Update grid layout
    updateGridLayout();
}

// Add audio-only participant
function addAudioPlaceholder(id, handle) {
    const existing = document.getElementById(`video-${id}`);
    if (existing) {
        existing.remove();
    }

    const container = document.createElement('div');
    container.className = 'video-container';
    container.id = `video-${id}`;

    const placeholder = document.createElement('div');
    placeholder.className = 'audio-placeholder';
    placeholder.innerHTML = `
        <div class="avatar">${handle.charAt(0).toUpperCase()}</div>
        <div class="name">${handle}</div>
        <div class="status">Audio only</div>
    `;

    const userInfo = document.createElement('div');
    userInfo.className = 'user-info';
    userInfo.innerHTML = `
        <span class="status-indicator"></span>
        <span>${handle}</span>
    `;

    container.appendChild(placeholder);
    container.appendChild(userInfo);
    videoGrid.appendChild(container);

    updateGridLayout();
}

// Update grid layout based on participant count
function updateGridLayout() {
    const count = videoGrid.children.length;
    videoGrid.className = 'video-grid';
    
    if (count === 1) {
        videoGrid.classList.add('one-participant');
    } else if (count === 2) {
        videoGrid.classList.add('two-participants');
    } else if (count <= 4) {
        videoGrid.classList.add('three-to-four-participants');
    } else {
        videoGrid.classList.add('many-participants');
    }
}

// Remove video element
function removeVideoElement(id) {
    const element = document.getElementById(`video-${id}`);
    if (element) {
        element.remove();
        updateGridLayout();
    }
}

// Create peer connection
function createPeerConnection(socketId, handle) {
    const pc = new RTCPeerConnection(rtcConfig);

    // Add local stream tracks
    if (localStream) {
        localStream.getTracks().forEach(track => {
            pc.addTrack(track, localStream);
        });
    }

    // Handle incoming tracks
    pc.ontrack = (event) => {
        console.log('Received remote track from', handle);
        const remoteStream = event.streams[0];
        addVideoElement(socketId, handle, remoteStream);
    };

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
        if (event.candidate) {
            socket.emit('videoIceCandidate', {
                to: socketId,
                candidate: event.candidate,
                roomId
            });
        }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
        console.log(`Connection state with ${handle}:`, pc.connectionState);
        if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
            removeVideoElement(socketId);
            delete peerConnections[socketId];
        }
    };

    peerConnections[socketId] = pc;
    return pc;
}

// Socket event handlers
socket.on('videoCallJoined', ({ participants: roomParticipants }) => {
    console.log('Joined video call with participants:', roomParticipants);
    participants = {};
    roomParticipants.forEach(p => {
        if (p.socketId !== socket.id) {
            participants[p.socketId] = p;
        }
    });
    updateParticipantCount();
    updateParticipantsList();
});

socket.on('videoUserJoined', ({ socketId, handle }) => {
    console.log('User joined:', handle);
    showNotification(`📹 ${handle} joined the call`);
    participants[socketId] = { handle, videoEnabled: true, audioEnabled: true };
    updateParticipantCount();
    updateParticipantsList();

    // Hide connecting overlay and start timer when first participant joins
    if (Object.keys(participants).length === 1 && connectingOverlay) {
        connectingOverlay.style.display = 'none';
        if (!callStartTime) {
            startCallTimer();
        }
    }

    // Create offer for new user
    const pc = createPeerConnection(socketId, handle);
    pc.createOffer()
        .then(offer => pc.setLocalDescription(offer))
        .then(() => {
            socket.emit('videoOffer', {
                to: socketId,
                offer: pc.localDescription,
                roomId
            });
        })
        .catch(err => console.error('Error creating offer:', err));
});

socket.on('videoUserLeft', ({ socketId, handle }) => {
    console.log('User left:', handle);
    showNotification(`👋 ${handle} left the call`);
    
    if (peerConnections[socketId]) {
        peerConnections[socketId].close();
        delete peerConnections[socketId];
    }
    
    removeVideoElement(socketId);
    delete participants[socketId];
    updateParticipantCount();
    updateParticipantsList();
});

socket.on('videoOffer', async ({ from, fromSocketId, offer }) => {
    console.log('Received offer from:', from);
    
    const pc = createPeerConnection(fromSocketId, from);
    
    try {
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        
        socket.emit('videoAnswer', {
            to: fromSocketId,
            answer: pc.localDescription,
            roomId
        });
    } catch (err) {
        console.error('Error handling offer:', err);
    }
});

socket.on('videoAnswer', async ({ from, fromSocketId, answer }) => {
    console.log('Received answer from:', from);
    
    const pc = peerConnections[fromSocketId];
    if (pc) {
        try {
            await pc.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (err) {
            console.error('Error handling answer:', err);
        }
    }
});

socket.on('videoIceCandidate', async ({ from, fromSocketId, candidate }) => {
    const pc = peerConnections[fromSocketId];
    if (pc) {
        try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
            console.error('Error adding ICE candidate:', err);
        }
    }
});

socket.on('videoTrackToggled', ({ socketId, handle, type, enabled }) => {
    console.log(`${handle} ${enabled ? 'enabled' : 'disabled'} ${type}`);
    
    if (participants[socketId]) {
        if (type === 'video') {
            participants[socketId].videoEnabled = enabled;
        } else if (type === 'audio') {
            participants[socketId].audioEnabled = enabled;
        }
    }
    
    updateParticipantsList();
    
    // Update user info indicator
    const videoContainer = document.getElementById(`video-${socketId}`);
    if (videoContainer) {
        const userInfo = videoContainer.querySelector('.user-info');
        if (userInfo && type === 'audio') {
            userInfo.classList.toggle('muted', !enabled);
        }
    }
});

// Socket reconnection handlers
socket.on('disconnect', () => {
    console.log('Disconnected from server');
    showNotification('⚠️ Connection lost. Attempting to reconnect...');
});

socket.on('reconnect', (attemptNumber) => {
    console.log('Reconnected to server after', attemptNumber, 'attempts');
    showNotification('✅ Reconnected to server');
    
    // Rejoin the video call room
    socket.emit('joinVideoCall', {
        roomId,
        handle: chatHandle,
        recipientHandle
    });
});

socket.on('reconnect_failed', () => {
    console.log('Failed to reconnect to server');
    showNotification('❌ Connection failed. Please refresh the page.');
    loadingOverlay.style.display = 'flex';
    loadingOverlay.innerHTML = `
        <div class="spinner"></div>
        <p>Connection lost. Please refresh the page.</p>
        <button onclick="location.reload()" style="margin-top:20px;padding:10px 20px;background:#667eea;color:white;border:none;border-radius:4px;cursor:pointer;">Refresh Page</button>
    `;
});

// Control button handlers
toggleMicBtn.addEventListener('click', () => {
    isAudioEnabled = !isAudioEnabled;
    
    if (localStream) {
        localStream.getAudioTracks().forEach(track => {
            track.enabled = isAudioEnabled;
        });
    }
    
    toggleMicBtn.classList.toggle('active', isAudioEnabled);
    toggleMicBtn.setAttribute('data-tooltip', isAudioEnabled ? 'Mute microphone' : 'Unmute microphone');
    
    // Update mic icon
    toggleMicBtn.innerHTML = isAudioEnabled ? `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
        </svg>
    ` : `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="1" y1="1" x2="23" y2="23"/>
            <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/>
            <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
        </svg>
    `;
    
    // Notify others
    socket.emit('videoToggleTrack', {
        roomId,
        type: 'audio',
        enabled: isAudioEnabled
    });
    
    showNotification(isAudioEnabled ? '🎤 Microphone on' : '🔇 Microphone off');
});

toggleVideoBtn.addEventListener('click', () => {
    isVideoEnabled = !isVideoEnabled;
    
    if (localStream) {
        localStream.getVideoTracks().forEach(track => {
            track.enabled = isVideoEnabled;
        });
    }
    
    toggleVideoBtn.classList.toggle('active', isVideoEnabled);
    toggleVideoBtn.setAttribute('data-tooltip', isVideoEnabled ? 'Turn off camera' : 'Turn on camera');
    
    // Update video icon
    toggleVideoBtn.innerHTML = isVideoEnabled ? `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="23 7 16 12 23 17 23 7"/>
            <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
        </svg>
    ` : `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="1" y1="1" x2="23" y2="23"/>
            <path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10"/>
        </svg>
    `;
    
    // Notify others
    socket.emit('videoToggleTrack', {
        roomId,
        type: 'video',
        enabled: isVideoEnabled
    });
    
    showNotification(isVideoEnabled ? '📹 Camera on' : '📷 Camera off');
});

// Switch camera (front/back)
if (switchCameraBtn) {
    switchCameraBtn.addEventListener('click', async () => {
        if (!localStream || isSharingScreen) {
            showNotification('⚠️ Cannot switch camera while screen sharing');
            return;
        }
        
        if (!isVideoEnabled) {
            showNotification('⚠️ Please turn on camera first');
            return;
        }
        
        try {
            // Toggle facing mode
            currentFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
            
            // Stop current video track
            const videoTrack = localStream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.stop();
            }
            
            // Get new stream with different camera
            const newStream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                    facingMode: currentFacingMode
                },
                audio: false // Don't request audio again
            });
            
            const newVideoTrack = newStream.getVideoTracks()[0];
            
            // Replace video track in local stream
            localStream.removeTrack(videoTrack);
            localStream.addTrack(newVideoTrack);
            
            // Update local video element
            const localVideo = document.querySelector('#video-local video');
            if (localVideo) {
                localVideo.srcObject = localStream;
            }
            
            // Replace track in all peer connections
            Object.values(peerConnections).forEach(pc => {
                const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
                if (sender) {
                    sender.replaceTrack(newVideoTrack);
                }
            });
            
            const cameraName = currentFacingMode === 'user' ? 'front' : 'back';
            showNotification(`📷 Switched to ${cameraName} camera`);
            
        } catch (error) {
            console.error('Error switching camera:', error);
            // Revert facing mode if switch failed
            currentFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';
            
            if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
                showNotification('❌ No other camera found');
            } else if (error.name === 'NotAllowedError') {
                showNotification('❌ Camera permission denied');
            } else {
                showNotification('❌ Failed to switch camera');
            }
        }
    });
}

shareScreenBtn.addEventListener('click', async () => {
    if (!isSharingScreen) {
        try {
            screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: 'always'
                },
                audio: false
            });

            // Replace video track in all peer connections
            const videoTrack = screenStream.getVideoTracks()[0];
            Object.values(peerConnections).forEach(pc => {
                const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
                if (sender) {
                    sender.replaceTrack(videoTrack);
                }
            });

            // Update local video
            const localVideo = document.querySelector('#video-local video');
            if (localVideo) {
                localVideo.srcObject = screenStream;
            }

            isSharingScreen = true;
            shareScreenBtn.classList.add('active');
            showNotification('🖥️ Sharing screen');

            // Listen for screen share stop
            videoTrack.onended = () => {
                stopScreenShare();
            };

        } catch (error) {
            console.error('Error sharing screen:', error);
            showNotification('❌ Failed to share screen');
        }
    } else {
        stopScreenShare();
    }
});

async function stopScreenShare() {
    if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop());
        screenStream = null;
    }

    // Restore camera track
    if (localStream) {
        const videoTrack = localStream.getVideoTracks()[0];
        Object.values(peerConnections).forEach(pc => {
            const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
            if (sender) {
                sender.replaceTrack(videoTrack);
            }
        });

        const localVideo = document.querySelector('#video-local video');
        if (localVideo) {
            localVideo.srcObject = localStream;
        }
    }

    isSharingScreen = false;
    shareScreenBtn.classList.remove('active');
    showNotification('🖥️ Stopped sharing');
}

showParticipantsBtn.addEventListener('click', () => {
    participantsSidebar.classList.add('open');
});

closeSidebarBtn.addEventListener('click', () => {
    participantsSidebar.classList.remove('open');
});

toggleChatBtn.addEventListener('click', () => {
    // TODO: Implement in-call chat
    showNotification('💬 Chat feature coming soon');
});

endCallBtn.addEventListener('click', () => {
    endCall();
});

// Copy link button
copyLinkBtn.addEventListener('click', () => {
    const callUrl = window.location.href;
    navigator.clipboard.writeText(callUrl).then(() => {
        const originalText = copyLinkBtn.textContent;
        copyLinkBtn.textContent = '✅ Copied!';
        copyLinkBtn.style.background = 'rgba(52,168,83,0.3)';
        setTimeout(() => {
            copyLinkBtn.textContent = originalText;
            copyLinkBtn.style.background = 'rgba(102,126,234,0.2)';
        }, 2000);
    }).catch(err => {
        console.error('Failed to copy link:', err);
        showNotification('❌ Failed to copy link');
    });
});

// Picture in Picture
if (pipBtn) {
    pipBtn.addEventListener('click', async () => {
        try {
            const localVideo = document.querySelector('#video-local video');
            if (!localVideo) {
                showNotification('❌ No video to show in PIP');
                return;
            }

            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
                showNotification('📺 Exited PIP mode');
            } else {
                await localVideo.requestPictureInPicture();
                showNotification('📺 Entered PIP mode');
            }
        } catch (error) {
            console.error('PIP error:', error);
            showNotification('❌ PIP not supported');
        }
    });
}

// Video Swap - Toggle between local and remote video prominence
if (videoSwapBtn) {
    let isLocalPrimary = true;
    videoSwapBtn.addEventListener('click', () => {
        const localContainer = document.getElementById('video-local');
        const remoteVideos = Array.from(videoGrid.children).filter(v => v.id !== 'video-local');
        
        if (remoteVideos.length === 0) {
            showNotification('⚠️ No other participants to swap with');
            return;
        }

        isLocalPrimary = !isLocalPrimary;
        
        if (isLocalPrimary) {
            // Make local video large
            if (localContainer) {
                localContainer.style.cssText = 'grid-column: 1 / -1; grid-row: 1 / -1;';
            }
            remoteVideos.forEach(v => {
                v.style.cssText = 'position: absolute; top: 20px; right: 80px; width: 150px; height: 200px; z-index: 100;';
            });
        } else {
            // Make remote video large
            if (localContainer) {
                localContainer.style.cssText = 'position: absolute; top: 20px; right: 80px; width: 150px; height: 200px; z-index: 100;';
            }
            remoteVideos.forEach(v => {
                v.style.cssText = '';
            });
        }
        
        showNotification(`🔄 ${isLocalPrimary ? 'Your' : 'Remote'} video is now primary`);
    });
}

// End call
function endCall() {
    // Stop all tracks
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
    }
    if (screenStream) {
        screenStream.getTracks().forEach(track => track.stop());
    }

    // Close all peer connections
    Object.values(peerConnections).forEach(pc => pc.close());
    peerConnections = {};

    // Leave room
    socket.emit('leaveVideoCall', { roomId });

    // Stop timer
    if (timerInterval) {
        clearInterval(timerInterval);
    }

    // Redirect to home
    window.location.href = '/home.html';
}

// Update participant count
function updateParticipantCount() {
    const count = Object.keys(participants).length + 1; // +1 for self
    participantCount.textContent = `${count} participant${count !== 1 ? 's' : ''}`;
}

// Update participants list
function updateParticipantsList() {
    participantsList.innerHTML = '';

    // Add self
    const selfItem = createParticipantItem('You', true, isVideoEnabled, isAudioEnabled);
    participantsList.appendChild(selfItem);

    // Add others
    Object.entries(participants).forEach(([socketId, data]) => {
        const item = createParticipantItem(
            data.handle,
            false,
            data.videoEnabled !== false,
            data.audioEnabled !== false
        );
        participantsList.appendChild(item);
    });
}

function createParticipantItem(handle, isLocal, videoEnabled, audioEnabled) {
    const item = document.createElement('div');
    item.className = 'participant-item';
    item.innerHTML = `
        <div class="avatar">${handle.charAt(0).toUpperCase()}</div>
        <div class="info">
            <div class="name">${handle}${isLocal ? ' (You)' : ''}</div>
            <div class="status">Connected</div>
        </div>
        <div class="icons">
            <svg class="${videoEnabled ? 'active' : 'muted'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="23 7 16 12 23 17 23 7"/>
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
            </svg>
            <svg class="${audioEnabled ? 'active' : 'muted'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/>
            </svg>
        </div>
    `;
    return item;
}

// Call timer
function startCallTimer() {
    callStartTime = Date.now();
    timerInterval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - callStartTime) / 1000);
        const minutes = Math.floor(elapsed / 60);
        const seconds = elapsed % 60;
        callTimer.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }, 1000);
}

// Show notification
function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Handle page unload
window.addEventListener('beforeunload', () => {
    endCall();
});

// Initialize on page load
// Disabled automatic init to avoid conflict with video-call-adapter.js
// init();
