/**
 * MagicAura Filter - Mystical butterfly aura
 * Features: Orbiting butterflies, glowing particle trail, color-shifting aura
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';
import ParticleSystem from '../utils/ParticleSystem';

class MagicAura extends BaseFilter {
  constructor() {
    super('magic-aura', 'Magic Aura', '🦋', 'Mystical butterfly aura');
    
    this.butterflies = [];
    this.particles = null;
    this.orbitAngle = 0;
    this.orbitRadius = 0.5;
    this.butterflyCount = 4;
    
    // Smooth tracking
    this.currentPosition = { x: 0, y: 0, z: 0 };
    this.currentScale = 1;
  }

  /**
   * Initialize magic aura filter
   */
  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // CRITICAL: Create group to hold all filter objects
    this.group = new THREE.Group();
    this.group.visible = false; // Start hidden
    scene.add(this.group);

    // Create butterflies
    this.createButterflies();
    
    // Create particle trail
    this.createParticleTrail();

    this.initialized = true;
  }

  /**
   * Create orbiting butterflies
   */
  createButterflies() {
    // Create butterfly texture
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    // Draw butterfly shape
    ctx.fillStyle = '#ff00ff';
    
    // Left wing
    ctx.beginPath();
    ctx.ellipse(40, 64, 30, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Right wing
    ctx.beginPath();
    ctx.ellipse(88, 64, 30, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Body
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(60, 50, 8, 28);
    
    // Add gradient overlay
    const gradient = ctx.createRadialGradient(64, 64, 10, 64, 64, 50);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(1, 'rgba(255, 0, 255, 0.2)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    // Create butterfly meshes
    const butterflyGeometry = new THREE.PlaneGeometry(0.12, 0.12);
    
    for (let i = 0; i < this.butterflyCount; i++) {
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });

      const butterfly = new THREE.Mesh(butterflyGeometry, material);
      butterfly.userData = {
        angle: (Math.PI * 2 * i) / this.butterflyCount,
        speed: 0.02 + Math.random() * 0.01,
        wingPhase: Math.random() * Math.PI * 2,
        colorShift: i / this.butterflyCount
      };
      
      this.butterflies.push(butterfly);
      this.group.add(butterfly);
    }
  }

  /**
   * Create particle trail system
   */
  createParticleTrail() {
    this.particles = new ParticleSystem({
      particleCount: 100,
      particleSize: 0.02,
      color: 0xff00ff,
      opacity: 0.6,
      spread: 0.3,
      speed: 0.015,
      lifetime: 2.5,
      gravity: -0.005
    });

    this.particles.init(this.group);
  }

  /**
   * Update filter with face landmarks
   */
  update(landmarks, videoWidth, videoHeight) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    // Get face tracking data
    const facePos = this.getFacePosition(landmarks, videoWidth, videoHeight);
    const faceScale = this.getFaceScale(landmarks);

    // Smooth interpolation
    this.currentPosition.x = this.lerp(this.currentPosition.x, facePos.x, 0.3);
    this.currentPosition.y = this.lerp(this.currentPosition.y, facePos.y, 0.3);
    this.currentPosition.z = this.lerp(this.currentPosition.z, facePos.z, 0.3);
    this.currentScale = this.lerp(this.currentScale, faceScale, 0.3);

    // Update butterflies
    this.updateButterflies();

    // Update particle trail
    this.updateParticleTrail();

    // Increment orbit angle
    this.orbitAngle += 0.02;
  }

  /**
   * Update butterfly positions and animations
   */
  updateButterflies() {
    this.butterflies.forEach((butterfly, index) => {
      const userData = butterfly.userData;
      
      // Calculate orbit position
      const angle = this.orbitAngle + userData.angle;
      const radius = this.orbitRadius * this.currentScale;
      
      const x = this.currentPosition.x + Math.cos(angle) * radius;
      const y = this.currentPosition.y + Math.sin(angle) * radius * 0.5;
      const z = this.currentPosition.z + Math.sin(angle * 2) * 0.2;
      
      butterfly.position.set(x, y, z);
      
      // Face camera
      butterfly.lookAt(this.camera.position);
      
      // Animate wings (scale oscillation)
      userData.wingPhase += 0.1;
      const wingScale = 1 + Math.sin(userData.wingPhase) * 0.2;
      butterfly.scale.set(wingScale, 1, 1);
      
      // Color shift
      const hue = (userData.colorShift + this.orbitAngle * 0.1) % 1;
      const color = new THREE.Color();
      color.setHSL(hue, 1, 0.5);
      butterfly.material.color = color;
    });
  }

  /**
   * Update particle trail
   */
  updateParticleTrail() {
    if (!this.particles) return;

    // Emit particles from butterfly positions
    const emitterIndex = Math.floor(this.orbitAngle * 10) % this.butterflyCount;
    const emitter = this.butterflies[emitterIndex];
    
    if (emitter) {
      this.particles.update(0.016, {
        x: emitter.position.x,
        y: emitter.position.y,
        z: emitter.position.z
      });
    }
  }

  /**
   * Clean up resources
   */
  dispose() {
    // Dispose particles
    if (this.particles) {
      this.particles.dispose();
    }

    // Dispose group and all children
    if (this.group) {
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      if (this.scene) this.scene.remove(this.group);
      this.group = null;
    }

    this.butterflies = [];
    this.initialized = false;
  }
}

export default MagicAura;
