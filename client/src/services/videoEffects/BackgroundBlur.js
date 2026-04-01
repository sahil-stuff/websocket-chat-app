/**
 * Background Blur Effect
 * 
 * Uses MediaPipe Selfie Segmentation to blur background while keeping person in focus.
 * 
 * @module services/videoEffects/BackgroundBlur
 */

import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';

class BackgroundBlur {
  constructor(options = {}) {
    this.id = 'background-blur';
    this.name = 'Background Blur';
    this.enabled = false;
    this.options = {
      intensity: options.intensity || 10, // 0-20 (blur radius)
      edgeBlur: options.edgeBlur || 0.5, // 0-1 (edge smoothing)
      ...options
    };
    
    this.selfieSegmentation = null;
    this.isInitialized = false;
    this.segmentationMask = null;
    this.tempCanvas = null;
    this.tempCtx = null;
    this.errorCount = 0;
    this.maxErrors = 3;
    this.useFallback = false;
  }

  /**
   * Initialize MediaPipe Selfie Segmentation
   * @returns {Promise<void>}
   */
  async initialize() {
    if (this.isInitialized) return;

    try {
      console.log('[BackgroundBlur] Initializing MediaPipe...');

      // Try MediaPipe initialization with timeout
      const initPromise = new Promise((resolve, reject) => {
        try {
          this.selfieSegmentation = new SelfieSegmentation({
            locateFile: (file) => {
              return `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`;
            }
          });

          this.selfieSegmentation.setOptions({
            modelSelection: 1, // 0 = general, 1 = landscape (better for video calls)
            selfieMode: true
          });

          this.selfieSegmentation.onResults((results) => {
            this.segmentationMask = results.segmentationMask;
          });

          resolve();
        } catch (error) {
          reject(error);
        }
      });

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('MediaPipe initialization timeout')), 5000)
      );

      await Promise.race([initPromise, timeoutPromise]);

      this.isInitialized = true;
      this.useFallback = false;
      console.log('[BackgroundBlur] Initialized successfully with MediaPipe');
    } catch (error) {
      console.warn('[BackgroundBlur] MediaPipe initialization failed, using CSS fallback:', error);
      this.isInitialized = true;
      this.useFallback = true;
    }
  }

  /**
   * Apply background blur effect
   * @param {HTMLCanvasElement} canvas - Output canvas
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {HTMLVideoElement} videoElement - Input video
   */
  async apply(canvas, ctx, videoElement) {
    if (!this.enabled || !this.isInitialized) return;

    try {
      // Use CSS fallback if MediaPipe failed or too many errors
      if (this.useFallback || this.errorCount > this.maxErrors) {
        this.applyCSSBlur(ctx, canvas, videoElement);
        return;
      }

      // Try MediaPipe segmentation with timeout
      const sendPromise = this.selfieSegmentation.send({ image: videoElement });
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('MediaPipe timeout')), 1000)
      );

      await Promise.race([sendPromise, timeoutPromise]);

      // Validate segmentation mask before use
      if (this.segmentationMask && 
          this.segmentationMask.data && 
          this.segmentationMask.data.length > 0) {
        this.applyBlurWithMask(canvas, ctx, videoElement);
        this.errorCount = 0; // Reset on success
      } else {
        throw new Error('Invalid segmentation mask');
      }
    } catch (error) {
      this.errorCount++;
      console.error('[BackgroundBlur] Apply error:', error);
      
      // Switch to fallback after max errors
      if (this.errorCount > this.maxErrors) {
        console.warn('[BackgroundBlur] Too many errors, switching to CSS fallback');
        this.useFallback = true;
      }
      
      // Use CSS fallback for this frame
      this.applyCSSBlur(ctx, canvas, videoElement);
    }
  }

  /**
   * Apply blur using segmentation mask
   * @param {HTMLCanvasElement} canvas - Output canvas
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {HTMLVideoElement} videoElement - Input video
   * @private
   */
  applyBlurWithMask(canvas, ctx, videoElement) {
    try {
      // Create temp canvas if needed
      if (!this.tempCanvas) {
        this.tempCanvas = document.createElement('canvas');
        this.tempCanvas.width = canvas.width;
        this.tempCanvas.height = canvas.height;
        this.tempCtx = this.tempCanvas.getContext('2d');
      }

      const width = canvas.width;
      const height = canvas.height;

      // Draw original video to temp canvas
      this.tempCtx.clearRect(0, 0, width, height);
      this.tempCtx.drawImage(videoElement, 0, 0, width, height);

      // Get image data
      const imageData = this.tempCtx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // Apply blur to background
      ctx.save();
      ctx.filter = `blur(${this.options.intensity}px)`;
      ctx.drawImage(videoElement, 0, 0, width, height);
      ctx.restore();

      // Get blurred image data
      const blurredData = ctx.getImageData(0, 0, width, height);

      // Composite person over blurred background using mask
      const maskData = this.segmentationMask.data;
      const outputData = ctx.createImageData(width, height);

      for (let i = 0; i < data.length; i += 4) {
        const maskValue = maskData[i / 4]; // Mask is grayscale, one value per pixel
        const alpha = maskValue / 255; // Normalize to 0-1

        // Blend original (person) and blurred (background) based on mask
        outputData.data[i] = data[i] * alpha + blurredData.data[i] * (1 - alpha); // R
        outputData.data[i + 1] = data[i + 1] * alpha + blurredData.data[i + 1] * (1 - alpha); // G
        outputData.data[i + 2] = data[i + 2] * alpha + blurredData.data[i + 2] * (1 - alpha); // B
        outputData.data[i + 3] = 255; // A
      }

      // Draw composited result
      ctx.putImageData(outputData, 0, 0);
    } catch (error) {
      console.error('[BackgroundBlur] Mask application error:', error);
      // Fallback to CSS blur on error
      this.applyCSSBlur(ctx, canvas, videoElement);
    }
  }

  /**
   * Apply simple CSS blur fallback (blurs entire video)
   * @param {CanvasRenderingContext2D} ctx - Canvas context
   * @param {HTMLCanvasElement} canvas - Output canvas
   * @param {HTMLVideoElement} videoElement - Input video
   * @private
   */
  applyCSSBlur(ctx, canvas, videoElement) {
    try {
      ctx.save();
      ctx.filter = `blur(${this.options.intensity}px)`;
      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    } catch (error) {
      console.error('[BackgroundBlur] CSS blur error:', error);
      // Last resort: just draw the video without blur
      ctx.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
    }
  }

  /**
   * Set blur intensity
   * @param {number} intensity - Blur intensity (0-20)
   */
  setIntensity(intensity) {
    this.options.intensity = Math.max(0, Math.min(20, intensity));
    console.log('[BackgroundBlur] Intensity set to:', this.options.intensity);
  }

  /**
   * Enable effect
   */
  enable() {
    this.enabled = true;
    if (!this.isInitialized) {
      this.initialize();
    }
  }

  /**
   * Disable effect
   */
  disable() {
    this.enabled = false;
  }

  /**
   * Clean up resources
   */
  destroy() {
    console.log('[BackgroundBlur] Destroying...');
    
    try {
      if (this.selfieSegmentation) {
        this.selfieSegmentation.close();
        this.selfieSegmentation = null;
      }
    } catch (error) {
      console.error('[BackgroundBlur] Cleanup error:', error);
    }

    this.segmentationMask = null;
    this.tempCanvas = null;
    this.tempCtx = null;
    this.isInitialized = false;
    this.errorCount = 0;
    this.useFallback = false;
  }
}

export default BackgroundBlur;
