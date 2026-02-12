/**
 * Recording Controller
 * 
 * Handles HTTP requests for voice channel recording
 * Thin controller - delegates to recording service
 * 
 * @module controllers/recordingController
 */

const recordingService = require('../services/recordingService');

/**
 * Start recording
 * POST /api/voice-channels/:id/recording/start
 */
exports.startRecording = async (req, res, next) => {
  try {
    const channel = await recordingService.startRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Pause recording
 * POST /api/voice-channels/:id/recording/pause
 */
exports.pauseRecording = async (req, res, next) => {
  try {
    const channel = await recordingService.pauseRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Resume recording
 * POST /api/voice-channels/:id/recording/resume
 */
exports.resumeRecording = async (req, res, next) => {
  try {
    const channel = await recordingService.resumeRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { channel } });
  } catch (error) {
    next(error);
  }
};

/**
 * Stop recording
 * POST /api/voice-channels/:id/recording/stop
 */
exports.stopRecording = async (req, res, next) => {
  try {
    const recordingData = await recordingService.stopRecording(req.params.id, req.user.id);
    res.json({ success: true, data: { recording: recordingData } });
  } catch (error) {
    next(error);
  }
};

/**
 * Get recording status
 * GET /api/voice-channels/:id/recording/status
 */
exports.getRecordingStatus = async (req, res, next) => {
  try {
    const status = await recordingService.getRecordingStatus(req.params.id);
    res.json({ success: true, data: { status } });
  } catch (error) {
    next(error);
  }
};
