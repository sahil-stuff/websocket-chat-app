const express = require('express');
const router = express.Router();
const questionController = require('../controllers/questionController');
const { authenticate } = require('../middleware/auth');

/**
 * Question Routes
 * All routes require authentication
 */

// Meeting-level routes
router.post('/meetings/:meetingId/questions', authenticate, questionController.submitQuestion);
router.get('/meetings/:meetingId/questions', authenticate, questionController.getQuestions);

// Question-level routes
router.post('/questions/:questionId/upvote', authenticate, questionController.upvoteQuestion);
router.post('/questions/:questionId/downvote', authenticate, questionController.downvoteQuestion);
router.post('/questions/:questionId/answer', authenticate, questionController.answerQuestion);
router.post('/questions/:questionId/pin', authenticate, questionController.pinQuestion);
router.delete('/questions/:questionId', authenticate, questionController.deleteQuestion);

module.exports = router;
