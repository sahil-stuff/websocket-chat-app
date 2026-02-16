const mongoose = require('mongoose');

const groupMemberSchema = new mongoose.Schema({
    // ===== RELATIONSHIPS =====
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
        required: true,
        index: true
    },
    
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        index: true
    },
    
    // ===== ROLE & PERMISSIONS =====
    role: {
        type: String,
        enum: ['owner', 'admin', 'moderator', 'member', 'guest'],
        default: 'member',
        index: true
    },
    
    customPermissions: [{
        type: String,
        enum: [
            'group.view', 'group.edit', 'group.delete',
            'member.add', 'member.remove', 'member.promote',
            'message.send', 'message.delete', 'message.pin',
            'media.upload', 'call.start', 'invite.create',
            'settings.edit'
        ]
    }],
    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    isMuted: {
        type: Boolean,
        default: false
    },
    
    mutedUntil: {
        type: Date,
        default: null
    },
    
    isBanned: {
        type: Boolean,
        default: false,
        index: true
    },
    
    bannedAt: {
        type: Date,
        default: null
    },
    
    bannedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    bannedReason: {
        type: String,
        default: null
    },
    
    // ===== ACTIVITY =====
    joinedAt: {
        type: Date,
        default: Date.now,
        index: true
    },
    
    lastReadAt: {
        type: Date,
        default: Date.now
    },
    
    unreadCount: {
        type: Number,
        default: 0
    },
    
    // ===== NOTIFICATION PREFERENCES =====
    notificationPreferences: {
        mentions: {
            type: Boolean,
            default: true
        },
        messages: {
            type: Boolean,
            default: true
        },
        memberChanges: {
            type: Boolean,
            default: true
        }
    },
    
    // ===== METADATA =====
    addedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
groupMemberSchema.index({ group: 1, user: 1 }, { unique: true });
groupMemberSchema.index({ user: 1, joinedAt: -1 });
groupMemberSchema.index({ group: 1, role: 1 });
groupMemberSchema.index({ group: 1, isActive: 1 });
groupMemberSchema.index({ group: 1, isBanned: 1 });

// ===== INSTANCE METHODS =====
groupMemberSchema.methods.mute = async function(duration) {
    this.isMuted = true;
    if (duration) {
        this.mutedUntil = new Date(Date.now() + duration * 1000);
    }
    await this.save();
    return this;
};

groupMemberSchema.methods.unmute = async function() {
    this.isMuted = false;
    this.mutedUntil = null;
    await this.save();
    return this;
};

groupMemberSchema.methods.ban = async function(bannedBy, reason) {
    this.isBanned = true;
    this.bannedAt = new Date();
    this.bannedBy = bannedBy;
    this.bannedReason = reason;
    this.isActive = false;
    await this.save();
    return this;
};

groupMemberSchema.methods.unban = async function() {
    this.isBanned = false;
    this.bannedAt = null;
    this.bannedBy = null;
    this.bannedReason = null;
    this.isActive = true;
    await this.save();
    return this;
};

groupMemberSchema.methods.updateRole = async function(newRole) {
    this.role = newRole;
    await this.save();
    return this;
};

groupMemberSchema.methods.markAsRead = async function() {
    this.lastReadAt = new Date();
    this.unreadCount = 0;
    await this.save();
    return this;
};

groupMemberSchema.methods.incrementUnread = async function() {
    this.unreadCount += 1;
    await this.save();
    return this;
};

// ===== STATIC METHODS =====
groupMemberSchema.statics.isMember = async function(groupId, userId) {
    const member = await this.findOne({ 
        group: groupId, 
        user: userId,
        isActive: true,
        isBanned: false
    });
    return !!member;
};

groupMemberSchema.statics.getMemberRole = async function(groupId, userId) {
    const member = await this.findOne({ 
        group: groupId, 
        user: userId,
        isActive: true
    });
    return member ? member.role : null;
};

const GroupMember = mongoose.model('GroupMember', groupMemberSchema);

module.exports = GroupMember;
