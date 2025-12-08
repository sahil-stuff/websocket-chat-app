// Helper function for authenticated fetch
function authFetch(url, options = {}) {
    const token = localStorage.getItem('token');
    if (token) {
        options.headers = options.headers || {};
        options.headers['Authorization'] = `Bearer ${token}`;
    }
    return fetch(url, options);
}

// Check if user is logged in
const chatHandle = localStorage.getItem('chatHandle');
if (!chatHandle) {
  window.location.href = 'login.html';
}

// Get channel ID from URL
const urlParams = new URLSearchParams(window.location.search);
const channelId = urlParams.get('channelId');
if (!channelId) {
  window.location.href = 'voice-channels.html';
}

const socket = io();

// WebRTC Configuration
const rtcConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

// State management
let localStream = null;
let isMuted = false;
let peerConnections = {}; // { socketId: RTCPeerConnection }
let audioContext = null;
let analyser = null;
let participants = new Map(); // { handle: { socketId, stream } }

// UI Elements
const toggleMicBtn = document.getElementById('toggleMicBtn');
const micStatus = document.getElementById('micStatus');
const leaveRoomBtn = document.getElementById('leaveRoomBtn');
const permissionModal = document.getElementById('permissionModal');
const requestPermissionBtn = document.getElementById('requestPermissionBtn');
const participantsList = document.getElementById('participantsList');
const participantCount = document.getElementById('participantCount');
const channelNameHeader = document.getElementById('channelNameHeader');
const channelDescription = document.getElementById('channelDescription');

// Request microphone permission
requestPermissionBtn.addEventListener('click', async () => {
  try {
    await requestMicrophoneAccess();
    permissionModal.style.display = 'none';
    await joinVoiceRoom();
  } catch (err) {
    showToast('Microphone access denied. Please enable it in your browser settings.', 'error');
  }
});

// Request microphone access
async function requestMicrophoneAccess() {
  try {
    localStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
    
    // Setup audio visualizer
    setupAudioVisualizer();
    
    return localStream;
  } catch (err) {
    console.error('Microphone access error:', err);
    throw err;
  }
}

// Setup audio visualizer
function setupAudioVisualizer() {
  audioContext = new (window.AudioContext || window.webkitAudioContext)();
  analyser = audioContext.createAnalyser();
  const source = audioContext.createMediaStreamSource(localStream);
  source.connect(analyser);
  analyser.fftSize = 256;
  
  const canvas = document.getElementById('audioVisualizer');
  const canvasCtx = canvas.getContext('2d');
  const bufferLength = analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);
  
  function draw() {
    requestAnimationFrame(draw);
    
    analyser.getByteFrequencyData(dataArray);
    
    canvasCtx.fillStyle = '#f5f5f5';
    canvasCtx.fillRect(0, 0, canvas.width, canvas.height);
    
    const barWidth = (canvas.width / bufferLength) * 2.5;
    let barHeight;
    let x = 0;
    
    for (let i = 0; i < bufferLength; i++) {
      barHeight = (dataArray[i] / 255) * canvas.height * 0.8;
      
      const gradient = canvasCtx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
      gradient.addColorStop(0, '#667eea');
      gradient.addColorStop(1, '#764ba2');
      
      canvasCtx.fillStyle = gradient;
      canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
      
      x += barWidth + 1;
    }
  }
  
  draw();
}

// Join voice room
async function joinVoiceRoom() {
  try {
    // Load channel info
    const res = await authFetch(`/api/voice-channels/${channelId}`);
    const data = await res.json();
    
    if (data.success) {
      channelNameHeader.textContent = `🎙️ ${data.channel.name}`;
      if (data.channel.description) {
        channelDescription.textContent = data.channel.description;
      }
      
      // Add current participants to the map
      data.channel.participants.forEach(p => {
        if (p.handle !== chatHandle) {
          participants.set(p.handle, { socketId: null, stream: null });
        }
      });
      
      renderParticipants();
    }
    
    // Join Socket.IO room
    socket.emit('joinVoiceChannel', { channelId, handle: chatHandle });
    
    showToast('Joined voice room!', 'success');
  } catch (err) {
    console.error('Error joining voice room:', err);
    showToast('Failed to join voice room', 'error');
  }
}

// Toggle microphone
toggleMicBtn.addEventListener('click', () => {
  if (!localStream) return;
  
  isMuted = !isMuted;
  localStream.getAudioTracks()[0].enabled = !isMuted;
  
  if (isMuted) {
    toggleMicBtn.style.background = 'linear-gradient(135deg,#ef4444 0%,#dc2626 100%)';
    toggleMicBtn.textContent = '🔇';
    micStatus.textContent = 'Microphone Muted';
    micStatus.style.color = '#ef4444';
  } else {
    toggleMicBtn.style.background = 'linear-gradient(135deg,#25d366 0%,#22c55e 100%)';
    toggleMicBtn.textContent = '🎤';
    micStatus.textContent = 'Microphone Active';
    micStatus.style.color = '#25d366';
  }
  
  // Notify others
  socket.emit('voiceMuteToggle', { channelId, handle: chatHandle, isMuted });
});

// Leave room
leaveRoomBtn.addEventListener('click', async () => {
  await leaveVoiceRoom();
  window.location.href = 'voice-channels.html';
});

// Leave voice room
async function leaveVoiceRoom() {
  // Stop local stream
  if (localStream) {
    localStream.getTracks().forEach(track => track.stop());
  }
  
  // Close all peer connections
  Object.values(peerConnections).forEach(pc => pc.close());
  peerConnections = {};
  
  // Leave Socket.IO room
  socket.emit('leaveVoiceChannel', { channelId, handle: chatHandle });
  
  // Leave via API
  try {
    await authFetch(`/api/voice-channels/${channelId}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle: chatHandle })
    });
  } catch (err) {
    console.error('Error leaving voice channel:', err);
  }
}

// Create peer connection
function createPeerConnection(socketId, handle) {
  const pc = new RTCPeerConnection(rtcConfig);
  
  // Add local stream to peer connection
  if (localStream) {
    localStream.getTracks().forEach(track => {
      pc.addTrack(track, localStream);
    });
  }
  
  // Handle incoming stream
  pc.ontrack = (event) => {
    console.log('Received remote stream from', handle);
    const remoteStream = event.streams[0];
    
    // Update participant with stream
    participants.set(handle, { socketId, stream: remoteStream });
    
    // Play remote audio
    playRemoteAudio(handle, remoteStream);
    
    renderParticipants();
  };
  
  // Handle ICE candidates
  pc.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit('voiceIceCandidate', {
        targetSocketId: socketId,
        candidate: event.candidate,
        from: chatHandle
      });
    }
  };
  
  // Handle connection state
  pc.onconnectionstatechange = () => {
    console.log(`Connection state with ${handle}:`, pc.connectionState);
    if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
      delete peerConnections[socketId];
      participants.delete(handle);
      renderParticipants();
    }
  };
  
  peerConnections[socketId] = pc;
  return pc;
}

// Play remote audio
function playRemoteAudio(handle, stream) {
  let audio = document.getElementById(`audio-${handle}`);
  if (!audio) {
    audio = document.createElement('audio');
    audio.id = `audio-${handle}`;
    audio.autoplay = true;
    audio.style.display = 'none';
    document.body.appendChild(audio);
  }
  audio.srcObject = stream;
}

// Render participants
function renderParticipants() {
  const allParticipants = [chatHandle, ...Array.from(participants.keys())];
  participantCount.textContent = allParticipants.length;
  
  participantsList.innerHTML = allParticipants.map(handle => {
    const isMe = handle === chatHandle;
    const participant = participants.get(handle);
    const participantMuted = participant?.isMuted || (isMe && isMuted);
    
    return `
      <div style="background:linear-gradient(135deg,#f5f7fa 0%,#c3cfe2 100%);border-radius:16px;padding:20px;text-align:center;box-shadow:0 4px 15px rgba(0,0,0,0.1);${isMe ? 'border:3px solid #25d366;' : ''}">
        <div style="font-size:3rem;margin-bottom:10px;">${participantMuted ? '🔇' : '🎤'}</div>
        <div style="font-weight:700;color:#333;font-size:1.1rem;margin-bottom:4px;">
          ${isMe ? 'You' : `@${handle}`}
        </div>
        <div style="font-size:0.85rem;color:#888;">
          ${participantMuted ? 'Muted' : 'Active'}
        </div>
      </div>
    `;
  }).join('');
}

// Socket.IO Event Handlers

// When a new user joins the voice channel
socket.on('voiceUserJoined', async ({ handle, socketId }) => {
  console.log(`${handle} joined the voice channel`);
  
  participants.set(handle, { socketId, stream: null });
  renderParticipants();
  
  // Create peer connection and send offer
  const pc = createPeerConnection(socketId, handle);
  
  try {
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    
    socket.emit('voiceOffer', {
      channelId,
      targetSocketId: socketId,
      offer,
      from: chatHandle
    });
  } catch (err) {
    console.error('Error creating offer:', err);
  }
});

// When a user leaves the voice channel
socket.on('voiceUserLeft', ({ handle, socketId }) => {
  console.log(`${handle} left the voice channel`);
  
  participants.delete(handle);
  
  if (peerConnections[socketId]) {
    peerConnections[socketId].close();
    delete peerConnections[socketId];
  }
  
  // Remove audio element
  const audio = document.getElementById(`audio-${handle}`);
  if (audio) audio.remove();
  
  renderParticipants();
});

// Receive offer from another peer
socket.on('voiceOffer', async ({ from, fromSocketId, offer }) => {
  console.log(`Received offer from ${from}`);
  
  const pc = createPeerConnection(fromSocketId, from);
  
  try {
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    
    socket.emit('voiceAnswer', {
      targetSocketId: fromSocketId,
      answer,
      from: chatHandle
    });
  } catch (err) {
    console.error('Error handling offer:', err);
  }
});

// Receive answer from another peer
socket.on('voiceAnswer', async ({ from, fromSocketId, answer }) => {
  console.log(`Received answer from ${from}`);
  
  const pc = peerConnections[fromSocketId];
  if (pc) {
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (err) {
      console.error('Error handling answer:', err);
    }
  }
});

// Receive ICE candidate from another peer
socket.on('voiceIceCandidate', async ({ from, fromSocketId, candidate }) => {
  const pc = peerConnections[fromSocketId];
  if (pc) {
    try {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (err) {
      console.error('Error adding ICE candidate:', err);
    }
  }
});

// When a user toggles mute
socket.on('voiceUserMuted', ({ handle, isMuted }) => {
  const participant = participants.get(handle);
  if (participant) {
    participant.isMuted = isMuted;
    participants.set(handle, participant);
    renderParticipants();
  }
});

// When voice channel is closed
socket.on('voiceChannelClosed', () => {
  showToast('Voice channel was closed by the creator', 'warning');
  setTimeout(() => {
    window.location.href = 'voice-channels.html';
  }, 2000);
});

// Toast notification function
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast-notification toast-${type}`;
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 30px;
    right: 30px;
    background: ${type === 'success' ? '#25d366' : type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#3b82f6'};
    color: white;
    padding: 16px 24px;
    border-radius: 12px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
    font-weight: 600;
    z-index: 10000;
    animation: slideIn 0.3s ease-out;
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease-out';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  leaveVoiceRoom();
});
