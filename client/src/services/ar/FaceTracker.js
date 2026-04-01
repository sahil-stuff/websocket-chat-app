/**
 * Face Tracker Service
 * Uses MediaPipe FaceLandmarker (478-point model) for real-time face detection and landmark tracking
 */

import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

class FaceTracker {
  constructor() {
    this.faceLandmarker = null;
    this.isInitialized = false;
    this.landmarks = null;
    this.blendshapes = null;
    this.transformationMatrix = null;
    this.onResultsCallback = null;
    this.lastVideoTime = -1;
  }

  /**
   * Initialize MediaPipe FaceLandmarker
   */
  async initialize() {
    if (this.isInitialized) return;

    try {
      console.log('[FaceTracker] Initializing MediaPipe FaceLandmarker (478-point model)...');

      // Load the vision task files
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );

      // Create FaceLandmarker with 478-point model + blendshapes + transformation matrices
      this.faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task',
          delegate: 'GPU'
        },
        outputFaceBlendshapes: true,  // ✅ Enable 52 facial expression blendshapes
        outputFacialTransformationMatrixes: true,  // ✅ Enable head pose transformation matrix
        runningMode: 'VIDEO',
        numFaces: 1,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      this.isInitialized = true;
      console.log('[FaceTracker] Initialized successfully with 478-point model');
    } catch (error) {
      console.error('[FaceTracker] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Process video frame
   * @param {HTMLVideoElement} videoElement
   */
  async processFrame(videoElement) {
    if (!this.isInitialized || !this.faceLandmarker) return;

    try {
      const currentTime = videoElement.currentTime;
      
      // Only process if video time has changed
      if (currentTime === this.lastVideoTime) return;
      this.lastVideoTime = currentTime;

      // Detect face landmarks
      const results = this.faceLandmarker.detectForVideo(videoElement, performance.now());

      if (results.faceLandmarks && results.faceLandmarks.length > 0) {
        // Convert landmarks to the same format as old API for backward compatibility
        this.landmarks = results.faceLandmarks[0].map(landmark => ({
          x: landmark.x,
          y: landmark.y,
          z: landmark.z || 0
        }));

        // ✅ Capture blendshapes (52 facial expression values)
        if (results.faceBlendshapes && results.faceBlendshapes.length > 0) {
          this.blendshapes = results.faceBlendshapes[0].categories;
        } else {
          this.blendshapes = null;
        }

        // ✅ Capture transformation matrix (4x4 head pose matrix)
        if (results.facialTransformationMatrixes && results.facialTransformationMatrixes.length > 0) {
          this.transformationMatrix = results.facialTransformationMatrixes[0].data;
        } else {
          this.transformationMatrix = null;
        }

        if (this.onResultsCallback) {
          this.onResultsCallback(this.landmarks);
        }
      } else {
        this.landmarks = null;
        this.blendshapes = null;
        this.transformationMatrix = null;
      }
    } catch (error) {
      console.error('[FaceTracker] Frame processing error:', error);
    }
  }

  /**
   * Set callback for face detection results
   * @param {Function} callback
   */
  onResults(callback) {
    this.onResultsCallback = callback;
  }

  /**
   * Get current landmarks
   * @returns {Array|null}
   */
  getLandmarks() {
    return this.landmarks;
  }

  /**
   * Get specific landmark by index
   * @param {number} index
   * @returns {Object|null}
   */
  getLandmark(index) {
    if (!this.landmarks || index >= this.landmarks.length) return null;
    return this.landmarks[index];
  }

  /**
   * Get face center position
   * @returns {Object} {x, y, z}
   */
  getFaceCenter() {
    if (!this.landmarks) return { x: 0, y: 0, z: 0 };

    // Use nose tip (index 1) as face center
    const noseTip = this.landmarks[1];
    return {
      x: noseTip.x,
      y: noseTip.y,
      z: noseTip.z || 0
    };
  }

  /**
   * Get eye positions
   * @returns {Object} {left, right}
   */
  getEyes() {
    if (!this.landmarks) return null;

    // Left eye: landmark 33, Right eye: landmark 263
    return {
      left: this.landmarks[33],
      right: this.landmarks[263]
    };
  }

  /**
   * Get forehead position
   * @returns {Object} {x, y, z}
   */
  getForehead() {
    if (!this.landmarks) return { x: 0, y: 0, z: 0 };

    // Forehead: landmark 10
    return this.landmarks[10];
  }

  /**
   * Calculate face scale based on eye distance
   * @returns {number}
   */
  getFaceScale() {
    const eyes = this.getEyes();
    if (!eyes) return 1;

    const dx = eyes.right.x - eyes.left.x;
    const dy = eyes.right.y - eyes.left.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Normalize to a reasonable scale (0.5 to 2.0)
    return Math.max(0.5, Math.min(2.0, distance * 5));
  }

  /**
   * Calculate head rotation (Euler angles)
   * @returns {Object} {x, y, z} in radians
   */
  getHeadRotation() {
    if (!this.landmarks) return { x: 0, y: 0, z: 0 };

    // Use key landmarks to estimate rotation
    const noseTip = this.landmarks[1];
    const leftEye = this.landmarks[33];
    const rightEye = this.landmarks[263];
    const chin = this.landmarks[152];

    // Calculate yaw (left-right rotation)
    const eyeCenter = {
      x: (leftEye.x + rightEye.x) / 2,
      y: (leftEye.y + rightEye.y) / 2
    };
    const yaw = (noseTip.x - eyeCenter.x) * 2;

    // Calculate pitch (up-down rotation)
    const pitch = (noseTip.y - eyeCenter.y) * 2;

    // Calculate roll (tilt rotation)
    const roll = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);

    return {
      x: pitch,
      y: yaw,
      z: roll
    };
  }

  /**
   * Detect smile
   * @returns {boolean}
   */
  isSmiling() {
    if (!this.landmarks) return false;

    // Mouth corners: left 61, right 291
    // Mouth top: 13, bottom: 14
    const leftCorner = this.landmarks[61];
    const rightCorner = this.landmarks[291];
    const mouthTop = this.landmarks[13];
    const mouthBottom = this.landmarks[14];

    const mouthWidth = Math.abs(rightCorner.x - leftCorner.x);
    const mouthHeight = Math.abs(mouthBottom.y - mouthTop.y);

    // Smile detection: width/height ratio > threshold
    const ratio = mouthWidth / mouthHeight;
    return ratio > 3.5;
  }

  /**
   * Get face blendshapes (52 facial expression values)
   * @returns {Array|null} Array of {categoryName, score} objects
   */
  getBlendshapes() {
    return this.blendshapes;
  }

  /**
   * Get facial transformation matrix (4x4 head pose matrix)
   * @returns {Float32Array|null} 16-element array representing 4x4 matrix
   */
  getTransformationMatrix() {
    return this.transformationMatrix;
  }

  /**
   * Get specific blendshape value by name
   * @param {string} name - Blendshape name (e.g., 'mouthSmileLeft')
   * @returns {number} Score between 0 and 1, or 0 if not found
   */
  getBlendshapeValue(name) {
    if (!this.blendshapes) return 0;
    const blendshape = this.blendshapes.find(b => b.categoryName === name);
    return blendshape ? blendshape.score : 0;
  }

  /**
   * Detect if user is smiling
   * @returns {boolean}
   */
  isSmiling() {
    const smileLeft = this.getBlendshapeValue('mouthSmileLeft');
    const smileRight = this.getBlendshapeValue('mouthSmileRight');
    const avgSmile = (smileLeft + smileRight) / 2;
    return avgSmile > 0.5;
  }

  /**
   * Detect if mouth is open
   * @returns {boolean}
   */
  isMouthOpen() {
    const jawOpen = this.getBlendshapeValue('jawOpen');
    return jawOpen > 0.3;
  }

  /**
   * Detect if eyes are blinking
   * @returns {Object} {left: boolean, right: boolean}
   */
  isBlinking() {
    const blinkLeft = this.getBlendshapeValue('eyeBlinkLeft');
    const blinkRight = this.getBlendshapeValue('eyeBlinkRight');
    return {
      left: blinkLeft > 0.5,
      right: blinkRight > 0.5,
      both: blinkLeft > 0.5 && blinkRight > 0.5
    };
  }

  /**
   * Clean up resources
   */
  destroy() {
    console.log('[FaceTracker] Destroying...');

    if (this.faceLandmarker) {
      this.faceLandmarker.close();
      this.faceLandmarker = null;
    }

    this.landmarks = null;
    this.blendshapes = null;
    this.transformationMatrix = null;
    this.onResultsCallback = null;
    this.isInitialized = false;
    this.lastVideoTime = -1;

    console.log('[FaceTracker] Destroyed');
  }
}

export default FaceTracker;
