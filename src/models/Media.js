/**
 * Media Model
 * 
 * Defines the schema for server-side media identity and metadata
 * Supports content hashing (SHA-256) and user-scoped deduplication
 * 
 * @module models/Media
 * @requires mongoose
 */

const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema({
    mediaId: {
        type: String,
        required: [true, 'Media ID is required'],
        unique: true,
        index: true
    },
    
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Media must have an owner'],
        index: true
    },
    
    contentHash: {
        type: String,
        required: [true, 'Content hash (SHA-256) is required'],
        index: true
    },
    
    mimeType: {
        type: String,
        required: [true, 'MIME type is required']
    },
    
    fileSize: {
        type: Number,
        required: [true, 'File size is required'],
        min: [0, 'File size cannot be negative']
    },
    
    fileName: {
        type: String,
        required: [true, 'File name is required']
    },
    
    storageProvider: {
        type: String,
        enum: ['local', 'cloudinary'],
        default: 'local'
    },
    
    storageKey: {
        type: String,
        required: [true, 'Storage key is required']
    },
    
    deliveryType: {
        type: String,
        enum: ['upload', 'authenticated'],
        default: 'upload'
    },
    
    // Garbage Collection state fields
    gcState: {
        type: String,
        enum: ['ACTIVE', 'GC_CLAIMED', 'DELETING', 'DELETED'],
        default: 'ACTIVE',
        index: true
    },
    
    gcClaimId: {
        type: String,
        default: null
    },
    
    gcClaimExpiresAt: {
        type: Date,
        default: null,
        index: true
    },
    
    gcRetryCount: {
        type: Number,
        default: 0
    }
}, {
    timestamps: true,
    toJSON: {
        transform: function(doc, ret) {
            delete ret._id;
            delete ret.__v;
            delete ret.storageKey;
            delete ret.owner;
            return ret;
        }
    }
});

// User-scoped uniqueness for content deduplication
mediaSchema.index({ owner: 1, contentHash: 1 }, { unique: true });
mediaSchema.index({ gcState: 1, gcClaimExpiresAt: 1 });

const Media = mongoose.model('Media', mediaSchema);

module.exports = Media;
