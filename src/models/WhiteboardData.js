/**
 * Whiteboard Data Model
 * 
 * Stores whiteboard strokes and drawings for meetings
 */

const mongoose = require('mongoose');

const whiteboardDataSchema = new mongoose.Schema({
  meeting: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  strokes: [{
    id: {
      type: String,
      required: true
    },
    tool: {
      type: String,
      enum: ['pen', 'highlighter', 'eraser', 'line', 'rectangle', 'circle', 'text'],
      required: true
    },
    color: {
      type: String,
      default: '#000000'
    },
    width: {
      type: Number,
      default: 2
    },
    points: [{
      x: Number,
      y: Number
    }],
    text: {
      type: String
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  lastModified: {
    type: Date,
    default: Date.now
  },
  lastModifiedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Index for efficient querying
whiteboardDataSchema.index({ meeting: 1 });

// Method to add stroke
whiteboardDataSchema.methods.addStroke = function(stroke) {
  this.strokes.push(stroke);
  this.lastModified = new Date();
  this.lastModifiedBy = stroke.createdBy;
  return this.save();
};

// Method to clear all strokes
whiteboardDataSchema.methods.clearStrokes = function(userId) {
  this.strokes = [];
  this.lastModified = new Date();
  this.lastModifiedBy = userId;
  return this.save();
};

// Method to remove specific stroke
whiteboardDataSchema.methods.removeStroke = function(strokeId, userId) {
  this.strokes = this.strokes.filter(s => s.id !== strokeId);
  this.lastModified = new Date();
  this.lastModifiedBy = userId;
  return this.save();
};

module.exports = mongoose.model('WhiteboardData', whiteboardDataSchema);
