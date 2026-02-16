const mongoose = require('mongoose');

const groupJoinRequestSchema = new mongoose.Schema({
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
    
    // ===== REQUEST DETAILS =====
    message: {
        type: String,
        maxlength: 500
    },
    
    inviteCode: {
        type: String,
        default: null
    },
    
    // ===== STATUS =====
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
        index: true
    },
    
    reviewedAt: {
        type: Date,
        default: null
    },
    
    reviewedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    
    rejectionReason: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

// ===== INDEXES =====
groupJoinRequestSchema.index({ group: 1, user: 1 }, { unique: true });
groupJoinRequestSchema.index({ group: 1, status: 1, createdAt: -1 });
groupJoinRequestSchema.index({ user: 1, status: 1 });

// ===== INSTANCE METHODS =====
groupJoinRequestSchema.methods.approve = async function(reviewedBy) {
    this.status = 'approved';
    this.reviewedAt = new Date();
    this.reviewedBy = reviewedBy;
    await this.save();
    return this;
};

groupJoinRequestSchema.methods.reject = async function(reviewedBy, reason) {
    this.status = 'rejected';
    this.reviewedAt = new Date();
    this.reviewedBy = reviewedBy;
    this.rejectionReason = reason;
    await this.save();
    return this;
};

const GroupJoinRequest = mongoose.model('GroupJoinRequest', groupJoinRequestSchema);

module.exports = GroupJoinRequest;
