const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();
const logger = require('../utils/logger');

/**
 * Generate JWT token
 */
router.post('/token', async (req, res, next) => {
  try {
    const { userId, email } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'userId is required'
      });
    }

    const token = jwt.sign(
      { userId, email },
      process.env.JWT_SECRET || 'dev-secret-key',
      { expiresIn: '7d' }
    );

    logger.info('Token generated', { userId });

    res.json({
      success: true,
      data: { token, expiresIn: '7d' }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Verify token
 */
router.post('/verify', async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'token is required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-key');

    res.json({
      success: true,
      data: { valid: true, userId: decoded.userId }
    });
  } catch (error) {
    res.json({
      success: false,
      data: { valid: false }
    });
  }
});

module.exports = router;
