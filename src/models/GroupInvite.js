const mongoose = require('mongoose');
const crypto = require('crypto');

const groupInviteSchema = new mongoose.Schema({
    // ===== RELATIONSHIPS =====
    group: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Group',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        index: true
    },
    
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    // ===== INVITE CODE =====
    code: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    qrCode: {
        type: String,
        default: null
    },
    
    // ===== SETTINGS =====
    maxUses: {
        type: Number,
        default: 0  // 0 = unlimited
    },
    
    usesCount: {
        type: Number,
        default: 0
    },
    
    expiresAt: {
        type: Date,
        default: null,
        index: true
    },
    
    requireApproval: {
        type: Boolean,
        default: false
    },
    
    // ===== STATUS =====
    isActive: {
        type: Boolean,
        default: true,
        index: true
    },
    
    revokedAt: {
        type: Date,
        default: null
    },
    
    revokedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    // ===== METADATA =====
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
groupInviteSchema.index({ code: 1 }, { unique: true });
groupInviteSchema.index({ group: 1, isActive: 1 });
groupInviteSchema.index({ expiresAt: 1 });

// ===== STATIC METHODS =====
groupInviteSchema.statics.generateCode = function() {
    return crypto.randomBytes(8).toString('hex');
};

// ===== INSTANCE METHODS =====
groupInviteSchema.methods.isValid = function() {
    if (!this.isActive) return false;
    if (this.revokedAt) return false;
    if (this.expiresAt && this.expiresAt < new Date()) return false;
    if (this.maxUses > 0 && this.usesCount >= this.maxUses) return false;
    return true;
};

groupInviteSchema.methods.incrementUses = async function() {
    this.usesCount += 1;
    await this.save();
    return this;
};

groupInviteSchema.methods.revoke = async function(revokedBy) {
    this.isActive = false;
    this.revokedAt = new Date();
    this.revokedBy = revokedBy;
    await this.save();
    return this;
};

const GroupInvite = mongoose.model('GroupInvite', groupInviteSchema);

module.exports = GroupInvite;
