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
const callType = urlParams.get('type') || 'video';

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

// DOM Elements
const statusBadge = document.getElementById('statusBadge');
const remoteVideo = document.getElementById('remoteVideo');
const localVideoPip = document.getElementById('localVideoPip');
const remoteUserName = document.getElementById('remoteUserName');
const callCard = document.getElementById('callCard');
const muteBtn = document.getElementById('muteBtn');
const cameraBtn = document.getElementById('cameraBtn');
const endCallBtn = document.getElementById('endCallBtn');

// Initialize
async function init() {
    console.log('[VIDEO CALL] Initializing...', { chatHandle, recipientHandle, roomId, callType });
    
    try {
        // Update UI with recipient info
        if (recipientHandle) {
            remoteUserName.textContent = recipientHandle;
            document.getElementById('userName').textContent = recipientHandle;
        }
        
        // Set call type UI
        if (callType === 'voice') {
            document.getElementById('voiceCallBtn').classList.add('active');
            document.getElementById('videoCallBtn').classList.remove('active');
            callCard.classList.remove('video-mode');
        } else {
            document.getElementById('videoCallBtn').classList.add('active');
            document.getElementById('voiceCallBtn').classList.remove('active');
            callCard.classList.add('video-mode');
        }
        
        // Get local media. Wait a short time to allow the page to provide an external stream
        // via window.handleLocalStream to avoid duplicate permission prompts.
        if (!localStream) {
            // give the page a chance to call window.handleLocalStream
            await new Promise(resolve => setTimeout(resolve, 700));
        }

        if (!localStream) {
            await startLocalStream();
        } else {
            console.log('[VIDEO CALL] Using externally provided localStream');
        }
        
        // Join the room
        socket.emit('joinVideoCall', {
            roomId,
            handle: chatHandle,
            recipientHandle
        });
        
        statusBadge.textContent = 'Connecting...';
        
    } catch (error) {
        console.error('[VIDEO CALL] Init error:', error);
        statusBadge.textContent = 'Error';
        statusBadge.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
        alert('Failed to access camera/microphone. Please check permissions.');
    }
}

// Start local media stream
async function startLocalStream() {
    try {
        const constraints = {
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
            },
            video: callType === 'video' ? {
                width: { ideal: 1280 },
                height: { ideal: 720 }
            } : false
        };
        
        localStream = await navigator.mediaDevices.getUserMedia(constraints);
        
        // Show local video in PIP
        if (callType === 'video' && localVideoPip) {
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
        
        console.log('[VIDEO CALL] Local stream started');
    } catch (error) {
        console.error('[VIDEO CALL] Error accessing media:', error);
        throw error;
    }
}

// Allow external code to attach an existing local stream (so only one getUserMedia is called)
window.handleLocalStream = function(stream) {
    try {
        if (!stream) return;
        localStream = stream;

        // Show local video in PIP if video
        if (callType === 'video' && localVideoPip) {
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
        }

        console.log('[VIDEO CALL] Local stream attached via external handler');

        // Join the room now that we have a local stream
        socket.emit('joinVideoCall', {
            roomId,
            handle: chatHandle,
            recipientHandle
        });
        statusBadge.textContent = 'Connecting...';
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
        console.log('[VIDEO CALL] Received remote track');
        remoteStream = event.streams[0];
        remoteVideo.srcObject = remoteStream;
        remoteVideo.style.display = 'block';
        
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
            localVideoPip.style.display = isVideoEnabled ? 'block' : 'none';
        }
        
        // Show video UI if camera is enabled
        if (isVideoEnabled) {
            callCard.classList.add('video-mode');
            showVideoControls();
        }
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
            }
            
            isVideoEnabled = true;
            cameraBtn.style.background = 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)';
            document.getElementById('cameraIcon').style.opacity = '1';
            callCard.classList.add('video-mode');
            showVideoControls();
            
        } catch (error) {
            console.error('[VIDEO CALL] Error enabling camera:', error);
            alert('Failed to access camera. Please check permissions.');
        }
    }
};

// Show video-specific controls
function showVideoControls() {
    // Show screen share button
    const screenShareBtn = document.getElementById('screenShareBtn');
    if (screenShareBtn) {
        screenShareBtn.style.display = 'flex';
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
window.toggleScreenShare = async function() {
    const screenShareBtn = document.getElementById('screenShareBtn');
    
    if (!isScreenSharing) {
        try {
            const screenStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: 'always'
                }
            });
            
            screenTrack = screenStream.getVideoTracks()[0];
            
            // Replace video track in peer connection
            if (peerConnection) {
                const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
                if (sender) {
                    sender.replaceTrack(screenTrack);
                }
            }
            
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
            if (error.name !== 'NotAllowedError') {
                alert('Failed to share screen');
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
    if (localStream && peerConnection) {
        const videoTrack = localStream.getVideoTracks()[0];
        const sender = peerConnection.getSenders().find(s => s.track && s.track.kind === 'video');
        if (sender && videoTrack) {
            sender.replaceTrack(videoTrack);
        }
    }
    
    isScreenSharing = false;
    const screenShareBtn = document.getElementById('screenShareBtn');
    if (screenShareBtn) {
        screenShareBtn.style.background = 'linear-gradient(135deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.1) 100%)';
    }
    
    console.log('[VIDEO CALL] Screen sharing stopped');
}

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

// Initialize on load
window.addEventListener('DOMContentLoaded', init);
