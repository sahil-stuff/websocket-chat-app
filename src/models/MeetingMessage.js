/**
 * Meeting Message Model
 * 
 * Stores chat messages within meetings
 */

const mongoose = require('mongoose');

const meetingMessageSchema = new mongoose.Schema({
  meeting: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 2000
  },
  type: {
    type: String,
    enum: ['text', 'file', 'system'],
    default: 'text'
  },
  fileUrl: {
    type: String
  },
  fileName: {
    type: String
  },
  fileSize: {
    type: Number
  },
  deleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  },
  deletedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index for efficient querying
meetingMessageSchema.index({ meeting: 1, createdAt: -1 });
meetingMessageSchema.index({ meeting: 1, deleted: 1, createdAt: -1 });

// Virtual for formatted timestamp
meetingMessageSchema.virtual('formattedTime').get(function() {
  return this.createdAt.toLocaleTimeString();
});

module.exports = mongoose.model('MeetingMessage', meetingMessageSchema);
