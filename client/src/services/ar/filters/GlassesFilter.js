/**
 * Glasses Filter
 * Renders 3D glasses that follow the face
 */

import * as THREE from 'three';

class GlassesFilter {
  constructor() {
    this.id = 'glasses';
    this.name = 'Glasses';
    this.enabled = false;
    this.group = null;
    this.targetPosition = new THREE.Vector3();
    this.targetRotation = new THREE.Euler();
    this.targetScale = 1;
  }

  /**
   * Initialize filter
   * @param {THREE.Scene} scene
   */
  init(scene) {
    console.log('[GlassesFilter] Initializing...');

    // Create group for glasses
    this.group = new THREE.Group();

    // Create glasses geometry
    this.createGlasses();

    // CRITICAL: Start hidden
    this.group.visible = false;
    
    scene.add(this.group);

    console.log('[GlassesFilter] Initialized');
  }

  /**
   * Create glasses 3D model
   */
  createGlasses() {
    const material = new THREE.MeshStandardMaterial({
      color: 0x000000,
      metalness: 0.8,
      roughness: 0.2
    });

    const lensMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      transparent: true,
      opacity: 0.3,
      metalness: 0.9,
      roughness: 0.1
    });

    // Left lens
    const leftLensGeometry = new THREE.CircleGeometry(0.08, 32);
    const leftLens = new THREE.Mesh(leftLensGeometry, lensMaterial);
    leftLens.position.set(-0.1, 0, 0);
    this.group.add(leftLens);

    // Right lens
    const rightLensGeometry = new THREE.CircleGeometry(0.08, 32);
    const rightLens = new THREE.Mesh(rightLensGeometry, lensMaterial);
    rightLens.position.set(0.1, 0, 0);
    this.group.add(rightLens);

    // Bridge
    const bridgeGeometry = new THREE.CylinderGeometry(0.01, 0.01, 0.04, 8);
    const bridge = new THREE.Mesh(bridgeGeometry, material);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0, 0);
    this.group.add(bridge);

    // Left frame
    const leftFrameGeometry = new THREE.TorusGeometry(0.08, 0.005, 8, 32);
    const leftFrame = new THREE.Mesh(leftFrameGeometry, material);
    leftFrame.position.set(-0.1, 0, 0);
    this.group.add(leftFrame);

    // Right frame
    const rightFrameGeometry = new THREE.TorusGeometry(0.08, 0.005, 8, 32);
    const rightFrame = new THREE.Mesh(rightFrameGeometry, material);
    rightFrame.position.set(0.1, 0, 0);
    this.group.add(rightFrame);

    // Left temple
    const leftTempleGeometry = new THREE.CylinderGeometry(0.005, 0.005, 0.15, 8);
    const leftTemple = new THREE.Mesh(leftTempleGeometry, material);
    leftTemple.rotation.z = Math.PI / 2;
    leftTemple.position.set(-0.18, 0, -0.05);
    this.group.add(leftTemple);

    // Right temple
    const rightTempleGeometry = new THREE.CylinderGeometry(0.005, 0.005, 0.15, 8);
    const rightTemple = new THREE.Mesh(rightTempleGeometry, material);
    rightTemple.rotation.z = Math.PI / 2;
    rightTemple.position.set(0.18, 0, -0.05);
    this.group.add(rightTemple);
  }

  /**
   * Update filter with face landmarks
   * @param {Array} landmarks
   * @param {THREE.Camera} camera
   * @param {Object} headPose - Optional head pose data { position, rotation, scale, matrix }
   */
  update(landmarks, camera, headPose = null) {
    if (!this.group || !landmarks) return;

    // Use new head pose system if available
    if (headPose) {
      this.updateWithHeadPose(headPose);
    } else {
      // Fallback to old method for backward compatibility
      this.updateLegacy(landmarks);
    }
  }

  /**
   * Update using head pose (new method)
   * @param {Object} headPose
   */
  updateWithHeadPose(headPose) {
    // Apply head pose directly to glasses group
    // Position glasses slightly forward on the face
    this.targetPosition.copy(headPose.position);
    this.targetPosition.z += 0.05; // Move slightly forward

    // Use head pose rotation
    this.targetRotation.copy(headPose.rotation);

    // Use head pose scale
    this.targetScale = headPose.scale;

    // Smooth interpolation (lerp)
    this.group.position.lerp(this.targetPosition, 0.3);
    this.group.rotation.x += (this.targetRotation.x - this.group.rotation.x) * 0.3;
    this.group.rotation.y += (this.targetRotation.y - this.group.rotation.y) * 0.3;
    this.group.rotation.z += (this.targetRotation.z - this.group.rotation.z) * 0.3;
    this.group.scale.setScalar(
      this.group.scale.x + (this.targetScale - this.group.scale.x) * 0.3
    );
  }

  /**
   * Update using legacy method (backward compatibility)
   * @param {Array} landmarks
   */
  updateLegacy(landmarks) {
    // Get eye positions (landmarks 33 and 263)
    const leftEye = landmarks[33];
    const rightEye = landmarks[263];

    if (!leftEye || !rightEye) return;

    // Calculate center between eyes
    const centerX = (leftEye.x + rightEye.x) / 2;
    const centerY = (leftEye.y + rightEye.y) / 2;
    const centerZ = (leftEye.z + rightEye.z) / 2;

    // Convert from normalized coordinates to Three.js coordinates
    this.targetPosition.set(
      (centerX - 0.5) * 2,
      -(centerY - 0.5) * 2,
      -centerZ * 2
    );

    // Calculate scale based on eye distance
    const dx = rightEye.x - leftEye.x;
    const dy = rightEye.y - leftEye.y;
    const eyeDistance = Math.sqrt(dx * dx + dy * dy);
    this.targetScale = eyeDistance * 5;

    // Calculate rotation based on eye angle
    const angle = Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x);
    this.targetRotation.z = angle;

    // Smooth interpolation (lerp)
    this.group.position.lerp(this.targetPosition, 0.3);
    this.group.rotation.z += (this.targetRotation.z - this.group.rotation.z) * 0.3;
    this.group.scale.setScalar(
      this.group.scale.x + (this.targetScale - this.group.scale.x) * 0.3
    );
  }

  /**
   * Enable filter
   */
  enable() {
    this.enabled = true;
    if (this.group) {
      this.group.visible = true;
    }
  }

  /**
   * Disable filter
   */
  disable() {
    this.enabled = false;
    if (this.group) {
      this.group.visible = false;
    }
  }

  /**
   * Clean up resources
   * @param {THREE.Scene} scene
   */
  dispose(scene) {
    console.log('[GlassesFilter] Disposing...');

    if (this.group) {
      // Dispose geometries and materials
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });

      scene.remove(this.group);
      this.group = null;
    }

    console.log('[GlassesFilter] Disposed');
  }
}

export default GlassesFilter;
