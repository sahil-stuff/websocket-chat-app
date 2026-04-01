/**
 * PerformanceMonitor - Track and optimize rendering performance
 */
class PerformanceMonitor {
  constructor() {
    this.metrics = {
      fps: 0,
      frameTime: 0,
      drawCalls: 0,
      triangles: 0,
      memory: 0
    };

    this.frameCount = 0;
    this.lastTime = performance.now();
    this.fpsUpdateInterval = 1000; // Update FPS every second
    this.callbacks = [];
  }

  /**
   * Update metrics each frame
   */
  update(renderer) {
    this.frameCount++;
    const currentTime = performance.now();
    const deltaTime = currentTime - this.lastTime;

    // Update FPS every second
    if (deltaTime >= this.fpsUpdateInterval) {
      this.metrics.fps = Math.round((this.frameCount * 1000) / deltaTime);
      this.metrics.frameTime = deltaTime / this.frameCount;
      this.frameCount = 0;
      this.lastTime = currentTime;

      // Update renderer stats
      if (renderer) {
        const info = renderer.info;
        this.metrics.drawCalls = info.render.calls;
        this.metrics.triangles = info.render.triangles;
        
        // Memory (if available)
        if (info.memory) {
          this.metrics.memory = info.memory.geometries + info.memory.textures;
        }
      }

      // Notify callbacks
      this.callbacks.forEach(cb => cb(this.metrics));
    }
  }

  /**
   * Subscribe to metrics updates
   */
  subscribe(callback) {
    this.callbacks.push(callback);
    return () => {
      this.callbacks = this.callbacks.filter(cb => cb !== callback);
    };
  }

  /**
   * Get current metrics
   */
  getMetrics() {
    return { ...this.metrics };
  }

  /**
   * Check if performance is degraded
   */
  isPerformanceDegraded() {
    return this.metrics.fps < 30 || this.metrics.frameTime > 33;
  }

  /**
   * Get performance recommendations
   */
  getRecommendations() {
    const recommendations = [];

    if (this.metrics.fps < 30) {
      recommendations.push('Low FPS detected. Consider reducing marker count or enabling LOD.');
    }

    if (this.metrics.drawCalls > 1000) {
      recommendations.push('High draw calls. Consider using instanced rendering for markers.');
    }

    if (this.metrics.triangles > 1000000) {
      recommendations.push('High triangle count. Consider using simpler geometries or LOD.');
    }

    return recommendations;
  }

  /**
   * Reset metrics
   */
  reset() {
    this.frameCount = 0;
    this.lastTime = performance.now();
    this.metrics = {
      fps: 0,
      frameTime: 0,
      drawCalls: 0,
      triangles: 0,
      memory: 0
    };
  }
}

export default PerformanceMonitor;
