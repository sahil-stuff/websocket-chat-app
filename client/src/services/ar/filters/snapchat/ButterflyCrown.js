/**
 * Butterfly Crown Filter
 * Animated butterflies circling around head
 * Magical nature-inspired effect
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class ButterflyCrown extends BaseFilter {
  constructor() {
    super('butterfly-crown', 'Butterfly Crown', '🦋', 'Animated butterflies around head');
    
    this.group = null;
    this.butterflies = [];
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.group = new THREE.Group();
    this.createButterflies();
    this.group.visible = false;
    scene.add(this.group);
    this.initialized = true;
  }

  createButterflyShape() {
    const shape = new THREE.Shape();
    // Left wing
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-0.02, 0.01, -0.03, 0.02, -0.04, 0.03);
    shape.bezierCurveTo(-0.05, 0.04, -0.05, 0.05, -0.04, 0.06);
    shape.bezierCurveTo(-0.03, 0.07, -0.02, 0.06, 0, 0.05);
    // Right wing
    shape.bezierCurveTo(0.02, 0.06, 0.03, 0.07, 0.04, 0.06);
    shape.bezierCurveTo(0.05, 0.05, 0.05, 0.04, 0.04, 0.03);
    shape.bezierCurveTo(0.03, 0.02, 0.02, 0.01, 0, 0);
    return shape;
  }

  createButterflies() {
    const butterflyShape = this.createButterflyShape();
    const butterflyGeometry = new THREE.ShapeGeometry(butterflyShape);
    
    const colors = [0xFF69B4, 0x9370DB, 0x00CED1, 0xFFB6C1, 0x87CEEB];
    const count = 8;

    for (let i = 0; i < count; i++) {
      const material = new THREE.MeshStandardMaterial({
        color: colors[i % colors.length],
        emissive: colors[i % colors.length],
        emissiveIntensity: 0.3,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9
      });

      const butterfly = new THREE.Mesh(butterflyGeometry, material);
      butterfly.userData.angle = (i / count) * Math.PI * 2;
      butterfly.userData.speed = 0.5 + Math.random() * 0.5;
      butterfly.userData.radius = 0.25;
      butterfly.userData.phase = Math.random() * Math.PI * 2;
      
      this.butterflies.push(butterfly);
      this.group.add(butterfly);
    }
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;
    this.time += 0.016;

    const facePos = this.getFacePosition(landmarks);
    const faceScale = this.getFaceScale(landmarks);
    const forehead = landmarks[10];

    if (forehead) {
      const crownY = -(forehead.y - 0.5) * 2 + 0.15;

      this.butterflies.forEach((butterfly, index) => {
        const angle = this.time * butterfly.userData.speed + butterfly.userData.angle;
        const radius = butterfly.userData.radius * faceScale;
        const verticalWave = Math.sin(this.time * 2 + butterfly.userData.phase) * 0.05;

        butterfly.position.set(
          facePos.x + Math.cos(angle) * radius,
          crownY + verticalWave,
          facePos.z + Math.sin(angle) * radius * 0.3 + 0.1
        );

        butterfly.rotation.y = angle + Math.PI / 2;
        butterfly.rotation.x = Math.sin(this.time * 3 + butterfly.userData.phase) * 0.3;
        butterfly.scale.setScalar(faceScale);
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
    this.butterflies = [];
  }
}

export default ButterflyCrown;
