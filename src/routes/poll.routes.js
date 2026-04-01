const express = require('express');
const router = express.Router();
const pollController = require('../controllers/pollController');
const { authenticate } = require('../middleware/auth');

/**
 * Poll Routes
 * All routes require authentication
 */

// Meeting-level routes
router.post('/meetings/:meetingId/polls', authenticate, pollController.createPoll);
router.get('/meetings/:meetingId/polls', authenticate, pollController.getPolls);

// Poll-level routes
router.post('/polls/:pollId/vote', authenticate, pollController.vote);
router.post('/polls/:pollId/end', authenticate, pollController.endPoll);
router.get('/polls/:pollId/results', authenticate, pollController.getPollResults);
router.delete('/polls/:pollId', authenticate, pollController.deletePoll);

module.exports = router;
