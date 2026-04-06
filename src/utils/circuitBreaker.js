/**
 * Circuit Breaker
 * 
 * Prevents cascading failures when external services are down.
 * States: CLOSED (normal) → OPEN (failing) → HALF_OPEN (testing)
 * 
 * @module utils/circuitBreaker
 */

const logger = require('./logger');

const STATE = {
    CLOSED: 'CLOSED',
    OPEN: 'OPEN',
    HALF_OPEN: 'HALF_OPEN'
};

class CircuitBreaker {
    /**
     * @param {string} name - Service name for logging
     * @param {Object} options
     * @param {number} options.failureThreshold - Failures before opening (default: 5)
     * @param {number} options.resetTimeout - Ms before trying again (default: 30000)
     * @param {number} options.requestTimeout - Per-request timeout in ms (default: 10000)
     */
    constructor(name, options = {}) {
        this.name = name;
        this.state = STATE.CLOSED;
        this.failureCount = 0;
        this.successCount = 0;
        this.failureThreshold = options.failureThreshold || 5;
        this.resetTimeout = options.resetTimeout || 30000;
        this.requestTimeout = options.requestTimeout || 10000;
        this.nextAttempt = null;
    }

    /**
     * Execute a function through the circuit breaker
     * @param {Function} fn - Async function to execute
     * @param {any} fallback - Fallback value if circuit is open
     * @returns {Promise<any>} Result or fallback
     */
    async fire(fn, fallback = null) {
        if (this.state === STATE.OPEN) {
            if (Date.now() >= this.nextAttempt) {
                this.state = STATE.HALF_OPEN;
                logger.info(`Circuit breaker ${this.name}: HALF_OPEN, testing...`);
            } else {
                logger.warn(`Circuit breaker ${this.name}: OPEN, returning fallback`);
                if (typeof fallback === 'function') return fallback();
                return fallback;
            }
        }

        try {
            const result = await Promise.race([
                fn(),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error('Circuit breaker timeout')), this.requestTimeout)
                )
            ]);
            this._onSuccess();
            return result;
        } catch (error) {
            this._onFailure(error);
            if (typeof fallback === 'function') return fallback();
            return fallback;
        }
    }

    _onSuccess() {
        this.failureCount = 0;
        if (this.state === STATE.HALF_OPEN) {
            this.state = STATE.CLOSED;
            logger.info(`Circuit breaker ${this.name}: CLOSED (recovered)`);
        }
    }

    _onFailure(error) {
        this.failureCount++;
        logger.warn(`Circuit breaker ${this.name}: failure ${this.failureCount}/${this.failureThreshold}`, {
            error: error.message
        });

        if (this.failureCount >= this.failureThreshold) {
            this.state = STATE.OPEN;
            this.nextAttempt = Date.now() + this.resetTimeout;
            logger.error(`Circuit breaker ${this.name}: OPEN (will retry at ${new Date(this.nextAttempt).toISOString()})`);
        }
    }

    /**
     * Get current circuit breaker status
     * @returns {Object} Status info
     */
    getStatus() {
        return {
            name: this.name,
            state: this.state,
            failureCount: this.failureCount,
            failureThreshold: this.failureThreshold
        };
    }
}

// Pre-configured breakers for known external services
const breakers = {
    nominatim: new CircuitBreaker('nominatim', {
        failureThreshold: 3,
        resetTimeout: 60000,
        requestTimeout: 5000
    })
};

module.exports = { CircuitBreaker, breakers };
