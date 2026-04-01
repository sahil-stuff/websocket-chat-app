/**
 * AnimeEyes Filter - Large sparkling anime eyes
 * Kawaii style with gradient colors and star highlights
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';
import ParticleSystem from '../utils/ParticleSystem';

class AnimeEyes extends BaseFilter {
  constructor() {
    super('anime-eyes', 'Anime Eyes', '👁️✨', 'Kawaii anime eyes');
    this.leftEye = null;
    this.rightEye = null;
    this.sparkles = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    // CRITICAL: Create group to hold all filter objects
    this.group = new THREE.Group();
    this.group.visible = false; // Start hidden
    scene.add(this.group);

    // Create anime eye texture
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Draw anime eye
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, '#ff69b4');
    gradient.addColorStop(1, '#9370db');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(128, 128, 120, 0, Math.PI * 2);
    ctx.fill();

    // White highlight
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.moveTo(100, 80);
    ctx.lineTo(120, 70);
    ctx.lineTo(140, 90);
    ctx.lineTo(110, 100);
    ctx.closePath();
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture, transparent: true });

    this.leftEye = new THREE.Sprite(material);
    this.rightEye = new THREE.Sprite(material.clone());

    this.group.add(this.leftEye);
    this.group.add(this.rightEye);

    // Add sparkles
    this.sparkles = new ParticleSystem({
      particleCount: 16,
      particleSize: 0.02,
      color: 0xffb6c1,
      spread: 0.2,
      speed: 0.003,
      lifetime: 1.5
    });
    this.sparkles.init(this.group);

    this.initialized = true;
    console.log('[AnimeEyes] Initialized');
  }

  update(landmarks, videoWidth, videoHeight) {
    if (!this.enabled || !this.leftEye || !this.rightEye || !landmarks) {
      return;
    }

    this.time += 0.016;

    const leftEyeLM = this.getLandmark(landmarks, 33);
    const rightEyeLM = this.getLandmark(landmarks, 263);
    if (!leftEyeLM || !rightEyeLM) return;

    const scale = this.getFaceScale(landmarks) * 1.5;

    // Position left eye
    const leftX = (leftEyeLM.x - 0.5) * 2;
    const leftY = -(leftEyeLM.y - 0.5) * 2;
    this.leftEye.position.set(leftX, leftY, 0);
    this.leftEye.scale.setScalar(scale * 0.15);

    // Position right eye
    const rightX = (rightEyeLM.x - 0.5) * 2;
    const rightY = -(rightEyeLM.y - 0.5) * 2;
    this.rightEye.position.set(rightX, rightY, 0);
    this.rightEye.scale.setScalar(scale * 0.15);

    // Update sparkles
    if (this.sparkles) {
      this.sparkles.setPosition(leftX, leftY + 0.1, 0);
      this.sparkles.update(0.016, { x: leftX, y: leftY + 0.1, z: 0 });
    }
  }

  dispose() {
    if (this.sparkles) this.sparkles.dispose();
    
    if (this.group) {
      this.group.traverse((child) => {
        if (child.material) {
          if (child.material.map) child.material.map.dispose();
          child.material.dispose();
        }
      });
      if (this.scene) this.scene.remove(this.group);
      this.group = null;
    }
    
    this.leftEye = null;
    this.rightEye = null;
    this.initialized = false;
    console.log('[AnimeEyes] Disposed');
  }
}

export default AnimeEyes;
