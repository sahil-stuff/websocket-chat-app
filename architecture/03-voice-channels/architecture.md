# Voice Channels - Technical Architecture

## System Overview

Voice Channels provide live audio rooms where multiple participants can join, listen, and speak. The architecture leverages WebRTC for peer-to-peer audio streaming with a Selective Forwarding Unit (SFU) for scalability.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ Room List    │  │ Room View    │  │ Audio Controls│     │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Signaling Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ WebSocket    │  │ REST API     │  │ TURN/STUN    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Media Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ WebRTC SFU   │  │ Recording    │  │ Transcription│      │
│  │ (mediasoup)  │  │ Service      │  │ Service      │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Data Layer                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ MongoDB      │  │ Redis        │  │ S3 Storage   │      │
│  │ (Rooms)      │  │ (Sessions)   │  │ (Recordings) │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Room Service

**Responsibilities**:
- Room CRUD operations
- Participant management
- Role assignment (host, moderator, speaker, listener)
- Scheduling

**Key Methods**:
```javascript
class RoomService {
  async createRoom(userId, data)
  async updateRoom(roomId, userId, data)
  async deleteRoom(roomId, userId)
  async getRoom(roomId)
  async listActiveRooms(filters)
  async scheduleRoom(userId, data, scheduledFor)
  async startRoom(roomId, userId)
  async endRoom(roomId, userId)
  async joinRoom(roomId, userId, role)
  async leaveRoom(roomId, userId)
}
```

### 2. WebRTC Service (mediasoup)

**Responsibilities**:
- WebRTC signaling
- Media routing (SFU)
- Audio quality management
- Network adaptation

**Architecture**:
```javascript
// mediasoup setup
const worker = await mediasoup.createWorker({
  logLevel: 'warn',
  rtcMinPort: 10000,
  rtcMaxPort: 10100
});

const router = await worker.createRouter({
  mediaCodecs: [
    {
      kind: 'audio',
      mimeType: 'audio/opus',
      clockRate: 48000,
      channels: 2
    }
  ]
});

// For each participant
const transport = await router.createWebRtcTransport({
  listenIps: [{ ip: '0.0.0.0', announcedIp: 'YOUR_PUBLIC_IP' }],
  enableUdp: true,
  enableTcp: true,
  preferUdp: true
});
```

### 3. Recording Service

**Responsibilities**:
- Record audio streams
- Mix multiple speakers
- Generate MP3/WAV files
- Upload to S3

**Implementation**:
```javascript
class RecordingService {
  async startRecording(roomId)
  async stopRecording(roomId)
  async mixAudioStreams(streams)
  async uploadRecording(roomId, audioBuffer)
  async getRecording(roomId)
}
```

### 4. Transcription Service

**Responsibilities**:
- Convert audio to text
- Speaker identification
- Timestamp generation
- Export formats (TXT, SRT, VTT)

**Integration**:
```javascript
// Using OpenAI Whisper API
async function transcribeAudio(audioUrl) {
  const response = await openai.audio.transcriptions.create({
    file: fs.createReadStream(audioUrl),
    model: 'whisper-1',
    language: 'en',
    response_format: 'verbose_json',
    timestamp_granularities: ['word']
  });
  
  return response;
}
```

### 5. Raise Hand Service

**Responsibilities**:
- Queue management
- Approval workflow
- Notification system

**Key Methods**:
```javascript
class RaiseHandService {
  async raiseHand(roomId, userId)
  async lowerHand(roomId, userId)
  async approveRequest(roomId, userId, requesterId)
  async rejectRequest(roomId, userId, requesterId)
  async getQueue(roomId)
}
```

## Data Flow

### Join Room Flow

```
1. User clicks "Join Room"
   ↓
2. Client sends join request via WebSocket
   ↓
3. Server validates permissions
   ↓
4. Server creates WebRTC transport
   ↓
5. Server sends transport parameters to client
   ↓
6. Client connects transport
   ↓
7. If speaker: Client produces audio
   If listener: Client consumes audio from speakers
   ↓
8. Server broadcasts participant list update
```

### Raise Hand Flow

```
1. Listener clicks "Raise Hand"
   ↓
2. Server adds to raise hand queue
   ↓
3. Server notifies host/moderators
   ↓
4. Host approves request
   ↓
5. Server promotes listener to speaker
   ↓
6. Server sends WebRTC producer parameters
   ↓
7. User starts producing audio
   ↓
8. Other participants start consuming audio
```

### Recording Flow

```
1. Host starts recording
   ↓
2. Server creates recording session
   ↓
3. Server captures all speaker audio streams
   ↓
4. Server mixes streams in real-time
   ↓
5. Server writes to temporary file
   ↓
6. Host stops recording
   ↓
7. Server finalizes audio file
   ↓
8. Server uploads to S3
   ↓
9. Server generates transcript (async)
   ↓
10. Server notifies host when ready
```

## Scalability Considerations

### 1. Media Server Scaling

**Problem**: Single server can handle ~100-200 participants

**Solution**:
- Deploy multiple mediasoup workers
- Use Redis for worker discovery
- Route participants to least-loaded worker
- Implement worker failover

```javascript
// Worker pool management
class WorkerPool {
  constructor() {
    this.workers = [];
    this.currentIndex = 0;
  }
  
  async initialize(numWorkers = 4) {
    for (let i = 0; i < numWorkers; i++) {
      const worker = await mediasoup.createWorker();
      this.workers.push(worker);
    }
  }
  
  getNextWorker() {
    const worker = this.workers[this.currentIndex];
    this.currentIndex = (this.currentIndex + 1) % this.workers.length;
    return worker;
  }
}
```

### 2. Geographic Distribution

**Problem**: High latency for global users

**Solution**:
- Deploy media servers in multiple regions
- Route users to nearest server
- Use GeoDNS for routing

### 3. Recording Storage

**Problem**: Large audio files consume storage

**Solution**:
- Compress audio (Opus codec)
- Use S3 lifecycle policies
- Archive old recordings to Glacier
- Implement retention policies

## Security Considerations

### 1. Access Control

```javascript
async function canJoinRoom(userId, roomId) {
  const room = await VoiceRoom.findById(roomId);
  
  // Public room
  if (room.isPublic) return true;
  
  // Private room - check if invited
  if (room.invitedUsers.includes(userId)) return true;
  
  // Check if user is participant
  if (room.participants.includes(userId)) return true;
  
  return false;
}
```

### 2. DTLS/SRTP Encryption

All WebRTC connections use:
- DTLS for key exchange
- SRTP for media encryption
- End-to-end encryption option

### 3. Rate Limiting

```javascript
// Limit room creation
const createRoomLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5, // 5 rooms per hour
  keyGenerator: (req) => req.user.id
});

// Limit raise hand requests
const raiseHandLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 3, // 3 requests per minute
  keyGenerator: (req) => req.user.id
});
```

## Performance Optimization

### 1. Audio Quality Adaptation

```javascript
// Adaptive bitrate based on network
function adjustBitrate(networkQuality) {
  switch (networkQuality) {
    case 'excellent':
      return 128000; // 128 kbps
    case 'good':
      return 64000;  // 64 kbps
    case 'poor':
      return 32000;  // 32 kbps
    default:
      return 48000;  // 48 kbps
  }
}
```

### 2. Echo Cancellation

```javascript
// Client-side audio constraints
const audioConstraints = {
  audio: {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    sampleRate: 48000,
    channelCount: 1
  }
};
```

### 3. Caching

```javascript
// Cache active rooms
const activeRooms = await cache.get('voice:active_rooms', async () => {
  return await VoiceRoom.find({ status: 'live' }).lean();
}, { ttl: 60 }); // 1 minute cache
```

## Monitoring & Observability

### Key Metrics

```javascript
// Application metrics
metrics.gauge('voice_rooms.active', activeRoomCount);
metrics.gauge('voice_rooms.participants', totalParticipants);
metrics.histogram('voice_rooms.duration', roomDuration);
metrics.counter('voice_rooms.created', 1);

// Media metrics
metrics.gauge('webrtc.connections', connectionCount);
metrics.histogram('webrtc.latency', latencyMs);
metrics.counter('webrtc.packet_loss', packetLoss);
metrics.gauge('webrtc.bitrate', bitrateKbps);
```

### Logging

```javascript
logger.info('Room created', {
  roomId,
  hostId,
  isPublic: room.isPublic,
  scheduledFor: room.scheduledFor
});

logger.warn('High packet loss detected', {
  roomId,
  userId,
  packetLoss: '15%'
});

logger.error('WebRTC connection failed', {
  roomId,
  userId,
  error: error.message
});
```

## Deployment Considerations

### Environment Variables

```bash
# Media server
MEDIASOUP_LISTEN_IP=0.0.0.0
MEDIASOUP_ANNOUNCED_IP=YOUR_PUBLIC_IP
MEDIASOUP_MIN_PORT=10000
MEDIASOUP_MAX_PORT=10100

# TURN/STUN servers
TURN_SERVER_URL=turn:turn.example.com:3478
TURN_USERNAME=username
TURN_CREDENTIAL=password
STUN_SERVER_URL=stun:stun.example.com:3478

# Recording
RECORDING_ENABLED=true
RECORDING_STORAGE=s3
S3_BUCKET=voice-recordings

# Transcription
TRANSCRIPTION_ENABLED=true
OPENAI_API_KEY=sk-...
```

### Infrastructure Requirements

**Minimum**:
- 2 vCPU, 4GB RAM
- 100 Mbps network
- 50GB storage

**Recommended** (100 participants):
- 4 vCPU, 8GB RAM
- 1 Gbps network
- 200GB storage

**Enterprise** (500+ participants):
- 8+ vCPU, 16GB+ RAM
- 10 Gbps network
- 1TB+ storage
- Multiple servers with load balancing

---

**Next Steps**: Review [Data Models](./data-models.md) for database schemas
