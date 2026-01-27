# Production-Ready WebRTC Architecture

## System Overview

This document outlines the complete architecture for voice and video calling with production-grade quality and reliability.

## 1. Signal Management Flow

### Call States
```
IDLE → INITIATING → RINGING → CONNECTING → CONNECTED → ENDING → ENDED
                  ↓
                BUSY / DECLINED / MISSED / TIMEOUT
```

### Socket.io Events Flow

**Caller Side:**
1. `call:initiate` → Server
2. Server checks recipient online status
3. If online: `call:ringing` ← Server
4. If offline: `call:offline` ← Server
5. Wait for `call:accepted` or `call:rejected`
6. Exchange `call:offer`, `call:answer`, `call:ice-candidate`
7. `call:connected` when media flows
8. `call:ended` when either party hangs up

**Receiver Side:**
1. `call:incoming` ← Server (with caller info)
2. User clicks Accept/Decline
3. `call:accept` or `call:reject` → Server
4. Exchange WebRTC signaling
5. `call:connected` when media flows

### Timeout Handling
- **Ring Timeout**: 30 seconds, then auto-decline
- **Connection Timeout**: 15 seconds to establish media
- **Reconnection**: 5 seconds grace period for network switches

## 2. Advanced Audio Processing

### Optimal getUserMedia Constraints

```javascript
const audioConstraints = {
  audio: {
    // Echo Cancellation
    echoCancellation: {
      ideal: true
    },
    // Noise Suppression
    noiseSuppression: {
      ideal: true
    },
    // Auto Gain Control
    autoGainControl: {
      ideal: true
    },
    // Additional quality settings
    sampleRate: { ideal: 48000 },
    sampleSize: { ideal: 16 },
    channelCount: { ideal: 1 }, // Mono for calls
    latency: { ideal: 0.01 }, // 10ms target latency
    
    // Advanced constraints
    googEchoCancellation: { ideal: true },
    googAutoGainControl: { ideal: true },
    googNoiseSuppression: { ideal: true },
    googHighpassFilter: { ideal: true },
    googTypingNoiseDetection: { ideal: true },
    googAudioMirroring: { ideal: false }
  }
};
```

### Double-Talk Problem Solution

Use Web Audio API to create an audio processing pipeline:

```javascript
const audioContext = new AudioContext();
const source = audioContext.createMediaStreamSource(localStream);
const destination = audioContext.createMediaStreamDestination();

// Create dynamics compressor to handle simultaneous speech
const compressor = audioContext.createDynamicsCompressor();
compressor.threshold.value = -50;
compressor.knee.value = 40;
compressor.ratio.value = 12;
compressor.attack.value = 0;
compressor.release.value = 0.25;

source.connect(compressor);
compressor.connect(destination);

// Use destination.stream for peer connection
```

## 3. Video Quality & Scalability

### Simulcast Configuration

```javascript
const videoSender = peerConnection.getSenders().find(s => s.track?.kind === 'video');

if (videoSender) {
  const parameters = videoSender.getParameters();
  
  if (!parameters.encodings || parameters.encodings.length === 0) {
    parameters.encodings = [
      { rid: 'h', maxBitrate: 900000, scaleResolutionDownBy: 1 },  // High
      { rid: 'm', maxBitrate: 300000, scaleResolutionDownBy: 2 },  // Medium
      { rid: 'l', maxBitrate: 100000, scaleResolutionDownBy: 4 }   // Low
    ];
  }
  
  await videoSender.setParameters(parameters);
}
```

### Adaptive Bitrate (ABR)

```javascript
async function monitorConnectionQuality(peerConnection) {
  const stats = await peerConnection.getStats();
  
  stats.forEach(report => {
    if (report.type === 'inbound-rtp' && report.kind === 'video') {
      const packetsLost = report.packetsLost;
      const packetsReceived = report.packetsReceived;
      const lossRate = packetsLost / (packetsLost + packetsReceived);
      
      // Adjust quality based on packet loss
      if (lossRate > 0.05) {
        // High packet loss - reduce quality
        adjustVideoQuality('low');
      } else if (lossRate < 0.01) {
        // Good connection - increase quality
        adjustVideoQuality('high');
      }
    }
  });
}

// Monitor every 2 seconds
setInterval(() => monitorConnectionQuality(peerConnection), 2000);
```

## 4. Infrastructure Layer

### Media Server Recommendation

**For Your Use Case: Mediasoup**

**Why Mediasoup:**
- Native Node.js integration
- Lower latency than LiveKit
- More control over routing logic
- Better for 1-on-1 calls
- Free and open-source

**Why NOT LiveKit:**
- Better for large group calls (10+ participants)
- More overhead for simple 1-on-1
- Additional infrastructure complexity

### STUN/TURN Configuration (Coturn)

**Install Coturn:**
```bash
sudo apt-get install coturn
```

**Configure `/etc/turnserver.conf`:**
```
listening-port=3478
tls-listening-port=5349
listening-ip=0.0.0.0
relay-ip=YOUR_SERVER_IP
external-ip=YOUR_PUBLIC_IP

realm=yourdomain.com
server-name=yourdomain.com

lt-cred-mech
user=username:password

no-tcp-relay
no-multicast-peers

cert=/etc/letsencrypt/live/yourdomain.com/cert.pem
pkey=/etc/letsencrypt/live/yourdomain.com/privkey.pem
```

**ICE Servers Configuration:**
```javascript
const iceServers = [
  // Google STUN (free, reliable)
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  
  // Your TURN server (for NAT traversal)
  {
    urls: 'turn:yourdomain.com:3478',
    username: 'username',
    credential: 'password'
  },
  {
    urls: 'turns:yourdomain.com:5349', // TLS
    username: 'username',
    credential: 'password'
  }
];
```

## 5. React Frontend Architecture

### Folder Structure

```
client/src/
├── features/
│   └── calls/
│       ├── hooks/
│       │   ├── useCall.js              # Main call state management
│       │   ├── useWebRTC.js            # WebRTC peer connection
│       │   ├── useMediaDevices.js      # Device enumeration/switching
│       │   └── useCallQuality.js       # Stats monitoring
│       ├── components/
│       │   ├── IncomingCall.jsx
│       │   ├── VoiceCall.jsx
│       │   ├── VideoCall.jsx
│       │   └── CallControls.jsx
│       ├── store/
│       │   └── callStore.js            # Zustand store
│       └── utils/
│           ├── webrtc.js               # WebRTC utilities
│           └── audioProcessor.js       # Audio processing
├── services/
│   └── socketService.js
└── contexts/
    └── CallContext.jsx
```

### useCall Hook (Zustand)

```javascript
import create from 'zustand';

export const useCallStore = create((set, get) => ({
  // State
  callState: 'idle', // idle, initiating, ringing, connecting, connected, ending
  callId: null,
  callType: null, // 'voice' | 'video'
  localStream: null,
  remoteStream: null,
  peerConnection: null,
  isAudioEnabled: true,
  isVideoEnabled: true,
  isSpeakerEnabled: true,
  callDuration: 0,
  callQuality: 'good', // good, fair, poor
  
  // Caller/Receiver info
  caller: null,
  receiver: null,
  
  // Actions
  initiateCall: async (recipientId, callType) => {
    set({ callState: 'initiating', callType, receiver: recipientId });
    // Implementation
  },
  
  acceptCall: async (callId) => {
    set({ callState: 'connecting', callId });
    // Implementation
  },
  
  declineCall: (callId, reason) => {
    // Implementation
  },
  
  endCall: () => {
    const { peerConnection, localStream } = get();
    // Cleanup
    set({ callState: 'idle', callId: null });
  },
  
  toggleAudio: () => {
    const { localStream, isAudioEnabled } = get();
    localStream?.getAudioTracks().forEach(track => {
      track.enabled = !isAudioEnabled;
    });
    set({ isAudioEnabled: !isAudioEnabled });
  },
  
  toggleVideo: () => {
    const { localStream, isVideoEnabled } = get();
    localStream?.getVideoTracks().forEach(track => {
      track.enabled = !isVideoEnabled;
    });
    set({ isVideoEnabled: !isVideoEnabled });
  },
  
  switchDevice: async (deviceId, kind) => {
    // Implementation for hot-swapping devices
  }
}));
```

### Device Switching Without Dropping Connection

```javascript
async function switchMicrophone(newDeviceId) {
  const { peerConnection, localStream } = useCallStore.getState();
  
  // Get new audio stream
  const newStream = await navigator.mediaDevices.getUserMedia({
    audio: { deviceId: { exact: newDeviceId }, ...audioConstraints }
  });
  
  const newAudioTrack = newStream.getAudioTracks()[0];
  
  // Find the audio sender
  const audioSender = peerConnection
    .getSenders()
    .find(sender => sender.track?.kind === 'audio');
  
  if (audioSender) {
    // Replace track without renegotiation
    await audioSender.replaceTrack(newAudioTrack);
    
    // Stop old track
    localStream.getAudioTracks().forEach(track => track.stop());
    
    // Update local stream
    localStream.removeTrack(localStream.getAudioTracks()[0]);
    localStream.addTrack(newAudioTrack);
  }
}
```

## 6. Edge Cases Checklist

### Network Switching (Wi-Fi ↔ 4G)

```javascript
// Listen for network changes
peerConnection.addEventListener('iceconnectionstatechange', () => {
  if (peerConnection.iceConnectionState === 'disconnected') {
    // Start reconnection timer
    setTimeout(() => {
      if (peerConnection.iceConnectionState === 'disconnected') {
        // Trigger ICE restart
        peerConnection.restartIce();
      }
    }, 5000);
  }
});
```

### Tab Backgrounding

```javascript
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Reduce video quality or pause video
    if (callType === 'video') {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = false;
      });
    }
  } else {
    // Resume video
    if (callType === 'video') {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = true;
      });
    }
  }
});
```

### Browser Refresh/Close

```javascript
window.addEventListener('beforeunload', (e) => {
  const { callState } = useCallStore.getState();
  
  if (callState === 'connected' || callState === 'connecting') {
    e.preventDefault();
    e.returnValue = 'You are currently in a call. Are you sure you want to leave?';
    
    // Send call end event
    socketService.emit('call:end', { callId });
  }
});
```

### Permission Denied

```javascript
try {
  const stream = await navigator.mediaDevices.getUserMedia(constraints);
} catch (error) {
  if (error.name === 'NotAllowedError') {
    // Show permission instructions
    showPermissionModal();
  } else if (error.name === 'NotFoundError') {
    // No devices found
    showNoDevicesError();
  } else if (error.name === 'NotReadableError') {
    // Device in use by another app
    showDeviceBusyError();
  }
}
```

### Connection Timeout

```javascript
const connectionTimeout = setTimeout(() => {
  if (callState === 'connecting') {
    // Failed to establish connection
    endCall();
    showError('Failed to connect. Please check your internet connection.');
  }
}, 15000); // 15 seconds

// Clear timeout when connected
peerConnection.addEventListener('connectionstatechange', () => {
  if (peerConnection.connectionState === 'connected') {
    clearTimeout(connectionTimeout);
  }
});
```

### Packet Loss Recovery

```javascript
// Enable RTX (Retransmission)
const rtpSender = peerConnection.getSenders()[0];
const parameters = rtpSender.getParameters();

parameters.encodings[0].rtx = {
  ssrc: parameters.encodings[0].ssrc + 1
};

await rtpSender.setParameters(parameters);
```

## 7. System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Client A (Caller)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   React UI   │  │  useCall     │  │  WebRTC      │      │
│  │  Components  │◄─┤  Hook        │◄─┤  Manager     │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                  │                  │              │
│         └──────────────────┴──────────────────┘              │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │  Socket.io     │                        │
│                    │  Client        │                        │
│                    └───────┬────────┘                        │
└────────────────────────────┼──────────────────────────────────┘
                             │
                    ┌────────▼────────┐
                    │                 │
                    │  Node.js Server │
                    │  + Socket.io    │
                    │                 │
                    └────────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼────────┐  ┌────────▼────────┐  ┌───────▼────────┐
│  CallHandlers  │  │  MongoDB        │  │  STUN/TURN     │
│  (Signaling)   │  │  (CallLogs)     │  │  (Coturn)      │
└───────┬────────┘  └─────────────────┘  └────────────────┘
        │
        │ Emit: call:incoming
        │
┌───────▼──────────────────────────────────────────────────────┐
│                        Client B (Receiver)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  Incoming    │  │  useCall     │  │  WebRTC      │       │
│  │  Call Modal  │◄─┤  Hook        │◄─┤  Manager     │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└──────────────────────────────────────────────────────────────┘

Media Flow (P2P):
Client A ◄────────────────────────────────────────────► Client B
         (RTP/RTCP packets via STUN/TURN if needed)
```

## 8. Implementation Priority

### Phase 1: Fix Current Issues (Immediate)
1. ✅ Fix CallLog model enum
2. ✅ Fix socket event listeners in CallContext
3. ✅ Ensure global socket connection
4. ⏳ Debug why receiver isn't getting events

### Phase 2: Production Hardening (Week 1)
1. Implement proper call state machine
2. Add ring timeout (30s)
3. Add connection timeout (15s)
4. Implement busy state handling
5. Add call quality monitoring

### Phase 3: Audio/Video Quality (Week 2)
1. Optimize getUserMedia constraints
2. Implement Web Audio API processing
3. Add adaptive bitrate
4. Configure simulcast
5. Add device switching

### Phase 4: Infrastructure (Week 3)
1. Set up Coturn TURN server
2. Configure ICE servers properly
3. Add connection quality indicators
4. Implement reconnection logic

### Phase 5: Edge Cases (Week 4)
1. Handle network switching
2. Handle tab backgrounding
3. Handle browser refresh
4. Add permission error handling
5. Implement packet loss recovery

## Next Steps

1. First, let's fix the immediate issue: receiver not getting incoming calls
2. Then implement the production-grade features incrementally
3. Test each phase thoroughly before moving to the next

Would you like me to start with fixing the current issue first, or would you prefer to rebuild with the production architecture from scratch?
