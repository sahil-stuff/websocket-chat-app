/**
 * Recording Service
 * 
 * Business logic for voice channel recording
 * 
 * @module services/recordingService
 */

const { VoiceChannel } = require('../models');
const { NotFoundError, ForbiddenError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Start recording a voice channel
 * @param {String} channelId - Voice channel ID
 * @param {String} userId - User ID (must be owner/moderator)
 * @returns {Promise<Object>} Updated channel with recording status
 */
async function startRecording(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId);
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  // Check if user is owner or moderator
  const participant = channel.participants.find(
    p => p.user.toString() === userId
  );
  
  if (!participant || (participant.role !== 'owner' && participant.role !== 'moderator')) {
    throw new ForbiddenError('Only owners and moderators can start recording');
  }

  if (channel.recording?.isRecording) {
    throw new ValidationError('Recording is already in progress');
  }

  channel.recording = {
    isRecording: true,
    isPaused: false,
    startedAt: new Date(),
    startedBy: userId,
    duration: 0
  };

  await channel.save();

  logger.info('Recording started', { channelId, userId });

  return channel;
}

/**
 * Pause recording
 * @param {String} channelId - Voice channel ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated channel
 */
async function pauseRecording(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId);
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  if (!channel.recording?.isRecording) {
    throw new ValidationError('No recording in progress');
  }

  if (channel.recording.isPaused) {
    throw new ValidationError('Recording is already paused');
  }

  channel.recording.isPaused = true;
  channel.recording.pausedAt = new Date();
  
  await channel.save();

  logger.info('Recording paused', { channelId, userId });

  return channel;
}

/**
 * Resume recording
 * @param {String} channelId - Voice channel ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Updated channel
 */
async function resumeRecording(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId);
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  if (!channel.recording?.isRecording) {
    throw new ValidationError('No recording in progress');
  }

  if (!channel.recording.isPaused) {
    throw new ValidationError('Recording is not paused');
  }

  channel.recording.isPaused = false;
  channel.recording.resumedAt = new Date();
  
  await channel.save();

  logger.info('Recording resumed', { channelId, userId });

  return channel;
}

/**
 * Stop recording
 * @param {String} channelId - Voice channel ID
 * @param {String} userId - User ID
 * @returns {Promise<Object>} Recording metadata
 */
async function stopRecording(channelId, userId) {
  const channel = await VoiceChannel.findById(channelId);
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  if (!channel.recording?.isRecording) {
    throw new ValidationError('No recording in progress');
  }

  const recordingData = {
    channelId,
    channelName: channel.name,
    startedAt: channel.recording.startedAt,
    stoppedAt: new Date(),
    duration: Math.floor((new Date() - channel.recording.startedAt) / 1000),
    startedBy: channel.recording.startedBy
  };

  channel.recording = {
    isRecording: false,
    isPaused: false,
    startedAt: null,
    startedBy: null,
    duration: 0
  };

  await channel.save();

  logger.info('Recording stopped', { channelId, userId, duration: recordingData.duration });

  return recordingData;
}

/**
 * Get recording status
 * @param {String} channelId - Voice channel ID
 * @returns {Promise<Object>} Recording status
 */
async function getRecordingStatus(channelId) {
  const channel = await VoiceChannel.findById(channelId);
  
  if (!channel) {
    throw new NotFoundError('Voice channel not found');
  }

  return {
    isRecording: channel.recording?.isRecording || false,
    isPaused: channel.recording?.isPaused || false,
    startedAt: channel.recording?.startedAt || null,
    duration: channel.recording?.duration || 0
  };
}

module.exports = {
  startRecording,
  pauseRecording,
  resumeRecording,
  stopRecording,
  getRecordingStatus
};
