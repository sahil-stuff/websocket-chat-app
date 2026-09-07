/**
 * CallLog Model
 * 
 * Defines the schema for call history (voice and video)
 * Tracks call duration, participants, and quality metrics
 * 
 * @module models/CallLog
 * @requires mongoose
 */

const mongoose = require('mongoose');

const callLogSchema = new mongoose.Schema({
    // ===== CALL TYPE =====
    type: {
        type: String,
        enum: ['voice', 'video', 'audio', 'group_voice', 'group_video', 'screen_share'],
        required: true,
        index: true
    },
    
    // ===== PARTICIPANTS =====
    caller: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Call must have a caller'],
        index: true
    },
    
    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
        index: true
    },
    
    participants: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        joinedAt: { type: Date, default: Date.now },
        leftAt: { type: Date },
        duration: { type: Number, default: 0 }, // seconds
        status: {
            type: String,
            enum: ['joined', 'left', 'missed', 'declined', 'busy', 'ringing', 'connected'],
            default: 'joined'
        }
    }],
    
    // ===== CALL DETAILS =====
    chat: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Chat',
        default: null
    },
    
    community: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Community',
        default: null
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['initiated', 'ringing', 'answered', 'ongoing', 'ended', 'missed', 'declined', 'failed', 'busy', 'cancelled'],
        default: 'initiated',
        index: true
    },
    
    endReason: {
        type: String,
        enum: ['completed', 'cancelled', 'declined', 'missed', 'failed', 'timeout', 'network_error', 'other'],
        default: null
    },
    
    // ===== TIMING =====
    initiatedAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    ringingAt: {
        type: Date,
        default: null
    },
    
    answeredAt: {
        type: Date,
        default: null
    },
    
    endedAt: {
        type: Date,
        default: null
    },
    
    duration: {
        type: Number,
        default: 0,
        min: 0 // in seconds
    },
    
    ringDuration: {
        type: Number,
        default: 0,
        min: 0 // seconds
    },
    
    // ===== QUALITY METRICS =====
    quality: {
        averageRating: { type: Number, min: 1, max: 5 },
        videoQuality: {
            type: String,
            enum: ['low', 'medium', 'high', 'hd'],
            default: null
        },
        audioQuality: {
            type: String,
            enum: ['poor', 'fair', 'good', 'excellent'],
            default: null
        },
        connection: {
            type: String,
            enum: ['poor', 'fair', 'good', 'excellent'],
            default: null
        }
    },
    
    // ===== NETWORK STATS =====
    networkStats: {
        averageBitrate: { type: Number, default: 0 }, // kbps
        packetLoss: { type: Number, default: 0 }, // percentage
        jitter: { type: Number, default: 0 }, // ms
        latency: { type: Number, default: 0 }, // ms
        reconnections: { type: Number, default: 0 }
    },
    
    // ===== MEDIA STATS =====
    mediaStats: {
        videoEnabled: { type: Boolean, default: false },
        audioEnabled: { type: Boolean, default: true },
        screenShareEnabled: { type: Boolean, default: false },
        recordingEnabled: { type: Boolean, default: false },
        
        bytesSent: { type: Number, default: 0 },
        bytesReceived: { type: Number, default: 0 },
        
        videoCodec: { type: String },
        audioCodec: { type: String },
        
        resolution: {
            width: { type: Number },
            height: { type: Number }
        },
        
        frameRate: { type: Number }
    },
    
    // ===== RECORDING =====
    recording: {
        isRecorded: { type: Boolean, default: false },
        recordingUrl: { type: String },
        recordingDuration: { type: Number, default: 0 },
        recordingSize: { type: Number, default: 0 }, // bytes
        recordingStartedAt: { type: Date },
        recordingEndedAt: { type: Date },
        recordedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },
    
    // ===== DEVICE INFO =====
    devices: {
        caller: {
            type: { type: String, enum: ['mobile', 'desktop', 'web'], default: 'web' },
            os: { type: String },
            browser: { type: String },
            camera: { type: String },
            microphone: { type: String }
        },
        receiver: {
            type: { type: String, enum: ['mobile', 'desktop', 'web'] },
            os: { type: String },
            browser: { type: String }
        }
    },
    
    // ===== FEATURES USED =====
    featuresUsed: {
        screenShare: { type: Boolean, default: false },
        backgroundBlur: { type: Boolean, default: false },
        virtualBackground: { type: Boolean, default: false },
        filters: { type: Boolean, default: false },
        chat: { type: Boolean, default: false },
        fileSharing: { type: Boolean, default: false }
    },
    
    // ===== METADATA =====
    isGroupCall: {
        type: Boolean,
        default: false
    },
    
    maxParticipants: {
        type: Number,
        default: 2,
        min: 2
    },
    
    peakParticipants: {
        type: Number,
        default: 0
    },
    
    // ===== SERVER INFO =====
    server: {
        region: { type: String },
        serverId: { type: String },
        turnServer: { type: String }
    },
    
    // ===== ERRORS & ISSUES =====
    errors: [{
        type: { type: String },
        message: { type: String },
        timestamp: { type: Date, default: Date.now },
        severity: {
            type: String,
            enum: ['low', 'medium', 'high', 'critical']
        }
    }],
    
    // ===== RATINGS & FEEDBACK =====
    ratings: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        rating: { type: Number, min: 1, max: 5 },
        feedback: { type: String },
        issues: [{ type: String }],
        timestamp: { type: Date, default: Date.now }
    }],
    
    // ===== COST & BILLING =====
    billing: {
        cost: { type: Number, default: 0 },
        currency: { type: String, default: 'USD' },
        billedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }
    },
    
    // ===== ENCRYPTION =====
    encryption: {
        enabled: { type: Boolean, default: true },
        protocol: { type: String, default: 'DTLS-SRTP' },
        verified: { type: Boolean, default: false }
    },
    
    // ===== PRIVACY =====
    isPrivate: {
        type: Boolean,
        default: true
    },
    
    isDeleted: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
callLogSchema.index({ caller: 1, initiatedAt: -1 });
callLogSchema.index({ receiver: 1, initiatedAt: -1 });
callLogSchema.index({ chat: 1, initiatedAt: -1 });
callLogSchema.index({ status: 1, initiatedAt: -1 });
callLogSchema.index({ type: 1, status: 1 });

// ===== VIRTUALS =====
callLogSchema.virtual('formattedDuration').get(function() {
    const hours = Math.floor(this.duration / 3600);
    const minutes = Math.floor((this.duration % 3600) / 60);
    const seconds = this.duration % 60;
    
    if (hours > 0) {
        return `${hours}h ${minutes}m ${seconds}s`;
    } else if (minutes > 0) {
        return `${minutes}m ${seconds}s`;
    } else {
        return `${seconds}s`;
    }
});

callLogSchema.virtual('isSuccessful').get(function() {
    return this.status === 'ended' && this.endReason === 'completed';
});

// ===== INSTANCE METHODS =====

callLogSchema.methods.answer = async function() {
    this.status = 'answered';
    this.answeredAt = new Date();
    this.ringDuration = (this.answeredAt - this.ringingAt) / 1000;
    await this.save();
    return this;
};

callLogSchema.methods.end = async function(reason = 'completed') {
    this.status = 'ended';
    this.endedAt = new Date();
    this.endReason = reason;
    
    if (this.answeredAt) {
        this.duration = Math.floor((this.endedAt - this.answeredAt) / 1000);
    }
    
    await this.save();
    return this;
};

callLogSchema.methods.markAsMissed = async function() {
    this.status = 'missed';
    this.endedAt = new Date();
    this.endReason = 'missed';
    await this.save();
    return this;
};

callLogSchema.methods.decline = async function() {
    this.status = 'declined';
    this.endedAt = new Date();
    this.endReason = 'declined';
    await this.save();
    return this;
};

callLogSchema.methods.cancel = async function() {
    this.status = 'cancelled';
    this.endedAt = new Date();
    this.endReason = 'cancelled';
    await this.save();
    return this;
};

callLogSchema.methods.addParticipant = async function(userId) {
    this.participants.push({
        user: userId,
        joinedAt: new Date(),
        status: 'joined'
    });
    
    this.peakParticipants = Math.max(this.peakParticipants, this.participants.length);
    await this.save();
    return this;
};

callLogSchema.methods.removeParticipant = async function(userId) {
    const participant = this.participants.find(p => p.user.equals(userId));
    if (participant) {
        participant.leftAt = new Date();
        participant.status = 'left';
        participant.duration = Math.floor((participant.leftAt - participant.joinedAt) / 1000);
        await this.save();
    }
    return this;
};

callLogSchema.methods.updateQuality = async function(qualityData) {
    Object.assign(this.quality, qualityData);
    await this.save();
    return this;
};

callLogSchema.methods.updateNetworkStats = async function(stats) {
    Object.assign(this.networkStats, stats);
    await this.save();
    return this;
};

callLogSchema.methods.addRating = async function(userId, rating, feedback = '', issues = []) {
    this.ratings.push({
        user: userId,
        rating,
        feedback,
        issues,
        timestamp: new Date()
    });
    
    // Calculate average rating
    const totalRating = this.ratings.reduce((sum, r) => sum + r.rating, 0);
    this.quality.averageRating = totalRating / this.ratings.length;
    
    await this.save();
    return this;
};

callLogSchema.methods.logError = async function(type, message, severity = 'medium') {
    this.errors.push({
        type,
        message,
        severity,
        timestamp: new Date()
    });
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

callLogSchema.statics.getUserCallHistory = function(userId, limit = 50) {
    return this.find({
        $or: [
            { caller: userId },
            { receiver: userId },
            { 'participants.user': userId }
        ],
        isDeleted: false
    })
    .sort({ initiatedAt: -1 })
    .limit(limit)
    .populate('caller receiver', 'handle name avatar');
};

callLogSchema.statics.getMissedCalls = function(userId) {
    return this.find({
        receiver: userId,
        status: 'missed',
        isDeleted: false
    })
    .sort({ initiatedAt: -1 })
    .populate('caller', 'handle name avatar');
};

callLogSchema.statics.getCallStats = async function(userId, startDate, endDate) {
    const calls = await this.find({
        $or: [{ caller: userId }, { receiver: userId }],
        initiatedAt: { $gte: startDate, $lte: endDate },
        isDeleted: false
    });
    
    return {
        total: calls.length,
        answered: calls.filter(c => c.status === 'ended' && c.isSuccessful).length,
        missed: calls.filter(c => c.status === 'missed').length,
        declined: calls.filter(c => c.status === 'declined').length,
        totalDuration: calls.reduce((sum, c) => sum + c.duration, 0),
        averageDuration: calls.length > 0 ? calls.reduce((sum, c) => sum + c.duration, 0) / calls.length : 0,
        byType: {
            voice: calls.filter(c => c.type === 'voice').length,
            video: calls.filter(c => c.type === 'video').length,
            group: calls.filter(c => c.isGroupCall).length
        }
    };
};

callLogSchema.statics.getRecentCalls = function(userId, hours = 24) {
    const cutoff = new Date(Date.now() - hours * 60 * 60 * 1000);
    return this.find({
        $or: [{ caller: userId }, { receiver: userId }],
        initiatedAt: { $gte: cutoff },
        isDeleted: false
    })
    .sort({ initiatedAt: -1 })
    .populate('caller receiver', 'handle name avatar');
};

callLogSchema.statics.cleanupOldCalls = async function(days = 90) {
    const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return await this.deleteMany({
        initiatedAt: { $lt: cutoff },
        'recording.isRecorded': false
    });
};

// ===== HOOKS =====

callLogSchema.post('save', async function(doc) {
    // Create notification for missed calls
    if (doc.status === 'missed' && doc.receiver) {
        const Notification = mongoose.model('Notification');
        await Notification.createNotification({
            recipient: doc.receiver,
            sender: doc.caller,
            type: 'missed_call',
            category: 'activity',
            title: 'Missed Call',
            message: 'You missed a call',
            reference: {
                model: 'CallLog',
                id: doc._id
            },
            actionType: 'navigate',
            actionUrl: `/calls/${doc._id}`
        });
    }
});

const CallLog = mongoose.model('CallLog', callLogSchema);

module.exports = CallLog;
