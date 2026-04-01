/**
 * BaseFilter - Abstract base class for all AR filters
 * Provides common functionality for filter lifecycle and face tracking
 */

class BaseFilter {
  constructor(id, name, icon, description) {
    if (new.target === BaseFilter) {
      throw new TypeError('Cannot construct BaseFilter instances directly');
    }

    this.id = id;
    this.name = name;
    this.icon = icon;
    this.description = description;
    this.enabled = false; // CRITICAL: Filters start disabled
    this.scene = null;
    this.camera = null;
    this.landmarks = null;
    this.initialized = false;
    this.group = null; // Group to hold all filter objects
  }

  /**
   * Initialize filter with Three.js scene
   * @param {THREE.Scene} scene
   * @param {THREE.Camera} camera
   * @abstract
   */
  async init(scene, camera) {
    throw new Error('Method init() must be implemented');
  }

  /**
   * Update filter with face landmarks
   * @param {Array} landmarks - MediaPipe face landmarks
   * @param {THREE.Camera} camera - Three.js camera
   * @param {Object} headPose - Optional head pose data { position, rotation, scale, matrix }
   * @abstract
   */
  update(landmarks, camera, headPose = null) {
    throw new Error('Method update() must be implemented');
  }

  /**
   * Clean up filter resources
   * @abstract
   */
  dispose() {
    throw new Error('Method dispose() must be implemented');
  }

  /**
   * Enable filter
   */
  enable() {
    this.enabled = true;
    this.show(); // Show filter objects when enabled
  }

  /**
   * Disable filter
   */
  disable() {
    this.enabled = false;
    this.hide(); // Hide filter objects when disabled
  }

  /**
   * Show filter (override in subclass if needed)
   */
  show() {
    // Default implementation - show the group if it exists
    if (this.group) {
      this.group.visible = true;
      console.log(`[BaseFilter] Showing filter: ${this.id}`);
    }
  }

  /**
   * Hide filter (override in subclass if needed)
   */
  hide() {
    // Default implementation - hide the group if it exists
    if (this.group) {
      this.group.visible = false;
      console.log(`[BaseFilter] Hiding filter: ${this.id}`);
    }
  }

  /**
   * Check if filter is enabled
   * @returns {boolean}
   */
  isEnabled() {
    return this.enabled;
  }

  /**
   * Get face position from landmarks
   * @param {Array} landmarks
   * @param {number} videoWidth
   * @param {number} videoHeight
   * @returns {Object} {x, y, z}
   */
  getFacePosition(landmarks, videoWidth, videoHeight) {
    if (!landmarks || landmarks.length === 0) return { x: 0, y: 0, z: 0 };

    // Use nose tip (landmark 1) as face center
    const noseTip = landmarks[1];
    
    // Convert from normalized coordinates to Three.js coordinates
    // MediaPipe: (0,0) top-left, (1,1) bottom-right
    // Three.js: (0,0) center, (-1,-1) bottom-left, (1,1) top-right
    const x = (noseTip.x - 0.5) * 2;
    const y = -(noseTip.y - 0.5) * 2; // Flip Y axis
    const z = noseTip.z || 0;

    return { x, y, z };
  }

  /**
   * Get face scale from landmarks
   * @param {Array} landmarks
   * @returns {number}
   */
  getFaceScale(landmarks) {
    if (!landmarks || landmarks.length < 10) return 1;

    // Calculate distance between eyes (landmarks 33 and 263)
    const leftEye = landmarks[33];
    const rightEye = landmarks[263];

    const dx = rightEye.x - leftEye.x;
    const dy = rightEye.y - leftEye.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // Normalize scale (average eye distance is ~0.15 in normalized coords)
    return distance / 0.15;
  }

  /**
   * Get face rotation from landmarks
   * @param {Array} landmarks
   * @returns {Object} {pitch, yaw, roll}
   */
  getFaceRotation(landmarks) {
    if (!landmarks || landmarks.length < 468) {
      return { pitch: 0, yaw: 0, roll: 0 };
    }

    // Key landmarks for rotation calculation
    const noseTip = landmarks[1];
    const noseBridge = landmarks[6];
    const leftEye = landmarks[33];
    const rightEye = landmarks[263];
    const chin = landmarks[152];

    // Calculate yaw (left-right rotation)
    const eyeMidX = (leftEye.x + rightEye.x) / 2;
    const yaw = (noseTip.x - eyeMidX) * 2; // -1 to 1

    // Calculate pitch (up-down rotation)
    const faceHeight = Math.abs(chin.y - noseBridge.y);
    const noseOffset = (noseTip.y - noseBridge.y) / faceHeight;
    const pitch = noseOffset * 2; // -1 to 1

    // Calculate roll (tilt rotation)
    const eyeDy = rightEye.y - leftEye.y;
    const eyeDx = rightEye.x - leftEye.x;
    const roll = Math.atan2(eyeDy, eyeDx);

    return { pitch, yaw, roll };
  }

  /**
   * Apply head pose to a Three.js object
   * @param {THREE.Object3D} object - Object to transform
   * @param {Object} headPose - Head pose data { position, rotation, scale }
   * @param {Object} offset - Optional offset { position, rotation, scale }
   */
  applyHeadPose(object, headPose, offset = {}) {
    if (!object || !headPose) return;

    // Apply position
    if (headPose.position) {
      object.position.copy(headPose.position);
      
      // Apply position offset if provided
      if (offset.position) {
        object.position.add(offset.position);
      }
    }

    // Apply rotation
    if (headPose.rotation) {
      object.rotation.copy(headPose.rotation);
      
      // Apply rotation offset if provided
      if (offset.rotation) {
        object.rotation.x += offset.rotation.x || 0;
        object.rotation.y += offset.rotation.y || 0;
        object.rotation.z += offset.rotation.z || 0;
      }
    }

    // Apply scale
    if (headPose.scale) {
      const finalScale = headPose.scale * (offset.scale || 1);
      object.scale.setScalar(finalScale);
    }
  }

  /**
   * Smooth interpolation for stable tracking
   * @param {number} current
   * @param {number} target
   * @param {number} smoothing - 0 to 1 (higher = smoother but slower)
   * @returns {number}
   */
  lerp(current, target, smoothing = 0.3) {
    return current + (target - current) * smoothing;
  }

  /**
   * Get landmark by index
   * @param {Array} landmarks
   * @param {number} index
   * @returns {Object|null}
   */
  getLandmark(landmarks, index) {
    if (!landmarks || index >= landmarks.length) return null;
    return landmarks[index];
  }
}

export default BaseFilter;
