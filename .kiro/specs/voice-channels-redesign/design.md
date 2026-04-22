# Design Document - Voice Channels Service Redesign

## Overview

This design document outlines the complete separation and redesign of the voice channels system from the meetings system. Voice channels will become Discord-style persistent, casual hangout spaces for informal audio/video communication, while meetings remain separate for scheduled, formal video conferences.

### Design Goals

1. **Complete Separation**: Voice channels and meetings will have separate codebases, routes, models, services, and frontend components
2. **Discord-Style Experience**: Persistent channels that users can join/leave freely without scheduling
3. **Scalability**: Support 100+ concurrent channels with 50 participants each
4. **Real-time Performance**: Sub-300ms voice latency, sub-500ms WebSocket event delivery
5. **Modern UI**: Glassmorphism design with smooth animations and audio visualizations
6. **Mobile-First**: Responsive design that works seamlessly on mobile devices

### Key Differences from Meetings

| Feature | Voice Channels | Meetings |
|---------|---------------|----------|
| Purpose | Casual hangouts | Formal conferences |
| Scheduling | No scheduling, always available | Scheduled with start/end times |
| Persistence | Persistent until deleted | End after scheduled time |
| Discovery | Public browse page | Private invitations |
| Primary Use | Audio-first (video optional) | Video-first |
| Features | Simple audio/video, screen share | Whiteboard, breakout rooms, recording |
| Routes | `/voice-channels/*` | `/meetings/*` |


## Architecture

### System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend Layer                           │
├─────────────────────────────────────────────────────────────────┤
│  Pages:                                                          │
│  - /voice-channels/browse    (Channel discovery)                │
│  - /voice-channels/:id       (Channel room)                     │
│  - /voice-channels/create    (Channel creation)                 │
│  - /voice-channels/bookmarks (Bookmarked channels)              │
│                                                                  │
│  Components:                                                     │
│  - ChannelCard, ChannelList, ChannelFilters                    │
│  - VoiceChannelRoom, ParticipantList, AudioControls            │
│  - VideoGrid, ScreenShareView, AudioVisualizer                 │
│                                                                  │
│  Services:                                                       │
│  - voiceChannelAPI.js (REST API calls)                         │
│  - voiceChannelSocket.js (WebSocket events)                    │
│  - webrtcService.js (WebRTC peer connections)                  │
└─────────────────────────────────────────────────────────────────┘
                              ↕ HTTP/WebSocket/WebRTC
┌─────────────────────────────────────────────────────────────────┐
│                         Backend Layer                            │
├─────────────────────────────────────────────────────────────────┤
│  Routes: /api/voice-channels/*                                  │
│  - GET    /                  (List channels)                    │
│  - POST   /                  (Create channel)                   │
│  - GET    /:id               (Get channel details)              │
│  - PUT    /:id               (Update channel)                   │
│  - DELETE /:id               (Delete channel)                   │
│  - POST   /:id/join          (Join channel)                     │
│  - POST   /:id/leave         (Leave channel)                    │
│  - POST   /:id/invite        (Invite user)                      │
│  - POST   /:id/bookmark      (Bookmark channel)                 │
│                                                                  │
│  Controllers: voiceChannelController.js                         │
│  - Handle HTTP requests (thin layer)                            │
│  - Validate input, call services, return responses              │
│                                                                  │
│  Services: voiceChannelService.js                               │
│  - Business logic for channel operations                        │
│  - Database queries and data manipulation                       │
│  - Throw errors for controllers to catch                        │
│                                                                  │
│  Models:                                                         │
│  - VoiceChannel (channel data)                                  │
│  - VoiceChannelParticipant (participant state)                 │
│  - VoiceChannelInvitation (invitations)                        │
│  - ChannelActivity (activity logs)                             │
│  - ChannelBookmark (user bookmarks)                            │
│                                                                  │
│  WebSocket: voiceChannelHandlers.js                            │
│  - Real-time event broadcasting                                 │
│  - Participant join/leave events                                │
│  - Channel updates and deletions                                │
│                                                                  │
│  WebRTC Signaling: webRTCSignaling.js                          │
│  - SDP offer/answer exchange                                    │
│  - ICE candidate exchange                                       │
│  - Peer connection management                                   │
└─────────────────────────────────────────────────────────────────┘
                              ↕
┌─────────────────────────────────────────────────────────────────┐
│                         Database Layer                           │
├─────────────────────────────────────────────────────────────────┤
│  MongoDB Collections:                                            │
│  - voicechannels (channel documents)                            │
│  - voicechannelparticipants (participant state)                │
│  - voicechannelinvitations (invitations)                       │
│  - channelactivities (activity logs)                           │
│  - channelbookmarks (user bookmarks)                           │
└─────────────────────────────────────────────────────────────────┘
```

### Backend Architecture

#### Layered Architecture Pattern

Following the project's strict layered architecture:

**1. Routes Layer** (`/src/routes/voiceChannel.routes.js`)
- Define API endpoints
- Wire controllers to routes
- Apply middleware (auth, validation, rate limiting)

**2. Controllers Layer** (`/src/controllers/voiceChannelController.js`)
- Handle HTTP requests/responses
- Keep under 15 lines per function
- Call services and return responses
- Catch errors and pass to error middleware

**3. Services Layer** (`/src/services/voiceChannelService.js`)
- All business logic lives here
- Database queries and data manipulation
- Throw errors (don't catch them)
- No HTTP concerns

**4. Models Layer** (`/src/models/`)
- Mongoose schemas
- Database queries only
- No business logic

**5. Middleware Layer** (`/src/middleware/voiceChannelPermissions.js`)
- Authentication checks
- Permission validation
- Input validation
- Rate limiting

**6. WebSocket Layer** (`/src/websocket/voiceChannelHandlers.js`)
- Real-time event handlers
- Broadcast channel events
- Handle WebRTC signaling

### Frontend Architecture

#### Component Organization

```
client/src/
├── pages/
│   └── voice-channels/
│       ├── VoiceChannelsBrowse.jsx      (Channel discovery page)
│       ├── VoiceChannelRoom.jsx         (Channel room page)
│       ├── VoiceChannelCreate.jsx       (Channel creation page)
│       └── VoiceChannelBookmarks.jsx    (Bookmarked channels)
│
├── components/
│   └── voice-channels/
│       ├── ChannelCard.jsx              (Channel preview card)
│       ├── ChannelList.jsx              (List of channels)
│       ├── ChannelFilters.jsx           (Category/search filters)
│       ├── CreateChannelModal.jsx       (Channel creation modal)
│       ├── ParticipantList.jsx          (List of participants)
│       ├── ParticipantCard.jsx          (Individual participant)
│       ├── AudioControls.jsx            (Mic/speaker controls)
│       ├── VideoControls.jsx            (Camera/screen share)
│       ├── VideoGrid.jsx                (Video stream grid)
│       ├── AudioVisualizer.jsx          (Audio waveform viz)
│       ├── ChannelSettings.jsx          (Channel settings modal)
│       └── InviteModal.jsx              (Invite users modal)
│
├── services/
│   ├── voiceChannelAPI.js               (REST API calls)
│   ├── voiceChannelSocket.js            (WebSocket events)
│   └── webrtc/
│       ├── webrtcService.js             (WebRTC management)
│       ├── peerConnectionManager.js     (Peer connections)
│       └── mediaStreamManager.js        (Media streams)
│
├── hooks/
│   ├── useVoiceChannel.js               (Channel state management)
│   ├── useVoiceChannelSocket.js         (WebSocket connection)
│   ├── useWebRTC.js                     (WebRTC peer connections)
│   ├── useMediaStream.js                (Audio/video streams)
│   └── useAudioVisualizer.js            (Audio visualization)
│
└── store/
    └── slices/
        └── voiceChannelSlice.js         (Redux state)
```

#### State Management

Using Redux Toolkit for global state:

```javascript
// voiceChannelSlice.js
{
  channels: [],              // All available channels
  currentChannel: null,      // Currently joined channel
  participants: [],          // Current channel participants
  bookmarkedChannels: [],    // User's bookmarked channels
  invitations: [],           // Pending invitations
  filters: {                 // Browse page filters
    category: 'All',
    search: '',
    tags: []
  },
  loading: false,
  error: null
}
```

### WebSocket Architecture

#### Namespace Separation

Voice channels use a dedicated WebSocket namespace to avoid conflicts with meetings:

```javascript
// Server-side
io.of('/voice-channels').on('connection', (socket) => {
  // Voice channel events only
});

// Client-side
const socket = io('/voice-channels');
```

#### Event Types

**Client → Server Events:**
- `voice-channel:join` - Join a channel
- `voice-channel:leave` - Leave a channel
- `voice-channel:speaking` - User started speaking
- `voice-channel:stopped-speaking` - User stopped speaking
- `voice-channel:video-toggle` - Video enabled/disabled
- `voice-channel:screen-share-start` - Screen sharing started
- `voice-channel:screen-share-stop` - Screen sharing stopped

**Server → Client Events:**
- `voice-channel:created` - New channel created
- `voice-channel:updated` - Channel settings updated
- `voice-channel:deleted` - Channel deleted
- `voice-channel:user-joined` - User joined channel
- `voice-channel:user-left` - User left channel
- `voice-channel:participant-speaking` - Participant speaking
- `voice-channel:participant-video-toggle` - Participant video state
- `voice-channel:screen-share-started` - Screen share started
- `voice-channel:screen-share-stopped` - Screen share stopped
- `voice-channel:invitation-received` - Invitation received

### WebRTC Signaling Architecture

#### Signaling Flow

```
Peer A                    Signaling Server                    Peer B
  │                              │                              │
  │──── join channel ───────────>│                              │
  │                              │<──── join channel ───────────│
  │                              │                              │
  │<──── user-joined ────────────│                              │
  │                              │                              │
  │──── offer ──────────────────>│                              │
  │                              │──── offer ──────────────────>│
  │                              │                              │
  │                              │<──── answer ─────────────────│
  │<──── answer ─────────────────│                              │
  │                              │                              │
  │──── ice-candidate ──────────>│                              │
  │                              │──── ice-candidate ──────────>│
  │                              │                              │
  │<──── ice-candidate ──────────│                              │
  │                              │<──── ice-candidate ──────────│
  │                              │                              │
  │<════════════ Direct P2P Connection ═════════════>│
```

#### WebRTC Events

**Signaling Events:**
- `webrtc:offer` - SDP offer
- `webrtc:answer` - SDP answer
- `webrtc:ice-candidate` - ICE candidate
- `webrtc:peer-joined` - New peer joined
- `webrtc:peer-left` - Peer left

#### Peer Connection Management

For channels with multiple participants, we use a mesh topology where each peer connects to every other peer:

```
Channel with 4 participants:
    A ←→ B
    ↕ ╳ ↕
    C ←→ D

Each peer maintains 3 connections (n-1 connections per peer)
```

For larger channels (>10 participants), consider using SFU (Selective Forwarding Unit) architecture to reduce bandwidth requirements.


## Database Schema

### VoiceChannel Model

**Collection:** `voicechannels`

```javascript
{
  _id: ObjectId,
  name: String,                    // 3-50 characters, required
  description: String,             // 0-500 characters, optional
  uniqueCode: String,              // 8-character alphanumeric, unique, auto-generated
  category: String,                // Gaming, Study, Music, Social, Work, Other
  tags: [String],                  // Up to 5 tags, 2-20 chars each
  
  // Visibility
  isPublic: Boolean,               // Public or private channel
  
  // Ownership
  creator: ObjectId,               // Reference to User, channel owner
  
  // Participants
  participants: [{
    user: ObjectId,                // Reference to User
    role: String,                  // 'owner', 'moderator', 'member'
    joinedAt: Date,
    isMuted: Boolean,              // Server-side mute
    isSpeaking: Boolean            // Currently speaking
  }],
  memberCount: Number,             // Current participant count
  maxParticipants: Number,         // 2-50, default 10
  
  // Invitations
  invitedUsers: [ObjectId],        // Users invited to private channel
  
  // Moderation
  bannedUsers: [ObjectId],         // Banned user IDs
  
  // Settings
  settings: {
    allowScreenShare: Boolean,     // Default true
    allowRecording: Boolean,       // Default false
    requireApproval: Boolean       // Default false
  },
  
  // Status
  active: Boolean,                 // Channel is active
  isActive: Boolean,               // Duplicate for compatibility
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
```javascript
{ active: 1, memberCount: -1 }     // Browse page sorting
{ creator: 1 }                      // User's channels
{ category: 1, isPublic: 1 }       // Category filtering
{ tags: 1 }                         // Tag search
{ uniqueCode: 1 }                   // Join by code (unique)
{ isPublic: 1, active: 1 }         // Public channel discovery
```

### VoiceChannelParticipant Model

**Collection:** `voicechannelparticipants`

```javascript
{
  _id: ObjectId,
  channel: ObjectId,               // Reference to VoiceChannel
  user: ObjectId,                  // Reference to User
  displayName: String,             // User's display name (cached)
  
  // Role
  role: String,                    // 'admin', 'moderator', 'participant'
  
  // Status
  status: String,                  // 'waiting', 'joined', 'left', 'kicked', 'banned'
  joinedAt: Date,
  leftAt: Date,
  
  // Media State
  audioEnabled: Boolean,           // Microphone on/off
  videoEnabled: Boolean,           // Camera on/off
  screenSharing: Boolean,          // Screen sharing active
  
  // Moderation
  isMuted: Boolean,                // Server-side mute
  isHandRaised: Boolean,           // Hand raised
  handRaisedAt: Date,
  
  // Connection
  connectionQuality: String,       // 'excellent', 'good', 'fair', 'poor', 'disconnected'
  peerId: String,                  // WebRTC peer ID
  
  // Activity
  lastActivity: Date,
  speakingTime: Number,            // Total speaking time in seconds
  
  // Reactions
  reactions: [{
    emoji: String,
    timestamp: Date
  }],
  
  // Session
  sessionId: String,
  ipAddress: String,
  userAgent: String,
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
```javascript
{ channel: 1, user: 1 }            // Unique participant per channel
{ channel: 1, status: 1 }          // Active participants
{ channel: 1, role: 1 }            // Moderators/admins
```

### VoiceChannelInvitation Model

**Collection:** `voicechannelinvitations`

```javascript
{
  _id: ObjectId,
  channel: ObjectId,               // Reference to VoiceChannel
  inviter: ObjectId,               // Reference to User (who sent)
  invitee: ObjectId,               // Reference to User (who receives)
  
  // Status
  status: String,                  // 'pending', 'accepted', 'declined'
  
  // Timestamps
  createdAt: Date,
  respondedAt: Date,
  updatedAt: Date
}
```

**Indexes:**
```javascript
{ invitee: 1, status: 1 }          // User's pending invitations
{ channel: 1, invitee: 1 }         // Channel invitations
{ createdAt: -1 }                  // Recent invitations
{ channel: 1, invitee: 1, status: 1 } // Unique constraint
```

### ChannelActivity Model

**Collection:** `channelactivities`

```javascript
{
  _id: ObjectId,
  channel: ObjectId,               // Reference to VoiceChannel
  user: ObjectId,                  // Reference to User (who performed action)
  
  // Activity Type
  type: String,                    // 'created', 'joined', 'left', 'updated', 
                                   // 'deleted', 'user_muted', 'user_kicked', 
                                   // 'user_banned', 'settings_changed'
  
  // Activity Details
  details: {
    targetUser: ObjectId,          // For moderation actions
    changes: Object,               // For update actions
    reason: String                 // For moderation actions
  },
  
  // Metadata
  ipAddress: String,
  userAgent: String,
  
  // Timestamp
  createdAt: Date
}
```

**Indexes:**
```javascript
{ channel: 1, createdAt: -1 }      // Channel activity log
{ user: 1, createdAt: -1 }         // User activity history
{ type: 1, createdAt: -1 }         // Activity type filtering
{ createdAt: 1 }                   // TTL index (30 days retention)
```

### ChannelBookmark Model

**Collection:** `channelbookmarks`

```javascript
{
  _id: ObjectId,
  user: ObjectId,                  // Reference to User
  channel: ObjectId,               // Reference to VoiceChannel
  
  // Timestamps
  createdAt: Date,
  updatedAt: Date
}
```

**Indexes:**
```javascript
{ user: 1, channel: 1 }            // Unique bookmark per user/channel
{ user: 1, createdAt: -1 }         // User's bookmarks
{ channel: 1 }                     // Channel bookmark count
```

### Database Relationships

```
User ──────┬──────> VoiceChannel (creator)
           │
           ├──────> VoiceChannelParticipant (user)
           │
           ├──────> VoiceChannelInvitation (inviter/invitee)
           │
           ├──────> ChannelActivity (user)
           │
           └──────> ChannelBookmark (user)

VoiceChannel ──────┬──────> VoiceChannelParticipant (channel)
                   │
                   ├──────> VoiceChannelInvitation (channel)
                   │
                   ├──────> ChannelActivity (channel)
                   │
                   └──────> ChannelBookmark (channel)
```


## API Design

### RESTful Endpoints

All voice channel endpoints are under `/api/voice-channels/*` to maintain complete separation from meetings.

#### Channel Management

**GET /api/voice-channels**
- Description: List all active public channels
- Auth: Required
- Query Parameters:
  - `category` (optional): Filter by category
  - `search` (optional): Search by name/description
  - `tags` (optional): Filter by tags (comma-separated)
  - `limit` (optional): Results per page (default: 20)
  - `sort` (optional): Sort field (default: memberCount)
- Response:
```json
{
  "success": true,
  "data": [
    {
      "_id": "channel_id",
      "name": "Gaming Lounge",
      "description": "Casual gaming hangout",
      "uniqueCode": "ABC12345",
      "category": "Gaming",
      "tags": ["fps", "casual"],
      "isPublic": true,
      "creator": {
        "_id": "user_id",
        "handle": "gamer123",
        "name": "John Doe",
        "avatar": "avatar_url"
      },
      "memberCount": 5,
      "maxParticipants": 10,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

**POST /api/voice-channels**
- Description: Create a new voice channel
- Auth: Required
- Rate Limit: 5 per hour per user
- Request Body:
```json
{
  "name": "Gaming Lounge",
  "description": "Casual gaming hangout",
  "category": "Gaming",
  "tags": ["fps", "casual"],
  "isPublic": true,
  "maxParticipants": 10
}
```
- Response:
```json
{
  "success": true,
  "data": {
    "_id": "channel_id",
    "name": "Gaming Lounge",
    "uniqueCode": "ABC12345",
    // ... full channel object
  }
}
```

**GET /api/voice-channels/:id**
- Description: Get channel details
- Auth: Required
- Response:
```json
{
  "success": true,
  "data": {
    "_id": "channel_id",
    "name": "Gaming Lounge",
    "participants": [
      {
        "user": {
          "_id": "user_id",
          "handle": "gamer123",
          "name": "John Doe",
          "avatar": "avatar_url"
        },
        "role": "owner",
        "joinedAt": "2024-01-01T00:00:00.000Z",
        "isMuted": false,
        "isSpeaking": false
      }
    ],
    // ... full channel object
  }
}
```

**PUT /api/voice-channels/:id**
- Description: Update channel settings
- Auth: Required (owner or moderator only)
- Request Body:
```json
{
  "name": "Updated Name",
  "description": "Updated description",
  "category": "Social",
  "tags": ["chill", "music"],
  "maxParticipants": 20,
  "settings": {
    "allowScreenShare": true,
    "allowRecording": false
  }
}
```
- Response:
```json
{
  "success": true,
  "data": {
    // ... updated channel object
  }
}
```

**DELETE /api/voice-channels/:id**
- Description: Delete a channel
- Auth: Required (owner only)
- Response:
```json
{
  "success": true,
  "message": "Channel deleted successfully"
}
```

#### Channel Participation

**POST /api/voice-channels/:id/join**
- Description: Join a voice channel
- Auth: Required
- Response:
```json
{
  "success": true,
  "data": {
    // ... channel object with updated participants
  }
}
```

**POST /api/voice-channels/:id/leave**
- Description: Leave a voice channel
- Auth: Required
- Response:
```json
{
  "success": true,
  "data": {
    // ... channel object with updated participants
    // or null if channel was deleted (no participants left)
  }
}
```

**POST /api/voice-channels/join-by-code**
- Description: Join channel using unique code
- Auth: Required
- Request Body:
```json
{
  "code": "ABC12345"
}
```
- Response:
```json
{
  "success": true,
  "data": {
    // ... channel object
  }
}
```

#### Invitations

**POST /api/voice-channels/:id/invite**
- Description: Invite user to private channel
- Auth: Required (owner only)
- Rate Limit: 20 per hour per user
- Request Body:
```json
{
  "userId": "user_id_to_invite"
}
```
- Response:
```json
{
  "success": true,
  "data": {
    "_id": "invitation_id",
    "channel": {
      "_id": "channel_id",
      "name": "Private Hangout",
      "uniqueCode": "XYZ98765"
    },
    "inviter": {
      "_id": "inviter_id",
      "handle": "host123",
      "name": "Jane Doe"
    },
    "invitee": {
      "_id": "invitee_id",
      "handle": "guest456",
      "name": "Bob Smith"
    },
    "status": "pending",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**GET /api/voice-channels/invitations**
- Description: Get user's pending invitations
- Auth: Required
- Response:
```json
{
  "success": true,
  "data": [
    {
      "_id": "invitation_id",
      "channel": {
        "_id": "channel_id",
        "name": "Private Hangout",
        "category": "Social",
        "memberCount": 3,
        "maxParticipants": 10
      },
      "inviter": {
        "_id": "inviter_id",
        "handle": "host123",
        "name": "Jane Doe",
        "avatar": "avatar_url"
      },
      "status": "pending",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

**POST /api/voice-channels/invitations/:id/accept**
- Description: Accept invitation
- Auth: Required (invitee only)
- Response:
```json
{
  "success": true,
  "data": {
    // ... channel object (user is now participant)
  }
}
```

**POST /api/voice-channels/invitations/:id/decline**
- Description: Decline invitation
- Auth: Required (invitee only)
- Response:
```json
{
  "success": true,
  "message": "Invitation declined"
}
```

#### Bookmarks

**POST /api/voice-channels/:id/bookmark**
- Description: Bookmark a channel
- Auth: Required
- Response:
```json
{
  "success": true,
  "data": {
    "_id": "bookmark_id",
    "user": "user_id",
    "channel": "channel_id",
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**DELETE /api/voice-channels/:id/bookmark**
- Description: Remove bookmark
- Auth: Required
- Response:
```json
{
  "success": true,
  "message": "Bookmark removed"
}
```

**GET /api/voice-channels/bookmarks**
- Description: Get user's bookmarked channels
- Auth: Required
- Response:
```json
{
  "success": true,
  "data": [
    {
      "_id": "bookmark_id",
      "channel": {
        "_id": "channel_id",
        "name": "Favorite Channel",
        "category": "Music",
        "memberCount": 8,
        "maxParticipants": 20,
        "creator": {
          "_id": "creator_id",
          "handle": "dj_master",
          "name": "DJ Master"
        }
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

#### Discovery

**GET /api/voice-channels/category/:category**
- Description: Get channels by category
- Auth: Required
- Response:
```json
{
  "success": true,
  "data": [
    // ... array of channels in category
  ]
}
```

**GET /api/voice-channels/search**
- Description: Search channels by tags
- Auth: Required
- Query Parameters:
  - `tags`: Comma-separated tags
- Response:
```json
{
  "success": true,
  "data": [
    // ... array of matching channels
  ]
}
```

**GET /api/voice-channels/friends-online**
- Description: Get online friends and their channels
- Auth: Required
- Response:
```json
{
  "success": true,
  "data": [
    {
      "friend": {
        "_id": "friend_id",
        "handle": "buddy123",
        "name": "Best Friend",
        "avatar": "avatar_url",
        "isOnline": true
      },
      "channel": {
        "_id": "channel_id",
        "name": "Chill Zone",
        "uniqueCode": "CHILL123"
      }
    }
  ]
}
```

#### Moderation

**POST /api/voice-channels/:id/moderate**
- Description: Perform moderation action
- Auth: Required (owner or moderator only)
- Request Body:
```json
{
  "action": "mute" | "kick" | "ban",
  "userId": "user_id_to_moderate",
  "reason": "Optional reason"
}
```
- Response:
```json
{
  "success": true,
  "message": "User muted successfully"
}
```

**GET /api/voice-channels/:id/activity**
- Description: Get channel activity log
- Auth: Required (owner only)
- Query Parameters:
  - `type` (optional): Filter by activity type
  - `limit` (optional): Results per page (default: 50)
- Response:
```json
{
  "success": true,
  "data": [
    {
      "_id": "activity_id",
      "type": "user_joined",
      "user": {
        "_id": "user_id",
        "handle": "newuser",
        "name": "New User"
      },
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### WebSocket Events

#### Client → Server

**voice-channel:join**
```json
{
  "channelId": "channel_id",
  "userId": "user_id"
}
```

**voice-channel:leave**
```json
{
  "channelId": "channel_id",
  "userId": "user_id"
}
```

**voice-channel:speaking**
```json
{
  "channelId": "channel_id",
  "userId": "user_id",
  "isSpeaking": true
}
```

**voice-channel:video-toggle**
```json
{
  "channelId": "channel_id",
  "userId": "user_id",
  "videoEnabled": true
}
```

**voice-channel:screen-share-start**
```json
{
  "channelId": "channel_id",
  "userId": "user_id"
}
```

#### Server → Client

**voice-channel:created**
```json
{
  "channel": {
    // ... full channel object
  }
}
```

**voice-channel:updated**
```json
{
  "channel": {
    // ... updated channel object
  }
}
```

**voice-channel:deleted**
```json
{
  "channelId": "channel_id"
}
```

**voice-channel:user-joined**
```json
{
  "channelId": "channel_id",
  "participant": {
    "user": {
      "_id": "user_id",
      "handle": "newuser",
      "name": "New User",
      "avatar": "avatar_url"
    },
    "role": "member",
    "joinedAt": "2024-01-01T00:00:00.000Z"
  },
  "channel": {
    // ... updated channel object
  }
}
```

**voice-channel:user-left**
```json
{
  "channelId": "channel_id",
  "userId": "user_id",
  "channel": {
    // ... updated channel object or null if deleted
  }
}
```

**voice-channel:participant-speaking**
```json
{
  "channelId": "channel_id",
  "userId": "user_id",
  "isSpeaking": true
}
```

**voice-channel:invitation-received**
```json
{
  "invitation": {
    // ... full invitation object
  }
}
```

### WebRTC Signaling Events

**webrtc:offer**
```json
{
  "channelId": "channel_id",
  "from": "sender_user_id",
  "to": "receiver_user_id",
  "offer": {
    "type": "offer",
    "sdp": "..."
  }
}
```

**webrtc:answer**
```json
{
  "channelId": "channel_id",
  "from": "sender_user_id",
  "to": "receiver_user_id",
  "answer": {
    "type": "answer",
    "sdp": "..."
  }
}
```

**webrtc:ice-candidate**
```json
{
  "channelId": "channel_id",
  "from": "sender_user_id",
  "to": "receiver_user_id",
  "candidate": {
    "candidate": "...",
    "sdpMid": "...",
    "sdpMLineIndex": 0
  }
}
```

### Error Responses

All API endpoints follow consistent error response format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message"
  }
}
```

**Common Error Codes:**
- `CHANNEL_NOT_FOUND` - Channel doesn't exist
- `CHANNEL_FULL` - Channel at max capacity
- `ALREADY_IN_CHANNEL` - User already in channel
- `NOT_AUTHORIZED` - User lacks permission
- `BANNED_FROM_CHANNEL` - User is banned
- `INVALID_INPUT` - Validation error
- `RATE_LIMIT_EXCEEDED` - Too many requests


## Frontend Component Structure

### Page Components

#### VoiceChannelsBrowse.jsx

Main discovery page for browsing and searching channels.

**Features:**
- Channel list with filters (category, search, tags)
- Bookmarked channels section
- Online friends section
- Create channel button
- Real-time updates for channel counts

**State:**
```javascript
{
  channels: [],
  bookmarkedChannels: [],
  onlineFriends: [],
  filters: {
    category: 'All',
    search: '',
    tags: []
  },
  loading: false,
  error: null
}
```

**Layout:**
```
┌─────────────────────────────────────────────────────────┐
│  Voice Channels                    [+ Create Channel]   │
├─────────────────────────────────────────────────────────┤
│  [Search...] [Category ▼] [Tags ▼]                     │
├─────────────────────────────────────────────────────────┤
│  📌 Bookmarked Channels (3)                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│  │ Channel  │ │ Channel  │ │ Channel  │               │
│  │   Card   │ │   Card   │ │   Card   │               │
│  └──────────┘ └──────────┘ └──────────┘               │
├─────────────────────────────────────────────────────────┤
│  👥 Friends Online (5)                                  │
│  • Friend1 (in Gaming Lounge)                          │
│  • Friend2 (in Study Hall)                             │
│  • Friend3 (not in channel)                            │
├─────────────────────────────────────────────────────────┤
│  🔥 Active Channels                                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│  │ Channel  │ │ Channel  │ │ Channel  │               │
│  │   Card   │ │   Card   │ │   Card   │               │
│  └──────────┘ └──────────┘ └──────────┘               │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│  │ Channel  │ │ Channel  │ │ Channel  │               │
│  │   Card   │ │   Card   │ │   Card   │               │
│  └──────────┘ └──────────┘ └──────────┘               │
└─────────────────────────────────────────────────────────┘
```

#### VoiceChannelRoom.jsx

The main channel room where users communicate.

**Features:**
- Participant list with audio visualizations
- Audio/video controls
- Screen sharing
- Channel settings (owner/moderator)
- Leave channel button

**State:**
```javascript
{
  channel: null,
  participants: [],
  localStream: null,
  remoteStreams: {},
  peerConnections: {},
  isAudioEnabled: true,
  isVideoEnabled: false,
  isScreenSharing: false,
  speakingUsers: new Set(),
  loading: false,
  error: null
}
```

**Layout:**
```
┌─────────────────────────────────────────────────────────┐
│  Gaming Lounge                    [⚙️ Settings] [❌ Leave]│
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌────────────────────────────────────────────────┐    │
│  │                                                 │    │
│  │           Video Grid (if cameras enabled)      │    │
│  │                                                 │    │
│  │  ┌──────┐ ┌──────┐ ┌──────┐                   │    │
│  │  │Video │ │Video │ │Video │                   │    │
│  │  │ Feed │ │ Feed │ │ Feed │                   │    │
│  │  └──────┘ └──────┘ └──────┘                   │    │
│  │                                                 │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
│  Participants (5/10)                                    │
│  ┌────────────────────────────────────────────────┐    │
│  │ 👤 User1 (Owner) 🎤 [====    ]                 │    │
│  │ 👤 User2         🎤 [========]                 │    │
│  │ 👤 User3         🔇                            │    │
│  │ 👤 User4         🎤 [==      ]                 │    │
│  │ 👤 User5         🎥 🎤 [=====   ]              │    │
│  └────────────────────────────────────────────────┘    │
│                                                          │
├─────────────────────────────────────────────────────────┤
│  [🎤 Mute] [🎥 Video] [🖥️ Share] [🔊 Speaker]          │
└─────────────────────────────────────────────────────────┘
```

#### VoiceChannelCreate.jsx

Modal or page for creating new channels.

**Features:**
- Channel name input
- Description textarea
- Category selection
- Tags input
- Public/private toggle
- Max participants slider
- Create button

**Form Fields:**
```javascript
{
  name: '',
  description: '',
  category: 'Social',
  tags: [],
  isPublic: true,
  maxParticipants: 10
}
```

#### VoiceChannelBookmarks.jsx

Page showing user's bookmarked channels.

**Features:**
- Grid of bookmarked channel cards
- Remove bookmark button
- Quick join button
- Empty state if no bookmarks

### Reusable Components

#### ChannelCard.jsx

Card component displaying channel preview.

**Props:**
```javascript
{
  channel: Object,
  onJoin: Function,
  onBookmark: Function,
  isBookmarked: Boolean
}
```

**Layout:**
```
┌────────────────────────────────┐
│  🎮 Gaming Lounge              │
│  by @gamer123                  │
│                                │
│  Casual gaming hangout for    │
│  FPS enthusiasts              │
│                                │
│  🏷️ fps, casual               │
│  👥 5/10  📍 Gaming           │
│                                │
│  [Join] [🔖 Bookmark]         │
└────────────────────────────────┘
```

**Glassmorphism Styling:**
```css
background: rgba(255, 255, 255, 0.1);
backdrop-filter: blur(10px);
border: 1px solid rgba(255, 255, 255, 0.2);
border-radius: 20px;
box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
```

#### ParticipantList.jsx

List of participants in current channel.

**Props:**
```javascript
{
  participants: Array,
  currentUserId: String,
  onModerate: Function,
  canModerate: Boolean
}
```

**Features:**
- Avatar with online indicator
- Speaking animation (pulsing ring)
- Audio visualization bars
- Role badges (owner, moderator)
- Mute/kick buttons (for moderators)

#### ParticipantCard.jsx

Individual participant display.

**Props:**
```javascript
{
  participant: Object,
  isSpeaking: Boolean,
  audioLevel: Number,
  isCurrentUser: Boolean,
  canModerate: Boolean,
  onMute: Function,
  onKick: Function
}
```

**Layout:**
```
┌────────────────────────────────┐
│  👤 [Avatar]  User Name        │
│  🎤 [====    ] 🎥 Owner       │
│  [Mute] [Kick]                │
└────────────────────────────────┘
```

#### AudioControls.jsx

Audio control buttons.

**Props:**
```javascript
{
  isAudioEnabled: Boolean,
  isSpeakerEnabled: Boolean,
  onToggleAudio: Function,
  onToggleSpeaker: Function
}
```

**Buttons:**
- Microphone toggle (mute/unmute)
- Speaker toggle (on/off)
- Audio quality selector (dropdown)

#### VideoControls.jsx

Video control buttons.

**Props:**
```javascript
{
  isVideoEnabled: Boolean,
  isScreenSharing: Boolean,
  onToggleVideo: Function,
  onToggleScreenShare: Function,
  canScreenShare: Boolean
}
```

**Buttons:**
- Camera toggle (on/off)
- Screen share toggle (start/stop)

#### VideoGrid.jsx

Grid layout for video streams.

**Props:**
```javascript
{
  streams: Array,
  localStream: MediaStream,
  screenShareStream: MediaStream
}
```

**Features:**
- Responsive grid (1, 2, 4, 9, 16 participants)
- Screen share takes priority (large view)
- Active speaker highlighting
- Name overlays
- Connection quality indicators

**Grid Layouts:**
```
1 participant:  [═══════]

2 participants: [═══][═══]

4 participants: [══][══]
                [══][══]

9 participants: [═][═][═]
                [═][═][═]
                [═][═][═]
```

#### AudioVisualizer.jsx

Real-time audio waveform visualization.

**Props:**
```javascript
{
  audioStream: MediaStream,
  color: String,
  size: String
}
```

**Features:**
- Canvas-based waveform
- Frequency bars
- Pulsing ring animation
- GPU-accelerated rendering

#### ChannelFilters.jsx

Filter controls for channel browse page.

**Props:**
```javascript
{
  filters: Object,
  onFilterChange: Function,
  categories: Array,
  popularTags: Array
}
```

**Controls:**
- Search input
- Category dropdown
- Tags multi-select
- Sort dropdown

#### CreateChannelModal.jsx

Modal for creating new channels.

**Props:**
```javascript
{
  isOpen: Boolean,
  onClose: Function,
  onCreate: Function
}
```

**Uses:** `GlassModal` component from existing UI library

#### InviteModal.jsx

Modal for inviting users to private channels.

**Props:**
```javascript
{
  isOpen: Boolean,
  onClose: Function,
  channelId: String,
  friends: Array,
  onInvite: Function
}
```

**Features:**
- Friend list with search
- Multi-select checkboxes
- Send invitations button

#### ChannelSettings.jsx

Modal for channel settings (owner/moderator only).

**Props:**
```javascript
{
  isOpen: Boolean,
  onClose: Function,
  channel: Object,
  onUpdate: Function,
  onDelete: Function
}
```

**Settings:**
- Channel name
- Description
- Category
- Tags
- Max participants
- Public/private toggle
- Screen share permission
- Delete channel button

### Custom Hooks

#### useVoiceChannel.js

Manages channel state and operations.

```javascript
const {
  channel,
  participants,
  loading,
  error,
  joinChannel,
  leaveChannel,
  updateChannel,
  deleteChannel
} = useVoiceChannel(channelId);
```

#### useVoiceChannelSocket.js

Manages WebSocket connection for real-time updates.

```javascript
const {
  connected,
  emit,
  on,
  off
} = useVoiceChannelSocket();
```

**Events:**
- `voice-channel:user-joined`
- `voice-channel:user-left`
- `voice-channel:participant-speaking`
- `voice-channel:updated`
- `voice-channel:deleted`

#### useWebRTC.js

Manages WebRTC peer connections.

```javascript
const {
  localStream,
  remoteStreams,
  peerConnections,
  isAudioEnabled,
  isVideoEnabled,
  isScreenSharing,
  toggleAudio,
  toggleVideo,
  toggleScreenShare,
  addPeer,
  removePeer
} = useWebRTC(channelId);
```

#### useMediaStream.js

Manages local media streams.

```javascript
const {
  stream,
  audioEnabled,
  videoEnabled,
  getMediaStream,
  toggleAudio,
  toggleVideo,
  stopStream
} = useMediaStream({ audio: true, video: false });
```

#### useAudioVisualizer.js

Manages audio visualization.

```javascript
const {
  audioLevel,
  frequencyData,
  startVisualization,
  stopVisualization
} = useAudioVisualizer(audioStream);
```

### State Management (Redux)

#### voiceChannelSlice.js

```javascript
const initialState = {
  // Browse page
  channels: [],
  bookmarkedChannels: [],
  onlineFriends: [],
  filters: {
    category: 'All',
    search: '',
    tags: []
  },
  
  // Current channel
  currentChannel: null,
  participants: [],
  
  // Invitations
  invitations: [],
  
  // UI state
  loading: false,
  error: null
};

// Actions
- fetchChannels()
- fetchBookmarkedChannels()
- fetchOnlineFriends()
- setFilters()
- joinChannel()
- leaveChannel()
- updateChannel()
- deleteChannel()
- addParticipant()
- removeParticipant()
- updateParticipant()
- fetchInvitations()
- acceptInvitation()
- declineInvitation()
- bookmarkChannel()
- unbookmarkChannel()
```


## WebRTC Implementation

### Peer Connection Management

#### PeerConnectionManager Class

Manages WebRTC peer connections for multi-user channels.

```javascript
class PeerConnectionManager {
  constructor(channelId, localStream, iceServers) {
    this.channelId = channelId;
    this.localStream = localStream;
    this.iceServers = iceServers;
    this.peers = new Map(); // userId -> RTCPeerConnection
    this.remoteStreams = new Map(); // userId -> MediaStream
  }

  // Create peer connection for new participant
  async createPeerConnection(userId, isInitiator) {
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    
    // Add local tracks
    this.localStream.getTracks().forEach(track => {
      pc.addTrack(track, this.localStream);
    });
    
    // Handle remote tracks
    pc.ontrack = (event) => {
      this.remoteStreams.set(userId, event.streams[0]);
      this.emit('remote-stream-added', { userId, stream: event.streams[0] });
    };
    
    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.emit('ice-candidate', {
          to: userId,
          candidate: event.candidate
        });
      }
    };
    
    // Handle connection state
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        this.handlePeerDisconnection(userId);
      }
    };
    
    this.peers.set(userId, pc);
    
    // Create offer if initiator
    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      this.emit('offer', { to: userId, offer });
    }
    
    return pc;
  }

  // Handle incoming offer
  async handleOffer(userId, offer) {
    const pc = await this.createPeerConnection(userId, false);
    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    this.emit('answer', { to: userId, answer });
  }

  // Handle incoming answer
  async handleAnswer(userId, answer) {
    const pc = this.peers.get(userId);
    if (pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(answer));
    }
  }

  // Handle incoming ICE candidate
  async handleIceCandidate(userId, candidate) {
    const pc = this.peers.get(userId);
    if (pc) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
  }

  // Remove peer connection
  removePeer(userId) {
    const pc = this.peers.get(userId);
    if (pc) {
      pc.close();
      this.peers.delete(userId);
    }
    this.remoteStreams.delete(userId);
    this.emit('remote-stream-removed', { userId });
  }

  // Handle peer disconnection
  handlePeerDisconnection(userId) {
    this.removePeer(userId);
    // Attempt reconnection
    this.emit('peer-disconnected', { userId });
  }

  // Replace track (for screen sharing)
  async replaceTrack(oldTrack, newTrack) {
    for (const [userId, pc] of this.peers) {
      const sender = pc.getSenders().find(s => s.track === oldTrack);
      if (sender) {
        await sender.replaceTrack(newTrack);
      }
    }
  }

  // Cleanup all connections
  cleanup() {
    for (const [userId, pc] of this.peers) {
      pc.close();
    }
    this.peers.clear();
    this.remoteStreams.clear();
  }
}
```

### Media Stream Management

#### MediaStreamManager Class

Manages local media streams (audio, video, screen share).

```javascript
class MediaStreamManager {
  constructor() {
    this.localStream = null;
    this.screenStream = null;
    this.audioEnabled = true;
    this.videoEnabled = false;
  }

  // Get user media
  async getUserMedia(constraints = { audio: true, video: false }) {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: constraints.audio ? {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 48000
        } : false,
        video: constraints.video ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        } : false
      });
      
      this.audioEnabled = constraints.audio;
      this.videoEnabled = constraints.video;
      
      return this.localStream;
    } catch (error) {
      console.error('Error getting user media:', error);
      throw new Error('Failed to access camera/microphone');
    }
  }

  // Toggle audio
  toggleAudio() {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        this.audioEnabled = audioTrack.enabled;
      }
    }
    return this.audioEnabled;
  }

  // Toggle video
  toggleVideo() {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        this.videoEnabled = videoTrack.enabled;
      }
    }
    return this.videoEnabled;
  }

  // Start screen sharing
  async startScreenShare() {
    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: 'always',
          displaySurface: 'monitor'
        },
        audio: false
      });
      
      // Handle screen share stop
      this.screenStream.getVideoTracks()[0].onended = () => {
        this.stopScreenShare();
      };
      
      return this.screenStream;
    } catch (error) {
      console.error('Error starting screen share:', error);
      throw new Error('Failed to start screen sharing');
    }
  }

  // Stop screen sharing
  stopScreenShare() {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }
  }

  // Get audio level
  getAudioLevel() {
    if (!this.localStream) return 0;
    
    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    const source = audioContext.createMediaStreamSource(this.localStream);
    source.connect(analyser);
    
    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(dataArray);
    
    const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
    return average / 255; // Normalize to 0-1
  }

  // Cleanup
  cleanup() {
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }
    if (this.screenStream) {
      this.screenStream.getTracks().forEach(track => track.stop());
      this.screenStream = null;
    }
  }
}
```

### Signaling Flow

#### Complete Signaling Sequence

```javascript
// 1. User A joins channel
socket.emit('voice-channel:join', { channelId, userId: 'A' });

// 2. Server notifies existing participants
socket.to(channelId).emit('voice-channel:user-joined', {
  channelId,
  participant: { userId: 'A', ... }
});

// 3. Existing participants (B, C) create offers
// Participant B:
const offer = await peerConnection.createOffer();
await peerConnection.setLocalDescription(offer);
socket.emit('webrtc:offer', {
  channelId,
  from: 'B',
  to: 'A',
  offer
});

// 4. User A receives offers and creates answers
socket.on('webrtc:offer', async ({ from, offer }) => {
  await peerConnection.setRemoteDescription(offer);
  const answer = await peerConnection.createAnswer();
  await peerConnection.setLocalDescription(answer);
  socket.emit('webrtc:answer', {
    channelId,
    from: 'A',
    to: from,
    answer
  });
});

// 5. Participants receive answers
socket.on('webrtc:answer', async ({ from, answer }) => {
  await peerConnection.setRemoteDescription(answer);
});

// 6. ICE candidates exchanged
peerConnection.onicecandidate = (event) => {
  if (event.candidate) {
    socket.emit('webrtc:ice-candidate', {
      channelId,
      from: userId,
      to: peerId,
      candidate: event.candidate
    });
  }
};

socket.on('webrtc:ice-candidate', async ({ from, candidate }) => {
  await peerConnection.addIceCandidate(candidate);
});

// 7. Connection established
peerConnection.ontrack = (event) => {
  // Display remote stream
  remoteStreams.set(from, event.streams[0]);
};
```

### Audio/Video Stream Handling

#### Stream Quality Management

```javascript
class StreamQualityManager {
  constructor(peerConnection) {
    this.pc = peerConnection;
    this.currentQuality = 'high';
  }

  // Adjust video quality based on network conditions
  async adjustVideoQuality(quality) {
    const sender = this.pc.getSenders().find(s => s.track?.kind === 'video');
    if (!sender) return;

    const parameters = sender.getParameters();
    if (!parameters.encodings) {
      parameters.encodings = [{}];
    }

    switch (quality) {
      case 'low':
        parameters.encodings[0].maxBitrate = 250000; // 250 kbps
        parameters.encodings[0].scaleResolutionDownBy = 4;
        break;
      case 'medium':
        parameters.encodings[0].maxBitrate = 500000; // 500 kbps
        parameters.encodings[0].scaleResolutionDownBy = 2;
        break;
      case 'high':
        parameters.encodings[0].maxBitrate = 2500000; // 2.5 Mbps
        parameters.encodings[0].scaleResolutionDownBy = 1;
        break;
    }

    await sender.setParameters(parameters);
    this.currentQuality = quality;
  }

  // Adjust audio quality
  async adjustAudioQuality(quality) {
    const sender = this.pc.getSenders().find(s => s.track?.kind === 'audio');
    if (!sender) return;

    const parameters = sender.getParameters();
    if (!parameters.encodings) {
      parameters.encodings = [{}];
    }

    switch (quality) {
      case 'low':
        parameters.encodings[0].maxBitrate = 32000; // 32 kbps
        break;
      case 'medium':
        parameters.encodings[0].maxBitrate = 64000; // 64 kbps
        break;
      case 'high':
        parameters.encodings[0].maxBitrate = 128000; // 128 kbps
        break;
    }

    await sender.setParameters(parameters);
  }

  // Monitor connection quality
  async getConnectionStats() {
    const stats = await this.pc.getStats();
    const result = {
      bytesReceived: 0,
      bytesSent: 0,
      packetsLost: 0,
      jitter: 0,
      roundTripTime: 0
    };

    stats.forEach(report => {
      if (report.type === 'inbound-rtp') {
        result.bytesReceived += report.bytesReceived || 0;
        result.packetsLost += report.packetsLost || 0;
        result.jitter += report.jitter || 0;
      }
      if (report.type === 'outbound-rtp') {
        result.bytesSent += report.bytesSent || 0;
      }
      if (report.type === 'candidate-pair' && report.state === 'succeeded') {
        result.roundTripTime = report.currentRoundTripTime || 0;
      }
    });

    return result;
  }

  // Auto-adjust quality based on stats
  async autoAdjustQuality() {
    const stats = await this.getConnectionStats();
    
    if (stats.packetsLost > 100 || stats.roundTripTime > 0.3) {
      // Poor connection
      await this.adjustVideoQuality('low');
      await this.adjustAudioQuality('medium');
    } else if (stats.packetsLost > 50 || stats.roundTripTime > 0.15) {
      // Fair connection
      await this.adjustVideoQuality('medium');
      await this.adjustAudioQuality('high');
    } else {
      // Good connection
      await this.adjustVideoQuality('high');
      await this.adjustAudioQuality('high');
    }
  }
}
```

### Screen Sharing Implementation

#### Screen Share Manager

```javascript
class ScreenShareManager {
  constructor(peerConnectionManager, mediaStreamManager) {
    this.pcManager = peerConnectionManager;
    this.mediaManager = mediaStreamManager;
    this.isSharing = false;
    this.originalVideoTrack = null;
  }

  // Start screen sharing
  async startScreenShare() {
    if (this.isSharing) return;

    try {
      // Get screen stream
      const screenStream = await this.mediaManager.startScreenShare();
      const screenTrack = screenStream.getVideoTracks()[0];

      // Save original video track
      if (this.mediaManager.localStream) {
        this.originalVideoTrack = this.mediaManager.localStream.getVideoTracks()[0];
      }

      // Replace video track in all peer connections
      await this.pcManager.replaceTrack(this.originalVideoTrack, screenTrack);

      this.isSharing = true;

      // Handle screen share stop
      screenTrack.onended = () => {
        this.stopScreenShare();
      };

      return screenStream;
    } catch (error) {
      console.error('Error starting screen share:', error);
      throw error;
    }
  }

  // Stop screen sharing
  async stopScreenShare() {
    if (!this.isSharing) return;

    // Stop screen stream
    this.mediaManager.stopScreenShare();

    // Restore original video track
    if (this.originalVideoTrack) {
      const screenTrack = this.mediaManager.screenStream?.getVideoTracks()[0];
      await this.pcManager.replaceTrack(screenTrack, this.originalVideoTrack);
      this.originalVideoTrack = null;
    }

    this.isSharing = false;
  }
}
```

### Error Handling and Reconnection

#### Connection Recovery

```javascript
class ConnectionRecoveryManager {
  constructor(peerConnectionManager, socket) {
    this.pcManager = peerConnectionManager;
    this.socket = socket;
    this.reconnectAttempts = new Map(); // userId -> attempt count
    this.maxReconnectAttempts = 3;
  }

  // Handle peer disconnection
  async handlePeerDisconnection(userId) {
    const attempts = this.reconnectAttempts.get(userId) || 0;
    
    if (attempts >= this.maxReconnectAttempts) {
      console.error(`Max reconnection attempts reached for user ${userId}`);
      this.reconnectAttempts.delete(userId);
      return;
    }

    // Increment attempt counter
    this.reconnectAttempts.set(userId, attempts + 1);

    // Wait before reconnecting (exponential backoff)
    const delay = Math.min(1000 * Math.pow(2, attempts), 10000);
    await new Promise(resolve => setTimeout(resolve, delay));

    try {
      // Remove old connection
      this.pcManager.removePeer(userId);

      // Create new connection
      await this.pcManager.createPeerConnection(userId, true);

      // Reset attempt counter on success
      this.reconnectAttempts.delete(userId);
    } catch (error) {
      console.error(`Reconnection attempt ${attempts + 1} failed for user ${userId}:`, error);
      // Try again
      this.handlePeerDisconnection(userId);
    }
  }

  // Handle socket disconnection
  handleSocketDisconnection() {
    // Close all peer connections
    this.pcManager.cleanup();
    this.reconnectAttempts.clear();

    // Socket.io will automatically reconnect
    this.socket.once('connect', () => {
      // Rejoin channel after reconnection
      this.emit('reconnected');
    });
  }
}
```


## UI/UX Design

### Glassmorphism Implementation

#### Design Specifications

**Color Palette:**
- Primary: `#0d59f2` (Blue)
- Secondary: `#8b5cf6` (Purple)
- Success: `#10b981` (Green)
- Warning: `#f59e0b` (Orange)
- Error: `#ef4444` (Red)
- Neutral: `#64748b` (Slate)

**Glassmorphism CSS:**
```css
.glass-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 20px;
  box-shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.37);
}

.glass-card-dark {
  background: rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.5);
}
```

**Hover Effects:**
```css
.glass-card:hover {
  transform: translateY(-4px) scale(1.02);
  box-shadow: 0 12px 40px 0 rgba(31, 38, 135, 0.5);
  transition: all 0.3s ease;
}
```

**Button Styles:**
```css
.glass-button {
  background: rgba(13, 89, 242, 0.2);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(13, 89, 242, 0.3);
  border-radius: 12px;
  padding: 12px 24px;
  color: #0d59f2;
  font-weight: 600;
  transition: all 0.3s ease;
}

.glass-button:hover {
  background: rgba(13, 89, 242, 0.3);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px 0 rgba(13, 89, 242, 0.4);
}

.glass-button:active {
  transform: translateY(0);
}
```

### Audio Visualizations

#### Waveform Visualization

```javascript
class AudioWaveformVisualizer {
  constructor(canvas, audioStream) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.audioContext = new AudioContext();
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 256;
    
    const source = this.audioContext.createMediaStreamSource(audioStream);
    source.connect(this.analyser);
    
    this.bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(this.bufferLength);
    
    this.animate();
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    
    this.analyser.getByteFrequencyData(this.dataArray);
    
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    const barWidth = (this.canvas.width / this.bufferLength) * 2.5;
    let barHeight;
    let x = 0;
    
    for (let i = 0; i < this.bufferLength; i++) {
      barHeight = (this.dataArray[i] / 255) * this.canvas.height;
      
      // Gradient color based on frequency
      const hue = (i / this.bufferLength) * 360;
      this.ctx.fillStyle = `hsl(${hue}, 70%, 60%)`;
      
      this.ctx.fillRect(
        x,
        this.canvas.height - barHeight,
        barWidth,
        barHeight
      );
      
      x += barWidth + 1;
    }
  }

  stop() {
    this.audioContext.close();
  }
}
```

#### Pulsing Ring Animation

```css
@keyframes pulse-ring {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  100% {
    transform: scale(1.5);
    opacity: 0;
  }
}

.speaking-indicator {
  position: relative;
}

.speaking-indicator::before {
  content: '';
  position: absolute;
  top: -4px;
  left: -4px;
  right: -4px;
  bottom: -4px;
  border: 2px solid #10b981;
  border-radius: 50%;
  animation: pulse-ring 1.5s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
}
```

#### Volume Bars

```javascript
const VolumeBars = ({ audioLevel }) => {
  const bars = 5;
  const activeBars = Math.ceil(audioLevel * bars);
  
  return (
    <div className="flex gap-1 items-end h-6">
      {Array.from({ length: bars }).map((_, i) => (
        <div
          key={i}
          className={`w-1 rounded-full transition-all duration-100 ${
            i < activeBars
              ? 'bg-green-500'
              : 'bg-gray-300 dark:bg-gray-600'
          }`}
          style={{
            height: `${((i + 1) / bars) * 100}%`,
            opacity: i < activeBars ? 1 : 0.3
          }}
        />
      ))}
    </div>
  );
};
```

### Responsive Layouts

#### Mobile Layout (< 768px)

```
┌─────────────────────────┐
│  Voice Channels    [+]  │
├─────────────────────────┤
│  [Search...]            │
│  [Category ▼]           │
├─────────────────────────┤
│  📌 Bookmarks (3)       │
│  ┌─────────────────────┐│
│  │ Channel Card        ││
│  └─────────────────────┘│
├─────────────────────────┤
│  🔥 Active Channels     │
│  ┌─────────────────────┐│
│  │ Channel Card        ││
│  └─────────────────────┘│
│  ┌─────────────────────┐│
│  │ Channel Card        ││
│  └─────────────────────┘│
└─────────────────────────┘
```

**Channel Room Mobile:**
```
┌─────────────────────────┐
│  Gaming Lounge     [❌] │
├─────────────────────────┤
│  Participants (5/10)    │
│  ┌─────────────────────┐│
│  │ 👤 User1 🎤 [===]   ││
│  │ 👤 User2 🎤 [=====] ││
│  │ 👤 User3 🔇         ││
│  └─────────────────────┘│
├─────────────────────────┤
│  [🎤] [🎥] [🖥️] [🔊]   │
└─────────────────────────┘
```

#### Tablet Layout (768px - 1024px)

```
┌───────────────────────────────────────┐
│  Voice Channels              [+ Create]│
├───────────────────────────────────────┤
│  [Search...] [Category ▼] [Tags ▼]   │
├───────────────────────────────────────┤
│  📌 Bookmarked Channels (3)           │
│  ┌──────────┐ ┌──────────┐           │
│  │ Channel  │ │ Channel  │           │
│  │   Card   │ │   Card   │           │
│  └──────────┘ └──────────┘           │
├───────────────────────────────────────┤
│  🔥 Active Channels                   │
│  ┌──────────┐ ┌──────────┐           │
│  │ Channel  │ │ Channel  │           │
│  │   Card   │ │   Card   │           │
│  └──────────┘ └──────────┘           │
└───────────────────────────────────────┘
```

#### Desktop Layout (> 1024px)

```
┌─────────────────────────────────────────────────────────┐
│  Voice Channels                        [+ Create Channel]│
├─────────────────────────────────────────────────────────┤
│  [Search...] [Category ▼] [Tags ▼] [Sort ▼]            │
├─────────────────────────────────────────────────────────┤
│  📌 Bookmarked Channels (3)                             │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐               │
│  │ Channel  │ │ Channel  │ │ Channel  │               │
│  │   Card   │ │   Card   │ │   Card   │               │
│  └──────────┘ └──────────┘ └──────────┘               │
├─────────────────────────────────────────────────────────┤
│  👥 Friends Online (5)                                  │
│  • Friend1 (in Gaming Lounge) [Join]                   │
│  • Friend2 (in Study Hall) [Join]                      │
│  • Friend3 (not in channel)                            │
├─────────────────────────────────────────────────────────┤
│  🔥 Active Channels                                     │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐ │
│  │ Channel  │ │ Channel  │ │ Channel  │ │ Channel  │ │
│  │   Card   │ │   Card   │ │   Card   │ │   Card   │ │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Component Specifications

#### ChannelCard Component

**Desktop (300px width):**
```
┌────────────────────────────────┐
│  🎮 Gaming Lounge              │
│  by @gamer123                  │
│                                │
│  Casual gaming hangout for    │
│  FPS enthusiasts              │
│                                │
│  🏷️ fps, casual               │
│  👥 5/10  📍 Gaming           │
│                                │
│  [Join Channel] [🔖]          │
└────────────────────────────────┘
```

**Mobile (full width):**
```
┌─────────────────────────┐
│  🎮 Gaming Lounge       │
│  by @gamer123           │
│  Casual gaming hangout  │
│  🏷️ fps, casual         │
│  👥 5/10  📍 Gaming     │
│  [Join] [🔖]            │
└─────────────────────────┘
```

**Styling:**
```jsx
<div className="
  backdrop-blur-[10px]
  bg-white/10 dark:bg-black/20
  border border-white/20 dark:border-white/10
  rounded-[20px]
  shadow-glass
  p-6
  hover:transform hover:translate-y-[-4px] hover:scale-[1.02]
  transition-all duration-300
  cursor-pointer
">
  {/* Content */}
</div>
```

#### ParticipantCard Component

```
┌────────────────────────────────┐
│  👤 [Avatar]  John Doe         │
│  🎤 [====    ] 🎥 Owner       │
│  [Mute] [Kick]                │
└────────────────────────────────┘
```

**With Speaking Animation:**
```jsx
<div className={`
  relative
  ${isSpeaking ? 'speaking-indicator' : ''}
`}>
  <img
    src={avatar}
    alt={name}
    className="w-12 h-12 rounded-full"
  />
  {isSpeaking && (
    <div className="absolute inset-0 rounded-full border-2 border-green-500 animate-pulse-ring" />
  )}
</div>
```

#### AudioControls Component

```
┌─────────────────────────────────────┐
│  [🎤 Mute] [🔊 Speaker] [⚙️ Audio] │
└─────────────────────────────────────┘
```

**Button States:**
- Enabled: Green background, solid icon
- Disabled: Red background, crossed icon
- Hover: Slight scale up, shadow increase

```jsx
<button className={`
  px-4 py-2 rounded-lg
  backdrop-blur-[10px]
  ${isEnabled
    ? 'bg-green-500/20 border-green-500/30 text-green-500'
    : 'bg-red-500/20 border-red-500/30 text-red-500'
  }
  border
  hover:scale-105 hover:shadow-lg
  transition-all duration-200
`}>
  {/* Icon */}
</button>
```

### Animation Specifications

#### Page Transitions

```css
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes scaleIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

.animate-fadeIn {
  animation: fadeIn 0.3s ease-out;
}

.animate-scaleIn {
  animation: scaleIn 0.3s ease-out;
}
```

#### Hover Animations

```css
.hover-lift {
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.hover-lift:hover {
  transform: translateY(-4px) scale(1.02);
  box-shadow: 0 12px 40px 0 rgba(31, 38, 135, 0.5);
}
```

#### Speaking Indicator

```css
@keyframes pulse-ring {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  100% {
    transform: scale(1.5);
    opacity: 0;
  }
}

.speaking-indicator::before {
  content: '';
  position: absolute;
  inset: -4px;
  border: 2px solid #10b981;
  border-radius: 50%;
  animation: pulse-ring 1.5s cubic-bezier(0.215, 0.61, 0.355, 1) infinite;
}
```

#### Loading States

```jsx
const LoadingSkeleton = () => (
  <div className="animate-pulse">
    <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-3/4 mb-2" />
    <div className="h-4 bg-gray-300 dark:bg-gray-700 rounded w-1/2" />
  </div>
);
```

### Accessibility Features

#### Keyboard Navigation

- Tab: Navigate between interactive elements
- Enter/Space: Activate buttons
- Escape: Close modals
- Arrow keys: Navigate lists

#### Screen Reader Support

```jsx
<button
  aria-label="Mute microphone"
  aria-pressed={!isAudioEnabled}
  role="switch"
>
  {/* Icon */}
</button>

<div
  role="list"
  aria-label="Channel participants"
>
  {participants.map(p => (
    <div key={p.id} role="listitem">
      {/* Participant */}
    </div>
  ))}
</div>
```

#### Focus Indicators

```css
.focus-visible:focus {
  outline: 2px solid #0d59f2;
  outline-offset: 2px;
}
```

#### Color Contrast

All text maintains WCAG 2.1 Level AA contrast ratio (4.5:1 minimum):
- Light mode: Dark text on light backgrounds
- Dark mode: Light text on dark backgrounds
- Interactive elements: Clear visual distinction

### Performance Optimizations

#### GPU Acceleration

```css
.gpu-accelerated {
  transform: translateZ(0);
  will-change: transform;
}
```

#### Lazy Loading

```jsx
const VoiceChannelRoom = lazy(() => import('./pages/voice-channels/VoiceChannelRoom'));

<Suspense fallback={<LoadingSkeleton />}>
  <VoiceChannelRoom />
</Suspense>
```

#### Virtualized Lists

For large participant lists (>50 participants):

```jsx
import { FixedSizeList } from 'react-window';

<FixedSizeList
  height={400}
  itemCount={participants.length}
  itemSize={60}
  width="100%"
>
  {({ index, style }) => (
    <div style={style}>
      <ParticipantCard participant={participants[index]} />
    </div>
  )}
</FixedSizeList>
```


## Error Handling

### Backend Error Handling

#### Error Classes

```javascript
// src/utils/errors.js
class NotFoundError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.statusCode = 400;
  }
}

class ForbiddenError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ForbiddenError';
    this.statusCode = 403;
  }
}

class RateLimitError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RateLimitError';
    this.statusCode = 429;
  }
}
```

#### Service Layer Error Handling

Services throw errors, controllers catch them:

```javascript
// Service
async function joinVoiceChannel(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId);
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }
  
  if (!channel.active) {
    throw new ForbiddenError('Voice channel is not active');
  }
  
  if (channel.bannedUsers.includes(userId)) {
    throw new ForbiddenError('You are banned from this channel');
  }
  
  if (channel.participants.length >= channel.maxParticipants) {
    throw new ForbiddenError('Voice channel is full');
  }
  
  // ... rest of logic
}
```

#### Controller Layer Error Handling

Controllers catch errors and pass to error middleware:

```javascript
// Controller
async function joinChannel(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user._id;
    
    const channel = await voiceChannelService.joinVoiceChannel(id, userId);
    
    res.json({ success: true, data: channel });
  } catch (error) {
    next(error);
  }
}
```

#### Error Middleware

```javascript
// src/middleware/errorHandler.js
function errorHandler(err, req, res, next) {
  logger.error('Error occurred', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    userId: req.user?._id
  });
  
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';
  
  res.status(statusCode).json({
    success: false,
    error: {
      code: err.name || 'INTERNAL_ERROR',
      message
    }
  });
}
```

### Frontend Error Handling

#### API Error Handling

```javascript
// src/services/voiceChannelAPI.js
async function joinChannel(channelId) {
  try {
    const response = await api.post(`/voice-channels/${channelId}/join`);
    return response.data;
  } catch (error) {
    if (error.response) {
      // Server responded with error
      const { code, message } = error.response.data.error;
      
      switch (code) {
        case 'CHANNEL_NOT_FOUND':
          throw new Error('This channel no longer exists');
        case 'CHANNEL_FULL':
          throw new Error('This channel is full');
        case 'BANNED_FROM_CHANNEL':
          throw new Error('You are banned from this channel');
        default:
          throw new Error(message || 'Failed to join channel');
      }
    } else if (error.request) {
      // Request made but no response
      throw new Error('Network error. Please check your connection.');
    } else {
      // Something else happened
      throw new Error('An unexpected error occurred');
    }
  }
}
```

#### Component Error Handling

```jsx
const VoiceChannelRoom = () => {
  const [error, setError] = useState(null);
  
  const handleJoinChannel = async () => {
    try {
      setError(null);
      await joinChannel(channelId);
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    }
  };
  
  if (error) {
    return (
      <div className="error-container">
        <p>{error}</p>
        <button onClick={() => setError(null)}>Dismiss</button>
      </div>
    );
  }
  
  // ... rest of component
};
```

#### WebRTC Error Handling

```javascript
class WebRTCErrorHandler {
  static handleMediaError(error) {
    if (error.name === 'NotAllowedError') {
      return 'Camera/microphone access denied. Please grant permissions.';
    } else if (error.name === 'NotFoundError') {
      return 'No camera/microphone found. Please connect a device.';
    } else if (error.name === 'NotReadableError') {
      return 'Camera/microphone is already in use by another application.';
    } else if (error.name === 'OverconstrainedError') {
      return 'Camera/microphone does not meet requirements.';
    } else {
      return 'Failed to access camera/microphone.';
    }
  }
  
  static handleConnectionError(error) {
    if (error.name === 'InvalidStateError') {
      return 'Connection is in an invalid state. Please try again.';
    } else if (error.name === 'OperationError') {
      return 'Connection operation failed. Please check your network.';
    } else {
      return 'Failed to establish connection.';
    }
  }
}
```

### WebSocket Error Handling

#### Connection Errors

```javascript
socket.on('connect_error', (error) => {
  console.error('WebSocket connection error:', error);
  toast.error('Connection lost. Attempting to reconnect...');
});

socket.on('reconnect', (attemptNumber) => {
  console.log('WebSocket reconnected after', attemptNumber, 'attempts');
  toast.success('Connection restored');
});

socket.on('reconnect_failed', () => {
  console.error('WebSocket reconnection failed');
  toast.error('Failed to reconnect. Please refresh the page.');
});
```

#### Event Errors

```javascript
socket.on('error', (error) => {
  console.error('WebSocket error:', error);
  
  switch (error.code) {
    case 'CHANNEL_NOT_FOUND':
      toast.error('Channel no longer exists');
      navigate('/voice-channels');
      break;
    case 'NOT_AUTHORIZED':
      toast.error('You are not authorized to perform this action');
      break;
    default:
      toast.error('An error occurred. Please try again.');
  }
});
```

### Graceful Degradation

#### WebRTC Not Supported

```jsx
const WebRTCCheck = ({ children }) => {
  const [supported, setSupported] = useState(true);
  
  useEffect(() => {
    if (!navigator.mediaDevices || !window.RTCPeerConnection) {
      setSupported(false);
    }
  }, []);
  
  if (!supported) {
    return (
      <div className="error-container">
        <h2>WebRTC Not Supported</h2>
        <p>Your browser does not support voice/video calls.</p>
        <p>Please use Chrome, Firefox, Safari, or Edge.</p>
      </div>
    );
  }
  
  return children;
};
```

#### Network Issues

```javascript
// Detect network quality
class NetworkQualityDetector {
  constructor() {
    this.quality = 'good';
    this.connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  }
  
  getQuality() {
    if (!this.connection) return 'unknown';
    
    const { effectiveType, downlink } = this.connection;
    
    if (effectiveType === '4g' && downlink > 5) {
      return 'excellent';
    } else if (effectiveType === '4g' || (effectiveType === '3g' && downlink > 2)) {
      return 'good';
    } else if (effectiveType === '3g') {
      return 'fair';
    } else {
      return 'poor';
    }
  }
  
  showWarning() {
    const quality = this.getQuality();
    
    if (quality === 'poor' || quality === 'fair') {
      toast.warning('Poor network connection detected. Audio/video quality may be affected.');
    }
  }
}
```

### User Feedback

#### Loading States

```jsx
const LoadingButton = ({ loading, children, ...props }) => (
  <button disabled={loading} {...props}>
    {loading ? (
      <>
        <Spinner className="mr-2" />
        Loading...
      </>
    ) : (
      children
    )}
  </button>
);
```

#### Success Messages

```javascript
// After successful action
toast.success('Channel created successfully!');
toast.success('Joined channel');
toast.success('Invitation sent');
```

#### Error Messages

```javascript
// User-friendly error messages
toast.error('Failed to join channel. Please try again.');
toast.error('Channel is full. Try again later.');
toast.error('You are banned from this channel.');
```

#### Confirmation Dialogs

```jsx
const ConfirmDeleteChannel = ({ isOpen, onClose, onConfirm }) => (
  <GlassModal isOpen={isOpen} onClose={onClose} title="Delete Channel">
    <p>Are you sure you want to delete this channel?</p>
    <p>This action cannot be undone.</p>
    <div className="flex gap-2 mt-4">
      <button onClick={onClose}>Cancel</button>
      <button onClick={onConfirm} className="bg-red-500">
        Delete
      </button>
    </div>
  </GlassModal>
);
```


## Testing Strategy

### Overview

The testing strategy follows a dual approach combining unit tests for specific examples and integration tests for end-to-end flows. Property-based testing is NOT applicable for this feature as it primarily involves infrastructure (WebRTC, WebSocket), UI rendering, and external service integration.

### Why Property-Based Testing Does Not Apply

Voice channels redesign involves:
1. **Infrastructure as Code**: WebRTC configuration, WebSocket namespaces
2. **UI Rendering**: Glassmorphism components, audio visualizations
3. **External Service Integration**: WebRTC peer connections, STUN/TURN servers
4. **Real-time Communication**: WebSocket events, signaling
5. **Side-effect Operations**: Media stream management, peer connection lifecycle

These are NOT suitable for property-based testing. Instead, we use:
- **Unit tests** for business logic and utilities
- **Integration tests** for API endpoints and database operations
- **E2E tests** for critical user flows
- **Manual tests** for WebRTC functionality and UI/UX

### Unit Tests

#### Backend Unit Tests

**Service Layer Tests:**

```javascript
// src/tests/services/voiceChannelService.test.js
describe('VoiceChannelService', () => {
  describe('createVoiceChannel', () => {
    it('should create a channel with valid data', async () => {
      const data = {
        name: 'Test Channel',
        description: 'Test description',
        category: 'Gaming',
        tags: ['test', 'gaming'],
        isPublic: true,
        maxParticipants: 10
      };
      
      const channel = await voiceChannelService.createVoiceChannel('user_id', data);
      
      expect(channel.name).toBe('Test Channel');
      expect(channel.category).toBe('Gaming');
      expect(channel.uniqueCode).toHaveLength(8);
      expect(channel.creator.toString()).toBe('user_id');
    });
    
    it('should throw ValidationError for invalid name', async () => {
      const data = { name: '' };
      
      await expect(
        voiceChannelService.createVoiceChannel('user_id', data)
      ).rejects.toThrow(ValidationError);
    });
    
    it('should throw ValidationError for invalid maxParticipants', async () => {
      const data = {
        name: 'Test',
        maxParticipants: 100 // exceeds limit
      };
      
      await expect(
        voiceChannelService.createVoiceChannel('user_id', data)
      ).rejects.toThrow(ValidationError);
    });
  });
  
  describe('joinVoiceChannel', () => {
    it('should add user to channel', async () => {
      const channel = await voiceChannelService.joinVoiceChannel('channel_id', 'user_id');
      
      expect(channel.participants).toContainEqual(
        expect.objectContaining({ user: 'user_id' })
      );
      expect(channel.memberCount).toBe(channel.participants.length);
    });
    
    it('should throw NotFoundError for non-existent channel', async () => {
      await expect(
        voiceChannelService.joinVoiceChannel('invalid_id', 'user_id')
      ).rejects.toThrow(NotFoundError);
    });
    
    it('should throw ForbiddenError when channel is full', async () => {
      // Create channel at max capacity
      const channel = await createFullChannel();
      
      await expect(
        voiceChannelService.joinVoiceChannel(channel._id, 'new_user_id')
      ).rejects.toThrow(ForbiddenError);
    });
    
    it('should throw ForbiddenError for banned users', async () => {
      const channel = await createChannelWithBannedUser('user_id');
      
      await expect(
        voiceChannelService.joinVoiceChannel(channel._id, 'user_id')
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
```

**Utility Tests:**

```javascript
// src/tests/utils/channelUtils.test.js
describe('Channel Utilities', () => {
  describe('generateUniqueCode', () => {
    it('should generate 8-character code', () => {
      const code = generateUniqueCode();
      expect(code).toHaveLength(8);
    });
    
    it('should generate alphanumeric code', () => {
      const code = generateUniqueCode();
      expect(code).toMatch(/^[A-Z0-9]{8}$/);
    });
    
    it('should generate unique codes', () => {
      const codes = new Set();
      for (let i = 0; i < 100; i++) {
        codes.add(generateUniqueCode());
      }
      expect(codes.size).toBe(100);
    });
  });
});
```

#### Frontend Unit Tests

**Component Tests:**

```javascript
// client/src/tests/components/ChannelCard.test.jsx
describe('ChannelCard', () => {
  const mockChannel = {
    _id: 'channel_id',
    name: 'Test Channel',
    description: 'Test description',
    category: 'Gaming',
    tags: ['test'],
    memberCount: 5,
    maxParticipants: 10,
    creator: {
      handle: 'testuser',
      name: 'Test User'
    }
  };
  
  it('should render channel information', () => {
    render(<ChannelCard channel={mockChannel} />);
    
    expect(screen.getByText('Test Channel')).toBeInTheDocument();
    expect(screen.getByText('Test description')).toBeInTheDocument();
    expect(screen.getByText('5/10')).toBeInTheDocument();
  });
  
  it('should call onJoin when join button clicked', () => {
    const onJoin = jest.fn();
    render(<ChannelCard channel={mockChannel} onJoin={onJoin} />);
    
    fireEvent.click(screen.getByText('Join'));
    expect(onJoin).toHaveBeenCalledWith(mockChannel._id);
  });
  
  it('should show full indicator when at capacity', () => {
    const fullChannel = { ...mockChannel, memberCount: 10 };
    render(<ChannelCard channel={fullChannel} />);
    
    expect(screen.getByText('Full')).toBeInTheDocument();
  });
});
```

**Hook Tests:**

```javascript
// client/src/tests/hooks/useVoiceChannel.test.js
describe('useVoiceChannel', () => {
  it('should fetch channel on mount', async () => {
    const { result, waitForNextUpdate } = renderHook(() =>
      useVoiceChannel('channel_id')
    );
    
    expect(result.current.loading).toBe(true);
    
    await waitForNextUpdate();
    
    expect(result.current.loading).toBe(false);
    expect(result.current.channel).toBeDefined();
  });
  
  it('should handle join channel', async () => {
    const { result } = renderHook(() => useVoiceChannel('channel_id'));
    
    await act(async () => {
      await result.current.joinChannel();
    });
    
    expect(result.current.channel.participants).toContainEqual(
      expect.objectContaining({ user: currentUserId })
    );
  });
});
```

### Integration Tests

#### API Endpoint Tests

```javascript
// src/tests/integration/voiceChannel.routes.test.js
describe('Voice Channel API', () => {
  let authToken;
  let userId;
  
  beforeAll(async () => {
    const user = await createTestUser();
    userId = user._id;
    authToken = generateAuthToken(user);
  });
  
  describe('POST /api/voice-channels', () => {
    it('should create a new channel', async () => {
      const response = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Test Channel',
          description: 'Test description',
          category: 'Gaming',
          isPublic: true,
          maxParticipants: 10
        });
      
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe('Test Channel');
      expect(response.body.data.uniqueCode).toHaveLength(8);
    });
    
    it('should return 401 without auth token', async () => {
      const response = await request(app)
        .post('/api/voice-channels')
        .send({ name: 'Test' });
      
      expect(response.status).toBe(401);
    });
    
    it('should return 400 for invalid data', async () => {
      const response = await request(app)
        .post('/api/voice-channels')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: '' });
      
      expect(response.status).toBe(400);
    });
  });
  
  describe('POST /api/voice-channels/:id/join', () => {
    let channelId;
    
    beforeEach(async () => {
      const channel = await createTestChannel();
      channelId = channel._id;
    });
    
    it('should join channel', async () => {
      const response = await request(app)
        .post(`/api/voice-channels/${channelId}/join`)
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.participants).toContainEqual(
        expect.objectContaining({ user: userId.toString() })
      );
    });
    
    it('should return 404 for non-existent channel', async () => {
      const response = await request(app)
        .post('/api/voice-channels/invalid_id/join')
        .set('Authorization', `Bearer ${authToken}`);
      
      expect(response.status).toBe(404);
    });
  });
});
```

#### WebSocket Tests

```javascript
// src/tests/integration/voiceChannelSocket.test.js
describe('Voice Channel WebSocket', () => {
  let io, clientSocket;
  
  beforeAll((done) => {
    io = require('socket.io-client');
    clientSocket = io('http://localhost:3000/voice-channels', {
      auth: { token: authToken }
    });
    clientSocket.on('connect', done);
  });
  
  afterAll(() => {
    clientSocket.close();
  });
  
  it('should broadcast user-joined event', (done) => {
    const channelId = 'test_channel_id';
    
    clientSocket.on('voice-channel:user-joined', (data) => {
      expect(data.channelId).toBe(channelId);
      expect(data.participant).toBeDefined();
      done();
    });
    
    clientSocket.emit('voice-channel:join', { channelId, userId });
  });
  
  it('should broadcast user-left event', (done) => {
    const channelId = 'test_channel_id';
    
    clientSocket.on('voice-channel:user-left', (data) => {
      expect(data.channelId).toBe(channelId);
      expect(data.userId).toBe(userId);
      done();
    });
    
    clientSocket.emit('voice-channel:leave', { channelId, userId });
  });
});
```

### End-to-End Tests

#### Critical User Flows

```javascript
// client/src/tests/e2e/voiceChannels.e2e.test.js
describe('Voice Channels E2E', () => {
  let page;
  
  beforeAll(async () => {
    page = await browser.newPage();
    await page.goto('http://localhost:5173');
    await loginUser(page);
  });
  
  it('should create and join a channel', async () => {
    // Navigate to voice channels
    await page.click('[href="/voice-channels"]');
    await page.waitForSelector('.channel-list');
    
    // Click create channel
    await page.click('button:has-text("Create Channel")');
    await page.waitForSelector('.create-channel-modal');
    
    // Fill form
    await page.fill('input[name="name"]', 'E2E Test Channel');
    await page.fill('textarea[name="description"]', 'Test description');
    await page.selectOption('select[name="category"]', 'Gaming');
    
    // Submit
    await page.click('button:has-text("Create")');
    await page.waitForSelector('.channel-room');
    
    // Verify in channel
    expect(await page.textContent('h1')).toBe('E2E Test Channel');
    expect(await page.isVisible('.audio-controls')).toBe(true);
  });
  
  it('should join existing channel', async () => {
    await page.goto('http://localhost:5173/voice-channels');
    
    // Find and join first channel
    await page.click('.channel-card:first-child button:has-text("Join")');
    await page.waitForSelector('.channel-room');
    
    // Verify in channel
    expect(await page.isVisible('.participant-list')).toBe(true);
    expect(await page.isVisible('.audio-controls')).toBe(true);
  });
  
  it('should leave channel', async () => {
    // Assuming already in a channel
    await page.click('button:has-text("Leave")');
    await page.waitForSelector('.channel-list');
    
    // Verify back on browse page
    expect(await page.url()).toContain('/voice-channels');
  });
});
```

### Manual Testing Checklist

#### WebRTC Functionality

- [ ] Microphone access granted
- [ ] Audio transmitted to other participants
- [ ] Audio received from other participants
- [ ] Audio quality is clear
- [ ] Latency is acceptable (<300ms)
- [ ] Camera access granted (when enabled)
- [ ] Video transmitted to other participants
- [ ] Video received from other participants
- [ ] Video quality is good (720p)
- [ ] Screen sharing works
- [ ] Screen share visible to all participants
- [ ] Connection recovers after network interruption

#### Multi-User Testing

- [ ] Multiple users can join same channel
- [ ] Participant list updates in real-time
- [ ] Speaking indicators work for all users
- [ ] Audio visualizations work for all users
- [ ] User leaving updates participant list
- [ ] Channel deletion disconnects all users

#### UI/UX Testing

- [ ] Glassmorphism effects render correctly
- [ ] Hover animations are smooth (60fps)
- [ ] Audio visualizations are smooth (60fps)
- [ ] Responsive on mobile (portrait/landscape)
- [ ] Responsive on tablet
- [ ] Responsive on desktop
- [ ] Dark mode works correctly
- [ ] Keyboard navigation works
- [ ] Screen reader announces elements correctly
- [ ] Focus indicators are visible

#### Browser Compatibility

- [ ] Chrome 90+ (desktop)
- [ ] Firefox 88+ (desktop)
- [ ] Safari 14+ (desktop)
- [ ] Edge 90+ (desktop)
- [ ] Chrome Android 90+
- [ ] iOS Safari 14+

### Performance Testing

#### Load Testing

```javascript
// Test with multiple concurrent users
describe('Load Testing', () => {
  it('should handle 50 participants in one channel', async () => {
    const participants = [];
    
    for (let i = 0; i < 50; i++) {
      const user = await createTestUser();
      const token = generateAuthToken(user);
      participants.push({ user, token });
    }
    
    // All join same channel
    const channelId = 'test_channel_id';
    const promises = participants.map(({ token }) =>
      request(app)
        .post(`/api/voice-channels/${channelId}/join`)
        .set('Authorization', `Bearer ${token}`)
    );
    
    const responses = await Promise.all(promises);
    
    // All should succeed
    responses.forEach(response => {
      expect(response.status).toBe(200);
    });
    
    // Verify channel has 50 participants
    const channel = await VoiceChannel.findById(channelId);
    expect(channel.participants.length).toBe(50);
  });
});
```

#### Performance Benchmarks

- API response time: <100ms for 95th percentile
- WebSocket event delivery: <500ms
- Voice latency: <300ms
- Page load time: <2 seconds
- Time to interactive: <3 seconds
- Animation frame rate: 60fps

### Test Coverage Goals

- Unit tests: 80%+ coverage
- Integration tests: Critical paths covered
- E2E tests: Main user flows covered
- Manual tests: All WebRTC and UI features tested

### Continuous Integration

```yaml
# .github/workflows/test.yml
name: Test Voice Channels

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          npm install
          cd client && npm install
      
      - name: Run backend tests
        run: npm test
      
      - name: Run frontend tests
        run: cd client && npm test
      
      - name: Run E2E tests
        run: npm run test:e2e
      
      - name: Upload coverage
        uses: codecov/codecov-action@v2
```

---

## Summary

This design document provides a comprehensive blueprint for the voice channels redesign, including:

1. **Complete separation** from meetings system with dedicated routes, models, and components
2. **Scalable architecture** supporting 100+ concurrent channels with 50 participants each
3. **Modern WebRTC implementation** with peer connection management and quality adaptation
4. **Real-time communication** via WebSocket with proper event handling
5. **Glassmorphism UI** with smooth animations and audio visualizations
6. **Mobile-responsive design** that works seamlessly across devices
7. **Comprehensive error handling** for graceful degradation
8. **Testing strategy** focused on unit tests, integration tests, and E2E tests

The design follows the project's established patterns and best practices while introducing a Discord-style casual hangout experience for voice channels.

