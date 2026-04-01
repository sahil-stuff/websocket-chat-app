const express = require('express');
const locationRoutes = require('./locationRoutes');
const authRoutes = require('./authRoutes');
const analyticsRoutes = require('./analyticsRoutes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/locations', locationRoutes);
router.use('/analytics', analyticsRoutes);

module.exports = router;
