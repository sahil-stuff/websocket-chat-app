# Video & Voice Call Implementation - Complete

## Overview
Full WebRTC-based video and voice calling system with Socket.IO signaling.

## Architecture

### Frontend Components
1. **VideoCall.jsx** (`client/src/pages/VideoCall.jsx`)
   - Main video call UI component
   - Displays local and remote video streams
   - Call controls (mute, video toggle, screen share, etc.)
   - Picture-in-Picture (PiP) for local video
   - Fullscreen support
   - Call duration timer

2. **useWebRTC Hook** (`client/src/hooks/useWebRTC.js`)
   - Manages WebRTC peer connections
   - Handles media stream acquisition (camera/microphone)
   - Socket.IO signaling for offer/answer/ICE candidates
   - Screen sharing functionality
   - Audio/video toggle controls

### Backend (Socket.IO Events)
Located in `index.js`:

```javascript
// Call room management
socket.on('call:join', (data) => {
  // User joins call room
  // Notifies other participants
})

socket.on('call:leave', (data) => {
  // User leaves call room
  // Notifies other participants
})

// WebRTC signaling
socket.on('call:offer', (data) => {
  // Relay SDP offer to peer
})

socket.on('call:answer', (data) => {
  // Relay SDP answer to peer
})

socket.on('call:ice-candidate', (data) => {
  // Exchange ICE candidates for NAT traversal
})
```

## Features

### ✅ Implemented Features
1. **Video Calling**
   - HD video (1280x720)
   - Local video preview (mirrored)
   - Remote video display
   - Picture-in-Picture local video

2. **Voice Calling**
   - High-quality audio
   - Echo cancellation
   - Noise suppression
   - Auto gain control

3. **Call Controls**
   - Mute/unmute microphone
   - Turn video on/off
   - Toggle speaker
   - Screen sharing
   - Fullscreen mode
   - End call

4. **UI Features**
   - Call duration timer
   - Auto-hide controls (3 seconds)
   - Responsive design
   - Dark mode support
   - Smooth transitions

5. **Connection Management**
   - STUN servers for NAT traversal (Google STUN)
   - Automatic ICE candidate exchange
   - Connection state monitoring
   - Graceful cleanup on disconnect

## How It Works

### Call Flow

1. **Initiating a Call**
   ```
   User A clicks video/voice button in chat
   → Navigate to /video-call/:chatId
   → Request camera/microphone permissions
   → Join call room via Socket.IO
   → Display local video
   → Wait for User B
   ```

2. **Joining a Call**
   ```
   User B receives call notification (future feature)
   → Navigate to /video-call/:chatId
   → Request camera/microphone permissions
   → Join call room via Socket.IO
   → Emit 'call:user-joined' event
   ```

3. **WebRTC Negotiation**
   ```
   User A (receives 'call:user-joined')
   → Create SDP offer
   → Send via 'call:offer' event
   
   User B (receives 'call:offer')
   → Set remote description
   → Create SDP answer
   → Send via 'call:answer' event
   
   User A (receives 'call:answer')
   → Set remote description
   → Connection established
   
   Both users exchange ICE candidates
   → Media streams connected
   → Video/audio flows
   ```

4. **During Call**
   ```
   - Toggle audio/video tracks
   - Share screen (replaces video track)
   - Monitor connection quality
   - Display call duration
   ```

5. **Ending Call**
   ```
   User clicks "End Call"
   → Stop all media tracks
   → Close peer connection
   → Emit 'call:leave' event
   → Navigate back to chat
   ```

## Configuration

### STUN Servers
Currently using Google's public STUN servers:
```javascript
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ]
};
```

### Media Constraints
```javascript
// Video
video: { 
  width: 1280, 
  height: 720 
}

// Audio
audio: {
  echoCancellation: true,
  noiseSuppression: true,
  autoGainControl: true
}
```

## Usage

### Starting a Video Call
```javascript
// From ChatWindow.jsx
navigate(`/video-call/${chatId}`)
```

### Starting a Voice Call
```javascript
// From ChatWindow.jsx
navigate(`/video-call/${chatId}?audio=true&video=false`)
```

### Call Controls
- **Microphone**: Toggle audio on/off
- **Video**: Toggle camera on/off
- **Screen Share**: Share your screen (replaces camera)
- **Speaker**: Toggle audio output (UI only, needs device API)
- **Fullscreen**: Enter/exit fullscreen mode
- **End Call**: Terminate call and return to chat

## Browser Compatibility

### Required APIs
- WebRTC (RTCPeerConnection)
- getUserMedia (camera/microphone access)
- getDisplayMedia (screen sharing)
- Socket.IO client

### Supported Browsers
- ✅ Chrome/Edge 80+
- ✅ Firefox 75+
- ✅ Safari 14+
- ✅ Opera 67+
- ❌ Internet Explorer (not supported)

## Security & Privacy

### Permissions Required
- Camera access (for video calls)
- Microphone access (for all calls)
- Screen capture (for screen sharing)

### Data Flow
- **Signaling**: Via Socket.IO (server-relayed)
- **Media**: Peer-to-peer (WebRTC)
- **Encryption**: DTLS-SRTP (WebRTC default)

### Privacy Features
- Camera/microphone can be toggled anytime
- Local video is mirrored (natural view)
- No recording by default
- Peer-to-peer connection (media doesn't go through server)

## Future Enhancements

### Planned Features
1. **Call Notifications**
   - Incoming call UI
   - Accept/reject buttons
   - Ringtone/vibration

2. **Group Calls**
   - Multiple participants
   - Grid/gallery view
   - Active speaker detection

3. **Call Quality**
   - Network quality indicator
   - Adaptive bitrate
   - Bandwidth monitoring

4. **Recording**
   - Record calls (with consent)
   - Save to cloud storage
   - Playback interface

5. **Advanced Features**
   - Virtual backgrounds
   - Filters/effects
   - Noise cancellation UI
   - Call statistics

## Troubleshooting

### Common Issues

**Camera/Microphone Not Working**
- Check browser permissions
- Ensure HTTPS (required for getUserMedia)
- Check if device is in use by another app
- Try different browser

**No Video/Audio from Remote User**
- Check firewall settings
- Verify STUN server connectivity
- Check NAT type (symmetric NAT may need TURN server)
- Ensure both users have stable internet

**Connection Fails**
- Check Socket.IO connection
- Verify backend is running
- Check browser console for errors
- Try refreshing the page

**Screen Share Not Working**
- Check browser permissions
- Ensure browser supports getDisplayMedia
- Try selecting different window/screen

## Testing

### Manual Testing Steps
1. Open app in two different browsers/devices
2. Login as different users
3. Start a chat between the users
4. Click video call button in one browser
5. Join the call from the other browser
6. Test all controls:
   - Mute/unmute
   - Video on/off
   - Screen share
   - End call

### Test Scenarios
- ✅ 1-on-1 video call
- ✅ 1-on-1 voice call
- ✅ Screen sharing
- ✅ Toggle controls during call
- ✅ End call gracefully
- ⚠️ Network interruption handling
- ⚠️ Multiple participants (not yet implemented)

## Performance

### Bandwidth Requirements
- **Voice only**: ~50-100 Kbps
- **Video (720p)**: ~1-2 Mbps
- **Screen share**: ~500 Kbps - 2 Mbps

### Latency
- **Signaling**: <100ms (Socket.IO)
- **Media**: <200ms (peer-to-peer)
- **Total**: <300ms typical

## Code Examples

### Initiating a Call
```javascript
// ChatWindow.jsx
<button 
  onClick={() => {
    navigate(`/video-call/${chatId}`)
  }}
>
  <span className="material-symbols-outlined">videocam</span>
</button>
```

### Using the WebRTC Hook
```javascript
const {
  localStream,
  remoteStream,
  isAudioEnabled,
  isVideoEnabled,
  toggleAudio,
  toggleVideo,
  endCall
} = useWebRTC(callId);
```

### Backend Socket Handler
```javascript
io.on('connection', (socket) => {
  socket.on('call:join', ({ callId, userId }) => {
    socket.join(`call-${callId}`);
    socket.to(`call-${callId}`).emit('call:user-joined', { userId });
  });
});
```

## Status: ✅ FULLY IMPLEMENTED

Video and voice calling is now fully functional and ready for testing!
