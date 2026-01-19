# VoiceRoom Backend Integration Guide

## Socket.io Event Handlers Required

The VoiceRoom component expects the following socket.io events to be handled on the backend.

### Server-Side Event Handlers

#### 1. `voice-room:join`
**Client Sends:**
```javascript
{
  channelId: string,
  userId: string,
  userName: string
}
```

**Server Should:**
1. Add user to the channel room
2. Track user in channel participants
3. Send existing users list to the joining user
4. Broadcast to others that new user joined

**Server Emits to Joining User:**
```javascript
socket.emit('voice-room:existing-users', {
  users: [
    { userId, socketId, userName, isMuted }
  ]
});
```

**Server Broadcasts to Others:**
```javascript
socket.to(channelId).emit('voice-room:user-joined', {
  userId,
  socketId: socket.id,
  userName
});
```

---

#### 2. `voice-room:leave`
**Client Sends:**
```javascript
{
  channelId: string,
  userId: string
}
```

**Server Should:**
1. Remove user from channel participants
2. Broadcast to others that user left
3. Clean up any channel-specific data

**Server Broadcasts:**
```javascript
socket.to(channelId).emit('voice-room:user-left', {
  userId,
  socketId: socket.id
});
```

---

#### 3. `voice-room:offer`
**Client Sends:**
```javascript
{
  channelId: string,
  targetUserId: string,
  offer: RTCSessionDescription,
  from: string (userId)
}
```

**Server Should:**
1. Find target user's socket
2. Forward the offer to target user

**Server Emits to Target:**
```javascript
io.to(targetSocketId).emit('voice-room:offer', {
  from: fromUserId,
  fromSocketId: socket.id,
  offer
});
```

---

#### 4. `voice-room:answer`
**Client Sends:**
```javascript
{
  channelId: string,
  targetUserId: string,
  answer: RTCSessionDescription,
  from: string (userId)
}
```

**Server Should:**
1. Find target user's socket
2. Forward the answer to target user

**Server Emits to Target:**
```javascript
io.to(targetSocketId).emit('voice-room:answer', {
  from: fromUserId,
  fromSocketId: socket.id,
  answer
});
```

---

#### 5. `voice-room:ice-candidate`
**Client Sends:**
```javascript
{
  channelId: string,
  targetUserId: string,
  candidate: RTCIceCandidate,
  from: string (userId)
}
```

**Server Should:**
1. Find target user's socket
2. Forward ICE candidate to target user

**Server Emits to Target:**
```javascript
io.to(targetSocketId).emit('voice-room:ice-candidate', {
  from: fromUserId,
  fromSocketId: socket.id,
  candidate
});
```

---

#### 6. `voice-room:user-muted`
**Client Sends:**
```javascript
{
  channelId: string,
  userId: string,
  isMuted: boolean
}
```

**Server Should:**
1. Update user's muted state
2. Broadcast to all users in channel

**Server Broadcasts:**
```javascript
socket.to(channelId).emit('voice-room:user-muted', {
  userId,
  isMuted
});
```

---

#### 7. Handle Disconnect
**When User Disconnects:**

**Server Should:**
```javascript
socket.on('disconnect', () => {
  // Find all channels user was in
  const channels = getUserChannels(socket.id);
  
  channels.forEach(channelId => {
    // Notify others
    socket.to(channelId).emit('voice-room:user-left', {
      userId: socket.userId,
      socketId: socket.id
    });
    
    // Clean up
    removeUserFromChannel(channelId, socket.userId);
  });
});
```

---

## Complete Server Implementation Example

```javascript
// server/socket/voiceRoomHandlers.js

const channelParticipants = new Map(); // channelId -> Set of { userId, socketId, userName, isMuted }

function setupVoiceRoomHandlers(io, socket) {
  
  // Join voice room
  socket.on('voice-room:join', async ({ channelId, userId, userName }) => {
    console.log(`${userName} joining voice channel ${channelId}`);
    
    // Join socket room
    socket.join(channelId);
    
    // Get existing participants
    if (!channelParticipants.has(channelId)) {
      channelParticipants.set(channelId, new Set());
    }
    
    const participants = channelParticipants.get(channelId);
    const existingUsers = Array.from(participants).map(p => ({
      userId: p.userId,
      socketId: p.socketId,
      userName: p.userName,
      isMuted: p.isMuted
    }));
    
    // Send existing users to joining user
    socket.emit('voice-room:existing-users', { users: existingUsers });
    
    // Add user to participants
    participants.add({
      userId,
      socketId: socket.id,
      userName,
      isMuted: false
    });
    
    // Store channel in socket data
    socket.channelId = channelId;
    socket.userId = userId;
    
    // Notify others
    socket.to(channelId).emit('voice-room:user-joined', {
      userId,
      socketId: socket.id,
      userName
    });
  });
  
  // Leave voice room
  socket.on('voice-room:leave', ({ channelId, userId }) => {
    console.log(`${userId} leaving voice channel ${channelId}`);
    
    socket.leave(channelId);
    
    // Remove from participants
    if (channelParticipants.has(channelId)) {
      const participants = channelParticipants.get(channelId);
      participants.forEach(p => {
        if (p.userId === userId) {
          participants.delete(p);
        }
      });
    }
    
    // Notify others
    socket.to(channelId).emit('voice-room:user-left', {
      userId,
      socketId: socket.id
    });
  });
  
  // WebRTC Signaling - Offer
  socket.on('voice-room:offer', ({ channelId, targetUserId, offer, from }) => {
    // Find target user's socket
    const participants = channelParticipants.get(channelId);
    if (!participants) return;
    
    const targetUser = Array.from(participants).find(p => p.userId === targetUserId);
    if (!targetUser) return;
    
    io.to(targetUser.socketId).emit('voice-room:offer', {
      from,
      fromSocketId: socket.id,
      offer
    });
  });
  
  // WebRTC Signaling - Answer
  socket.on('voice-room:answer', ({ channelId, targetUserId, answer, from }) => {
    const participants = channelParticipants.get(channelId);
    if (!participants) return;
    
    const targetUser = Array.from(participants).find(p => p.userId === targetUserId);
    if (!targetUser) return;
    
    io.to(targetUser.socketId).emit('voice-room:answer', {
      from,
      fromSocketId: socket.id,
      answer
    });
  });
  
  // WebRTC Signaling - ICE Candidate
  socket.on('voice-room:ice-candidate', ({ channelId, targetUserId, candidate, from }) => {
    const participants = channelParticipants.get(channelId);
    if (!participants) return;
    
    const targetUser = Array.from(participants).find(p => p.userId === targetUserId);
    if (!targetUser) return;
    
    io.to(targetUser.socketId).emit('voice-room:ice-candidate', {
      from,
      fromSocketId: socket.id,
      candidate
    });
  });
  
  // User muted/unmuted
  socket.on('voice-room:user-muted', ({ channelId, userId, isMuted }) => {
    // Update participant state
    const participants = channelParticipants.get(channelId);
    if (participants) {
      participants.forEach(p => {
        if (p.userId === userId) {
          p.isMuted = isMuted;
        }
      });
    }
    
    // Broadcast to others
    socket.to(channelId).emit('voice-room:user-muted', {
      userId,
      isMuted
    });
  });
  
  // Handle disconnect
  socket.on('disconnect', () => {
    const channelId = socket.channelId;
    const userId = socket.userId;
    
    if (!channelId || !userId) return;
    
    console.log(`${userId} disconnected from voice channel ${channelId}`);
    
    // Remove from participants
    if (channelParticipants.has(channelId)) {
      const participants = channelParticipants.get(channelId);
      participants.forEach(p => {
        if (p.userId === userId) {
          participants.delete(p);
        }
      });
    }
    
    // Notify others
    socket.to(channelId).emit('voice-room:user-left', {
      userId,
      socketId: socket.id
    });
  });
}

module.exports = setupVoiceRoomHandlers;
```

---

## REST API Endpoint Required

### GET `/api/voice-channels/:channelId`

**Headers:**
```
Authorization: Bearer [JWT_TOKEN]
```

**Response:**
```json
{
  "success": true,
  "channel": {
    "_id": "channel_id",
    "name": "General Voice",
    "description": "Main voice channel",
    "createdBy": "user_id",
    "participants": [
      {
        "userId": "user_id",
        "handle": "username",
        "joinedAt": "2026-01-15T10:00:00Z"
      }
    ],
    "createdAt": "2026-01-15T09:00:00Z"
  }
}
```

**Example Implementation:**
```javascript
// routes/voiceChannels.js
router.get('/:channelId', authenticateToken, async (req, res) => {
  try {
    const channel = await VoiceChannel.findById(req.params.channelId)
      .populate('createdBy', 'name handle')
      .populate('participants.userId', 'name handle');
    
    if (!channel) {
      return res.status(404).json({
        success: false,
        message: 'Voice channel not found'
      });
    }
    
    res.json({
      success: true,
      channel
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});
```

---

## Server Setup

### 1. Register Voice Room Handlers

**In your main socket.io setup:**
```javascript
// server/index.js or server/socket.js

const setupVoiceRoomHandlers = require('./socket/voiceRoomHandlers');

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // Register voice room handlers
  setupVoiceRoomHandlers(io, socket);
  
  // Other handlers...
});
```

### 2. CORS Configuration

**Ensure socket.io CORS is configured:**
```javascript
const io = require('socket.io')(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});
```

### 3. Authentication

**Optional: Authenticate socket connections:**
```javascript
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  
  if (token) {
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
      if (err) return next(new Error('Authentication error'));
      socket.user = decoded;
      next();
    });
  } else {
    next(new Error('Authentication error'));
  }
});
```

---

## Database Schema (MongoDB Example)

```javascript
// models/VoiceChannel.js

const voiceChannelSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  community: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Community'
  },
  participants: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  maxParticipants: {
    type: Number,
    default: 10
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('VoiceChannel', voiceChannelSchema);
```

---

## Testing the Integration

### 1. Start the backend server
```bash
npm run dev
```

### 2. Verify socket.io is running
```
Server listening on port 4000
Socket.io ready
```

### 3. Test socket connection
Use the browser console:
```javascript
const socket = io('http://localhost:4000', {
  auth: { token: localStorage.getItem('token') }
});

socket.on('connect', () => {
  console.log('Connected:', socket.id);
  
  socket.emit('voice-room:join', {
    channelId: 'test-channel',
    userId: 'user123',
    userName: 'Test User'
  });
});

socket.on('voice-room:existing-users', (data) => {
  console.log('Existing users:', data);
});
```

### 4. Test with two browser windows
- Open two windows
- Join same channel
- Verify WebRTC signaling

---

## Troubleshooting

### Issue: "Socket not connected"
- Check backend is running
- Verify CORS configuration
- Check socketService.js is initialized

### Issue: "No audio heard"
- Check microphone permissions
- Verify WebRTC connections established
- Check browser console for errors
- Test with simple audio element

### Issue: "Participants not showing"
- Verify socket events are being received
- Check channelParticipants Map is updating
- Console.log in event handlers

### Issue: "ICE connection failed"
- Check STUN server configuration
- May need TURN server for restrictive networks
- Verify firewall/NAT settings

---

## Production Considerations

### 1. TURN Server
For production, add TURN servers:
```javascript
const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    {
      urls: 'turn:your-turn-server.com:3478',
      username: 'user',
      credential: 'pass'
    }
  ]
};
```

### 2. Rate Limiting
Limit socket event emissions to prevent abuse

### 3. Max Participants
Enforce maximum participants per channel

### 4. Monitoring
Track active channels, participants, and connection quality

### 5. Scalability
Consider using Redis adapter for multi-server deployments:
```javascript
const { createAdapter } = require('@socket.io/redis-adapter');
io.adapter(createAdapter(pubClient, subClient));
```

---

**Integration Status:** Ready for Backend Implementation ✅

**Estimated Backend Work:** 2-4 hours
