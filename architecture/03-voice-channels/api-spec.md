# Voice Channels - API Specification

## Base URL

```
Production: https://websocket-chat-app-x7xr.onrender.com/api
Development: http://localhost:5000/api
```

## Authentication

All endpoints require JWT authentication via Bearer token.

## Voice Room Endpoints

### Create Voice Room

```http
POST /api/voice-rooms
```

**Request Body:**
```json
{
  "name": "Tech Talk Tuesday",
  "topic": "AI and Machine Learning",
  "description": "Weekly discussion about AI trends",
  "isPublic": true,
  "speakerLimit": 10,
  "listenerLimit": 1000,
  "scheduledFor": "2025-02-05T19:00:00Z",
  "allowRaiseHand": true,
  "category": "technology"
}
```

**Response:** `201 Created`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Tech Talk Tuesday",
    "topic": "AI and Machine Learning",
    "host": {
      "_id": "65a1b2c3d4e5f6g7h8i9j0k2",
      "name": "John Doe",
      "handle": "johndoe"
    },
    "status": "scheduled",
    "scheduledFor": "2025-02-05T19:00:00Z",
    "speakerCount": 0,
    "listenerCount": 0
  }
}
```

### Get Voice Room

```http
GET /api/voice-rooms/:id
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "name": "Tech Talk Tuesday",
    "topic": "AI and Machine Learning",
    "host": {...},
    "speakers": [...],
    "listeners": [...],
    "status": "live",
    "startedAt": "2025-02-05T19:00:00Z",
    "speakerCount": 5,
    "listenerCount": 150,
    "peakListeners": 200,
    "isRecording": true
  }
}
```

### List Active Rooms

```http
GET /api/voice-rooms
```

**Query Parameters:**
- `status` - Filter by status (live, scheduled, ended)
- `category` - Filter by category
- `page` - Page number
- `limit` - Items per page

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "rooms": [...],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 45,
      "pages": 3
    }
  }
}
```

### Start Room

```http
POST /api/voice-rooms/:id/start
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "status": "live",
    "startedAt": "2025-02-05T19:00:00Z"
  }
}
```

### End Room

```http
POST /api/voice-rooms/:id/end
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k1",
    "status": "ended",
    "endedAt": "2025-02-05T20:30:00Z",
    "duration": 5400,
    "peakListeners": 250
  }
}
```

## Participant Endpoints

### Join Room

```http
POST /api/voice-rooms/:id/join
```

**Request Body:**
```json
{
  "role": "listener"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "roomId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "role": "listener",
    "webrtcParams": {
      "routerRtpCapabilities": {...}
    }
  }
}
```

### Leave Room

```http
POST /api/voice-rooms/:id/leave
```

**Response:** `200 OK`

### Raise Hand

```http
POST /api/voice-rooms/:id/raise-hand
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "_id": "65a1b2c3d4e5f6g7h8i9j0k3",
    "room": "65a1b2c3d4e5f6g7h8i9j0k1",
    "user": "65a1b2c3d4e5f6g7h8i9j0k2",
    "status": "pending",
    "raisedAt": "2025-02-05T19:15:00Z"
  }
}
```

### Approve Speaker Request

```http
POST /api/voice-rooms/:id/approve-speaker
```

**Request Body:**
```json
{
  "userId": "65a1b2c3d4e5f6g7h8i9j0k2"
}
```

**Response:** `200 OK`

### Promote to Speaker

```http
POST /api/voice-rooms/:id/promote
```

**Request Body:**
```json
{
  "userId": "65a1b2c3d4e5f6g7h8i9j0k2"
}
```

**Response:** `200 OK`

### Demote to Listener

```http
POST /api/voice-rooms/:id/demote
```

**Request Body:**
```json
{
  "userId": "65a1b2c3d4e5f6g7h8i9j0k2"
}
```

**Response:** `200 OK`

### Remove Participant

```http
POST /api/voice-rooms/:id/remove
```

**Request Body:**
```json
{
  "userId": "65a1b2c3d4e5f6g7h8i9j0k2",
  "reason": "Violation of community guidelines"
}
```

**Response:** `200 OK`

## Recording Endpoints

### Start Recording

```http
POST /api/voice-rooms/:id/recording/start
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Recording started"
}
```

### Stop Recording

```http
POST /api/voice-rooms/:id/recording/stop
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "recordingUrl": "https://s3.amazonaws.com/recordings/...",
    "duration": 5400,
    "size": 52428800
  }
}
```

### Get Recording

```http
GET /api/voice-rooms/:id/recording
```

**Response:** `200 OK`
```json
{
  "success": true,
  "data": {
    "url": "https://s3.amazonaws.com/recordings/...",
    "duration": 5400,
    "size": 52428800,
    "format": "mp3",
    "transcriptUrl": "https://s3.amazonaws.com/transcripts/...",
    "transcriptStatus": "completed"
  }
}
```

### Download Recording

```http
GET /api/voice-rooms/:id/recording/download
```

**Response:** `302 Redirect` to S3 signed URL

## WebSocket Events

### Client → Server

#### Join Room
```javascript
socket.emit('voice:join', {
  roomId: '65a1b2c3d4e5f6g7h8i9j0k1',
  role: 'listener'
});
```

#### Create WebRTC Transport
```javascript
socket.emit('voice:createTransport', {
  roomId: '65a1b2c3d4e5f6g7h8i9j0k1',
  direction: 'send' // or 'receive'
});
```

#### Connect Transport
```javascript
socket.emit('voice:connectTransport', {
  transportId: 'transport-id',
  dtlsParameters: {...}
});
```

#### Produce Audio
```javascript
socket.emit('voice:produce', {
  transportId: 'transport-id',
  kind: 'audio',
  rtpParameters: {...}
});
```

#### Consume Audio
```javascript
socket.emit('voice:consume', {
  producerId: 'producer-id'
});
```

#### Raise Hand
```javascript
socket.emit('voice:raiseHand', {
  roomId: '65a1b2c3d4e5f6g7h8i9j0k1'
});
```

#### Lower Hand
```javascript
socket.emit('voice:lowerHand', {
  roomId: '65a1b2c3d4e5f6g7h8i9j0k1'
});
```

### Server → Client

#### Room Updated
```javascript
socket.on('voice:roomUpdated', (data) => {
  // data = { roomId, speakers, listeners, status }
});
```

#### Speaker Joined
```javascript
socket.on('voice:speakerJoined', (data) => {
  // data = { roomId, user, producerId }
});
```

#### Speaker Left
```javascript
socket.on('voice:speakerLeft', (data) => {
  // data = { roomId, userId }
});
```

#### Hand Raised
```javascript
socket.on('voice:handRaised', (data) => {
  // data = { roomId, user, requestId }
});
```

#### New Producer
```javascript
socket.on('voice:newProducer', (data) => {
  // data = { producerId, userId }
});
```

#### Producer Closed
```javascript
socket.on('voice:producerClosed', (data) => {
  // data = { producerId }
});
```

## Rate Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| Create Room | 5 | 1 hour |
| Join Room | 20 | 1 minute |
| Raise Hand | 3 | 1 minute |
| Start Recording | 10 | 1 hour |

## Error Responses

```json
{
  "success": false,
  "error": {
    "code": "ROOM_FULL",
    "message": "Room has reached maximum capacity",
    "details": {
      "currentCount": 1000,
      "limit": 1000
    }
  }
}
```

### Error Codes

- `ROOM_NOT_FOUND` - Room doesn't exist
- `ROOM_FULL` - Room at capacity
- `NOT_AUTHORIZED` - User not allowed
- `SPEAKER_LIMIT_REACHED` - Too many speakers
- `ALREADY_IN_ROOM` - User already joined
- `INVALID_ROLE` - Invalid role specified
- `RECORDING_FAILED` - Recording error

---

**Next Steps**: Review implementation roadmap
