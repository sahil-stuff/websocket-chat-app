/**
 * One-Euro Filter
 * Adaptive low-pass filter for smooth tracking with minimal lag
 * Removes jitter when movement is slow, responds quickly when movement is fast
 * 
 * Reference: https://cristal.univ-lille.fr/~casiez/1euro/
 */

class OneEuroFilter {
  /**
   * @param {number} minCutoff - Minimum cutoff frequency (lower = more smoothing)
   * @param {number} beta - Speed coefficient (higher = more responsive to fast movement)
   * @param {number} dCutoff - Cutoff frequency for derivative
   */
  constructor(minCutoff = 1.0, beta = 0.007, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
    
    // State
    this.x = null;          // Previous filtered value
    this.dx = null;         // Previous derivative
    this.lastTime = null;   // Previous timestamp
  }

  /**
   * Filter a value
   * @param {number} value - Raw input value
   * @param {number} timestamp - Current timestamp in milliseconds
   * @returns {number} Filtered value
   */
  filter(value, timestamp) {
    // First call - initialize
    if (this.x === null) {
      this.x = value;
      this.dx = 0;
      this.lastTime = timestamp;
      return value;
    }

    // Calculate time delta
    const dt = (timestamp - this.lastTime) / 1000; // Convert to seconds
    
    // Avoid division by zero
    if (dt <= 0) {
      return this.x;
    }

    // Calculate derivative (velocity)
    const derivative = (value - this.x) / dt;
    
    // Filter derivative
    const edx = this.smoothingFactor(dt, this.dCutoff);
    this.dx = this.exponentialSmoothing(edx, derivative, this.dx);

    // Calculate adaptive cutoff frequency
    const cutoff = this.minCutoff + this.beta * Math.abs(this.dx);

    // Filter value
    const ex = this.smoothingFactor(dt, cutoff);
    this.x = this.exponentialSmoothing(ex, value, this.x);

    // Update timestamp
    this.lastTime = timestamp;

    return this.x;
  }

  /**
   * Calculate smoothing factor (alpha)
   * @param {number} dt - Time delta in seconds
   * @param {number} cutoff - Cutoff frequency
   * @returns {number} Smoothing factor (0 to 1)
   */
  smoothingFactor(dt, cutoff) {
    const r = 2 * Math.PI * cutoff * dt;
    return r / (r + 1);
  }

  /**
   * Exponential smoothing
   * @param {number} alpha - Smoothing factor (0 to 1)
   * @param {number} value - New value
   * @param {number} prev - Previous filtered value
   * @returns {number} Smoothed value
   */
  exponentialSmoothing(alpha, value, prev) {
    return alpha * value + (1 - alpha) * prev;
  }

  /**
   * Reset filter state
   */
  reset() {
    this.x = null;
    this.dx = null;
    this.lastTime = null;
  }

  /**
   * Set parameters
   * @param {Object} params - { minCutoff, beta, dCutoff }
   */
  setParameters({ minCutoff, beta, dCutoff }) {
    if (minCutoff !== undefined) this.minCutoff = minCutoff;
    if (beta !== undefined) this.beta = beta;
    if (dCutoff !== undefined) this.dCutoff = dCutoff;
  }
}

export default OneEuroFilter;
