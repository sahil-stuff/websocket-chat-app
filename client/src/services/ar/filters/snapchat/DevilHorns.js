/**
 * DevilHorns Filter - Curved red devil horns on forehead
 * Glossy surface with dark red tips
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class DevilHorns extends BaseFilter {
  constructor() {
    super('devil-horns', 'Devil Horns', '😈', 'Devilish curved horns');
    this.leftHorn = null;
    this.rightHorn = null;
    this.currentPosition = { x: 0, y: 0, z: 0 };
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // CRITICAL: Create group to hold all filter objects
    this.group = new THREE.Group();
    this.group.visible = false; // Start hidden
    scene.add(this.group);

    // Create horn geometry using curve
    const hornShape = this.createHornGeometry();
    
    // Left horn material
    const material = new THREE.MeshStandardMaterial({
      color: 0xc41e3a,
      metalness: 0.3,
      roughness: 0.4
    });

    // Create left horn
    this.leftHorn = new THREE.Mesh(hornShape, material);
    this.leftHorn.rotation.z = Math.PI / 6; // Angle outward
    this.group.add(this.leftHorn);

    // Create right horn
    this.rightHorn = new THREE.Mesh(hornShape, material.clone());
    this.rightHorn.rotation.z = -Math.PI / 6; // Angle outward
    this.group.add(this.rightHorn);

    this.initialized = true;
    console.log('[DevilHorns] Initialized');
  }

  createHornGeometry() {
    // Create curved horn using CylinderGeometry with tapering
    const segments = 16;
    const geometry = new THREE.CylinderGeometry(0.01, 0.03, 0.15, segments);
    
    // Bend the horn
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      const y = positions.getY(i);
      const bend = (y + 0.075) / 0.15; // 0 to 1
      const curve = Math.pow(bend, 2) * 0.05;
      positions.setX(i, positions.getX(i) + curve);
      positions.setZ(i, positions.getZ(i) - curve);
    }
    positions.needsUpdate = true;

    return geometry;
  }

  update(landmarks, videoWidth, videoHeight) {
    if (!this.enabled || !this.leftHorn || !this.rightHorn || !landmarks) {
      return;
    }

    // Get forehead landmarks
    const foreheadLeft = this.getLandmark(landmarks, 70);
    const foreheadRight = this.getLandmark(landmarks, 300);
    const foreheadCenter = this.getLandmark(landmarks, 10);

    if (!foreheadLeft || !foreheadRight || !foreheadCenter) return;

    // Get face scale
    const scale = this.getFaceScale(landmarks);
    
    // Get face rotation
    const rotation = this.getFaceRotation(landmarks);

    // Position left horn
    const leftX = (foreheadLeft.x - 0.5) * 2;
    const leftY = -(foreheadLeft.y - 0.5) * 2 + 0.15 * scale;
    const leftZ = (foreheadLeft.z || 0) * 2;

    this.leftHorn.position.set(leftX, leftY, leftZ);
    this.leftHorn.scale.setScalar(scale);
    this.leftHorn.rotation.y = rotation.yaw * 0.5;
    this.leftHorn.rotation.x = rotation.pitch * 0.3;

    // Position right horn
    const rightX = (foreheadRight.x - 0.5) * 2;
    const rightY = -(foreheadRight.y - 0.5) * 2 + 0.15 * scale;
    const rightZ = (foreheadRight.z || 0) * 2;

    this.rightHorn.position.set(rightX, rightY, rightZ);
    this.rightHorn.scale.setScalar(scale);
    this.rightHorn.rotation.y = rotation.yaw * 0.5;
    this.rightHorn.rotation.x = rotation.pitch * 0.3;
  }

  dispose() {
    if (this.group) {
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      if (this.scene) this.scene.remove(this.group);
      this.group = null;
    }
    this.leftHorn = null;
    this.rightHorn = null;
    this.initialized = false;
    console.log('[DevilHorns] Disposed');
  }
}

export default DevilHorns;
