/**
 * DeletedChat Model
 * 
 * Defines the schema for persistent, server-side chat deletion tombstones.
 * Supports stable deletion identity (deletionId) and 30-day TTL auto-purge.
 * 
 * @module models/DeletedChat
 * @requires mongoose
 */

const mongoose = require('mongoose');

const deletedChatSchema = new mongoose.Schema({
    deletionId: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    chatId: {
        type: String,
        required: true,
        index: true
    },
    
    participants: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        index: true
    }],
    
    deletedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    deletedAt: {
        type: Date,
        default: Date.now,
        index: { expires: 2592000 } // 30-day TTL index (2,592,000 seconds)
    }
});

module.exports = mongoose.model('DeletedChat', deletedChatSchema);
