/**
 * Sparkle Eyes Filter
 * Twinkling stars in eyes with magical glow
 * Dreamy eye enhancement
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class SparkleEyes extends BaseFilter {
  constructor() {
    super('sparkle-eyes', 'Sparkle Eyes', '✨👁️', 'Twinkling star eyes');
    
    this.group = null;
    this.leftStars = [];
    this.rightStars = [];
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.group = new THREE.Group();
    this.createSparkles();
    this.group.visible = false;
    scene.add(this.group);
    this.initialized = true;
  }

  createStarShape() {
    const shape = new THREE.Shape();
    const outerRadius = 0.015;
    const innerRadius = 0.007;
    const points = 5;

    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outerRadius : innerRadius;
      const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }

  createSparkles() {
    const starShape = this.createStarShape();
    const starGeometry = new THREE.ShapeGeometry(starShape);

    // Create stars for left eye
    for (let i = 0; i < 5; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xFFFFFF,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });

      const star = new THREE.Mesh(starGeometry, material);
      star.userData.phase = (i / 5) * Math.PI * 2;
      star.userData.radius = 0.03;
      this.leftStars.push(star);
      this.group.add(star);
    }

    // Create stars for right eye
    for (let i = 0; i < 5; i++) {
      const material = new THREE.MeshBasicMaterial({
        color: 0xFFFFFF,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      });

      const star = new THREE.Mesh(starGeometry, material);
      star.userData.phase = (i / 5) * Math.PI * 2;
      star.userData.radius = 0.03;
      this.rightStars.push(star);
      this.group.add(star);
    }

    // Add eye glow
    const glowGeometry = new THREE.CircleGeometry(0.04, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xFFD700,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending
    });

    const leftGlow = new THREE.Mesh(glowGeometry, glowMaterial);
    leftGlow.userData.isLeftGlow = true;
    this.group.add(leftGlow);

    const rightGlow = new THREE.Mesh(glowGeometry, glowMaterial.clone());
    rightGlow.userData.isRightGlow = true;
    this.group.add(rightGlow);
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;
    this.time += 0.016;

    const leftEye = landmarks[33];
    const rightEye = landmarks[263];
    const faceScale = this.getFaceScale(landmarks);

    if (leftEye && rightEye) {
      const leftEyePos = new THREE.Vector3(
        (leftEye.x - 0.5) * 2,
        -(leftEye.y - 0.5) * 2,
        -leftEye.z * 2 + 0.05
      );

      const rightEyePos = new THREE.Vector3(
        (rightEye.x - 0.5) * 2,
        -(rightEye.y - 0.5) * 2,
        -rightEye.z * 2 + 0.05
      );

      // Update left eye stars
      this.leftStars.forEach((star, index) => {
        const angle = this.time * 2 + star.userData.phase;
        const radius = star.userData.radius * faceScale;
        star.position.set(
          leftEyePos.x + Math.cos(angle) * radius,
          leftEyePos.y + Math.sin(angle) * radius,
          leftEyePos.z
        );
        const twinkle = Math.sin(this.time * 5 + star.userData.phase) * 0.5 + 0.5;
        star.material.opacity = 0.5 + twinkle * 0.5;
        star.scale.setScalar(faceScale * (0.8 + twinkle * 0.4));
        star.rotation.z = this.time * 2;
      });

      // Update right eye stars
      this.rightStars.forEach((star, index) => {
        const angle = this.time * 2 + star.userData.phase;
        const radius = star.userData.radius * faceScale;
        star.position.set(
          rightEyePos.x + Math.cos(angle) * radius,
          rightEyePos.y + Math.sin(angle) * radius,
          rightEyePos.z
        );
        const twinkle = Math.sin(this.time * 5 + star.userData.phase) * 0.5 + 0.5;
        star.material.opacity = 0.5 + twinkle * 0.5;
        star.scale.setScalar(faceScale * (0.8 + twinkle * 0.4));
        star.rotation.z = this.time * 2;
      });

      // Update glows
      this.group.children.forEach(child => {
        if (child.userData.isLeftGlow) {
          child.position.copy(leftEyePos);
          child.scale.setScalar(faceScale);
        } else if (child.userData.isRightGlow) {
          child.position.copy(rightEyePos);
          child.scale.setScalar(faceScale);
        }
      });
    }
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
    this.leftStars = [];
    this.rightStars = [];
  }
}

export default SparkleEyes;
