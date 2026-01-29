const mongoose = require('mongoose');

const voiceChannelInvitationSchema = new mongoose.Schema({
  channel: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'VoiceChannel',
    required: true
  },
  inviter: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  invitee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    default: 'pending'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  respondedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for faster queries
voiceChannelInvitationSchema.index({ invitee: 1, status: 1 });
voiceChannelInvitationSchema.index({ channel: 1, invitee: 1 });
voiceChannelInvitationSchema.index({ createdAt: -1 });

// Compound index to prevent duplicate invitations
voiceChannelInvitationSchema.index({ channel: 1, invitee: 1, status: 1 }, { unique: true });

module.exports = mongoose.model('VoiceChannelInvitation', voiceChannelInvitationSchema);
