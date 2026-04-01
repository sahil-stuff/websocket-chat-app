const questionService = require('../services/questionService');
const logger = require('../utils/logger');

/**
 * Question Controller
 * Handles HTTP requests for Q&A functionality
 */

/**
 * Submit a question
 * POST /api/meetings/:meetingId/questions
 */
async function submitQuestion(req, res, next) {
  try {
    const { meetingId } = req.params;
    const { question } = req.body;
    const userId = req.user._id;

    const newQuestion = await questionService.submitQuestion(meetingId, userId, question);

    // Emit WebSocket event
    const io = req.app.get('io');
    if (io) {
      io.to(`meeting:${meetingId}`).emit('meeting:question-submitted', {
        meetingId,
        question: newQuestion
      });
    }

    res.status(201).json({
      success: true,
      data: newQuestion
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Get questions for a meeting
 * GET /api/meetings/:meetingId/questions
 */
async function getQuestions(req, res, next) {
  try {
    const { meetingId } = req.params;
    const { filter } = req.query;

    const questions = await questionService.getQuestions(meetingId, filter);

    res.json({
      success: true,
      data: questions
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Upvote a question
 * POST /api/questions/:questionId/upvote
 */
async function upvoteQuestion(req, res, next) {
  try {
    const { questionId } = req.params;
    const userId = req.user._id;

    const question = await questionService.upvoteQuestion(questionId, userId);

    // Emit WebSocket event
    const io = req.app.get('io');
    if (io) {
      io.to(`meeting:${question.meetingId}`).emit('meeting:question-upvoted', {
        questionId,
        question,
        voteScore: question.voteScore
      });
    }

    res.json({
      success: true,
      data: question
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Downvote a question
 * POST /api/questions/:questionId/downvote
 */
async function downvoteQuestion(req, res, next) {
  try {
    const { questionId } = req.params;
    const userId = req.user._id;

    const question = await questionService.downvoteQuestion(questionId, userId);

    // Emit WebSocket event
    const io = req.app.get('io');
    if (io) {
      io.to(`meeting:${question.meetingId}`).emit('meeting:question-downvoted', {
        questionId,
        question,
        voteScore: question.voteScore
      });
    }

    res.json({
      success: true,
      data: question
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Answer a question
 * POST /api/questions/:questionId/answer
 */
async function answerQuestion(req, res, next) {
  try {
    const { questionId } = req.params;
    const { answer } = req.body;
    const userId = req.user._id;

    const question = await questionService.answerQuestion(questionId, userId, answer);

    // Emit WebSocket event
    const io = req.app.get('io');
    if (io) {
      io.to(`meeting:${question.meetingId}`).emit('meeting:question-answered', {
        questionId,
        question
      });
    }

    res.json({
      success: true,
      data: question
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Pin/unpin a question
 * POST /api/questions/:questionId/pin
 */
async function pinQuestion(req, res, next) {
  try {
    const { questionId } = req.params;
    const userId = req.user._id;

    const question = await questionService.pinQuestion(questionId, userId);

    // Emit WebSocket event
    const io = req.app.get('io');
    if (io) {
      io.to(`meeting:${question.meetingId}`).emit('meeting:question-pinned', {
        questionId,
        question,
        isPinned: question.isPinned
      });
    }

    res.json({
      success: true,
      data: question
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Delete a question
 * DELETE /api/questions/:questionId
 */
async function deleteQuestion(req, res, next) {
  try {
    const { questionId } = req.params;
    const userId = req.user._id;

    await questionService.deleteQuestion(questionId, userId);

    res.json({
      success: true,
      message: 'Question deleted successfully'
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  submitQuestion,
  getQuestions,
  upvoteQuestion,
  downvoteQuestion,
  answerQuestion,
  pinQuestion,
  deleteQuestion
};
