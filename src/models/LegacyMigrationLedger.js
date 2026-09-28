/**
 * Legacy Migration Ledger Model
 * 
 * Tracks legacy media migration to Cloudinary with deterministic identity,
 * crash/restart safety, and idempotency guarantees.
 * 
 * @module models/LegacyMigrationLedger
 */

const mongoose = require('mongoose');

const legacyMigrationLedgerSchema = new mongoose.Schema({
    sourcePath: {
        type: String,
        required: true,
        index: true
    },
    contentHash: {
        type: String,
        required: true,
        index: true
    },
    cloudinaryUrl: {
        type: String,
        required: true
    },
    cloudinaryPublicId: {
        type: String,
        required: true
    },
    status: {
        type: String,
        enum: ['UPLOADED', 'MIGRATED', 'FAILED'],
        default: 'UPLOADED',
        index: true
    },
    modelName: {
        type: String,
        required: true
    },
    fieldName: {
        type: String,
        required: true
    },
    documentId: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    error: {
        type: String,
        default: null
    }
}, {
    timestamps: true
});

legacyMigrationLedgerSchema.index({ modelName: 1, fieldName: 1, documentId: 1 });
legacyMigrationLedgerSchema.index({ contentHash: 1, status: 1 });

module.exports = mongoose.model('LegacyMigrationLedger', legacyMigrationLedgerSchema);
