# Voice Channels - Data Models

## VoiceRoom Model

```javascript
const mongoose = require('mongoose');

const voiceRoomSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    name: {
        type: String,
        required: [true, 'Room name is required'],
        trim: true,
        minlength: [3, 'Room name must be at least 3 characters'],
        maxlength: [100, 'Room name cannot exceed 100 characters']
    },
    
    topic: {
        type: String,
        trim: true,
        maxlength: [200, 'Topic cannot exceed 200 characters']
    },
    
    description: {
        type: String,
        trim: true,
        maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    
    // ===== OWNERSHIP =====
    host: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Room must have a host'],
        index: true
    },
    
    moderators: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    
    // ===== PARTICIPANTS =====
    speakers: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        joinedAt: {
            type: Date,
            default: Date.now
        },
        isMuted: {
            type: Boolean,
            default: false
        }
    }],
    
    listeners: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        joinedAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    speakerLimit: {
        type: Number,
        default: 10,
        min: 1,
        max: 50
    },
    
    listenerLimit: {
        type: Number,
        default: 1000,
        min: 0
    },
    
    // ===== SETTINGS =====
    isPublic: {
        type: Boolean,
        default: true,
        index: true
    },
    
    isRecording: {
        type: Boolean,
        default: false
    },
    
    allowRaiseHand: {
        type: Boolean,
        default: true
    },
    
    requireApproval: {
        type: Boolean,
        default: false
    },
    
    // ===== SCHEDULING =====
    scheduledFor: {
        type: Date,
        default: null,
        index: true
    },
    
    startedAt: {
        type: Date,
        default: null
    },
    
    endedAt: {
        type: Date,
        default: null
    },
    
    duration: {
        type: Number, // seconds
        default: 0
    },
    
    // ===== RECORDING =====
    recordingUrl: {
        type: String,
        default: null
    },
    
    transcriptUrl: {
        type: String,
        default: null
    },
    
    recordingSize: {
        type: Number, // bytes
        default: 0
    },
    
    // ===== STATISTICS =====
    peakListeners: {
        type: Number,
        default: 0
    },
    
    totalJoins: {
        type: Number,
        default: 0
    },
    
    totalSpeakers: {
        type: Number,
        default: 0
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['scheduled', 'live', 'ended', 'cancelled'],
        default: 'scheduled',
        index: true
    },
    
    // ===== WEBRTC =====
    mediasoupRouterId: {
        type: String,
        default: null
    },
    
    // ===== METADATA =====
    tags: [{ type: String }],
    
    category: {
        type: String,
        enum: ['technology', 'business', 'entertainment', 'education', 'other'],
        default: 'other'
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
voiceRoomSchema.index({ status: 1, scheduledFor: 1 });
voiceRoomSchema.index({ host: 1, status: 1 });
voiceRoomSchema.index({ isPublic: 1, status: 1 });

// ===== VIRTUALS =====
voiceRoomSchema.virtual('speakerCount').get(function() {
    return this.speakers.length;
});

voiceRoomSchema.virtual('listenerCount').get(function() {
    return this.listeners.length;
});

voiceRoomSchema.virtual('totalParticipants').get(function() {
    return this.speakerCount + this.listenerCount;
});

voiceRoomSchema.virtual('isLive').get(function() {
    return this.status === 'live';
});

// ===== INSTANCE METHODS =====
voiceRoomSchema.methods.addSpeaker = async function(userId) {
    if (this.speakers.length >= this.speakerLimit) {
        throw new Error('Speaker limit reached');
    }
    
    // Remove from listeners if present
    this.listeners = this.listeners.filter(l => !l.user.equals(userId));
    
    // Add to speakers
    if (!this.speakers.some(s => s.user.equals(userId))) {
        this.speakers.push({ user: userId, joinedAt: new Date() });
        this.totalSpeakers += 1;
    }
    
    await this.save();
    return this;
};

voiceRoomSchema.methods.removeSpeaker = async function(userId) {
    this.speakers = this.speakers.filter(s => !s.user.equals(userId));
    await this.save();
    return this;
};

voiceRoomSchema.methods.addListener = async function(userId) {
    if (this.listenerLimit > 0 && this.listeners.length >= this.listenerLimit) {
        throw new Error('Listener limit reached');
    }
    
    if (!this.listeners.some(l => l.user.equals(userId))) {
        this.listeners.push({ user: userId, joinedAt: new Date() });
        this.totalJoins += 1;
        
        // Update peak listeners
        if (this.listenerCount > this.peakListeners) {
            this.peakListeners = this.listenerCount;
        }
    }
    
    await this.save();
    return this;
};

voiceRoomSchema.methods.removeListener = async function(userId) {
    this.listeners = this.listeners.filter(l => !l.user.equals(userId));
    await this.save();
    return this;
};

voiceRoomSchema.methods.start = async function() {
    this.status = 'live';
    this.startedAt = new Date();
    await this.save();
    return this;
};

voiceRoomSchema.methods.end = async function() {
    this.status = 'ended';
    this.endedAt = new Date();
    if (this.startedAt) {
        this.duration = Math.floor((this.endedAt - this.startedAt) / 1000);
    }
    await this.save();
    return this;
};

const VoiceRoom = mongoose.model('VoiceRoom', voiceRoomSchema);

module.exports = VoiceRoom;
```

## RaisedHand Model

```javascript
const raisedHandSchema = new mongoose.Schema({
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'VoiceRoom',
        required: true,
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    raisedAt: {
        type: Date,
        default: Date.now
    },
    
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected', 'cancelled'],
        default: 'pending',
        index: true
    },
    
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    reviewedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

raisedHandSchema.index({ room: 1, status: 1, raisedAt: 1 });

const RaisedHand = mongoose.model('RaisedHand', raisedHandSchema);

module.exports = RaisedHand;
```

## WebRTC Transport Model (Redis)

```javascript
// Stored in Redis for fast access
{
  "transport:{transportId}": {
    "roomId": "65a1b2c3d4e5f6g7h8i9j0k1",
    "userId": "65a1b2c3d4e5f6g7h8i9j0k2",
    "type": "send" | "receive",
    "dtlsParameters": {...},
    "iceParameters": {...},
    "iceCandidates": [...],
    "createdAt": "2025-01-29T12:00:00Z"
  }
}
```

## Recording Model

```javascript
const recordingSchema = new mongoose.Schema({
    room: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'VoiceRoom',
        required: true,
        index: true
    },
    
    url: {
        type: String,
        required: true
    },
    
    duration: {
        type: Number, // seconds
        required: true
    },
    
    size: {
        type: Number, // bytes
        required: true
    },
    
    format: {
        type: String,
        enum: ['mp3', 'wav', 'opus'],
        default: 'mp3'
    },
    
    transcriptUrl: {
        type: String,
        default: null
    },
    
    transcriptStatus: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending'
    },
    
    downloads: {
        type: Number,
        default: 0
    },
    
    isPublic: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true
});

const Recording = mongoose.model('Recording', recordingSchema);

module.exports = Recording;
```

## Relationships

```
User ──< host >── VoiceRoom
User ──< moderators >── VoiceRoom
User ──< speakers >── VoiceRoom
User ──< listeners >── VoiceRoom
VoiceRoom ──< room >── RaisedHand
VoiceRoom ──< room >── Recording
```

## Migration Strategy

```javascript
// Add voice room fields to User model
User.schema.add({
    voiceRoomsHosted: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'VoiceRoom'
    }],
    voiceRoomsJoined: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'VoiceRoom'
    }],
    voiceMinutesUsed: {
        type: Number,
        default: 0
    }
});
```

---

**Next Steps**: Review [API Specification](./api-spec.md)
