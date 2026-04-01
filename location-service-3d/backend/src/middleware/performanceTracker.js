const performanceMonitor = require('../utils/performanceMonitor');

/**
 * Track request performance
 */
const performanceTracker = (req, res, next) => {
  const startTime = Date.now();

  // Track when response finishes
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    performanceMonitor.trackRequest(duration);

    // Log slow requests
    if (duration > 1000) {
      console.warn(`[Performance] Slow request: ${req.method} ${req.path} - ${duration}ms`);
    }
  });

  next();
};

module.exports = performanceTracker;
