const logger = require('./logger');

/**
 * Performance monitoring utilities
 */
class PerformanceMonitor {
  constructor() {
    this.metrics = {
      requests: 0,
      errors: 0,
      avgResponseTime: 0,
      totalResponseTime: 0
    };

    this.startTime = Date.now();
  }

  /**
   * Track request
   */
  trackRequest(duration) {
    this.metrics.requests++;
    this.metrics.totalResponseTime += duration;
    this.metrics.avgResponseTime = this.metrics.totalResponseTime / this.metrics.requests;
  }

  /**
   * Track error
   */
  trackError() {
    this.metrics.errors++;
  }

  /**
   * Get metrics
   */
  getMetrics() {
    const uptime = Date.now() - this.startTime;
    return {
      ...this.metrics,
      uptime,
      errorRate: this.metrics.requests > 0 ? (this.metrics.errors / this.metrics.requests) * 100 : 0
    };
  }

  /**
   * Log metrics
   */
  logMetrics() {
    const metrics = this.getMetrics();
    logger.info('Performance metrics', metrics);
  }

  /**
   * Reset metrics
   */
  reset() {
    this.metrics = {
      requests: 0,
      errors: 0,
      avgResponseTime: 0,
      totalResponseTime: 0
    };
    this.startTime = Date.now();
  }
}

// Singleton instance
const monitor = new PerformanceMonitor();

// Log metrics every 5 minutes
setInterval(() => {
  monitor.logMetrics();
}, 5 * 60 * 1000);

module.exports = monitor;
