const pollService = require('../services/pollService');
const logger = require('../utils/logger');

/**
 * Poll Controller
 * Handles HTTP requests for poll functionality
 */

/**
 * Create a new poll
 * POST /api/meetings/:meetingId/polls
 */
async function createPoll(req, res, next) {
  try {
    const { meetingId } = req.params;
    const userId = req.user._id;
    const pollData = req.body;

    const poll = await pollService.createPoll(meetingId, userId, pollData);

    // Emit WebSocket event
    const io = req.app.get('io');
    if (io) {
      io.to(`meeting:${meetingId}`).emit('meeting:poll-created', {
        meetingId,
        poll
      });
    }

    res.status(201).json({
      success: true,
      data: poll
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get all polls for a meeting
 * GET /api/meetings/:meetingId/polls
 */
async function getPolls(req, res, next) {
  try {
    const { meetingId } = req.params;
    const { includeInactive } = req.query;

    const polls = await pollService.getPolls(meetingId, includeInactive === 'true');

    res.json({
      success: true,
      data: polls
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Vote on a poll
 * POST /api/polls/:pollId/vote
 */
async function vote(req, res, next) {
  try {
    const { pollId } = req.params;
    const { optionIndex } = req.body;
    const userId = req.user._id;

    const poll = await pollService.vote(pollId, userId, optionIndex);

    // Emit WebSocket event
    const io = req.app.get('io');
    if (io) {
      io.to(`meeting:${poll.meetingId}`).emit('meeting:poll-voted', {
        pollId,
        poll,
        results: poll.getResults()
      });
    }

    res.json({
      success: true,
      data: poll,
      results: poll.getResults()
    });
  } catch (error) {
    next(error);
  }
}

/**
 * End a poll
 * POST /api/polls/:pollId/end
 */
async function endPoll(req, res, next) {
  try {
    const { pollId } = req.params;
    const userId = req.user._id;

    const poll = await pollService.endPoll(pollId, userId);

    // Emit WebSocket event
    const io = req.app.get('io');
    if (io) {
      io.to(`meeting:${poll.meetingId}`).emit('meeting:poll-ended', {
        pollId,
        poll,
        results: poll.getResults()
      });
    }

    res.json({
      success: true,
      data: poll,
      results: poll.getResults()
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get poll results
 * GET /api/polls/:pollId/results
 */
async function getPollResults(req, res, next) {
  try {
    const { pollId } = req.params;

    const results = await pollService.getPollResults(pollId);

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a poll
 * DELETE /api/polls/:pollId
 */
async function deletePoll(req, res, next) {
  try {
    const { pollId } = req.params;
    const userId = req.user._id;

    await pollService.deletePoll(pollId, userId);

    res.json({
      success: true,
      message: 'Poll deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createPoll,
  getPolls,
  vote,
  endPoll,
  getPollResults,
  deletePoll
};
