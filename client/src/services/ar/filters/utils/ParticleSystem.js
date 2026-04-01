/**
 * ParticleSystem - Utility for creating and managing particle effects
 * Uses Three.js Points for high-performance particle rendering
 */

import * as THREE from 'three';

class ParticleSystem {
  constructor(options = {}) {
    this.particleCount = options.particleCount || 100;
    this.particleSize = options.particleSize || 0.05;
    this.color = options.color || 0xffffff;
    this.opacity = options.opacity || 1.0;
    this.spread = options.spread || 1.0;
    this.speed = options.speed || 0.01;
    this.lifetime = options.lifetime || 3.0;
    this.gravity = options.gravity || 0;
    this.emitRate = options.emitRate || 10;

    this.particles = null;
    this.geometry = null;
    this.material = null;
    this.velocities = [];
    this.lifetimes = [];
    this.time = 0;
  }

  /**
   * Initialize particle system
   * @param {THREE.Scene} scene
   */
  init(scene) {
    // Create geometry
    this.geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(this.particleCount * 3);
    const colors = new Float32Array(this.particleCount * 3);
    const sizes = new Float32Array(this.particleCount);

    // Initialize particle data
    for (let i = 0; i < this.particleCount; i++) {
      // Random initial positions
      positions[i * 3] = (Math.random() - 0.5) * this.spread;
      positions[i * 3 + 1] = (Math.random() - 0.5) * this.spread;
      positions[i * 3 + 2] = (Math.random() - 0.5) * this.spread;

      // Colors
      const color = new THREE.Color(this.color);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;

      // Sizes
      sizes[i] = this.particleSize;

      // Velocities
      this.velocities.push(new THREE.Vector3(
        (Math.random() - 0.5) * this.speed,
        (Math.random() - 0.5) * this.speed,
        (Math.random() - 0.5) * this.speed
      ));

      // Lifetimes
      this.lifetimes.push(Math.random() * this.lifetime);
    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    // Create material
    this.material = new THREE.PointsMaterial({
      size: this.particleSize,
      vertexColors: true,
      transparent: true,
      opacity: this.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    });

    // Create particle system
    this.particles = new THREE.Points(this.geometry, this.material);
    scene.add(this.particles);
  }

  /**
   * Update particle system
   * @param {number} deltaTime
   * @param {Object} emitterPosition - {x, y, z}
   */
  update(deltaTime, emitterPosition = { x: 0, y: 0, z: 0 }) {
    if (!this.particles) return;

    this.time += deltaTime;

    const positions = this.geometry.attributes.position.array;
    const sizes = this.geometry.attributes.size.array;

    for (let i = 0; i < this.particleCount; i++) {
      const i3 = i * 3;

      // Update lifetime
      this.lifetimes[i] -= deltaTime;

      // Reset particle if lifetime expired
      if (this.lifetimes[i] <= 0) {
        positions[i3] = emitterPosition.x + (Math.random() - 0.5) * 0.1;
        positions[i3 + 1] = emitterPosition.y + (Math.random() - 0.5) * 0.1;
        positions[i3 + 2] = emitterPosition.z + (Math.random() - 0.5) * 0.1;

        this.velocities[i].set(
          (Math.random() - 0.5) * this.speed,
          (Math.random() - 0.5) * this.speed,
          (Math.random() - 0.5) * this.speed
        );

        this.lifetimes[i] = this.lifetime;
        sizes[i] = this.particleSize;
      } else {
        // Update position
        positions[i3] += this.velocities[i].x;
        positions[i3 + 1] += this.velocities[i].y + this.gravity * deltaTime;
        positions[i3 + 2] += this.velocities[i].z;

        // Fade out based on lifetime
        const lifetimeRatio = this.lifetimes[i] / this.lifetime;
        sizes[i] = this.particleSize * lifetimeRatio;
      }
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.size.needsUpdate = true;
  }

  /**
   * Set particle color
   * @param {number} color - Hex color
   */
  setColor(color) {
    this.color = color;
    if (this.material) {
      this.material.color.setHex(color);
    }
  }

  /**
   * Set emitter position
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  setPosition(x, y, z) {
    if (this.particles) {
      this.particles.position.set(x, y, z);
    }
  }

  /**
   * Dispose particle system
   */
  dispose() {
    if (this.geometry) {
      this.geometry.dispose();
    }
    if (this.material) {
      this.material.dispose();
    }
    if (this.particles && this.particles.parent) {
      this.particles.parent.remove(this.particles);
    }
  }
}

export default ParticleSystem;
