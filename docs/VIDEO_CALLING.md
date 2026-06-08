# Video Calling System

## Overview

One-to-one video calls extending the voice call infrastructure with video streams, camera toggle, screen sharing, adaptive video quality, and fullscreen mode. Uses the same WebRTC signaling as voice calls with additional video-specific controls.

---

## Architecture

```
Caller (Browser)                    Server (Socket.IO)                 Receiver (Browser)
├── WebRTCService                   ├── callHandlers.js                ├── WebRTCService
├── useWebRTC.enhanced hook         ├── CallLog model                  ├── useWebRTC.enhanced hook
├── VideoCall page                  ├── callMessageHelper.js           ├── IncomingCall modal
├── CallContext                     └── ICE server config              ├── VideoCall page
└── webrtc.js config                                                   └── CallContext
```

Video calls use the **same signaling flow** as voice calls (see VOICE_CALLING.md). The difference is:
- `callType: 'video'` instead of `'voice'`
- Media constraints include video track
- Additional UI for video display
- Video toggle and screen share controls

---

## How Video Differs from Voice

| Aspect | Voice Call | Video Call |
|--------|-----------|------------|
| Media requested | Audio only | Audio + Video |
| Page route | `/call/:callId` | `/video-call/:callId` |
| UI | Avatar + audio level bar | Two video elements + controls |
| Controls | Mute, Speaker, End | Mute, Camera, Screen Share, Fullscreen, End |
| Bandwidth | ~32-64 kbps | ~500-2500 kbps (adaptive) |
| Quality levels | N/A | High (1080p), Medium (720p), Low (480p) |

---

## Video Media Constraints

### Adaptive Quality Levels

```javascript
High:   { width: 1920, height: 1080, frameRate: 30 }
Medium: { width: 1280, height: 720,  frameRate: 24 }
Low:    { width: 640,  height: 480,  frameRate: 15 }
```

Quality adapts based on:
- Network bandwidth available
- Connection quality metrics
- Packet loss percentage
- Manual user selection

### Full Video Constraints
```javascript
{
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000,
    channelCount: 1
  },
  video: {
    width: { ideal: 1280 },
    height: { ideal: 720 },
    frameRate: { ideal: 24 },
    facingMode: 'user'
  }
}
```

---

## WebSocket Events (Video-Specific)

All call lifecycle events are identical to voice calls. These are additional:

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `call:toggle-video` | Client→Server | `{ callId, enabled }` | Camera on/off |
| `call:video-toggled` | Server→Client | `{ callId, userId, enabled }` | Video state changed |
| `call:toggle-audio` | Client→Server | `{ callId, enabled }` | Mute/unmute |
| `call:audio-toggled` | Server→Client | `{ callId, userId, enabled }` | Audio state changed |

Screen sharing uses the same peer connection — replaces the video track:
- `getDisplayMedia()` captures screen
- Replaces camera track in RTCPeerConnection
- Peer sees screen instead of camera
- On stop: reverts to camera track

---

## Frontend Components

### VideoCall Page (`pages/VideoCall.jsx`)

**Layout:**
- **Remote video**: Full-screen main display (peer's camera/screen)
- **Local video**: Picture-in-picture (small corner, user's camera)
- **Controls**: Bottom bar (auto-hides after 3 seconds of inactivity)
- **Header**: Peer name, call duration, quality indicator

**Controls:**
| Button | Icon | Action |
|--------|------|--------|
| Mute | Microphone | Toggle local audio track |
| Camera | Video camera | Toggle local video track |
| Screen Share | Monitor | Replace video with screen capture |
| Fullscreen | Expand | Toggle fullscreen mode |
| End Call | Red phone | Terminate call |

**Quality Indicators:**
- Connection quality badge (Excellent/Fair/Poor with color)
- Video quality label (High/Medium/Low)
- Network type (WiFi/4G/3G)
- Audio level meter

**Auto-Hide Controls:**
- Controls overlay visible by default
- Hides after 3 seconds of no mouse movement
- Reappears on mouse move or touch

### IncomingCall Modal (Shared with Voice)
- Same modal as voice calls
- Shows "Video Call" badge instead of "Voice Call"
- Routes to `/video-call/:callId` on accept

### CallMessage in Chat (Shared with Voice)
- Displays "Video call (11s)" with duration
- Green icon for completed, red for missed/declined
- Same component handles both call types via `callType` field

---

## State Management

### useWebRTC.enhanced Hook (Video-specific state)
```javascript
{
  localStream: MediaStream | null,      // Camera + mic
  remoteStream: MediaStream | null,     // Peer's camera + audio
  isAudioEnabled: boolean,              // Mic toggle state
  isVideoEnabled: boolean,              // Camera toggle state
  isSpeakerEnabled: boolean,            // Speaker output
  isScreenSharing: boolean,             // Screen share active
  callStatus: 'connecting' | 'connected' | 'failed' | 'disconnected' | 'reconnecting',
  connectionQuality: 'good' | 'fair' | 'poor',
  audioLevel: 0-100,                    // Voice activity %
  videoQuality: 'high' | 'medium' | 'low',  // Current adaptation level
  networkType: '4g' | '3g' | '2g' | 'wifi' | 'unknown'
}
```

### Functions
```javascript
toggleAudio()          // Mute/unmute microphone
toggleVideo()          // Enable/disable camera
startScreenShare()     // Switch to screen capture
stopScreenShare()      // Revert to camera
setVideoQuality(level) // Force quality level
endCall()              // Terminate connection
```

---

## Screen Sharing

### Flow
1. User clicks Screen Share button
2. Browser shows `getDisplayMedia()` picker (choose window/tab/screen)
3. Screen stream replaces camera track in RTCPeerConnection
4. Peer receives new video track (sees screen instead of face)
5. Local PIP shows screen preview
6. User clicks Stop → reverts to camera track
7. If user stops via browser "Stop Sharing" button → auto-reverts

### Constraints
```javascript
{
  video: {
    cursor: 'always',
    displaySurface: 'monitor'  // or 'window', 'browser'
  },
  audio: false  // Screen audio not captured (mic stays active)
}
```

---

## Connection Quality Monitoring

### Metrics Tracked
| Metric | Good | Fair | Poor |
|--------|------|------|------|
| Packet Loss | < 1% | 1-5% | > 5% |
| Jitter | < 30ms | 30-100ms | > 100ms |
| Latency (RTT) | < 150ms | 150-400ms | > 400ms |
| Bitrate | > 1 Mbps | 500k-1M | < 500 kbps |

### Adaptive Behavior
- **Good** → High quality (1080p/30fps)
- **Fair** → Medium quality (720p/24fps), reduce framerate
- **Poor** → Low quality (480p/15fps), disable video if critical

### Network Change Detection
- Listens to `navigator.connection` API
- On network type change (wifi→4g, etc.): renegotiate quality
- On complete loss: start reconnection (max 5 attempts)

---

## Video Call Scenarios

### Successful Video Call
1. Caller clicks video icon in ChatWindow header
2. `call:initiate` with `callType: 'video'`
3. Same flow as voice (see VOICE_CALLING.md)
4. Both navigate to `/video-call/:callId`
5. Both request camera + mic via `getUserMedia()`
6. WebRTC offer/answer includes video tracks
7. Remote video element displays peer's camera
8. Local PIP shows own camera
9. Call ends → "Video call (11s)" message in chat

### Camera Toggle During Call
1. User clicks Camera button
2. Local video track disabled (`track.enabled = false`)
3. Emits `call:toggle-video` to server
4. Server broadcasts `call:video-toggled` to peer
5. Peer sees black/placeholder instead of video
6. Track remains in connection (no renegotiation needed)

### Switch to Screen Share
1. User clicks Screen Share button
2. `getDisplayMedia()` prompts user to select source
3. Screen track replaces camera track via `RTCRtpSender.replaceTrack()`
4. Peer automatically sees screen (no new offer/answer needed)
5. User clicks Stop → `replaceTrack()` back to camera

### Fallback to Audio Only
1. Connection quality drops to "poor"
2. System disables video track to preserve audio
3. Shows "Video paused - poor connection" message
4. When quality improves → re-enables video

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| Camera permission denied | Fall back to audio-only call, notify user |
| Camera already in use | Show error, suggest closing other apps |
| No camera available | Auto-downgrade to voice call |
| Screen share permission denied | Silently fail, keep camera active |
| Video freeze (no frames) | Auto-restart video track after 5s |
| Network degradation | Adaptive quality reduction |
| Complete network loss | Reconnect attempts (5x with backoff) |

---

## CallLog Metadata for Video Calls

```javascript
{
  type: 'video',
  mediaStats: {
    videoEnabled: true,
    audioEnabled: true,
    screenShareEnabled: false,
    codecs: { video: 'VP8', audio: 'opus' },
    resolution: '1280x720',
    frameRate: 24,
    bytesSent: 15000000,
    bytesReceived: 14500000
  },
  qualityMetrics: {
    averageRating: 4,
    videoQuality: 'good',
    audioQuality: 'good',
    connectionQuality: 'good'
  },
  featuresUsed: {
    screenShare: false,
    backgroundBlur: false,
    virtualBackground: false
  }
}
```

---

## Key Differences from Voice Call

1. **Media**: Requests both audio AND video from `getUserMedia()`
2. **UI**: Two `<video>` elements (remote full-screen, local PIP)
3. **Controls**: Camera toggle + screen share buttons added
4. **Bandwidth**: 10-50x more data than voice
5. **Quality**: Adaptive resolution/framerate based on network
6. **Fullscreen**: Toggle available for immersive experience
7. **Auto-hide**: Controls disappear after inactivity
8. **Fallback**: Can degrade to audio-only if network poor

---

## Key File Paths

### Backend (Same as Voice)
- **Model**: `src/models/CallLog.js`
- **WebSocket**: `src/websocket/callHandlers.js`
- **Config**: `src/config/webrtc.js`
- **Utility**: `src/utils/callMessageHelper.js`

### Frontend
- **Page**: `client/src/pages/VideoCall.jsx`
- **Components**: `client/src/components/call/IncomingCall.jsx`
- **Context**: `client/src/contexts/CallContext.jsx`
- **Service**: `client/src/services/webrtc/WebRTCService.js`
- **Hook**: `client/src/hooks/useWebRTC.enhanced.js`
- **Config**: `client/src/config/webrtc.js`

---

## Environment Variables

Same as voice calls:

| Variable | Description |
|----------|-------------|
| `VITE_TURN_SERVER_URL` | TURN relay (critical for video behind NAT) |
| `VITE_TURN_USERNAME` | TURN credentials |
| `VITE_TURN_CREDENTIAL` | TURN credentials |

**Note**: TURN servers are more important for video than voice because video uses significantly more bandwidth and is more likely to need relay assistance through restrictive NATs/firewalls.
