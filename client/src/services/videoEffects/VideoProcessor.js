/**
 * Video Processor Service
 * 
 * Manages video stream processing pipeline for effects like background blur,
 * virtual backgrounds, and AR filters.
 * 
 * @module services/videoEffects/VideoProcessor
 */

class VideoProcessor {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.videoElement = null;
    this.outputStream = null;
    this.effects = [];
    this.isProcessing = false;
    this.animationFrameId = null;
    this.targetFPS = 30;
    this.frameInterval = 1000 / this.targetFPS;
    this.lastFrameTime = 0;
  }

  /**
   * Initialize video processor with input stream
   * @param {MediaStream} inputStream - Camera video stream
   * @param {Object} options - Configuration options
   * @returns {Promise<MediaStream>} Processed output stream
   */
  async initialize(inputStream, options = {}) {
    try {
      console.log('[VideoProcessor] Initializing...');

      // Create hidden video element
      this.videoElement = document.createElement('video');
      this.videoElement.srcObject = inputStream;
      this.videoElement.autoplay = true;
      this.videoElement.playsInline = true;
      this.videoElement.muted = true;

      // Wait for video metadata
      await new Promise((resolve, reject) => {
        this.videoElement.onloadedmetadata = resolve;
        this.videoElement.onerror = reject;
        setTimeout(() => reject(new Error('Video load timeout')), 5000);
      });

      // Create canvas for processing
      this.canvas = document.createElement('canvas');
      this.canvas.width = this.videoElement.videoWidth || 640;
      this.canvas.height = this.videoElement.videoHeight || 480;
      this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

      console.log('[VideoProcessor] Canvas created:', {
        width: this.canvas.width,
        height: this.canvas.height
      });

      // Start processing loop
      this.isProcessing = true;
      this.processFrame();

      // Get output stream from canvas
      this.outputStream = this.canvas.captureStream(this.targetFPS);

      console.log('[VideoProcessor] Initialized successfully');
      return this.outputStream;
    } catch (error) {
      console.error('[VideoProcessor] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Process video frames in a loop
   * @private
   */
  processFrame() {
    if (!this.isProcessing) return;

    const now = performance.now();
    const elapsed = now - this.lastFrameTime;

    // Frame rate limiting
    if (elapsed >= this.frameInterval) {
      this.lastFrameTime = now - (elapsed % this.frameInterval);

      try {
        // Draw original video frame
        this.ctx.drawImage(
          this.videoElement,
          0,
          0,
          this.canvas.width,
          this.canvas.height
        );

        // Apply effects in order
        for (const effect of this.effects) {
          if (effect.enabled) {
            effect.apply(this.canvas, this.ctx, this.videoElement);
          }
        }
      } catch (error) {
        console.error('[VideoProcessor] Frame processing error:', error);
      }
    }

    // Continue loop
    this.animationFrameId = requestAnimationFrame(() => this.processFrame());
  }

  /**
   * Add an effect to the processing pipeline
   * @param {Object} effect - Effect instance
   */
  addEffect(effect) {
    console.log('[VideoProcessor] Adding effect:', effect.name);
    this.effects.push(effect);
  }

  /**
   * Remove an effect from the pipeline
   * @param {string} effectId - Effect ID to remove
   */
  removeEffect(effectId) {
    console.log('[VideoProcessor] Removing effect:', effectId);
    this.effects = this.effects.filter(e => e.id !== effectId);
  }

  /**
   * Get effect by ID
   * @param {string} effectId - Effect ID
   * @returns {Object|null} Effect instance or null
   */
  getEffect(effectId) {
    return this.effects.find(e => e.id === effectId) || null;
  }

  /**
   * Enable an effect
   * @param {string} effectId - Effect ID
   */
  enableEffect(effectId) {
    const effect = this.getEffect(effectId);
    if (effect) {
      effect.enable();
      console.log('[VideoProcessor] Effect enabled:', effectId);
    }
  }

  /**
   * Disable an effect
   * @param {string} effectId - Effect ID
   */
  disableEffect(effectId) {
    const effect = this.getEffect(effectId);
    if (effect) {
      effect.disable();
      console.log('[VideoProcessor] Effect disabled:', effectId);
    }
  }

  /**
   * Get output stream
   * @returns {MediaStream|null} Processed video stream
   */
  getOutputStream() {
    return this.outputStream;
  }

  /**
   * Update effect options
   * @param {string} effectId - Effect ID
   * @param {Object} options - New options
   */
  updateEffectOptions(effectId, options) {
    const effect = this.getEffect(effectId);
    if (effect) {
      Object.assign(effect.options, options);
      console.log('[VideoProcessor] Effect options updated:', effectId, options);
    }
  }

  /**
   * Clean up resources
   */
  destroy() {
    console.log('[VideoProcessor] Destroying...');

    this.isProcessing = false;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    // Clean up effects
    for (const effect of this.effects) {
      if (effect.destroy) {
        effect.destroy();
      }
    }
    this.effects = [];

    // Stop output stream
    if (this.outputStream) {
      this.outputStream.getTracks().forEach(track => track.stop());
      this.outputStream = null;
    }

    // Clean up video element
    if (this.videoElement) {
      this.videoElement.srcObject = null;
      this.videoElement = null;
    }

    // Clean up canvas
    this.canvas = null;
    this.ctx = null;

    console.log('[VideoProcessor] Destroyed');
  }
}

export default VideoProcessor;
