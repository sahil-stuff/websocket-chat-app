/**
 * Gemstone Face Filter
 * Crystal/diamond overlay with sparkles
 * Luxurious jewel-encrusted effect
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class GemstoneFace extends BaseFilter {
  constructor() {
    super('gemstone-face', 'Gemstone', '💎', 'Crystal face with sparkles');
    
    this.group = null;
    this.gems = [];
    this.sparkles = [];
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.group = new THREE.Group();

    // Create gemstones
    this.createGemstones();
    
    // Create sparkles
    this.createSparkles();

    this.group.visible = false;
    scene.add(this.group);

    this.initialized = true;
  }

  createGemstones() {
    // Diamond/crystal geometry
    const gemGeometry = new THREE.OctahedronGeometry(0.02, 0);
    
    const gemMaterial = new THREE.MeshStandardMaterial({
      color: 0x00FFFF,
      emissive: 0x00FFFF,
      emissiveIntensity: 0.5,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.8
    });

    // Create gems at key face points
    const gemPositions = [
      { landmark: 10, size: 1.2 },   // Forehead
      { landmark: 234, size: 0.8 },  // Left cheek
      { landmark: 454, size: 0.8 },  // Right cheek
      { landmark: 4, size: 1.0 },    // Nose tip
      { landmark: 152, size: 0.9 }   // Chin
    ];

    gemPositions.forEach((pos, index) => {
      const gem = new THREE.Mesh(gemGeometry, gemMaterial.clone());
      gem.userData.landmarkIndex = pos.landmark;
      gem.userData.baseSize = pos.size;
      gem.userData.phase = index * 0.5;
      this.gems.push(gem);
      this.group.add(gem);
    });
  }

  createSparkles() {
    const sparkleGeometry = new THREE.SphereGeometry(0.005, 8, 8);
    const sparkleMaterial = new THREE.MeshBasicMaterial({
      color: 0xFFFFFF,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });

    // Create multiple sparkles
    for (let i = 0; i < 20; i++) {
      const sparkle = new THREE.Mesh(sparkleGeometry, sparkleMaterial.clone());
      sparkle.userData.phase = Math.random() * Math.PI * 2;
      sparkle.userData.speed = 0.5 + Math.random() * 1.5;
      sparkle.userData.radius = 0.1 + Math.random() * 0.15;
      this.sparkles.push(sparkle);
      this.group.add(sparkle);
    }
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    this.time += 0.016;

    const faceScale = this.getFaceScale(landmarks);

    // Update gemstones
    this.gems.forEach(gem => {
      const landmark = landmarks[gem.userData.landmarkIndex];
      if (landmark) {
        gem.position.set(
          (landmark.x - 0.5) * 2,
          -(landmark.y - 0.5) * 2,
          -landmark.z * 2 + 0.05
        );

        // Pulsing scale
        const pulse = Math.sin(this.time * 2 + gem.userData.phase) * 0.2 + 1;
        gem.scale.setScalar(faceScale * gem.userData.baseSize * pulse * 0.02);

        // Rotation
        gem.rotation.y = this.time * 2;
        gem.rotation.z = this.time * 1.5;

        // Color shift
        const hue = (this.time * 0.1 + gem.userData.phase) % 1;
        gem.material.color.setHSL(hue, 1, 0.5);
        gem.material.emissive.setHSL(hue, 1, 0.5);
      }
    });

    // Update sparkles
    const facePos = this.getFacePosition(landmarks);
    
    this.sparkles.forEach((sparkle, index) => {
      const angle = this.time * sparkle.userData.speed + sparkle.userData.phase;
      const radius = sparkle.userData.radius * faceScale;

      sparkle.position.set(
        facePos.x + Math.cos(angle) * radius,
        facePos.y + Math.sin(angle) * radius,
        facePos.z + 0.1
      );

      // Twinkling effect
      const twinkle = Math.sin(this.time * 5 + sparkle.userData.phase) * 0.5 + 0.5;
      sparkle.material.opacity = twinkle;
      sparkle.scale.setScalar(faceScale * (0.5 + twinkle * 0.5));
    });
  }

  enable() {
    this.enabled = true;
    if (this.group) this.group.visible = true;
  }

  disable() {
    this.enabled = false;
    if (this.group) this.group.visible = false;
  }

  dispose() {
    if (this.group) {
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      this.scene.remove(this.group);
      this.group = null;
    }
    this.gems = [];
    this.sparkles = [];
  }
}

export default GemstoneFace;
