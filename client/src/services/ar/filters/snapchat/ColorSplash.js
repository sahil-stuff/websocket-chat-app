/**
 * Color Splash Filter
 * Selective color highlighting with rainbow effect
 * Vibrant color burst
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class ColorSplash extends BaseFilter {
  constructor() {
    super('color-splash', 'Color Splash', '🌈', 'Rainbow color burst');
    
    this.group = null;
    this.particles = [];
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.group = new THREE.Group();
    this.createColorParticles();
    this.group.visible = false;
    scene.add(this.group);
    this.initialized = true;
  }

  createColorParticles() {
    const particleGeometry = new THREE.SphereGeometry(0.01, 8, 8);
    const colors = [
      0xFF0000, 0xFF7F00, 0xFFFF00, 0x00FF00,
      0x0000FF, 0x4B0082, 0x9400D3
    ];

    for (let i = 0; i < 30; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
      });

      const particle = new THREE.Mesh(particleGeometry, material);
      particle.userData.angle = Math.random() * Math.PI * 2;
      particle.userData.speed = 0.5 + Math.random();
      particle.userData.radius = 0.1 + Math.random() * 0.15;
      particle.userData.phase = Math.random() * Math.PI * 2;
      
      this.particles.push(particle);
      this.group.add(particle);
    }
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;
    this.time += 0.016;

    const facePos = this.getFacePosition(landmarks);
    const faceScale = this.getFaceScale(landmarks);

    this.particles.forEach((particle, index) => {
      const angle = this.time * particle.userData.speed + particle.userData.angle;
      const radius = particle.userData.radius * faceScale;
      const spiral = this.time * 0.5;

      particle.position.set(
        facePos.x + Math.cos(angle) * radius * Math.cos(spiral),
        facePos.y + Math.sin(angle) * radius,
        facePos.z + Math.sin(spiral) * radius * 0.5 + 0.1
      );

      const pulse = Math.sin(this.time * 3 + particle.userData.phase) * 0.5 + 0.5;
      particle.material.opacity = 0.5 + pulse * 0.3;
      particle.scale.setScalar(faceScale * (0.8 + pulse * 0.4));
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
    this.particles = [];
  }
}

export default ColorSplash;
