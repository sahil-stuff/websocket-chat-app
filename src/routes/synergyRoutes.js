const express = require('express');
const router = express.Router();
const synergyController = require('../controllers/synergyController');

// Get synergy score between two users
router.get('/:userA/:userB', synergyController.getSynergyScore);

module.exports = router;
