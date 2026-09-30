/**
 * MessageDeliveryQueue Model
 * 
 * Transient store-and-forward queue for offline/pending recipient delivery.
 * Automatically purges records after 7 days (604,800 seconds) via TTL index,
 * or immediately upon recipient persistence ACK (message:persisted).
 * 
 * @module models/MessageDeliveryQueue
 * @requires mongoose
 */

const mongoose = require('mongoose');

const messageDeliveryQueueSchema = new mongoose.Schema({
    messageId: {
        type: String,
        required: true,
        index: true
    },
    chatId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Chat',
        required: true,
        index: true
    },
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    recipientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    payload: {
        type: mongoose.Schema.Types.Mixed,
        required: true
    },
    status: {
        type: String,
        enum: ['queued', 'delivered', 'persisted'],
        default: 'queued',
        index: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        index: { expires: 604800 } // 7 days TTL auto-purge
    }
});

// Composite index for fast queue retrieval per recipient
messageDeliveryQueueSchema.index({ recipientId: 1, createdAt: 1 });
messageDeliveryQueueSchema.index({ messageId: 1, recipientId: 1 }, { unique: true });

module.exports = mongoose.model('MessageDeliveryQueue', messageDeliveryQueueSchema);
