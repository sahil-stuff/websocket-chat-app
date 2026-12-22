/**
 * Meeting Code Verification Middleware
 * 
 * Verifies meeting code for private meetings before allowing join
 * 
 * @module middleware/meetingCodeVerification
 */

const VoiceChannel = require('../models/VoiceChannel');
const { NotFoundError, ValidationError, ForbiddenError } = require('../utils/errors');
const logger = require('../utils/logger');

/**
 * Verify meeting code for private meetings
 * Public meetings bypass this check
 */
async function verifyMeetingCode(req, res, next) {
  try {
    const { id: meetingId } = req.params;
    const { code } = req.body;

    logger.info('Verifying meeting code', { meetingId, hasCode: !!code });

    // Get meeting
    const Meeting = require('../models/Meeting');
    const meeting = await Meeting.findById(meetingId);

    if (!meeting) {
      throw new NotFoundError('Meeting not found');
    }

    // If public meeting, no code needed
    if (meeting.isPublic) {
      logger.info('Public meeting, skipping code verification', { meetingId });
      return next();
    }

    // If user is creator or existing participant, bypass code verification
    const currentUserId = (req.user?.id || req.user?._id)?.toString();
    const isCreator = meeting.creator?.toString() === currentUserId;
    const isParticipant = meeting.participants?.some(
      (p) => (p.user?._id || p.user || p)?.toString() === currentUserId
    );

    if (isCreator || isParticipant) {
      logger.info('Creator/Participant joining meeting, skipping code verification', { meetingId, isCreator, isParticipant });
      return next();
    }
    if (!code) {
      logger.warn('Code required but not provided', { meetingId });
      throw new ValidationError('Meeting code is required for private meetings');
    }

    // Verify code (case-insensitive)
    const providedCode = code.toString().toUpperCase().trim();
    const meetingCode = meeting.uniqueCode.toUpperCase().trim();

    if (providedCode !== meetingCode) {
      logger.warn('Invalid meeting code provided', { 
        meetingId, 
        providedLength: providedCode.length,
        expectedLength: meetingCode.length
      });
      throw new ForbiddenError('Invalid meeting code');
    }

    // Code verified
    logger.info('Meeting code verified successfully', { meetingId });
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { verifyMeetingCode };
