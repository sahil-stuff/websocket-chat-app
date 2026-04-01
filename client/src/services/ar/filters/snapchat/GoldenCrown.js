/**
 * GoldenCrown Filter - Ornate golden crown with jewels
 * Metallic gold with ruby/emerald gems and sparkles
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';
import ParticleSystem from '../utils/ParticleSystem';

class GoldenCrown extends BaseFilter {
  constructor() {
    super('golden-crown', 'Golden Crown', '👑', 'Royal golden crown');
    this.crown = null;
    this.sparkles = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // CRITICAL: Rename crown to group for consistency
    this.group = new THREE.Group();

    // Create crown base
    const baseGeometry = new THREE.CylinderGeometry(0.15, 0.12, 0.05, 8);
    const baseMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 1.0,
      roughness: 0.2
    });
    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    this.group.add(base);

    // Create crown points
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const height = i % 2 === 0 ? 0.08 : 0.05;
      
      const pointGeometry = new THREE.ConeGeometry(0.02, height, 4);
      const point = new THREE.Mesh(pointGeometry, baseMaterial.clone());
      
      const radius = 0.135;
      point.position.x = Math.cos(angle) * radius;
      point.position.z = Math.sin(angle) * radius;
      point.position.y = height / 2 + 0.025;
      
      this.group.add(point);

      // Add gems to tall points
      if (i % 2 === 0) {
        const gemGeometry = new THREE.SphereGeometry(0.015, 16, 16);
        const gemColors = [0xff0000, 0x00ff00, 0x0000ff];
        const gemMaterial = new THREE.MeshStandardMaterial({
          color: gemColors[i / 2 % 3],
          metalness: 0.5,
          roughness: 0.1,
          emissive: gemColors[i / 2 % 3],
          emissiveIntensity: 0.3
        });
        const gem = new THREE.Mesh(gemGeometry, gemMaterial);
        gem.position.copy(point.position);
        gem.position.y += height / 2;
        this.group.add(gem);
      }
    }

    // Add sparkle particles
    this.sparkles = new ParticleSystem({
      particleCount: 12,
      particleSize: 0.02,
      color: 0xffd700,
      opacity: 0.8,
      spread: 0.3,
      speed: 0.005,
      lifetime: 2.0
    });
    this.sparkles.init(scene);

    // CRITICAL: Start hidden
    this.group.visible = false;
    scene.add(this.group);

    // Keep reference for backward compatibility
    this.crown = this.group;

    this.initialized = true;
    console.log('[GoldenCrown] Initialized');
  }

  update(landmarks, videoWidth, videoHeight) {
    if (!this.enabled || !this.crown || !landmarks) {
      return;
    }

    this.time += 0.016;

    // Get forehead center for positioning
    const foreheadCenter = this.getLandmark(landmarks, 10);
    const headTop = this.getLandmark(landmarks, 151);

    if (!foreheadCenter || !headTop) return;

    // Position crown on top of head
    const x = (foreheadCenter.x - 0.5) * 2;
    const y = -(foreheadCenter.y - 0.5) * 2 + 0.35;
    const z = (foreheadCenter.z || 0) * 2;

    this.crown.position.set(x, y, z);

    // Get face scale
    const scale = this.getFaceScale(landmarks);
    this.crown.scale.setScalar(scale);

    // Get face rotation
    const rotation = this.getFaceRotation(landmarks);
    this.crown.rotation.z = rotation.roll;
    this.crown.rotation.y = rotation.yaw * 0.5;
    this.crown.rotation.x = rotation.pitch * 0.3;

    // Rotate crown slowly
    this.crown.rotation.y += 0.005;

    // Update sparkles
    if (this.sparkles) {
      this.sparkles.setPosition(x, y + 0.1 * scale, z);
      this.sparkles.update(0.016, { x, y: y + 0.1 * scale, z });
    }
  }

  dispose() {
    if (this.group) {
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      if (this.scene) this.scene.remove(this.group);
      this.group = null;
      this.crown = null;
    }
    if (this.sparkles) {
      this.sparkles.dispose();
      this.sparkles = null;
    }
    this.initialized = false;
    console.log('[GoldenCrown] Disposed');
  }
}

export default GoldenCrown;
