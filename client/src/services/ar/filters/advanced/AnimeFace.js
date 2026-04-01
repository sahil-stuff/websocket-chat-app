/**
 * AnimeFace Filter - Kawaii anime transformation
 * Features: Large anime eyes, glowing aura, sparkle particles
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';
import ParticleSystem from '../utils/ParticleSystem';
import { GlowShader } from '../utils/ShaderLibrary';

class AnimeFace extends BaseFilter {
  constructor() {
    super('anime-face', 'Anime Face', '👁️', 'Kawaii anime transformation');
    
    this.leftEye = null;
    this.rightEye = null;
    this.aura = null;
    this.sparkles = null;
    this.glowMaterial = null;
    
    // Smooth tracking
    this.currentPosition = { x: 0, y: 0, z: 0 };
    this.currentScale = 1;
    this.currentRotation = 0;
  }

  /**
   * Initialize anime face filter
   */
  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // CRITICAL: Create group to hold all filter objects
    this.group = new THREE.Group();
    this.group.visible = false; // Start hidden
    scene.add(this.group);

    // Create anime eyes
    this.createAnimeEyes();
    
    // Create glowing aura
    this.createGlowingAura();
    
    // Create sparkle particles
    this.createSparkles();

    this.initialized = true;
  }

  /**
   * Create large anime eyes
   */
  createAnimeEyes() {
    // Create gradient texture for anime eyes
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Draw anime eye gradient
    const gradient = ctx.createRadialGradient(128, 128, 30, 128, 128, 128);
    gradient.addColorStop(0, '#ffffff');
    gradient.addColorStop(0.3, '#ff69b4');
    gradient.addColorStop(0.6, '#ff1493');
    gradient.addColorStop(1, 'rgba(255, 20, 147, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);

    // Add sparkle highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(100, 100, 20, 0, Math.PI * 2);
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;

    // Create eye geometry
    const eyeGeometry = new THREE.PlaneGeometry(0.15, 0.15);
    const eyeMaterial = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    // Left eye
    this.leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
    this.group.add(this.leftEye);

    // Right eye
    this.rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial.clone());
    this.group.add(this.rightEye);
  }

  /**
   * Create glowing aura around face
   */
  createGlowingAura() {
    const auraGeometry = new THREE.TorusGeometry(0.4, 0.05, 16, 32);
    
    this.glowMaterial = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        glowColor: { value: new THREE.Color(0xff69b4) },
        intensity: { value: 1.5 }
      },
      vertexShader: GlowShader.vertexShader,
      fragmentShader: GlowShader.fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    this.aura = new THREE.Mesh(auraGeometry, this.glowMaterial);
    this.group.add(this.aura);
  }

  /**
   * Create sparkle particle system
   */
  createSparkles() {
    this.sparkles = new ParticleSystem({
      particleCount: 50,
      particleSize: 0.03,
      color: 0xffb6c1,
      opacity: 0.8,
      spread: 0.5,
      speed: 0.02,
      lifetime: 2.0,
      gravity: 0.01
    });

    this.sparkles.init(this.group);
  }

  /**
   * Update filter with face landmarks
   */
  update(landmarks, videoWidth, videoHeight) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    // Get face tracking data
    const facePos = this.getFacePosition(landmarks, videoWidth, videoHeight);
    const faceScale = this.getFaceScale(landmarks);
    const faceRot = this.getFaceRotation(landmarks);

    // Smooth interpolation
    this.currentPosition.x = this.lerp(this.currentPosition.x, facePos.x, 0.3);
    this.currentPosition.y = this.lerp(this.currentPosition.y, facePos.y, 0.3);
    this.currentPosition.z = this.lerp(this.currentPosition.z, facePos.z, 0.3);
    this.currentScale = this.lerp(this.currentScale, faceScale, 0.3);
    this.currentRotation = this.lerp(this.currentRotation, faceRot.roll, 0.3);

    // Update anime eyes
    this.updateEyes(landmarks);

    // Update aura
    this.updateAura();

    // Update sparkles
    this.updateSparkles();
  }

  /**
   * Update anime eyes position
   */
  updateEyes(landmarks) {
    if (!this.leftEye || !this.rightEye) return;

    // Get eye landmarks
    const leftEyeLandmark = this.getLandmark(landmarks, 33);
    const rightEyeLandmark = this.getLandmark(landmarks, 263);

    if (leftEyeLandmark && rightEyeLandmark) {
      // Position left eye
      const leftX = (leftEyeLandmark.x - 0.5) * 2;
      const leftY = -(leftEyeLandmark.y - 0.5) * 2;
      this.leftEye.position.set(leftX, leftY, 0.1);
      this.leftEye.scale.setScalar(this.currentScale * 1.2);
      this.leftEye.rotation.z = this.currentRotation;

      // Position right eye
      const rightX = (rightEyeLandmark.x - 0.5) * 2;
      const rightY = -(rightEyeLandmark.y - 0.5) * 2;
      this.rightEye.position.set(rightX, rightY, 0.1);
      this.rightEye.scale.setScalar(this.currentScale * 1.2);
      this.rightEye.rotation.z = this.currentRotation;
    }
  }

  /**
   * Update glowing aura
   */
  updateAura() {
    if (!this.aura) return;

    // Position aura around face
    this.aura.position.set(
      this.currentPosition.x,
      this.currentPosition.y,
      this.currentPosition.z - 0.1
    );
    this.aura.scale.setScalar(this.currentScale);
    this.aura.rotation.z += 0.01; // Slow rotation

    // Update shader time for pulsing effect
    if (this.glowMaterial) {
      this.glowMaterial.uniforms.time.value += 0.016;
    }
  }

  /**
   * Update sparkle particles
   */
  updateSparkles() {
    if (!this.sparkles) return;

    this.sparkles.update(0.016, {
      x: this.currentPosition.x,
      y: this.currentPosition.y + 0.3,
      z: this.currentPosition.z
    });
  }

  /**
   * Clean up resources
   */
  dispose() {
    // Dispose sparkles
    if (this.sparkles) {
      this.sparkles.dispose();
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

    this.leftEye = null;
    this.rightEye = null;
    this.aura = null;
    this.initialized = false;
  }
}

export default AnimeFace;
