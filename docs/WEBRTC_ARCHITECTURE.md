# WebRTC Architecture Documentation

**ChatApp Voice Channels - Technical Architecture**  
**Version**: 1.0  
**Last Updated**: February 1, 2026

---

## 📖 Table of Contents

1. [Overview](#overview)
2. [Architecture Diagram](#architecture-diagram)
3. [Components](#components)
4. [WebRTC Flow](#webrtc-flow)
5. [Signaling](#signaling)
6. [Peer Connection Management](#peer-connection-management)
7. [Audio Processing](#audio-processing)
8. [Screen Sharing](#screen-sharing)
9. [Error Handling](#error-handling)
10. [Performance Optimization](#performance-optimization)
11. [Security](#security)

---

## Overview

Our voice channel system uses WebRTC (Web Real-Time Communication) for peer-to-peer audio streaming. This architecture provides low-latency, high-quality voice chat directly between users' browsers.

### Key Technologies:
- **WebRTC**: Peer-to-peer audio/video communication
- **simple-peer**: WebRTC abstraction library
- **Socket.IO**: Signaling server for WebRTC negotiation
- **Web Audio API**: Audio processing and analysis
- **MediaStream API**: Microphone access and management

### Architecture Pattern:
```
Mesh Topology (P2P)
- Each user connects directly to every other user
- No central media server
- Scales well up to ~10 users
- Lower latency, higher bandwidth per user
```

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Browser A                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Microphone   │→ │ MediaStream  │→ │ WebRTCService│      │
│  └──────────────┘  └──────────────┘  └──────┬───────┘      │
│                                              │               │
│  ┌──────────────┐  ┌──────────────┐        │               │
│  │ Audio Output │← │ Remote Stream│←───────┘               │
│  └──────────────┘  └──────────────┘                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         │ WebRTC (P2P)
                         │
┌────────────────────────┴────────────────────────────────────┐
│                  Signaling Server (Socket.IO)                │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  • WebRTC Signal Exchange (SDP/ICE)                  │   │
│  │  • Channel State Management                          │   │
│  │  • Participant Join/Leave Events                     │   │
│  │  • Moderation Events                                 │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         │ WebRTC (P2P)
                         │
┌────────────────────────┴────────────────────────────────────┐
│                     Client Browser B                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Microphone   │→ │ MediaStream  │→ │ WebRTCService│      │
│  └──────────────┘  └──────────────┘  └──────┬───────┘      │
│                                              │               │
│  ┌──────────────┐  ┌──────────────┐        │               │
│  │ Audio Output │← │ Remote Stream│←───────┘               │
│  └──────────────┘  └──────────────┘                         │
└─────────────────────────────────────────────────────────────┘
```

---

## Components

### 1. WebRTCService (`client/src/services/webrtc/WebRTCService.js`)

**Responsibilities**:
- Manage peer connections
- Handle media streams
- Process audio levels
- Implement voice activity detection
- Handle screen sharing

**Key Methods**:
```javascript
class WebRTCService {
  // Initialize service
  initialize(socketService)
  
  // Media management
  initializeMedia()
  toggleMute()
  setMuted(boolean)
  
  // Peer management
  createPeer(userId, initiator, stream)
  removePeer(userId)
  handleSignal(userId, signal)
  
  // Screen sharing
  startScreenShare()
  stopScreenShare()
  
  // Audio analysis
  getAudioLevel()
  initializeVoiceActivityDetection()
  
  // Cleanup
  destroy()
}
```

### 2. Socket Service (`client/src/services/socketService.js`)

**Responsibilities**:
- WebSocket connection management
- Signal exchange for WebRTC
- Channel state synchronization
- Event broadcasting

**Key Events**:
```javascript
// Outgoing
socket.emit('webrtc:signal', { targetUserId, signal });
socket.emit('voice:join', { channelId });
socket.emit('voice:leave', { channelId });

// Incoming
socket.on('webrtc:signal', handleSignal);
socket.on('voice:user-joined', handleUserJoined);
socket.on('voice:user-left', handleUserLeft);
```

### 3. Voice Channel Handlers (`src/websocket/voiceChannelHandlers.js`)

**Responsibilities**:
- Handle WebSocket events
- Broadcast channel updates
- Manage participant state
- Coordinate signaling

---

## WebRTC Flow

### 1. Initial Connection Setup

```
User A                  Signaling Server              User B
  │                            │                         │
  │──join channel──────────────>│                         │
  │                            │──user joined───────────>│
  │                            │                         │
  │──create offer──────────────>│                         │
  │   (initiator=true)         │──signal (offer)───────>│
  │                            │                         │
  │                            │<──signal (answer)───────│
  │<──signal (answer)──────────│                         │
  │                            │                         │
  │──ICE candidates────────────>│──ICE candidates───────>│
  │<──ICE candidates───────────│<──ICE candidates───────│
  │                            │                         │
  │═══════════ P2P Connection Established ═══════════════│
  │                                                       │
  │<──────────────── Audio Stream ──────────────────────>│
```

### 2. Detailed Steps

#### Step 1: Join Channel
```javascript
// User joins channel
await voiceChannelAPI.joinChannel(channelId);

// Initialize WebRTC
await webRTCService.initializeMedia();

// Notify server
socketService.emit('voice:join', { channelId });
```

#### Step 2: Create Peer Connections
```javascript
// For each existing participant
participants.forEach(participant => {
  const peer = webRTCService.createPeer(
    participant.userId,
    true, // initiator
    localStream
  );
});
```

#### Step 3: Signal Exchange
```javascript
// Peer generates offer/answer
peer.on('signal', (signal) => {
  socketService.emit('webrtc:signal', {
    targetUserId: participant.userId,
    signal
  });
});

// Receive signal from other peer
socketService.on('webrtc:signal', ({ fromUserId, signal }) => {
  webRTCService.handleSignal(fromUserId, signal);
});
```

#### Step 4: ICE Candidate Exchange
```javascript
// ICE candidates are automatically exchanged
// through the signaling mechanism
// simple-peer handles this internally
```

#### Step 5: Connection Established
```javascript
peer.on('connect', () => {
  console.log('Connected to peer');
  setConnectedPeers(prev => new Set([...prev, userId]));
});

peer.on('stream', (remoteStream) => {
  console.log('Received remote stream');
  setRemoteStreams(prev => new Map(prev).set(userId, remoteStream));
});
```

---

## Signaling

### Signaling Protocol

**Purpose**: Exchange connection information before P2P connection

**Messages**:
1. **Offer**: Initial connection proposal (SDP)
2. **Answer**: Response to offer (SDP)
3. **ICE Candidates**: Network path information

### SDP (Session Description Protocol)

```javascript
// Example SDP Offer
{
  type: 'offer',
  sdp: 'v=0\r\no=- 123456789 2 IN IP4 127.0.0.1\r\n...'
}

// Example SDP Answer
{
  type: 'answer',
  sdp: 'v=0\r\no=- 987654321 2 IN IP4 127.0.0.1\r\n...'
}
```

### ICE (Interactive Connectivity Establishment)

```javascript
// Example ICE Candidate
{
  candidate: 'candidate:1 1 UDP 2130706431 192.168.1.100 54321 typ host',
  sdpMLineIndex: 0,
  sdpMid: 'audio'
}
```

### STUN Servers

```javascript
const config = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};
```

**Purpose**: Discover public IP address for NAT traversal

---

## Peer Connection Management

### Connection Lifecycle

```javascript
// 1. Create Peer
const peer = new SimplePeer({
  initiator: true,
  stream: localStream,
  config: iceConfig,
  trickle: true
});

// 2. Handle Events
peer.on('signal', handleSignal);
peer.on('stream', handleRemoteStream);
peer.on('connect', handleConnect);
peer.on('close', handleClose);
peer.on('error', handleError);

// 3. Exchange Signals
peer.signal(remoteSignal);

// 4. Connection Established
// Audio flows automatically

// 5. Cleanup
peer.destroy();
```

### Reconnection Strategy

```javascript
peer.on('error', (error) => {
  console.error('Peer error:', error);
  
  // Attempt reconnection after delay
  setTimeout(() => {
    if (!peers.has(userId)) {
      console.log('Attempting reconnection...');
      createPeer(userId, initiator, stream);
    }
  }, 3000);
  
  removePeer(userId);
});
```

---

## Audio Processing

### Media Constraints

```javascript
const audioConstraints = {
  echoCancellation: true,  // Remove echo
  noiseSuppression: true,  // Reduce background noise
  autoGainControl: true,   // Normalize volume
  sampleRate: 48000,       // High quality
  channelCount: 1          // Mono audio
};

const stream = await navigator.mediaDevices.getUserMedia({
  audio: audioConstraints,
  video: false
});
```

### Voice Activity Detection (VAD)

```javascript
// Initialize Audio Context
const audioContext = new AudioContext();
const analyser = audioContext.createAnalyser();
analyser.fftSize = 512;
analyser.smoothingTimeConstant = 0.8;

// Connect stream to analyser
const source = audioContext.createMediaStreamSource(localStream);
source.connect(analyser);

// Monitor audio levels
setInterval(() => {
  const dataArray = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(dataArray);
  
  const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
  const normalized = (average / 255) * 100;
  
  const isSpeaking = !isMuted && normalized > 30; // threshold
  
  if (isSpeaking !== wasSpeaking) {
    onSpeakingChange(isSpeaking);
  }
}, 100);
```

### Audio Level Visualization

```javascript
function getAudioLevel() {
  if (!analyser || isMuted) return 0;
  
  const dataArray = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(dataArray);
  
  const sum = dataArray.reduce((a, b) => a + b, 0);
  const average = sum / dataArray.length;
  
  return Math.min(100, (average / 255) * 100);
}
```

---

## Screen Sharing

### Implementation

```javascript
async function startScreenShare() {
  // Request screen capture
  const screenStream = await navigator.mediaDevices.getDisplayMedia({
    video: {
      cursor: 'always',
      displaySurface: 'monitor',
      width: { ideal: 1920 },
      height: { ideal: 1080 },
      frameRate: { ideal: 30 }
    },
    audio: false
  });
  
  // Add video track to all peers
  const videoTrack = screenStream.getVideoTracks()[0];
  
  peers.forEach((peer, userId) => {
    peer.addTrack(videoTrack, screenStream);
  });
  
  // Handle user stopping share
  videoTrack.onended = () => {
    stopScreenShare();
  };
  
  return screenStream;
}
```

### Stop Sharing

```javascript
function stopScreenShare() {
  if (!screenStream) return;
  
  // Stop all tracks
  screenStream.getTracks().forEach(track => track.stop());
  
  // Remove from peers
  peers.forEach((peer, userId) => {
    const senders = peer._pc.getSenders();
    const screenSender = senders.find(s => 
      s.track && s.track.kind === 'video'
    );
    
    if (screenSender) {
      peer.removeTrack(screenSender.track, screenStream);
    }
  });
  
  screenStream = null;
}
```

---

## Error Handling

### Common Errors & Solutions

#### 1. Permission Denied
```javascript
try {
  await navigator.mediaDevices.getUserMedia({ audio: true });
} catch (error) {
  if (error.name === 'NotAllowedError') {
    showError('Microphone permission denied. Please allow access.');
  }
}
```

#### 2. Device Not Found
```javascript
if (error.name === 'NotFoundError') {
  showError('No microphone found. Please connect a microphone.');
}
```

#### 3. Connection Failed
```javascript
peer.on('error', (error) => {
  if (error.code === 'ERR_CONNECTION_FAILURE') {
    showError('Connection failed. Check your network.');
    attemptReconnection(userId);
  }
});
```

#### 4. ICE Connection Failed
```javascript
peer._pc.oniceconnectionstatechange = () => {
  if (peer._pc.iceConnectionState === 'failed') {
    console.log('ICE connection failed, restarting...');
    peer._pc.restartIce();
  }
};
```

---

## Performance Optimization

### 1. Connection Pooling
```javascript
// Reuse existing peer connections
if (peers.has(userId)) {
  return peers.get(userId);
}
```

### 2. Lazy Peer Creation
```javascript
// Only create peers when needed
if (channel.participants.length > 0) {
  createPeersForParticipants(channel.participants);
}
```

### 3. Audio Quality Adaptation
```javascript
// Adjust bitrate based on connection quality
peer._pc.getSenders().forEach(sender => {
  const parameters = sender.getParameters();
  parameters.encodings[0].maxBitrate = 128000; // 128 kbps
  sender.setParameters(parameters);
});
```

### 4. Cleanup on Disconnect
```javascript
function removePeer(userId) {
  const peer = peers.get(userId);
  if (peer) {
    peer.destroy();
    peers.delete(userId);
    remoteStreams.delete(userId);
  }
}
```

---

## Security

### 1. Encryption
- All WebRTC connections use DTLS-SRTP encryption
- End-to-end encrypted audio streams
- No server can decrypt audio data

### 2. Authentication
```javascript
// Verify user before allowing WebRTC connection
socket.on('webrtc:signal', async ({ targetUserId, signal }) => {
  // Verify user is in same channel
  const channel = await VoiceChannel.findOne({
    participants: { $all: [socket.userId, targetUserId] }
  });
  
  if (!channel) {
    return socket.emit('error', 'Unauthorized');
  }
  
  // Forward signal
  io.to(targetUserId).emit('webrtc:signal', {
    fromUserId: socket.userId,
    signal
  });
});
```

### 3. Rate Limiting
```javascript
// Limit signaling messages
const signalLimiter = rateLimit({
  windowMs: 1000,
  max: 10 // 10 signals per second
});
```

---

## Troubleshooting

### Debug Mode
```javascript
// Enable WebRTC debugging
localStorage.setItem('debug', 'simple-peer');

// View connection stats
const stats = await peer._pc.getStats();
stats.forEach(report => {
  console.log(report);
});
```

### Connection Quality Metrics
```javascript
async function getConnectionStats(userId) {
  const peer = peers.get(userId);
  const stats = await peer._pc.getStats();
  
  return {
    bytesReceived: stats.bytesReceived,
    packetsLost: stats.packetsLost,
    jitter: stats.jitter,
    roundTripTime: stats.currentRoundTripTime
  };
}
```

---

## References

- [WebRTC Specification](https://www.w3.org/TR/webrtc/)
- [simple-peer Documentation](https://github.com/feross/simple-peer)
- [MDN WebRTC API](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [Socket.IO Documentation](https://socket.io/docs/)

---

**For Support**: Contact the development team or open an issue on GitHub.
