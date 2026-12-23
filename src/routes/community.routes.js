const express = require('express');
const router = express.Router();
const {
  getCommunities,
  getMyCommunities,
  discoverCommunities,
  getCommunity,
  createCommunity,
  updateCommunity,
  deleteCommunity,
  joinCommunity,
  leaveCommunity
} = require('../controllers/communityController');
const { authenticate } = require('../middleware/auth');

// All routes require authentication
router.use(authenticate);

// Community routes
router.get('/', getCommunities);
router.get('/my', getMyCommunities);
router.get('/discover', discoverCommunities);
router.post('/', createCommunity);

router.get('/:id', getCommunity);
router.patch('/:id', updateCommunity);
router.delete('/:id', deleteCommunity);

router.post('/:id/join', joinCommunity);
router.post('/:id/leave', leaveCommunity);
router.delete('/:id/leave', leaveCommunity);

module.exports = router;
