/**
 * Meeting Recording Model
 * 
 * Stores metadata for meeting recordings
 */

const mongoose = require('mongoose');

const meetingRecordingSchema = new mongoose.Schema({
  meeting: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true,
    index: true
  },
  fileName: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number // in bytes
  },
  duration: {
    type: Number // in seconds
  },
  format: {
    type: String,
    default: 'webm'
  },
  status: {
    type: String,
    enum: ['recording', 'processing', 'completed', 'failed'],
    default: 'recording'
  },
  startedAt: {
    type: Date,
    required: true
  },
  stoppedAt: {
    type: Date
  },
  startedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  stoppedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  participants: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  downloadUrl: {
    type: String
  },
  thumbnailUrl: {
    type: String
  },
  transcription: {
    type: String
  },
  metadata: {
    resolution: String,
    bitrate: Number,
    codec: String
  }
}, {
  timestamps: true
});

// Index for efficient querying
meetingRecordingSchema.index({ meeting: 1, createdAt: -1 });
meetingRecordingSchema.index({ status: 1 });

// Virtual for formatted duration
meetingRecordingSchema.virtual('formattedDuration').get(function() {
  if (!this.duration) return '00:00';
  const hours = Math.floor(this.duration / 3600);
  const minutes = Math.floor((this.duration % 3600) / 60);
  const seconds = this.duration % 60;
  
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
});

// Virtual for formatted file size
meetingRecordingSchema.virtual('formattedFileSize').get(function() {
  if (!this.fileSize) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = this.fileSize;
  let unitIndex = 0;
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  
  return `${size.toFixed(2)} ${units[unitIndex]}`;
});

module.exports = mongoose.model('MeetingRecording', meetingRecordingSchema);
