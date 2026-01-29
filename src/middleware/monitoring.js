/**
 * Performance Monitoring Middleware
 * 
 * Tracks request performance, memory usage, and system metrics
 * 
 * @module middleware/monitoring
 */

const logger = require('../utils/logger');
const os = require('os');

// Performance metrics storage
const metrics = {
    requests: {
        total: 0,
        success: 0,
        errors: 0,
        byMethod: {},
        byEndpoint: {},
        byStatus: {}
    },
    performance: {
        avgResponseTime: 0,
        maxResponseTime: 0,
        minResponseTime: Infinity,
        responseTimes: []
    },
    system: {
        memory: {},
        cpu: {},
        uptime: 0
    }
};

/**
 * Request performance tracking middleware
 */
const performanceMonitor = (req, res, next) => {
    const startTime = Date.now();
    const startMemory = process.memoryUsage();
    
    // Track request
    metrics.requests.total++;
    metrics.requests.byMethod[req.method] = (metrics.requests.byMethod[req.method] || 0) + 1;
    
    // Override res.json to capture response
    const originalJson = res.json.bind(res);
    res.json = function(data) {
        const responseTime = Date.now() - startTime;
        const endMemory = process.memoryUsage();
        
        // Update metrics
        updateMetrics(req, res, responseTime, startMemory, endMemory);
        
        // Log request
        logger.logRequest(req, res, responseTime);
        
        return originalJson(data);
    };
    
    // Handle response finish
    res.on('finish', () => {
        const responseTime = Date.now() - startTime;
        const endMemory = process.memoryUsage();
        
        // Update metrics if json wasn't called
        if (!res.headersSent || res.statusCode >= 400) {
            updateMetrics(req, res, responseTime, startMemory, endMemory);
        }
    });
    
    next();
};

/**
 * Update performance metrics
 */
const updateMetrics = (req, res, responseTime, startMemory, endMemory) => {
    // Track by endpoint
    const endpoint = `${req.method} ${req.route?.path || req.path}`;
    if (!metrics.requests.byEndpoint[endpoint]) {
        metrics.requests.byEndpoint[endpoint] = {
            count: 0,
            avgTime: 0,
            maxTime: 0,
            errors: 0
        };
    }
    
    const endpointMetrics = metrics.requests.byEndpoint[endpoint];
    endpointMetrics.count++;
    endpointMetrics.avgTime = ((endpointMetrics.avgTime * (endpointMetrics.count - 1)) + responseTime) / endpointMetrics.count;
    endpointMetrics.maxTime = Math.max(endpointMetrics.maxTime, responseTime);
    
    // Track by status
    const statusCode = res.statusCode;
    metrics.requests.byStatus[statusCode] = (metrics.requests.byStatus[statusCode] || 0) + 1;
    
    // Track success/error
    if (statusCode >= 200 && statusCode < 400) {
        metrics.requests.success++;
    } else {
        metrics.requests.errors++;
        endpointMetrics.errors++;
    }
    
    // Update response time metrics
    metrics.performance.responseTimes.push(responseTime);
    if (metrics.performance.responseTimes.length > 1000) {
        metrics.performance.responseTimes.shift();
    }
    
    metrics.performance.avgResponseTime = 
        metrics.performance.responseTimes.reduce((a, b) => a + b, 0) / metrics.performance.responseTimes.length;
    metrics.performance.maxResponseTime = Math.max(metrics.performance.maxResponseTime, responseTime);
    metrics.performance.minResponseTime = Math.min(metrics.performance.minResponseTime, responseTime);
    
    // Log slow requests
    if (responseTime > 1000) {
        logger.warn('Slow Request Detected', {
            endpoint,
            responseTime: `${responseTime}ms`,
            method: req.method,
            url: req.url,
            userId: req.user?.id
        });
    }
    
    // Log memory usage if significant
    const memoryDelta = endMemory.heapUsed - startMemory.heapUsed;
    if (memoryDelta > 10 * 1024 * 1024) { // 10MB
        logger.warn('High Memory Usage', {
            endpoint,
            memoryDelta: `${(memoryDelta / 1024 / 1024).toFixed(2)} MB`,
            heapUsed: `${(endMemory.heapUsed / 1024 / 1024).toFixed(2)} MB`
        });
    }
};

/**
 * Get current metrics
 */
const getMetrics = () => {
    return {
        ...metrics,
        system: getSystemMetrics()
    };
};

/**
 * Get system metrics
 */
const getSystemMetrics = () => {
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    
    return {
        memory: {
            heapUsed: `${(memoryUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
            heapTotal: `${(memoryUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`,
            external: `${(memoryUsage.external / 1024 / 1024).toFixed(2)} MB`,
            rss: `${(memoryUsage.rss / 1024 / 1024).toFixed(2)} MB`,
            arrayBuffers: `${(memoryUsage.arrayBuffers / 1024 / 1024).toFixed(2)} MB`
        },
        cpu: {
            user: `${(cpuUsage.user / 1000).toFixed(2)} ms`,
            system: `${(cpuUsage.system / 1000).toFixed(2)} ms`
        },
        os: {
            platform: os.platform(),
            arch: os.arch(),
            cpus: os.cpus().length,
            totalMemory: `${(os.totalmem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
            freeMemory: `${(os.freemem() / 1024 / 1024 / 1024).toFixed(2)} GB`,
            uptime: `${(os.uptime() / 3600).toFixed(2)} hours`
        },
        process: {
            uptime: `${(process.uptime() / 3600).toFixed(2)} hours`,
            pid: process.pid,
            version: process.version
        }
    };
};

/**
 * Reset metrics
 */
const resetMetrics = () => {
    metrics.requests = {
        total: 0,
        success: 0,
        errors: 0,
        byMethod: {},
        byEndpoint: {},
        byStatus: {}
    };
    metrics.performance = {
        avgResponseTime: 0,
        maxResponseTime: 0,
        minResponseTime: Infinity,
        responseTimes: []
    };
};

/**
 * Get health status
 */
const getHealthStatus = () => {
    const memoryUsage = process.memoryUsage();
    const heapUsedPercent = (memoryUsage.heapUsed / memoryUsage.heapTotal) * 100;
    const errorRate = metrics.requests.total > 0 
        ? (metrics.requests.errors / metrics.requests.total) * 100 
        : 0;
    
    let status = 'healthy';
    const issues = [];
    
    // Check memory usage
    if (heapUsedPercent > 90) {
        status = 'critical';
        issues.push('High memory usage');
    } else if (heapUsedPercent > 75) {
        status = 'degraded';
        issues.push('Elevated memory usage');
    }
    
    // Check error rate
    if (errorRate > 10) {
        status = 'critical';
        issues.push('High error rate');
    } else if (errorRate > 5) {
        status = status === 'healthy' ? 'degraded' : status;
        issues.push('Elevated error rate');
    }
    
    // Check response time
    if (metrics.performance.avgResponseTime > 2000) {
        status = 'critical';
        issues.push('Slow response times');
    } else if (metrics.performance.avgResponseTime > 1000) {
        status = status === 'healthy' ? 'degraded' : status;
        issues.push('Elevated response times');
    }
    
    return {
        status,
        issues,
        metrics: {
            heapUsedPercent: `${heapUsedPercent.toFixed(2)}%`,
            errorRate: `${errorRate.toFixed(2)}%`,
            avgResponseTime: `${metrics.performance.avgResponseTime.toFixed(2)}ms`,
            totalRequests: metrics.requests.total,
            uptime: `${(process.uptime() / 3600).toFixed(2)} hours`
        }
    };
};

/**
 * Metrics endpoint handler
 */
const metricsHandler = (req, res) => {
    res.json({
        success: true,
        data: getMetrics()
    });
};

/**
 * Health check endpoint handler
 */
const healthCheckHandler = (req, res) => {
    const health = getHealthStatus();
    const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503;
    
    res.status(statusCode).json({
        success: health.status !== 'critical',
        data: health
    });
};

/**
 * Start periodic metrics logging
 */
const startMetricsLogging = (intervalMs = 60000) => {
    setInterval(() => {
        const health = getHealthStatus();
        logger.info('System Health Check', health);
        
        // Log top endpoints by request count
        const topEndpoints = Object.entries(metrics.requests.byEndpoint)
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 5)
            .map(([endpoint, data]) => ({
                endpoint,
                count: data.count,
                avgTime: `${data.avgTime.toFixed(2)}ms`,
                errors: data.errors
            }));
        
        if (topEndpoints.length > 0) {
            logger.info('Top Endpoints', { endpoints: topEndpoints });
        }
    }, intervalMs);
};

module.exports = {
    performanceMonitor,
    getMetrics,
    getSystemMetrics,
    resetMetrics,
    getHealthStatus,
    metricsHandler,
    healthCheckHandler,
    startMetricsLogging
};
