/**
 * Dog Face Filter
 * Dog ears and nose overlay with tongue
 * Classic Snapchat-style filter
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class DogFace extends BaseFilter {
  constructor() {
    super('dog-face', 'Dog Face', '🐶', 'Cute dog ears and nose');
    
    this.group = null;
    this.leftEar = null;
    this.rightEar = null;
    this.nose = null;
    this.tongue = null;
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.group = new THREE.Group();

    // Create dog ears
    this.createEars();
    
    // Create dog nose
    this.createNose();
    
    // Create tongue (appears when mouth opens)
    this.createTongue();

    this.group.visible = false;
    scene.add(this.group);

    this.initialized = true;
  }

  createEars() {
    // Floppy dog ear shape
    const earShape = new THREE.Shape();
    earShape.moveTo(0, 0);
    earShape.bezierCurveTo(0.1, 0.2, 0.15, 0.4, 0.1, 0.6);
    earShape.bezierCurveTo(0.05, 0.7, -0.05, 0.7, -0.1, 0.6);
    earShape.bezierCurveTo(-0.15, 0.4, -0.1, 0.2, 0, 0);

    const earGeometry = new THREE.ShapeGeometry(earShape);
    const earMaterial = new THREE.MeshStandardMaterial({
      color: 0x8B4513,
      side: THREE.DoubleSide,
      roughness: 0.8,
      metalness: 0.1
    });

    // Left ear
    this.leftEar = new THREE.Mesh(earGeometry, earMaterial);
    this.leftEar.scale.set(0.15, 0.15, 1);
    this.group.add(this.leftEar);

    // Right ear
    this.rightEar = new THREE.Mesh(earGeometry, earMaterial.clone());
    this.rightEar.scale.set(0.15, 0.15, 1);
    this.group.add(this.rightEar);

    // Add inner ear (lighter color)
    const innerEarGeometry = new THREE.CircleGeometry(0.03, 32);
    const innerEarMaterial = new THREE.MeshStandardMaterial({
      color: 0xFFB6C1,
      side: THREE.DoubleSide
    });

    const leftInner = new THREE.Mesh(innerEarGeometry, innerEarMaterial);
    leftInner.position.set(0, 0.3, 0.01);
    this.leftEar.add(leftInner);

    const rightInner = new THREE.Mesh(innerEarGeometry, innerEarMaterial.clone());
    rightInner.position.set(0, 0.3, 0.01);
    this.rightEar.add(rightInner);
  }

  createNose() {
    // Dog nose (rounded triangle)
    const noseGeometry = new THREE.SphereGeometry(0.04, 16, 16);
    noseGeometry.scale(1, 0.8, 0.6);
    
    const noseMaterial = new THREE.MeshStandardMaterial({
      color: 0x000000,
      roughness: 0.3,
      metalness: 0.2
    });

    this.nose = new THREE.Mesh(noseGeometry, noseMaterial);
    this.group.add(this.nose);

    // Add shine to nose
    const shineGeometry = new THREE.SphereGeometry(0.015, 8, 8);
    const shineMaterial = new THREE.MeshBasicMaterial({
      color: 0xFFFFFF,
      transparent: true,
      opacity: 0.8
    });
    const shine = new THREE.Mesh(shineGeometry, shineMaterial);
    shine.position.set(-0.01, 0.015, 0.03);
    this.nose.add(shine);
  }

  createTongue() {
    // Tongue shape
    const tongueShape = new THREE.Shape();
    tongueShape.moveTo(0, 0);
    tongueShape.bezierCurveTo(0.02, 0, 0.03, -0.02, 0.03, -0.04);
    tongueShape.bezierCurveTo(0.03, -0.06, 0.02, -0.08, 0, -0.09);
    tongueShape.bezierCurveTo(-0.02, -0.08, -0.03, -0.06, -0.03, -0.04);
    tongueShape.bezierCurveTo(-0.03, -0.02, -0.02, 0, 0, 0);

    const tongueGeometry = new THREE.ShapeGeometry(tongueShape);
    const tongueMaterial = new THREE.MeshStandardMaterial({
      color: 0xFF69B4,
      side: THREE.DoubleSide,
      roughness: 0.6
    });

    this.tongue = new THREE.Mesh(tongueGeometry, tongueMaterial);
    this.tongue.visible = false; // Hidden by default
    this.group.add(this.tongue);
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    this.time += 0.016;

    const faceScale = this.getFaceScale(landmarks);

    // Position ears
    const leftEyeOuter = landmarks[33];
    const rightEyeOuter = landmarks[263];
    const forehead = landmarks[10];

    if (leftEyeOuter && rightEyeOuter && forehead) {
      // Left ear
      const leftEarPos = new THREE.Vector3(
        (leftEyeOuter.x - 0.5) * 2 - 0.15,
        -(forehead.y - 0.5) * 2 + 0.2,
        -leftEyeOuter.z * 2
      );
      this.leftEar.position.copy(leftEarPos);
      this.leftEar.scale.setScalar(faceScale * 0.15);
      this.leftEar.rotation.z = 0.3 + Math.sin(this.time * 2) * 0.1;

      // Right ear
      const rightEarPos = new THREE.Vector3(
        (rightEyeOuter.x - 0.5) * 2 + 0.15,
        -(forehead.y - 0.5) * 2 + 0.2,
        -rightEyeOuter.z * 2
      );
      this.rightEar.position.copy(rightEarPos);
      this.rightEar.scale.setScalar(faceScale * 0.15);
      this.rightEar.rotation.z = -0.3 - Math.sin(this.time * 2) * 0.1;
    }

    // Position nose
    const noseTip = landmarks[4];
    if (noseTip) {
      const nosePos = new THREE.Vector3(
        (noseTip.x - 0.5) * 2,
        -(noseTip.y - 0.5) * 2,
        -noseTip.z * 2 + 0.05
      );
      this.nose.position.copy(nosePos);
      this.nose.scale.setScalar(faceScale);
    }

    // Show tongue when mouth opens
    const upperLip = landmarks[13];
    const lowerLip = landmarks[14];
    if (upperLip && lowerLip) {
      const mouthOpen = Math.abs(upperLip.y - lowerLip.y);
      this.tongue.visible = mouthOpen > 0.02;

      if (this.tongue.visible) {
        const tonguePos = new THREE.Vector3(
          (lowerLip.x - 0.5) * 2,
          -(lowerLip.y - 0.5) * 2 - 0.05,
          -lowerLip.z * 2 + 0.02
        );
        this.tongue.position.copy(tonguePos);
        this.tongue.scale.setScalar(faceScale);
      }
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
  }
}

export default DogFace;
