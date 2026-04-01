/**
 * Sunglasses Filter - Classic aviator sunglasses
 * Dark lenses with gold frame and reflections
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class Sunglasses extends BaseFilter {
  constructor() {
    super('sunglasses', 'Sunglasses', '🕶️', 'Cool aviator shades');
    this.glasses = null;
    this.currentPosition = { x: 0, y: 0, z: 0 };
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // CRITICAL: Rename glasses to group for consistency
    this.group = new THREE.Group();

    // Create left lens
    const lensGeometry = new THREE.CircleGeometry(0.08, 32);
    const lensMaterial = new THREE.MeshStandardMaterial({
      color: 0x333333,
      metalness: 0.8,
      roughness: 0.2,
      transparent: true,
      opacity: 0.7
    });

    const leftLens = new THREE.Mesh(lensGeometry, lensMaterial);
    leftLens.position.set(-0.12, 0, 0);
    this.group.add(leftLens);

    // Create right lens
    const rightLens = new THREE.Mesh(lensGeometry, lensMaterial.clone());
    rightLens.position.set(0.12, 0, 0);
    this.group.add(rightLens);

    // Create frame
    const frameGeometry = new THREE.TorusGeometry(0.08, 0.005, 8, 32);
    const frameMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.8,
      roughness: 0.2
    });

    const leftFrame = new THREE.Mesh(frameGeometry, frameMaterial);
    leftFrame.position.set(-0.12, 0, 0);
    this.group.add(leftFrame);

    const rightFrame = new THREE.Mesh(frameGeometry, frameMaterial.clone());
    rightFrame.position.set(0.12, 0, 0);
    this.group.add(rightFrame);

    // Create bridge
    const bridgeGeometry = new THREE.CylinderGeometry(0.005, 0.005, 0.08, 8);
    bridgeGeometry.rotateZ(Math.PI / 2);
    const bridge = new THREE.Mesh(bridgeGeometry, frameMaterial.clone());
    bridge.position.set(0, 0, 0);
    this.group.add(bridge);

    // Create temple arms
    const templeGeometry = new THREE.CylinderGeometry(0.005, 0.005, 0.15, 8);
    templeGeometry.rotateZ(Math.PI / 2);
    
    const leftTemple = new THREE.Mesh(templeGeometry, frameMaterial.clone());
    leftTemple.position.set(-0.2, 0, -0.05);
    leftTemple.rotation.y = -0.3;
    this.group.add(leftTemple);

    const rightTemple = new THREE.Mesh(templeGeometry, frameMaterial.clone());
    rightTemple.position.set(0.2, 0, -0.05);
    rightTemple.rotation.y = 0.3;
    this.group.add(rightTemple);

    // CRITICAL: Start hidden
    this.group.visible = false;
    scene.add(this.group);

    // Keep reference for backward compatibility
    this.glasses = this.group;

    this.initialized = true;
    console.log('[Sunglasses] Initialized');
  }

  update(landmarks, videoWidth, videoHeight) {
    if (!this.enabled || !this.group || !landmarks) {
      return;
    }

    // Get eye landmarks
    const leftEye = this.getLandmark(landmarks, 33);
    const rightEye = this.getLandmark(landmarks, 263);
    const noseBridge = this.getLandmark(landmarks, 6);

    if (!leftEye || !rightEye || !noseBridge) return;

    // Calculate center position between eyes
    const centerX = ((leftEye.x + rightEye.x) / 2 - 0.5) * 2;
    const centerY = -((leftEye.y + rightEye.y) / 2 - 0.5) * 2;
    const centerZ = ((leftEye.z + rightEye.z) / 2 || 0) * 2;

    // Smooth interpolation
    this.currentPosition.x = this.lerp(this.currentPosition.x, centerX, 0.3);
    this.currentPosition.y = this.lerp(this.currentPosition.y, centerY, 0.3);
    this.currentPosition.z = this.lerp(this.currentPosition.z, centerZ, 0.3);

    this.group.position.set(
      this.currentPosition.x,
      this.currentPosition.y,
      this.currentPosition.z
    );

    // Get face scale
    const scale = this.getFaceScale(landmarks);
    this.group.scale.setScalar(scale);

    // Get face rotation
    const rotation = this.getFaceRotation(landmarks);
    this.group.rotation.z = rotation.roll;
    this.group.rotation.y = rotation.yaw * 0.5;
    this.group.rotation.x = rotation.pitch * 0.3;
  }

  dispose() {
    if (this.group) {
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      if (this.scene) this.scene.remove(this.group);
      this.group = null;
      this.glasses = null;
    }
    this.initialized = false;
    console.log('[Sunglasses] Disposed');
  }
}

export default Sunglasses;
