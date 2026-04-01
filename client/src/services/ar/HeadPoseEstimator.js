/**
 * HeadPoseEstimator
 * Computes full 3D transformation (position, rotation, scale) from MediaPipe face landmarks
 * Provides accurate head pose for AR filter attachment with One-Euro Filter anti-jitter
 */

import * as THREE from 'three';
import OneEuroFilter from './filters/utils/OneEuroFilter.js';

class HeadPoseEstimator {
  constructor(options = {}) {
    // Key landmark indices (MediaPipe 478-point model)
    this.NOSE_TIP = 1;
    this.NOSE_BRIDGE = 6;
    this.LEFT_EYE = 33;
    this.RIGHT_EYE = 263;
    this.FOREHEAD = 10;
    this.CHIN = 152;
    this.LEFT_EYE_OUTER = 130;
    this.RIGHT_EYE_OUTER = 359;

    // One-Euro Filter configuration
    this.useOneEuroFilter = options.useOneEuroFilter !== false; // Enabled by default
    
    // One-Euro Filter parameters (tuned for face tracking)
    const filterParams = {
      minCutoff: options.minCutoff || 1.0,    // Lower = more smoothing when still
      beta: options.beta || 0.007,             // Higher = more responsive to fast movement
      dCutoff: options.dCutoff || 1.0          // Cutoff for derivative calculation
    };

    // Create One-Euro Filters for each component
    if (this.useOneEuroFilter) {
      this.positionFilters = {
        x: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff),
        y: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff),
        z: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff)
      };
      this.rotationFilters = {
        pitch: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff),
        yaw: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff),
        roll: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff)
      };
      this.scaleFilter = new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff);
    }

    // Fallback: Simple smoothing (legacy)
    this.smoothing = 0.3;
    this.previousPose = null;

    // Reusable objects to avoid garbage collection
    this.position = new THREE.Vector3();
    this.rotation = new THREE.Euler();
    this.matrix = new THREE.Matrix4();
  }

  /**
   * Compute full head pose from landmarks
   * @param {Array} landmarks - MediaPipe face landmarks (478 points)
   * @returns {Object} { position, rotation, scale, matrix }
   */
  computePose(landmarks) {
    if (!landmarks || landmarks.length < 468) {
      return this.getDefaultPose();
    }

    // Get key landmarks
    const noseTip = landmarks[this.NOSE_TIP];
    const noseBridge = landmarks[this.NOSE_BRIDGE];
    const leftEye = landmarks[this.LEFT_EYE];
    const rightEye = landmarks[this.RIGHT_EYE];
    const forehead = landmarks[this.FOREHEAD];
    const chin = landmarks[this.CHIN];

    // Calculate position (use nose tip as origin)
    const position = this.calculatePosition(noseTip);

    // Calculate scale (based on inter-pupillary distance)
    const scale = this.calculateScale(leftEye, rightEye);

    // Calculate rotation (pitch, yaw, roll)
    const rotation = this.calculateRotation(
      noseTip,
      noseBridge,
      leftEye,
      rightEye,
      forehead,
      chin
    );

    // Create transformation matrix
    const matrix = this.createTransformationMatrix(position, rotation, scale);

    // Apply smoothing for stable tracking
    const smoothedPose = this.applySmoothingToPose({
      position,
      rotation,
      scale,
      matrix
    });

    // Store for next frame
    this.previousPose = smoothedPose;

    return smoothedPose;
  }

  /**
   * Calculate position from nose tip
   * Converts MediaPipe normalized coordinates to Three.js coordinates
   * @param {Object} noseTip - { x, y, z }
   * @returns {THREE.Vector3}
   */
  calculatePosition(noseTip) {
    // MediaPipe coordinates: (0,0) top-left, (1,1) bottom-right, normalized
    // Three.js coordinates: (0,0) center, (-1,-1) bottom-left, (1,1) top-right
    
    const x = (noseTip.x - 0.5) * 2;
    const y = -(noseTip.y - 0.5) * 2; // Flip Y axis
    const z = -noseTip.z * 2; // Z depth (negative for forward)

    return new THREE.Vector3(x, y, z);
  }

  /**
   * Calculate scale from inter-pupillary distance (IPD)
   * @param {Object} leftEye
   * @param {Object} rightEye
   * @returns {number}
   */
  calculateScale(leftEye, rightEye) {
    // Calculate 3D distance between eyes
    const dx = rightEye.x - leftEye.x;
    const dy = rightEye.y - leftEye.y;
    const dz = (rightEye.z || 0) - (leftEye.z || 0);
    const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

    // Average IPD in normalized coordinates is ~0.15
    // Scale factor to normalize to 1.0 at average distance
    const baseScale = distance / 0.15;

    // Clamp scale to reasonable range (0.5 to 2.0)
    return Math.max(0.5, Math.min(2.0, baseScale));
  }

  /**
   * Calculate rotation (Euler angles: pitch, yaw, roll)
   * @param {Object} noseTip
   * @param {Object} noseBridge
   * @param {Object} leftEye
   * @param {Object} rightEye
   * @param {Object} forehead
   * @param {Object} chin
   * @returns {THREE.Euler}
   */
  calculateRotation(noseTip, noseBridge, leftEye, rightEye, forehead, chin) {
    // Calculate eye center
    const eyeCenterX = (leftEye.x + rightEye.x) / 2;
    const eyeCenterY = (leftEye.y + rightEye.y) / 2;
    const eyeCenterZ = ((leftEye.z || 0) + (rightEye.z || 0)) / 2;

    // YAW (left-right rotation)
    // Positive yaw = head turned right
    const yaw = this.calculateYaw(noseTip, eyeCenterX);

    // PITCH (up-down rotation)
    // Positive pitch = head tilted up
    const pitch = this.calculatePitch(noseTip, noseBridge, eyeCenterY, forehead, chin);

    // ROLL (tilt rotation)
    // Positive roll = head tilted right
    const roll = this.calculateRoll(leftEye, rightEye);

    // Return Euler angles in radians (XYZ order)
    return new THREE.Euler(pitch, yaw, roll, 'XYZ');
  }

  /**
   * Calculate yaw (left-right rotation)
   * @param {Object} noseTip
   * @param {number} eyeCenterX
   * @returns {number} Radians
   */
  calculateYaw(noseTip, eyeCenterX) {
    // Horizontal offset of nose from eye center
    const offset = noseTip.x - eyeCenterX;
    
    // Convert to radians (approximate)
    // Offset range: -0.1 to 0.1 → -45° to 45°
    const yaw = offset * Math.PI * 2.5; // ~2.5 radians per unit offset

    // Clamp to reasonable range (-π/2 to π/2)
    return Math.max(-Math.PI / 2, Math.min(Math.PI / 2, yaw));
  }

  /**
   * Calculate pitch (up-down rotation)
   * @param {Object} noseTip
   * @param {Object} noseBridge
   * @param {number} eyeCenterY
   * @param {Object} forehead
   * @param {Object} chin
   * @returns {number} Radians
   */
  calculatePitch(noseTip, noseBridge, eyeCenterY, forehead, chin) {
    // Calculate face height for normalization
    const faceHeight = Math.abs(chin.y - forehead.y);
    
    if (faceHeight < 0.01) return 0; // Avoid division by zero

    // Vertical offset of nose from eye center
    const offset = noseTip.y - eyeCenterY;
    
    // Normalize by face height
    const normalizedOffset = offset / faceHeight;

    // Convert to radians
    // Offset range: -0.2 to 0.2 → -30° to 30°
    const pitch = normalizedOffset * Math.PI * 1.5;

    // Clamp to reasonable range (-π/3 to π/3)
    return Math.max(-Math.PI / 3, Math.min(Math.PI / 3, pitch));
  }

  /**
   * Calculate roll (tilt rotation)
   * @param {Object} leftEye
   * @param {Object} rightEye
   * @returns {number} Radians
   */
  calculateRoll(leftEye, rightEye) {
    // Calculate angle between eyes
    const dy = rightEye.y - leftEye.y;
    const dx = rightEye.x - leftEye.x;

    // atan2 returns angle in radians
    return Math.atan2(dy, dx);
  }

  /**
   * Create 4x4 transformation matrix
   * @param {THREE.Vector3} position
   * @param {THREE.Euler} rotation
   * @param {number} scale
   * @returns {THREE.Matrix4}
   */
  createTransformationMatrix(position, rotation, scale) {
    const matrix = new THREE.Matrix4();

    // Compose matrix from position, rotation, scale
    const quaternion = new THREE.Quaternion().setFromEuler(rotation);
    const scaleVec = new THREE.Vector3(scale, scale, scale);
    
    matrix.compose(position, quaternion, scaleVec);

    return matrix;
  }

  /**
   * Apply smoothing to pose for stable tracking
   * Uses One-Euro Filter for adaptive smoothing (removes jitter when still, responsive when moving)
   * @param {Object} currentPose
   * @returns {Object}
   */
  applySmoothingToPose(currentPose) {
    // Use One-Euro Filter if enabled
    if (this.useOneEuroFilter) {
      return this.applyOneEuroFilterToPose(currentPose);
    }

    // Fallback to simple lerp smoothing
    return this.applyLerpSmoothingToPose(currentPose);
  }

  /**
   * Apply One-Euro Filter to pose (adaptive smoothing)
   * @param {Object} currentPose
   * @returns {Object}
   */
  applyOneEuroFilterToPose(currentPose) {
    const timestamp = performance.now();

    const smoothed = {
      position: new THREE.Vector3(
        this.positionFilters.x.filter(currentPose.position.x, timestamp),
        this.positionFilters.y.filter(currentPose.position.y, timestamp),
        this.positionFilters.z.filter(currentPose.position.z, timestamp)
      ),
      rotation: new THREE.Euler(
        this.rotationFilters.pitch.filter(currentPose.rotation.x, timestamp),
        this.rotationFilters.yaw.filter(currentPose.rotation.y, timestamp),
        this.rotationFilters.roll.filter(currentPose.rotation.z, timestamp),
        'XYZ'
      ),
      scale: this.scaleFilter.filter(currentPose.scale, timestamp),
      matrix: new THREE.Matrix4()
    };

    // Recompute matrix with smoothed values
    smoothed.matrix = this.createTransformationMatrix(
      smoothed.position,
      smoothed.rotation,
      smoothed.scale
    );

    return smoothed;
  }

  /**
   * Apply simple lerp smoothing (legacy fallback)
   * @param {Object} currentPose
   * @returns {Object}
   */
  applyLerpSmoothingToPose(currentPose) {
    if (!this.previousPose) {
      return currentPose;
    }

    const smoothed = {
      position: new THREE.Vector3(),
      rotation: new THREE.Euler(),
      scale: 0,
      matrix: new THREE.Matrix4()
    };

    // Smooth position
    smoothed.position.lerpVectors(
      this.previousPose.position,
      currentPose.position,
      1 - this.smoothing
    );

    // Smooth rotation (lerp each component)
    smoothed.rotation.x = this.lerp(
      this.previousPose.rotation.x,
      currentPose.rotation.x,
      1 - this.smoothing
    );
    smoothed.rotation.y = this.lerp(
      this.previousPose.rotation.y,
      currentPose.rotation.y,
      1 - this.smoothing
    );
    smoothed.rotation.z = this.lerp(
      this.previousPose.rotation.z,
      currentPose.rotation.z,
      1 - this.smoothing
    );

    // Smooth scale
    smoothed.scale = this.lerp(
      this.previousPose.scale,
      currentPose.scale,
      1 - this.smoothing
    );

    // Recompute matrix with smoothed values
    smoothed.matrix = this.createTransformationMatrix(
      smoothed.position,
      smoothed.rotation,
      smoothed.scale
    );

    return smoothed;
  }

  /**
   * Linear interpolation
   * @param {number} a - Start value
   * @param {number} b - End value
   * @param {number} t - Interpolation factor (0 to 1)
   * @returns {number}
   */
  lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /**
   * Get default pose (when no face detected)
   * @returns {Object}
   */
  getDefaultPose() {
    return {
      position: new THREE.Vector3(0, 0, 0),
      rotation: new THREE.Euler(0, 0, 0),
      scale: 1,
      matrix: new THREE.Matrix4()
    };
  }

  /**
   * Set smoothing factor (for legacy lerp smoothing)
   * @param {number} smoothing - 0 to 1 (higher = smoother but slower response)
   */
  setSmoothing(smoothing) {
    this.smoothing = Math.max(0, Math.min(1, smoothing));
  }

  /**
   * Update One-Euro Filter parameters
   * @param {Object} params - { minCutoff, beta, dCutoff }
   */
  updateFilterParams(params) {
    if (!this.useOneEuroFilter) return;

    // Update all filters with new parameters
    Object.values(this.positionFilters).forEach(filter => filter.updateParams(params));
    Object.values(this.rotationFilters).forEach(filter => filter.updateParams(params));
    this.scaleFilter.updateParams(params);
  }

  /**
   * Enable or disable One-Euro Filter
   * @param {boolean} enabled
   */
  setOneEuroFilterEnabled(enabled) {
    this.useOneEuroFilter = enabled;
    if (enabled && !this.positionFilters) {
      // Initialize filters if not already created
      const filterParams = { minCutoff: 1.0, beta: 0.007, dCutoff: 1.0 };
      this.positionFilters = {
        x: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff),
        y: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff),
        z: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff)
      };
      this.rotationFilters = {
        pitch: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff),
        yaw: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff),
        roll: new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff)
      };
      this.scaleFilter = new OneEuroFilter(filterParams.minCutoff, filterParams.beta, filterParams.dCutoff);
    }
  }

  /**
   * Reset smoothing (clear previous pose and filter state)
   */
  reset() {
    this.previousPose = null;
    
    // Reset One-Euro Filters
    if (this.useOneEuroFilter) {
      Object.values(this.positionFilters).forEach(filter => filter.reset());
      Object.values(this.rotationFilters).forEach(filter => filter.reset());
      this.scaleFilter.reset();
    }
  }

  /**
   * Get landmark indices for debugging
   * @returns {Object}
   */
  getLandmarkIndices() {
    return {
      NOSE_TIP: this.NOSE_TIP,
      NOSE_BRIDGE: this.NOSE_BRIDGE,
      LEFT_EYE: this.LEFT_EYE,
      RIGHT_EYE: this.RIGHT_EYE,
      FOREHEAD: this.FOREHEAD,
      CHIN: this.CHIN,
      LEFT_EYE_OUTER: this.LEFT_EYE_OUTER,
      RIGHT_EYE_OUTER: this.RIGHT_EYE_OUTER
    };
  }
}

export default HeadPoseEstimator;
