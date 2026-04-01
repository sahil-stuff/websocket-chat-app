/**
 * Cyber-Neon Halo Filter
 * Example filter demonstrating all Phase 2 features:
 * - Head pose estimation
 * - PBR materials with environment mapping
 * - Emissive materials with bloom
 * - Depth occlusion
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class CyberNeonHalo extends BaseFilter {
  constructor() {
    super('cyber-neon-halo', 'Cyber Halo', '💫', 'Glowing neon ring with PBR');
    
    this.group = null;
    this.haloMesh = null;
    this.particleSystem = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.group = new THREE.Group();

    // Create neon halo
    this.createHalo();
    
    // Create particle effects
    this.createParticles();

    this.group.visible = false;
    scene.add(this.group);

    this.initialized = true;
  }

  createHalo() {
    // Torus geometry for halo ring
    const geometry = new THREE.TorusGeometry(0.15, 0.02, 16, 32);
    
    // PBR material with emissive glow
    const material = new THREE.MeshStandardMaterial({
      color: 0x00ffff,
      emissive: 0x00ffff,
      emissiveIntensity: 2.0,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide
    });

    this.haloMesh = new THREE.Mesh(geometry, material);
    this.group.add(this.haloMesh);

    // Add inner glow ring
    const innerGeometry = new THREE.TorusGeometry(0.13, 0.015, 16, 32);
    const innerMaterial = new THREE.MeshStandardMaterial({
      color: 0xff00ff,
      emissive: 0xff00ff,
      emissiveIntensity: 1.5,
      metalness: 0.8,
      roughness: 0.2,
      transparent: true,
      opacity: 0.7
    });

    const innerHalo = new THREE.Mesh(innerGeometry, innerMaterial);
    this.group.add(innerHalo);
  }

  createParticles() {
    const particleCount = 20;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 0.15;
      
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = Math.sin(angle) * radius;
      positions[i * 3 + 2] = 0;

      colors[i * 3] = 0;
      colors[i * 3 + 1] = 1;
      colors[i * 3 + 2] = 1;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
      size: 0.01,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending
    });

    this.particleSystem = new THREE.Points(geometry, material);
    this.group.add(this.particleSystem);
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    this.time += 0.016;

    // Use head pose for accurate positioning
    if (headPose) {
      this.applyHeadPose(this.group, headPose, {
        position: new THREE.Vector3(0, 0.2, 0), // Above forehead
        scale: 1.0
      });
    } else {
      // Fallback positioning
      const facePos = this.getFacePosition(landmarks);
      const faceScale = this.getFaceScale(landmarks);
      this.group.position.set(facePos.x, facePos.y + 0.2, facePos.z);
      this.group.scale.setScalar(faceScale);
    }

    // Animate rotation
    this.haloMesh.rotation.z = this.time * 0.5;
    
    // Animate particles
    if (this.particleSystem) {
      this.particleSystem.rotation.z = -this.time * 0.3;
    }

    // Pulse emissive intensity
    const pulse = Math.sin(this.time * 2) * 0.5 + 1.5;
    this.haloMesh.material.emissiveIntensity = pulse;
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
  }
}

export default CyberNeonHalo;
