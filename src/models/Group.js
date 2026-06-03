const mongoose = require('mongoose');

const groupSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    name: {
        type: String,
        required: [true, 'Group name is required'],
        trim: true,
        minlength: [2, 'Name must be at least 2 characters'],
        maxlength: [100, 'Name cannot exceed 100 characters']
    },
    
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters']
    },
    
    uniqueCode: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        length: 8,
        index: true
    },
    
    avatar: {
        type: String,
        default: null
    },
    
    // ===== TENANT & OWNERSHIP =====
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        index: true
    },
    
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    // ===== GROUP TYPE =====
    type: {
        type: String,
        enum: ['private', 'public', 'announcement', 'community'],
        default: 'private',
        index: true
    },
    
    // ===== PUBLIC GROUP SETTINGS =====
    isDiscoverable: {
        type: Boolean,
        default: false,
        description: 'Whether group appears in Discover section (public groups only)'
    },
    
    joinMethod: {
        type: String,
        enum: ['direct', 'approval'],
        default: 'approval',
        description: 'How users can join public groups: direct (no approval) or approval (admin must approve)'
    },
    
    // ===== CATEGORIZATION =====
    category: {
        type: String,
        enum: ['general', 'work', 'education', 'hobbies', 'gaming', 'technology', 'health', 'entertainment', 'other'],
        default: 'general',
        index: true
    },
    
    // ===== LOCATION & MAP VISIBILITY =====
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            required: false
        }
    },
    
    address: {
        street: String,
        city: String,
        state: String,
        country: String,
        postalCode: String,
        formatted: String
    },
    
    showOnMap: {
        type: Boolean,
        default: false,
        description: 'Whether group appears on the map'
    },
    
    mapVisibility: {
        type: String,
        enum: ['public', 'members_only', 'hidden'],
        default: 'hidden',
        description: 'Who can see this group on the map'
    },
    
    mapSettings: {
        icon: {
            type: String,
            default: '👥'
        },
        color: {
            type: String,
            default: '#9B59B6'
        },
        priority: {
            type: Number,
            default: 5,
            min: 1,
            max: 10
        }
    },
    
    // ===== MEMBER STATISTICS =====
    memberCount: {
        type: Number,
        default: 1,
        min: 0
    },
    
    maxMembers: {
        type: Number,
        default: 500
    },
    
    // ===== ACTIVITY TRACKING =====
    lastActivity: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    lastMessageAt: {
        type: Date,
        default: null
    },
    
    messageCount: {
        type: Number,
        default: 0
    },
    
    // ===== SETTINGS =====
    settings: {
        // Privacy
        whoCanAddMembers: {
            type: String,
            enum: ['owner', 'admins', 'all'],
            default: 'admins'
        },
        whoCanSendMessages: {
            type: String,
            enum: ['owner', 'admins', 'all'],
            default: 'all'
        },
        whoCanEditInfo: {
            type: String,
            enum: ['owner', 'admins'],
            default: 'admins'
        },
        requireApproval: {
            type: Boolean,
            default: false
        },
        
        // Notifications
        muteNotifications: {
            type: Boolean,
            default: false
        },
        
        // Media
        allowMediaSharing: {
            type: Boolean,
            default: true
        },
        maxFileSize: {
            type: Number,
            default: 104857600  // 100 MB
        },
        
        // Security
        enableEncryption: {
            type: Boolean,
            default: false
        },
        messageExpiration: {
            type: Number,
            default: 0  // 0 = never expire
        },
        preventScreenshots: {
            type: Boolean,
            default: false
        }
    },
    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    isArchived: {
        type: Boolean,
        default: false,
        index: true
    },
    
    archivedAt: {
        type: Date,
        default: null
    },
    
    // ===== METADATA =====
    tags: [{
        type: String,
        trim: true
    }],
    
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
groupSchema.index({ tenant: 1, createdAt: -1 });
groupSchema.index({ tenant: 1, type: 1, isActive: 1 });
groupSchema.index({ tenant: 1, isArchived: 1 });
groupSchema.index({ owner: 1 });
groupSchema.index({ name: 'text', description: 'text', tags: 'text' });
groupSchema.index({ lastActivity: -1 });
groupSchema.index({ type: 1, isDiscoverable: 1, isActive: 1 }); // For public group discovery
groupSchema.index({ category: 1, type: 1 }); // For category filtering
groupSchema.index({ tags: 1 }); // For tag filtering
groupSchema.index({ 'location.coordinates': '2dsphere' }); // For geospatial queries
groupSchema.index({ showOnMap: 1, mapVisibility: 1, isActive: 1 }); // For map visibility

// ===== VIRTUALS =====
groupSchema.virtual('isPrivate').get(function() {
    return this.type === 'private';
});

groupSchema.virtual('isFull').get(function() {
    return this.memberCount >= this.maxMembers;
});

// ===== INSTANCE METHODS =====
groupSchema.methods.incrementMemberCount = async function() {
    this.memberCount += 1;
    await this.save();
    return this;
};

groupSchema.methods.decrementMemberCount = async function() {
    if (this.memberCount > 0) {
        this.memberCount -= 1;
        await this.save();
    }
    return this;
};

groupSchema.methods.updateLastActivity = async function() {
    this.lastActivity = new Date();
    await this.save();
    return this;
};

groupSchema.methods.archive = async function() {
    this.isArchived = true;
    this.archivedAt = new Date();
    await this.save();
    return this;
};

groupSchema.methods.unarchive = async function() {
    this.isArchived = false;
    this.archivedAt = null;
    await this.save();
    return this;
};

// Check if group should appear on map for a user
groupSchema.methods.canViewOnMap = function(userId) {
    if (!this.showOnMap) return false;
    if (this.mapVisibility === 'public') return true;
    if (this.mapVisibility === 'hidden') return false;
    
    // members_only - check if user is member (would need to query GroupMember collection)
    return false; // Implement member check in service layer
};

const Group = mongoose.model('Group', groupSchema);

module.exports = Group;
