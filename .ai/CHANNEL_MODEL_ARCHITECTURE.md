# Channel Model Architecture

## Overview

The `Channel` model (formerly `VoiceChannel`) is a unified model that supports multiple types of virtual rooms for real-time communication.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Channel Model                            │
│                  (Generic Virtual Room)                      │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  MongoDB Collection: "voicechannels"                         │
│  Mongoose Model: "Channel"                                   │
│  Backward Compat: "VoiceChannel" (alias)                     │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ Supports Multiple Types
                            ▼
        ┌───────────────────────────────────────┐
        │                                       │
        ▼                                       ▼
┌──────────────┐                      ┌──────────────┐
│   Meetings   │                      │ Voice Rooms  │
│   Webinars   │                      │   Classes    │
│    Events    │                      │   Hangouts   │
└──────────────┘                      └──────────────┘
        │                                       │
        │                                       │
        ▼                                       ▼
┌──────────────┐                      ┌──────────────┐
│ /api/meetings│                      │/api/voice-   │
│              │                      │  channels    │
└──────────────┘                      └──────────────┘
```

## API Endpoints

All three endpoints use the same model and routes:

```
┌─────────────────────────────────────────────────────────────┐
│                    API Endpoints                             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  1. /api/meetings          → voiceChannelRoutes             │
│     (Meetings/Webinars UI)                                   │
│                                                              │
│  2. /api/voice-channels    → voiceChannelRoutes             │
│     (Original endpoint)                                      │
│                                                              │
│  3. /api/rooms             → voiceChannelRoutes             │
│     (Backward compatibility)                                 │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ All route to
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              voiceChannelRoutes                              │
│         (src/routes/voiceChannel.routes.js)                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  GET    /              → getVoiceChannels                    │
│  GET    /:id           → getVoiceChannel                     │
│  POST   /              → createVoiceChannel                  │
│  POST   /:id/join      → joinVoiceChannel                    │
│  POST   /:id/leave     → leaveVoiceChannel                   │
│  DELETE /:id           → deleteVoiceChannel                  │
│  PUT    /:id           → updateVoiceChannel                  │
│  ...and more                                                 │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ Uses
                            ▼
┌─────────────────────────────────────────────────────────────┐
│           voiceChannelController                             │
│      (src/controllers/voiceChannelController.js)             │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Thin controllers - delegate to service layer                │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ Calls
                            ▼
┌─────────────────────────────────────────────────────────────┐
│            voiceChannelService                               │
│       (src/services/voiceChannelService.js)                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  Business logic for channel operations                       │
│  - Create, join, leave, delete channels                      │
│  - Manage participants and permissions                       │
│  - Handle invitations and bookmarks                          │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ Uses
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  Channel Model                               │
│              (src/models/VoiceChannel.js)                    │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  const { Channel } = require('../models');                   │
│  // or                                                       │
│  const { VoiceChannel } = require('../models');              │
│                                                              │
│  Both work! Backward compatible.                             │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

## Data Flow Example: Creating a Meeting

```
Frontend                    Backend                     Database
   │                          │                            │
   │  POST /api/meetings      │                            │
   ├─────────────────────────>│                            │
   │  { name, description }   │                            │
   │                          │                            │
   │                          │  voiceChannelController    │
   │                          │  .createVoiceChannel()     │
   │                          │           │                │
   │                          │           ▼                │
   │                          │  voiceChannelService       │
   │                          │  .createVoiceChannel()     │
   │                          │           │                │
   │                          │           ▼                │
   │                          │  Channel.create({...})     │
   │                          │           │                │
   │                          │           ├───────────────>│
   │                          │           │  INSERT INTO   │
   │                          │           │  voicechannels │
   │                          │           │<───────────────┤
   │                          │           │  Document      │
   │                          │           ▼                │
   │                          │  Populate creator          │
   │                          │  Emit WebSocket event      │
   │                          │           │                │
   │<─────────────────────────┤           │                │
   │  { success, data }       │           │                │
   │                          │           │                │
   │  Navigate to meeting     │           │                │
   │                          │           │                │
```

## Model Schema Highlights

```javascript
{
  name: String,              // Channel name
  description: String,       // Channel description
  creator: ObjectId,         // User who created it
  category: String,          // Gaming, Study, Music, Social, Work, Other
  type: String,              // Optional: meeting, webinar, class, event, voice-room
  isPublic: Boolean,         // Public or private
  participants: [{           // Current participants
    user: ObjectId,
    role: String,            // owner, moderator, member
    joinedAt: Date,
    isMuted: Boolean,
    isSpeaking: Boolean
  }],
  maxParticipants: Number,   // Capacity limit
  settings: {                // Channel settings
    allowScreenShare: Boolean,
    allowRecording: Boolean,
    requireApproval: Boolean
  },
  // ... many more fields
}
```

## Frontend Usage

### Meetings Page
```javascript
// client/src/pages/meetings/MeetingsDiscovery.jsx
import meetingsAPI from '../../services/meetingsAPI';

// Fetch meetings
const meetings = await meetingsAPI.getMeetings();
// → GET /api/meetings

// Create meeting
const meeting = await meetingsAPI.createMeeting(data);
// → POST /api/meetings
```

### Voice Rooms Page (if you have one)
```javascript
// client/src/pages/voice/VoiceRooms.jsx
import { voiceChannelAPI } from '../../services/api';

// Fetch voice channels
const channels = await voiceChannelAPI.getAll();
// → GET /api/voice-channels

// Create voice channel
const channel = await voiceChannelAPI.create(data);
// → POST /api/voice-channels
```

## Key Takeaways

1. **One Model, Multiple Uses:** The `Channel` model supports all types of virtual rooms
2. **Three Endpoints, Same Routes:** All endpoints use the same controller/service/model
3. **Backward Compatible:** Old code using `VoiceChannel` still works
4. **No Database Changes:** Collection name stays as `voicechannels`
5. **Clear Naming:** `Channel` is generic and reflects actual usage

## Future Enhancements

### Add Type Field (Optional)
```javascript
// When creating a channel, specify the type
const meeting = await Channel.create({
  name: 'Team Standup',
  type: 'meeting',  // ← Explicit type
  category: 'Work',
  // ...
});

// Query by type
const meetings = await Channel.find({ type: 'meeting' });
const webinars = await Channel.find({ type: 'webinar' });
const voiceRooms = await Channel.find({ type: 'voice-room' });
```

### Separate Frontend Routes
```javascript
// Different UI for different types
/meetings        → Shows channels with type='meeting'
/webinars        → Shows channels with type='webinar'
/voice-channels  → Shows channels with type='voice-room'
/classes         → Shows channels with type='class'
```

But all use the same backend model and API!

---

**This architecture provides maximum flexibility with minimal complexity.**
