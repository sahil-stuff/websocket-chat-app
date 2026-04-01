const express = require('express');
const locationController = require('../controllers/location3DController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

// Optional auth - allows public access but attaches user if token provided
router.use(optionalAuth);

// Debug middleware
router.use((req, res, next) => {
  console.log('[Location3D Routes] Request:', req.method, req.path);
  next();
});

// Read operations - public access
router.get('/locations', locationController.getAll);
router.get('/nearby', locationController.getNearby);
router.get('/bounds', locationController.getWithinBounds);
router.get('/:id', locationController.getById);

// Write operations
router.post('/', locationController.create);
router.put('/:id', locationController.update);
router.delete('/:id', locationController.delete);

module.exports = router;
