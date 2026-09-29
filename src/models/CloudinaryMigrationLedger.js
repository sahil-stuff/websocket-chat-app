/**
 * Cloudinary Migration Ledger Model
 * 
 * Tracks the migration lifecycle of in-scope Media documents from
 * Cloudinary `type: upload` to `type: authenticated`.
 * 
 * Supports crash recovery, idempotency, worker leases, and atomic state transitions.
 * 
 * @module models/CloudinaryMigrationLedger
 * @requires mongoose
 */

const mongoose = require('mongoose');

const cloudinaryMigrationLedgerSchema = new mongoose.Schema({
    mediaId: {
        type: String,
        required: [true, 'Media ID is required'],
        unique: true,
        index: true
    },
    
    storageKey: {
        type: String,
        required: [true, 'Storage key (public_id) is required'],
        index: true
    },
    
    resourceType: {
        type: String,
        enum: ['image', 'video', 'raw'],
        required: [true, 'Resource type is required']
    },
    
    fromType: {
        type: String,
        default: 'upload'
    },
    
    toType: {
        type: String,
        default: 'authenticated'
    },
    
    status: {
        type: String,
        enum: ['PENDING', 'MIGRATING', 'VERIFYING', 'MIGRATED', 'FAILED'],
        default: 'PENDING',
        index: true
    },
    
    attempts: {
        type: Number,
        default: 0
    },
    
    lastError: {
        type: String,
        default: null
    },
    
    claimWorkerId: {
        type: String,
        default: null
    },
    
    claimExpiresAt: {
        type: Date,
        default: null,
        index: true
    }
}, {
    timestamps: true
});

cloudinaryMigrationLedgerSchema.index({ status: 1, claimExpiresAt: 1 });

module.exports = mongoose.model('CloudinaryMigrationLedger', cloudinaryMigrationLedgerSchema);
