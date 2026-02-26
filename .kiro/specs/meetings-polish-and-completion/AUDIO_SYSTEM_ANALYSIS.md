# WebRTC Audio System Analysis

**Date:** February 20, 2026  
**Task:** 1.1 Research and document WebRTC audio implementation  
**Status:** Complete

---

## Current Implementation Review

### Frontend: `useVoiceRoom` Hook

**Location:** `client/src/hooks/useVoiceRoom.js`

**What Works:**
- ✅ Microphone access with proper constraints (echo cancellation, noise suppression, auto gain)
- ✅ Audio analysis setup for speaking detection
- ✅ WebRTC peer connection creation with STUN servers
- ✅ ICE candidate handling
- ✅ Offer/Answer exchange
- ✅ Mute/unmute functionality
- ✅ Speaking detection with audio analyzer

**Critical Issues Identified:**

1. **Audio Tracks Not Being Added to Peer Connections**
   - The hook adds local audio tracks to peer connections
   - BUT: Remote audio streams are received but NOT played
   - Missing: Audio element creation and stream attachment

2. **No Audio Playback Mechanism**
   - Remote streams are stored in participant state
   - BUT: No `<audio>` elements are created to play the streams
   - Result: Audio is transmitted but never heard

3. **Socket Event Mismatch**
   - Hook uses: `voice:join-room`, `voice:offer`, `voice:answer`, etc.
   - Backend uses: `webrtc:signal`, `webrtc:connect`, etc.
   - Result: Signaling may not work correctly

4. **Room Management**
   - No socket room joining for proper event broadcasting
   - Backend expects `voice-channel-${channelId}` room
   - Frontend doesn't join this room

### Backend: WebRTC Signaling

**Location:** `src/websocket/webRTCSignaling.js`

**What Works:**
- ✅ Signal forwarding between peers
- ✅ Connection request handling
- ✅ Mute status broadcasting
- ✅ Speaking status broadcasting
- ✅ Screen share event handling

**Issues:**
- Event names don't match frontend expectations
- No explicit room management for voice channels

---

## Root Cause Analysis

### Why Audio Doesn't Work

1. **Missing Audio Playback**
   ```javascript
   // Current: Stream is stored but not played
   setParticipants(prev => [...prev, {
     userId,
     userName,
     stream: event.streams[0],  // ❌ Stream stored but not played
     isMuted: false,
     isSpeaking: false
   }]);
   
   // Needed: Create audio element and play stream
   const audio = new Audio();
   audio.srcObject = event.streams[0];
   audio.play();
   ```

2. **Event Name Mismatch**
   ```javascript
   // Frontend emits:
   socket.emit('voice:offer', { ... });
   
   // Backend expects:
   socket.on('webrtc:signal', { ... });
   
   // Result: Events don't connect
   ```

3. **No Room Joining**
   ```javascript
   // Frontend should join room:
   socket.emit('join-voice-room', { channelId });
   
   // Backend broadcasts to room:
   socket.to(`voice-channel-${channelId}`).emit(...);
   ```

---

## WebRTC Audio Architecture (How It Should Work)

### Step 1: Join Room
```
User A                    Server                    User B
  |                         |                         |
  |--join-voice-room------->|                         |
  |                         |<----join-voice-room-----|
  |                         |                         |
  |<---user-joined----------|                         |
  |                         |------user-joined------->|
```

### Step 2: Establish Peer Connection
```
User A                                              User B
  |                                                   |
  |--Create RTCPeerConnection                        |
  |--Add local audio track                           |
  |--Create offer                                    |
  |--Set local description                           |
  |                                                   |
  |--------offer (via server)----------------------->|
  |                                                   |
  |                                  Create peer-----|
  |                                  Add audio track-|
  |                                  Set remote desc-|
  |                                  Create answer---|
  |                                  Set local desc--|
  |                                                   |
  |<-------answer (via server)------------------------|
  |                                                   |
  |--Set remote description                          |
```

### Step 3: Exchange ICE Candidates
```
User A                    Server                    User B
  |                         |                         |
  |--ICE candidate--------->|                         |
  |                         |------ICE candidate----->|
  |                         |                         |
  |                         |<----ICE candidate-------|
  |<---ICE candidate--------|                         |
```

### Step 4: Audio Flows
```
User A                                              User B
  |                                                   |
  |===Audio Stream (via WebRTC peer connection)====>|
  |                                                   |
  |<==Audio Stream (via WebRTC peer connection)======|
```

---

## Required Fixes

### Fix 1: Add Audio Playback

**Create Audio Manager:**
```javascript
// New file: client/src/utils/audioManager.js
class AudioManager {
  constructor() {
    this.audioElements = new Map();
  }

  playStream(userId, stream) {
    // Remove existing audio element if any
    this.stopStream(userId);

    // Create new audio element
    const audio = new Audio();
    audio.srcObject = stream;
    audio.autoplay = true;
    audio.volume = 1.0;

    // Store reference
    this.audioElements.set(userId, audio);

    // Play audio
    audio.play().catch(err => {
      console.error('Error playing audio:', err);
    });

    return audio;
  }

  stopStream(userId) {
    const audio = this.audioElements.get(userId);
    if (audio) {
      audio.pause();
      audio.srcObject = null;
      this.audioElements.delete(userId);
    }
  }

  setVolume(userId, volume) {
    const audio = this.audioElements.get(userId);
    if (audio) {
      audio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  stopAll() {
    this.audioElements.forEach((audio, userId) => {
      this.stopStream(userId);
    });
  }
}

export default new AudioManager();
```

### Fix 2: Update useVoiceRoom Hook

**Add audio playback when remote stream is received:**
```javascript
import audioManager from '../utils/audioManager';

// In handleUserJoined and handleOffer:
peerConnection.ontrack = (event) => {
  const stream = event.streams[0];
  
  // Play the audio stream
  audioManager.playStream(userId, stream);
  
  // Update participants state
  setParticipants(prev => {
    const exists = prev.find(p => p.userId === userId);
    if (exists) {
      return prev.map(p => 
        p.userId === userId 
          ? { ...p, stream }
          : p
      );
    }
    return [...prev, {
      userId,
      userName,
      stream,
      isMuted: false,
      isSpeaking: false
    }];
  });
};
```

**Clean up audio on user leave:**
```javascript
const handleUserLeft = ({ userId }) => {
  // Stop audio playback
  audioManager.stopStream(userId);
  
  // Close peer connection
  const peerConnection = peerConnections.current.get(userId);
  if (peerConnection) {
    peerConnection.close();
    peerConnections.current.delete(userId);
  }

  // Remove from participants
  setParticipants(prev => prev.filter(p => p.userId !== userId));
};
```

### Fix 3: Align Socket Events

**Option A: Update Frontend to Match Backend**
```javascript
// Change all voice: events to webrtc: events
socket.emit('webrtc:signal', {
  targetUserId,
  signal: { type: 'offer', offer },
  channelId
});
```

**Option B: Update Backend to Match Frontend (Recommended)**
```javascript
// Add voice: event handlers that map to webrtc: handlers
socket.on('voice:offer', ({ channelId, offer, targetUserId }) => {
  socket.emit('webrtc:signal', {
    targetUserId,
    signal: { type: 'offer', offer },
    channelId
  });
});
```

### Fix 4: Add Room Management

**Frontend:**
```javascript
// Join voice room
socket.emit('join-room', `voice-channel-${channelId}`);

// Leave voice room
socket.emit('leave-room', `voice-channel-${channelId}`);
```

**Backend:**
```javascript
socket.on('join-room', (roomId) => {
  socket.join(roomId);
  socket.to(roomId).emit('user-joined', {
    userId: socket.user._id,
    userName: socket.user.name
  });
});
```

---

## Audio Quality Optimizations

### 1. Audio Constraints
```javascript
const audioConstraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000,
    channelCount: 1,  // Mono for voice
    latency: 0,       // Minimize latency
    volume: 1.0
  }
};
```

### 2. Peer Connection Configuration
```javascript
const config = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ],
  iceCandidatePoolSize: 10,
  bundlePolicy: 'max-bundle',
  rtcpMuxPolicy: 'require'
};
```

### 3. Audio Level Detection
```javascript
// Already implemented correctly in useVoiceRoom
const analyser = audioContext.createAnalyser();
analyser.fftSize = 256;
analyser.smoothingTimeConstant = 0.8;

// Get audio level
const dataArray = new Uint8Array(analyser.frequencyBinCount);
analyser.getByteFrequencyData(dataArray);
const average = dataArray.reduce((a, b) => a + b) / dataArray.length / 255;
```

---

## Testing Strategy

### Manual Testing (Required)

1. **Two-User Audio Test**
   - Open 2 browser windows (incognito)
   - Login as different users
   - Join same meeting
   - Speak in window 1, verify audio in window 2
   - Speak in window 2, verify audio in window 1

2. **Mute/Unmute Test**
   - Mute in window 1
   - Speak in window 1
   - Verify no audio in window 2
   - Unmute in window 1
   - Verify audio resumes

3. **Speaking Indicator Test**
   - Speak in window 1
   - Verify speaking indicator shows in window 2
   - Stop speaking
   - Verify indicator disappears

4. **Device Switching Test**
   - Change microphone device
   - Verify audio still works
   - Change speaker device
   - Verify audio output switches

### Automated Testing

```javascript
// Test audio stream creation
test('should create audio stream with correct constraints', async () => {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  });
  
  expect(stream.getAudioTracks().length).toBe(1);
  const track = stream.getAudioTracks()[0];
  expect(track.enabled).toBe(true);
});

// Test peer connection creation
test('should create peer connection with audio track', () => {
  const pc = new RTCPeerConnection(ICE_SERVERS);
  const stream = new MediaStream();
  const track = new MediaStreamTrack();
  
  pc.addTrack(track, stream);
  
  expect(pc.getSenders().length).toBe(1);
});
```

---

## Implementation Priority

1. **HIGH PRIORITY - Audio Playback**
   - Create AudioManager utility
   - Update useVoiceRoom to play remote streams
   - Test with 2 users

2. **HIGH PRIORITY - Event Alignment**
   - Align socket event names
   - Add room management
   - Test signaling flow

3. **MEDIUM PRIORITY - Audio Quality**
   - Verify audio constraints
   - Test echo cancellation
   - Test noise suppression

4. **LOW PRIORITY - Device Management**
   - Enumerate devices
   - Implement device switching
   - Persist device preferences

---

## Success Criteria

- [ ] Audio is audible between 2 users
- [ ] Audio quality is clear (no echo, minimal noise)
- [ ] Mute/unmute works correctly
- [ ] Speaking indicators work
- [ ] Audio continues when users join/leave
- [ ] No audio glitches or dropouts
- [ ] Latency < 150ms

---

## Next Steps

1. Implement AudioManager utility (Task 1.2)
2. Update useVoiceRoom hook with audio playback (Task 1.2)
3. Align socket events (Task 1.2)
4. Test with 2 users (Task 1.2)
5. Add audio level detection UI (Task 1.3)
6. Verify echo cancellation (Task 1.4)
7. Implement device selection (Task 1.5)

---

## References

- [WebRTC API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [RTCPeerConnection](https://developer.mozilla.org/en-US/docs/Web/API/RTCPeerConnection)
- [MediaStream API](https://developer.mozilla.org/en-US/docs/Web/API/MediaStream)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- [getUserMedia Constraints](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia)

