# WebRTC Production Implementation Guide

## Table of Contents
1. [Current vs Enhanced Implementation](#current-vs-enhanced)
2. [Advanced Audio Processing](#advanced-audio-processing)
3. [Video Quality & Scalability](#video-quality--scalability)
4. [Infrastructure Setup](#infrastructure-setup)
5. [Edge Cases Handling](#edge-cases-handling)
6. [Folder Structure](#folder-structure)
7. [Migration Steps](#migration-steps)

## Current vs Enhanced Implementation

### What's Already Working ✅
- Basic P2P WebRTC connections
- Audio/video toggle
- Screen sharing
- Socket.io signaling
- Call state management
- Basic echo cancellation, noise suppression, AGC

### What's Enhanced 🚀
- **Advanced Audio Processing**: Web Audio API integration, double-talk handling, audio level monitoring
- **Adaptive Bitrate**: Dynamic quality adjustment based on network conditions
- **Connection Monitoring**: Real-time stats analysis, quality indicators
- **Device Switching**: Change mic/camera during live call
- **Network Resilience**: Handle WiFi↔4G switches, reconnection logic
- **Simulcast**: Multiple bitrate layers for better quality adaptation

---

## Advanced Audio Processing

### 1. getUserMedia Constraints (Maximum Clarity)

```javascript
const audioConstraints = {
  audio: {
    // Core processing
    echoCancellation: { exact: true },
    noiseSuppression: { exact: true },
    autoGainControl: { exact: true },
    
    // Quality settings
    sampleRate: 48000,        // CD quality
    sampleSize: 16,           // 16-bit audio
    channelCount: 1,          // Mono for calls
    
    // Latency optimization
    latency: 0.01,            // 10ms latency
    
    // Chrome-specific enhancements
    googEchoCancellation: true,
    googExperimentalEchoCancellation: true,
    googAutoGainControl: true,
    googExperimentalAutoGainControl: true,
    googNoiseSuppression: true,
    googExperimentalNoiseSuppression: true,
    googHighpassFilter: true,
    googTypingNoiseDetection: true,
    googAudioMirroring: false
  }
};
```

### 2. Web Audio API Processing Chain

```javascript
// Audio processing pipeline
const initializeAudioProcessing = (stream) => {
  const audioContext = new AudioContext();
  const source = audioContext.createMediaStreamSource(stream);
  
  // 1. High-pass filter (remove low-frequency noise)
  const filter = audioContext.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 85; // Hz
  
  // 2. Dynamic range compressor
  const compressor = audioContext.createDynamicsCompressor();
  compressor.threshold.value = -50;
  compressor.knee.value = 40;
  compressor.ratio.value = 12;
  compressor.attack.value = 0;
  compressor.release.value = 0.25;
  
  // 3. Gain control
  const gainNode = audioContext.createGain();
  gainNode.gain.value = 1.0;
  
  // 4. Analyser for level monitoring
  const analyser = audioContext.createAnalyser();
  analyser.fftSize = 256;
  
  // Connect pipeline
  source → filter → compressor → gainNode → analyser → destination
};
```

### 3. Double-Talk Problem Solution

**Problem**: When both users speak simultaneously, echo cancellation can fail.

**Solution**: Dynamic gain adjustment based on local audio level

```javascript
const handleDoubleTalk = (localLevel, remoteGainNode) => {
  // When local user is speaking loudly, reduce remote audio slightly
  if (localLevel > 30) {
    remoteGainNode.gain.value = 0.7; // 70% volume
  } else {
    remoteGainNode.gain.value = 1.0; // 100% volume
  }
};
```

---

## Video Quality & Scalability

### 1. Simulcast Configuration

Simulcast sends multiple quality layers simultaneously. The receiver (or SFU) chooses the best layer based on bandwidth.

```javascript
const enableSimulcast = (sender) => {
  const parameters = sender.getParameters();
  
  if (!parameters.encodings) {
    parameters.encodings = [
      // High quality
      { 
        rid: 'h',
        maxBitrate: 900000,      // 900 kbps
        scaleResolutionDownBy: 1  // Full resolution
      },
      // Medium quality
      { 
        rid: 'm',
        maxBitrate: 300000,      // 300 kbps
        scaleResolutionDownBy: 2  // Half resolution
      },
      // Low quality
      { 
        rid: 'l',
        maxBitrate: 100000,      // 100 kbps
        scaleResolutionDownBy: 4  // Quarter resolution
      }
    ];
  }
  
  sender.setParameters(parameters);
};
```

### 2. Adaptive Bitrate (ABR)

Monitor connection quality and adjust video resolution dynamically.

```javascript
const monitorAndAdapt = async (peerConnection) => {
  const stats = await peerConnection.getStats();
  
  let packetsLost = 0;
  let packetsReceived = 0;
  let rtt = 0;
  
  stats.forEach((report) => {
    if (report.type === 'inbound-rtp' && report.kind === 'video') {
      packetsLost = report.packetsLost || 0;
      packetsReceived = report.packetsReceived || 0;
    }
    
    if (report.type === 'candidate-pair' && report.state === 'succeeded') {
      rtt = report.currentRoundTripTime || 0;
    }
  });
  
  const packetLoss = (packetsLost / (packetsLost + packetsReceived)) * 100;
  
  // Decision logic
  if (packetLoss > 5 || rtt > 0.3) {
    // Poor connection → reduce to 480p
    await adjustVideoQuality('low');
  } else if (packetLoss < 2 && rtt < 0.15) {
    // Good connection → increase to 720p
    await adjustVideoQuality('medium');
  }
};
```

### 3. Quality Adjustment

```javascript
const adjustVideoQuality = async (quality) => {
  const constraints = {
    high: { width: 1920, height: 1080, frameRate: 30 },
    medium: { width: 1280, height: 720, frameRate: 24 },
    low: { width: 640, height: 480, frameRate: 15 }
  };
  
  const videoTrack = localStream.getVideoTracks()[0];
  await videoTrack.applyConstraints(constraints[quality]);
};
```

---

## Infrastructure Setup

### 1. STUN/TURN Server (Coturn)

**Why**: STUN helps with NAT traversal. TURN is a fallback relay when P2P fails (corporate firewalls, symmetric NAT).

**Installation** (Ubuntu/Debian):

```bash
# Install Coturn
sudo apt-get update
sudo apt-get install coturn

# Enable Coturn
sudo nano /etc/default/coturn
# Uncomment: TURNSERVER_ENABLED=1

# Configure Coturn
sudo nano /etc/turnserver.conf
```

**Configuration** (`/etc/turnserver.conf`):

```conf
# Listening port
listening-port=3478
tls-listening-port=5349

# External IP (your server's public IP)
external-ip=YOUR_PUBLIC_IP

# Relay IP
relay-ip=YOUR_PUBLIC_IP

# Realm
realm=yourdomain.com

# Authentication
lt-cred-mech
user=username:password

# SSL certificates (for TURNS)
cert=/etc/letsencrypt/live/yourdomain.com/fullchain.pem
pkey=/etc/letsencrypt/live/yourdomain.com/privkey.pem

# Logging
log-file=/var/log/turnserver.log
verbose

# Security
fingerprint
no-multicast-peers
no-cli
```

**Start Coturn**:

```bash
sudo systemctl start coturn
sudo systemctl enable coturn
sudo systemctl status coturn
```

**Test TURN Server**:

```bash
# Install trickle-ice
npm install -g trickle-ice

# Test
trickle-ice turn:YOUR_PUBLIC_IP:3478 username password
```

**Update ICE Servers in Code**:

```javascript
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    {
      urls: 'turn:yourdomain.com:3478',
      username: 'username',
      credential: 'password'
    },
    {
      urls: 'turns:yourdomain.com:5349',
      username: 'username',
      credential: 'password'
    }
  ]
};
```

### 2. SFU Selection: Mediasoup vs LiveKit

#### Mediasoup
**Pros**:
- Highly customizable
- Excellent performance
- Node.js native
- Free and open-source

**Cons**:
- Complex setup
- Requires more development

**Use Case**: When you need full control and custom features

#### LiveKit
**Pros**:
- Easy to set up
- Built-in features (recording, transcription)
- Great documentation
- Cloud or self-hosted

**Cons**:
- Less customizable
- Paid cloud option

**Use Case**: When you want quick deployment with managed features

**Recommendation**: Start with **LiveKit** for faster time-to-market, migrate to **Mediasoup** if you need custom features.

### 3. LiveKit Setup (Recommended)

```bash
# Install LiveKit server
wget https://github.com/livekit/livekit/releases/download/v1.5.0/livekit_1.5.0_linux_amd64.tar.gz
tar -xvf livekit_1.5.0_linux_amd64.tar.gz
sudo mv livekit-server /usr/local/bin/

# Create config
nano livekit.yaml
```

**livekit.yaml**:

```yaml
port: 7880
rtc:
  port_range_start: 50000
  port_range_end: 60000
  use_external_ip: true
  
keys:
  APIKey: your-api-key
  APISecret: your-api-secret

logging:
  level: info
```

**Start LiveKit**:

```bash
livekit-server --config livekit.yaml
```

**Install LiveKit Client SDK**:

```bash
npm install livekit-client
```

---

## Edge Cases Handling

### 1. Network Switching (WiFi ↔ 4G)

```javascript
const setupNetworkMonitoring = () => {
  if ('connection' in navigator) {
    const connection = navigator.connection;
    
    connection.addEventListener('change', () => {
      console.log('Network changed:', connection.effectiveType);
      
      // Adjust quality based on network
      if (connection.effectiveType === '2g' || connection.effectiveType === 'slow-2g') {
        adjustVideoQuality('low');
      } else if (connection.effectiveType === '4g') {
        adjustVideoQuality('high');
      }
      
      // Trigger ICE restart for new network path
      if (peerConnection.current) {
        peerConnection.current.restartIce();
      }
    });
  }
};
```

### 2. Tab Backgrounding

```javascript
const setupVisibilityHandling = () => {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      // Tab hidden: pause video to save bandwidth
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = false;
      }
    } else {
      // Tab visible: resume video
      const videoTrack = localStream.getVideoTracks()[0];
      if (videoTrack && isVideoEnabled) {
        videoTrack.enabled = true;
      }
    }
  });
};
```

### 3. Device Switching During Call

```javascript
const switchCamera = async (deviceId) => {
  const constraints = {
    video: {
      deviceId: { exact: deviceId },
      width: 1280,
      height: 720
    }
  };
  
  const newStream = await navigator.mediaDevices.getUserMedia(constraints);
  const newVideoTrack = newStream.getVideoTracks()[0];
  const oldVideoTrack = localStream.getVideoTracks()[0];
  
  // Replace track in peer connection
  const sender = peerConnection.current
    .getSenders()
    .find(s => s.track === oldVideoTrack);
  
  if (sender) {
    await sender.replaceTrack(newVideoTrack);
  }
  
  // Update local stream
  localStream.removeTrack(oldVideoTrack);
  localStream.addTrack(newVideoTrack);
  oldVideoTrack.stop();
};
```

### 4. Reconnection Logic

```javascript
const handleDisconnection = async () => {
  let attempts = 0;
  const maxAttempts = 5;
  
  while (attempts < maxAttempts) {
    attempts++;
    console.log(`Reconnection attempt ${attempts}/${maxAttempts}`);
    
    // Wait with exponential backoff
    await new Promise(resolve => 
      setTimeout(resolve, 2000 * attempts)
    );
    
    // Restart ICE
    if (peerConnection.current) {
      peerConnection.current.restartIce();
    }
    
    // Check if reconnected
    if (peerConnection.current.connectionState === 'connected') {
      console.log('Reconnected successfully');
      return;
    }
  }
  
  console.error('Failed to reconnect');
  alert('Connection lost. Please try calling again.');
};
```

### 5. Connection State Monitoring

```javascript
peerConnection.onconnectionstatechange = () => {
  const state = peerConnection.connectionState;
  
  switch (state) {
    case 'new':
    case 'connecting':
      setCallStatus('connecting');
      break;
    case 'connected':
      setCallStatus('connected');
      reconnectAttempts = 0;
      break;
    case 'disconnected':
      setCallStatus('reconnecting');
      handleDisconnection();
      break;
    case 'failed':
      setCallStatus('failed');
      alert('Call failed. Please check your connection.');
      break;
    case 'closed':
      setCallStatus('ended');
      break;
  }
};
```

---

## Folder Structure

```
project-root/
├── client/                          # Frontend (Vite + React)
│   ├── src/
│   │   ├── hooks/
│   │   │   ├── useWebRTC.js        # Current basic implementation
│   │   │   ├── useWebRTC.enhanced.js  # Enhanced production version
│   │   │   ├── useCall.js          # Call state management
│   │   │   └── useDevices.js       # Device enumeration/switching
│   │   ├── contexts/
│   │   │   └── CallContext.jsx     # Global call state
│   │   ├── components/
│   │   │   └── call/
│   │   │       ├── IncomingCall.jsx
│   │   │       ├── CallControls.jsx
│   │   │       ├── VideoGrid.jsx
│   │   │       ├── AudioVisualizer.jsx
│   │   │       └── ConnectionQuality.jsx
│   │   ├── pages/
│   │   │   ├── VoiceCall.jsx
│   │   │   └── VideoCall.jsx
│   │   ├── services/
│   │   │   ├── socketService.js
│   │   │   └── webrtc/
│   │   │       ├── audioProcessor.js
│   │   │       ├── videoProcessor.js
│   │   │       ├── statsMonitor.js
│   │   │       └── deviceManager.js
│   │   └── utils/
│   │       └── webrtc/
│   │           ├── constraints.js
│   │           ├── iceServers.js
│   │           └── qualityAdapter.js
│   └── public/
│       └── sounds/
│           ├── incoming-call.mp3
│           ├── outgoing-call.mp3
│           └── call-ended.mp3
│
├── src/                             # Backend (Node.js)
│   ├── websocket/
│   │   ├── callHandlers.js         # WebRTC signaling
│   │   ├── chatHandlers.js
│   │   └── index.js
│   ├── models/
│   │   ├── CallLog.js
│   │   └── Message.js
│   ├── utils/
│   │   └── callMessageHelper.js
│   └── services/
│       └── sfu/                     # SFU integration (optional)
│           ├── mediasoup.js
│           └── livekit.js
│
└── infrastructure/
    ├── coturn/
    │   └── turnserver.conf
    ├── livekit/
    │   └── livekit.yaml
    └── docker/
        ├── docker-compose.yml
        └── Dockerfile.coturn
```

---

## Migration Steps

### Phase 1: Enhanced Audio (Low Risk)
1. Replace `useWebRTC.js` with `useWebRTC.enhanced.js`
2. Test audio quality improvements
3. Monitor audio levels in UI

### Phase 2: Adaptive Bitrate (Medium Risk)
1. Enable stats monitoring
2. Implement quality indicators in UI
3. Test on various network conditions

### Phase 3: TURN Server (High Impact)
1. Set up Coturn server
2. Update ICE server configuration
3. Test connection success rate

### Phase 4: SFU for Group Calls (Optional)
1. Choose SFU (LiveKit recommended)
2. Implement SFU integration
3. Migrate group calls to SFU

---

## Testing Checklist

### Audio Quality
- [ ] Clear audio in quiet environment
- [ ] Noise suppression in noisy environment
- [ ] No echo during double-talk
- [ ] Audio level indicators working

### Video Quality
- [ ] 720p on good connection
- [ ] Automatic downgrade on poor connection
- [ ] Smooth quality transitions
- [ ] Screen sharing works

### Network Resilience
- [ ] Handles WiFi to 4G switch
- [ ] Reconnects after brief disconnection
- [ ] Works behind corporate firewall (with TURN)
- [ ] Maintains call during network fluctuation

### Device Management
- [ ] Can switch camera during call
- [ ] Can switch microphone during call
- [ ] Handles device disconnection gracefully
- [ ] Lists available devices correctly

### Edge Cases
- [ ] Tab backgrounding doesn't drop call
- [ ] Browser refresh shows warning
- [ ] Multiple tabs don't conflict
- [ ] Low battery mode handled

---

## Performance Metrics

### Target Metrics
- **Connection Success Rate**: >99% (with TURN)
- **Audio Latency**: <150ms
- **Video Latency**: <300ms
- **Packet Loss Tolerance**: <5%
- **Reconnection Time**: <3 seconds

### Monitoring
```javascript
const logMetrics = async () => {
  const stats = await peerConnection.getStats();
  
  stats.forEach(report => {
    if (report.type === 'inbound-rtp') {
      console.log({
        packetsLost: report.packetsLost,
        jitter: report.jitter,
        roundTripTime: report.roundTripTime
      });
    }
  });
};
```

---

## Next Steps

1. **Immediate**: Replace `useWebRTC.js` with enhanced version
2. **Week 1**: Set up Coturn TURN server
3. **Week 2**: Implement connection quality UI
4. **Week 3**: Test on various networks
5. **Week 4**: Deploy to production with monitoring

---

## Support & Resources

- **WebRTC Docs**: https://webrtc.org/
- **Coturn**: https://github.com/coturn/coturn
- **LiveKit**: https://livekit.io/
- **Mediasoup**: https://mediasoup.org/
- **MDN WebRTC**: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API
