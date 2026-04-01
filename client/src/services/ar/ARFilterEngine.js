/**
 * AR Filter Engine
 * Main coordinator for AR filters system
 * Manages face tracking, scene rendering, and filter lifecycle
 */

import FaceTracker from './FaceTracker';
import ARSceneManager from './ARSceneManager';
import HeadPoseEstimator from './HeadPoseEstimator';

class ARFilterEngine {
  constructor() {
    this.faceTracker = null;
    this.sceneManager = null;
    this.headPoseEstimator = null;
    this.videoElement = null;
    this.canvasElement = null;
    this.isInitialized = false;
    this.isRunning = false;
    this.animationFrameId = null;
  }

  /**
   * Initialize AR engine
   * @param {HTMLVideoElement} videoElement - Video input
   * @param {HTMLCanvasElement} canvasElement - Canvas for AR overlay
   */
  async initialize(videoElement, canvasElement) {
    if (this.isInitialized) return;

    try {
      console.log('[ARFilterEngine] Initializing...');

      this.videoElement = videoElement;
      this.canvasElement = canvasElement;

      // Initialize face tracker
      this.faceTracker = new FaceTracker();
      await this.faceTracker.initialize();

      // Initialize head pose estimator
      this.headPoseEstimator = new HeadPoseEstimator();
      console.log('[ARFilterEngine] HeadPoseEstimator initialized');

      // Initialize scene manager
      this.sceneManager = new ARSceneManager(canvasElement);
      this.sceneManager.initialize(
        videoElement.videoWidth || 640,
        videoElement.videoHeight || 480
      );

      // CRITICAL: Set up video as background in THREE.js scene
      this.sceneManager.setVideoBackground(videoElement);
      console.log('[ARFilterEngine] Video background configured in scene');

      // Set up face tracking callback
      this.faceTracker.onResults((landmarks) => {
        // Compute head pose from landmarks
        const headPose = this.headPoseEstimator.computePose(landmarks);
        
        // Get blendshapes and transformation matrix
        const blendshapes = this.faceTracker.getBlendshapes();
        const transformMatrix = this.faceTracker.getTransformationMatrix();
        
        // Update filters with all tracking data
        this.sceneManager.updateFilters(landmarks, headPose, blendshapes, transformMatrix);
      });

      this.isInitialized = true;
      console.log('[ARFilterEngine] Initialized successfully');
    } catch (error) {
      console.error('[ARFilterEngine] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Add filter to engine
   * @param {Object} filter - Filter instance
   */
  addFilter(filter) {
    if (!this.sceneManager) {
      console.error('[ARFilterEngine] Scene manager not initialized');
      return;
    }

    this.sceneManager.addFilter(filter.id, filter);
    console.log('[ARFilterEngine] Filter added:', filter.id);
  }

  /**
   * Remove filter from engine
   * @param {string} filterId
   */
  removeFilter(filterId) {
    if (!this.sceneManager) return;

    this.sceneManager.removeFilter(filterId);
    console.log('[ARFilterEngine] Filter removed:', filterId);
  }

  /**
   * Enable filter
   * @param {string} filterId
   */
  enableFilter(filterId) {
    if (!this.sceneManager) return;

    this.sceneManager.enableFilter(filterId);
    console.log('[ARFilterEngine] Filter enabled:', filterId);
  }

  /**
   * Disable filter
   * @param {string} filterId
   */
  disableFilter(filterId) {
    if (!this.sceneManager) return;

    this.sceneManager.disableFilter(filterId);
    console.log('[ARFilterEngine] Filter disabled:', filterId);
  }

  /**
   * Start AR processing
   */
  start() {
    if (this.isRunning) return;

    console.log('[ARFilterEngine] Starting...');
    this.isRunning = true;

    // Start scene rendering
    if (this.sceneManager) {
      this.sceneManager.startRendering();
    }

    // Start processing loop
    this.processLoop();
  }

  /**
   * Stop AR processing
   */
  stop() {
    if (!this.isRunning) return;

    console.log('[ARFilterEngine] Stopping...');
    this.isRunning = false;

    // Stop scene rendering
    if (this.sceneManager) {
      this.sceneManager.stopRendering();
    }

    // Cancel animation frame
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Processing loop
   * @private
   */
  async processLoop() {
    if (!this.isRunning) return;

    try {
      // Process video frame for face tracking
      if (this.faceTracker && this.videoElement) {
        await this.faceTracker.processFrame(this.videoElement);
      }
    } catch (error) {
      console.error('[ARFilterEngine] Processing error:', error);
    }

    // Continue loop
    this.animationFrameId = requestAnimationFrame(() => this.processLoop());
  }

  /**
   * Resize AR canvas
   * @param {number} width
   * @param {number} height
   */
  resize(width, height) {
    if (this.sceneManager) {
      this.sceneManager.resize(width, height);
    }
  }

  /**
   * Get current face landmarks
   * @returns {Array|null}
   */
  getLandmarks() {
    return this.faceTracker ? this.faceTracker.getLandmarks() : null;
  }

  /**
   * Check if face is detected
   * @returns {boolean}
   */
  isFaceDetected() {
    return this.getLandmarks() !== null;
  }

  /**
   * Get AR canvas element
   * @returns {HTMLCanvasElement}
   */
  getCanvas() {
    return this.canvasElement;
  }

  /**
   * Capture snapshot with AR filters
   * @returns {Promise<Blob>}
   */
  async captureSnapshot() {
    if (!this.canvasElement) {
      throw new Error('Canvas not initialized');
    }

    return new Promise((resolve, reject) => {
      try {
        this.canvasElement.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to capture snapshot'));
          }
        }, 'image/jpeg', 0.95);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Get canvas stream for video calls
   * @param {number} frameRate - Target frame rate (default: 30)
   * @returns {MediaStream}
   */
  getCanvasStream(frameRate = 30) {
    if (!this.canvasElement) {
      throw new Error('Canvas not initialized');
    }

    return this.canvasElement.captureStream(frameRate);
  }

  /**
   * Clean up resources
   */
  destroy() {
    console.log('[ARFilterEngine] Destroying...');

    this.stop();

    // Destroy face tracker
    if (this.faceTracker) {
      this.faceTracker.destroy();
      this.faceTracker = null;
    }

    // Destroy head pose estimator
    if (this.headPoseEstimator) {
      this.headPoseEstimator.reset();
      this.headPoseEstimator = null;
    }

    // Destroy scene manager
    if (this.sceneManager) {
      this.sceneManager.destroy();
      this.sceneManager = null;
    }

    this.videoElement = null;
    this.canvasElement = null;
    this.isInitialized = false;

    console.log('[ARFilterEngine] Destroyed');
  }
}

export default ARFilterEngine;
