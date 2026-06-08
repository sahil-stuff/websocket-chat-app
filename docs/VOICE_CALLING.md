# Voice Calling System

## Overview

One-to-one voice calls using WebRTC peer connections with Socket.IO signaling. Features include real-time audio with echo cancellation, connection quality monitoring, call duration tracking, missed call handling, and call history in chat.

---

## Architecture

```
Caller (Browser)                    Server (Socket.IO)                 Receiver (Browser)
├── WebRTCService                   ├── callHandlers.js                ├── WebRTCService
├── useWebRTC hook                  ├── CallLog model                  ├── useWebRTC hook
├── VoiceCall page                  ├── callMessageHelper.js           ├── IncomingCall modal
├── CallContext                     └── ICE server config              ├── VoiceCall page
└── webrtc.js config                                                   └── CallContext
```

### Signaling Flow
```
Caller                          Server                          Receiver
  │                               │                               │
  ├── call:initiate ─────────────>│                               │
  │                               ├── call:incoming ─────────────>│
  │                               │                               │
  │                               │<── call:accept ──────────────┤
  │<── call:accepted ─────────────┤                               │
  │                               │                               │
  ├── call:offer ────────────────>│── call:offer ────────────────>│
  │<── call:answer ───────────────│<── call:answer ──────────────┤
  │                               │                               │
  ├── call:ice-candidate ────────>│── call:ice-candidate ────────>│
  │<── call:ice-candidate ────────│<── call:ice-candidate ───────┤
  │                               │                               │
  │  🎵 Audio Connected 🎵        │                               │
  │                               │                               │
  ├── call:end ──────────────────>│── call:ended ────────────────>│
  └───────────────────────────────┴───────────────────────────────┘
```

---

## Data Models

### CallLog Schema

| Field | Type | Description |
|-------|------|-------------|
| `caller` | ObjectId | User who initiated |
| `receiver` | ObjectId | User being called |
| `type` | String | `voice`, `video`, `group_voice`, `group_video`, `screen_share` |
| `status` | String | `initiated` → `ringing` → `answered` → `ongoing` → `ended` |
| `initiatedAt` | Date | Call start timestamp |
| `ringingAt` | Date | When recipient's phone rang |
| `answeredAt` | Date | When call was accepted |
| `endedAt` | Date | Call termination time |
| `duration` | Number | Call length in seconds |
| `ringDuration` | Number | Time spent ringing |
| `endReason` | String | `completed`, `no_answer`, `declined`, `failed`, `busy`, `cancelled` |
| `endedBy` | ObjectId | Who ended the call |
| `participants` | Array | `[{ user, joinedAt, leftAt, duration, status }]` |
| `chatId` | ObjectId | Associated chat (for call messages) |
| `qualityMetrics` | Object | `{ averageRating, videoQuality, audioQuality, connectionQuality }` |
| `networkStats` | Object | `{ averageBitrate, packetLoss, jitter, latency, reconnections }` |
| `mediaStats` | Object | `{ videoEnabled, audioEnabled, codecs, resolution, frameRate }` |
| `encryption` | Object | `{ enabled: true (DTLS-SRTP), verified }` |

### MissedCall Schema

| Field | Type | Description |
|-------|------|-------------|
| `from` | ObjectId | Caller |
| `to` | ObjectId | Recipient |
| `type` | String | `audio` or `video` |
| `timestamp` | Date | When call was missed |
| `read` | Boolean | Whether user saw notification |

---

## WebSocket Events

### Call Lifecycle

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `call:initiate` | Client→Server | `{ recipientId, callType, recipientInfo, chatId }` | Start call |
| `call:incoming` | Server→Client | `{ callId, callerId, callerName, callerAvatar, callType, chatId, timestamp }` | Notify recipient |
| `call:accept` | Client→Server | `{ callId }` | Accept incoming call |
| `call:accepted` | Server→Client | `{ callId, acceptedBy, timestamp }` | Confirm acceptance |
| `call:reject` | Client→Server | `{ callId, reason }` | Decline call |
| `call:end` | Client→Server | `{ callId }` | Terminate call |
| `call:ended` | Server→Client | `{ callId, reason, duration, endedBy, timestamp }` | Call terminated |
| `call:cancelled` | Server→Client | `{ callId, reason, message }` | Call cancelled (glare) |

### WebRTC Signaling

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `call:join` | Client→Server | `{ callId }` | Join call room |
| `call:leave` | Client→Server | `{ callId }` | Leave call room |
| `call:offer` | Relay | `{ callId, offer, to }` | SDP offer |
| `call:answer` | Relay | `{ callId, answer, to }` | SDP answer |
| `call:ice-candidate` | Relay | `{ callId, candidate, to }` | ICE candidate |
| `call:user-joined` | Server→Client | `{ userId, userName }` | Peer joined room |
| `call:user-left` | Server→Client | `{ userId }` | Peer left room |

### Media Controls

| Event | Direction | Payload | Description |
|-------|-----------|---------|-------------|
| `call:toggle-audio` | Client→Server | `{ callId, enabled }` | Mute/unmute |
| `call:audio-toggled` | Server→Client | `{ callId, userId, enabled }` | Audio state changed |

---

## ICE Server Configuration

### Backend (`src/config/webrtc.js`)
```javascript
STUN Servers:
  - stun:stun.l.google.com:19302
  - stun:stun1.l.google.com:19302
  - stun:stun2.l.google.com:19302

TURN Server (optional, from env):
  - URL: process.env.TURN_SERVER_URL
  - Username: process.env.TURN_USERNAME
  - Credential: process.env.TURN_CREDENTIAL

ICE Candidate Pool Size: 5
ICE Transport Policy: "all" (or "relay" from env)
```

### Frontend (`client/src/config/webrtc.js`)
```javascript
STUN Servers:
  - stun:stun.l.google.com:19302 (+ fallbacks)

TURN Server (optional, from env):
  - URL: import.meta.env.VITE_TURN_SERVER_URL
  - Username: import.meta.env.VITE_TURN_USERNAME
  - Credential: import.meta.env.VITE_TURN_CREDENTIAL

ICE Candidate Pool Size: 10
```

---

## Audio Processing

### Media Constraints
```javascript
{
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000,
    channelCount: 1
  }
}
```

### Enhanced Audio Pipeline (Web Audio API)
1. **High-Pass Filter** (85Hz) — removes low-frequency rumble
2. **Dynamics Compressor** — prevents audio clipping
3. **Echo Cancellation** — removes speaker audio from mic
4. **Noise Suppression** — reduces background noise
5. **Auto Gain Control** — normalizes microphone levels
6. **Voice Activity Detection** — detects when user is speaking

---

## Call Scenarios

### Successful Call
1. Caller clicks phone icon in ChatWindow header
2. Frontend emits `call:initiate` with recipientId and callType
3. Server creates CallLog (status: `ringing`), starts 60s timeout
4. Server emits `call:incoming` to recipient
5. Recipient sees IncomingCall modal with ringtone
6. Recipient clicks Accept → emits `call:accept`
7. Server updates CallLog (status: `answered`), clears timeout
8. Both navigate to `/call/:callId` (VoiceCall page)
9. Both join call room, exchange WebRTC offer/answer/ICE
10. Audio connection established, duration counter starts
11. Either party clicks End → emits `call:end`
12. Server updates CallLog (status: `ended`, duration calculated)
13. Server creates call message in chat: "Voice call (2m 30s)"
14. Both navigate back to chat

### Missed Call (No Answer — 60s Timeout)
1. Call rings for 60 seconds
2. Server timeout fires → CallLog status: `missed`, endReason: `no_answer`
3. Server emits `call:ended` with reason `no_answer`
4. Call message created: "Missed voice call"
5. MissedCall notification created

### Declined Call
1. Recipient clicks Decline → emits `call:reject` with reason: `declined`
2. Server updates CallLog status: `declined`
3. Server emits `call:ended` to both
4. Call message: "Voice call declined"

### Recipient Offline
1. Server checks recipient's socket connection
2. If offline → CallLog status: `missed` immediately
3. Caller notified: recipient unavailable
4. Call message: "Missed voice call"

### Glare (Simultaneous Calls)
1. User A calls User B at the exact same time User B calls User A
2. Server detects overlapping calls between same pair
3. Deterministic winner: lower userId wins
4. Losing call cancelled with reason: `glare`
5. Winning call proceeds normally

---

## Frontend Components

### IncomingCall Modal (`components/call/IncomingCall.jsx`)
- Full-screen overlay with caller info
- Caller's avatar (128px), name, call type badge
- Accept button (green, pulsing animation)
- Decline button (red)
- Ringtone playback
- Routes to `/call/:callId` on accept

### VoiceCall Page (`pages/VoiceCall.jsx`)
- Other user's avatar and name
- Connection status text
- Real-time call duration counter (MM:SS)
- Connection quality indicator:
  - Green = Excellent
  - Yellow = Fair
  - Red = Poor
- Network type display (4g, wifi, etc.)
- Audio level visualizer bar (green→blue gradient)
- Controls:
  - **Mute/Unmute** (mic icon, red when muted with pulse)
  - **Speaker toggle** (speaker icon)
  - **End call** (red phone icon)

### CallMessage (`components/chat/CallMessage.jsx`)
- Displays in chat thread as special message type
- Visual indicators:
  - Red X icon: Missed/Declined
  - Green checkmark: Completed (↙ incoming, ↗ outgoing)
- Shows formatted duration: "2m 30s"
- Color-coded: Red for missed/declined, Green for completed

---

## State Management

### CallContext (React Context)
```javascript
{
  incomingCall: null | { callId, callerId, callerName, callerAvatar, callType, chatId },
  activeCall: null | { callId, recipientId, callType, status },
  socketReady: boolean
}

// Functions:
initiateCall(recipientId, callType, recipientInfo)
acceptCall(call)
declineCall(call)
endCall(callId)
```

### useWebRTC Hook State
```javascript
{
  localStream: MediaStream | null,
  remoteStream: MediaStream | null,
  isAudioEnabled: boolean,
  isSpeakerEnabled: boolean,
  callStatus: 'connecting' | 'connected' | 'failed' | 'disconnected' | 'reconnecting',
  connectionQuality: 'good' | 'fair' | 'poor',
  audioLevel: 0-100,
  networkType: '4g' | '3g' | 'wifi' | 'unknown'
}
```

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| Microphone permission denied | User-friendly error message, call not initiated |
| Microphone already in use | Toast notification, suggest closing other apps |
| Network disconnection | Auto-reconnect (max 5 attempts, exponential backoff) |
| ICE connection failure | Retry with TURN relay, notify user |
| Peer connection timeout | End call, show error banner |
| Server unreachable | Show offline state, retry on reconnect |

---

## Call Duration Formatting

```javascript
// Duration stored in seconds, formatted for display:
< 60s     → "0:45"
1-59 min  → "2m 30s"
60+ min   → "1h 5m"
```

---

## Key File Paths

### Backend
- **Model**: `src/models/CallLog.js`, `src/models/MissedCall.js`
- **Routes**: `src/routes/call.routes.js`
- **WebSocket**: `src/websocket/callHandlers.js`
- **Config**: `src/config/webrtc.js`
- **Utility**: `src/utils/callMessageHelper.js`

### Frontend
- **Page**: `client/src/pages/VoiceCall.jsx`
- **Components**: `client/src/components/call/IncomingCall.jsx`, `client/src/components/chat/CallMessage.jsx`
- **Context**: `client/src/contexts/CallContext.jsx`
- **Service**: `client/src/services/webrtc/WebRTCService.js`
- **Hooks**: `client/src/hooks/useWebRTC.js`, `client/src/hooks/useWebRTC.enhanced.js`
- **Config**: `client/src/config/webrtc.js`

---

## Environment Variables

### Backend (Render)
| Variable | Description |
|----------|-------------|
| `TURN_SERVER_URL` | TURN relay server URL |
| `TURN_USERNAME` | TURN credentials |
| `TURN_CREDENTIAL` | TURN credentials |

### Frontend (Vercel)
| Variable | Description |
|----------|-------------|
| `VITE_TURN_SERVER_URL` | TURN relay server URL |
| `VITE_TURN_USERNAME` | TURN credentials |
| `VITE_TURN_CREDENTIAL` | TURN credentials |
