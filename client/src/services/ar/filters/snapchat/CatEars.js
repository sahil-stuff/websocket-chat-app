/**
 * CatEars Filter - Cute cat ears with whiskers
 * Pink inside, white/black outside, animated whiskers
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class CatEars extends BaseFilter {
  constructor() {
    super('cat-ears', 'Cat Ears', '🐱', 'Cute cat ears and whiskers');
    this.group = null;
    this.leftEar = null;
    this.rightEar = null;
    this.whiskers = [];
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.group = new THREE.Group();

    // Create left ear
    this.leftEar = this.createEar();
    this.leftEar.position.set(-0.15, 0.3, 0);
    this.leftEar.rotation.z = -0.3;
    this.group.add(this.leftEar);

    // Create right ear
    this.rightEar = this.createEar();
    this.rightEar.position.set(0.15, 0.3, 0);
    this.rightEar.rotation.z = 0.3;
    this.group.add(this.rightEar);

    // Create whiskers
    this.createWhiskers();

    // CRITICAL: Start hidden
    this.group.visible = false;
    scene.add(this.group);

    this.initialized = true;
    console.log('[CatEars] Initialized');
  }

  createEar() {
    const earGroup = new THREE.Group();

    // Outer ear (white)
    const outerGeometry = new THREE.ConeGeometry(0.08, 0.12, 3);
    const outerMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide
    });
    const outer = new THREE.Mesh(outerGeometry, outerMaterial);
    outer.rotation.x = Math.PI;
    earGroup.add(outer);

    // Inner ear (pink)
    const innerGeometry = new THREE.ConeGeometry(0.04, 0.08, 3);
    const innerMaterial = new THREE.MeshStandardMaterial({
      color: 0xffb6c1,
      side: THREE.DoubleSide
    });
    const inner = new THREE.Mesh(innerGeometry, innerMaterial);
    inner.rotation.x = Math.PI;
    inner.position.z = 0.01;
    earGroup.add(inner);

    return earGroup;
  }

  createWhiskers() {
    const whiskerMaterial = new THREE.LineBasicMaterial({
      color: 0x000000,
      linewidth: 2
    });

    // Left whiskers
    for (let i = 0; i < 3; i++) {
      const points = [
        new THREE.Vector3(-0.1, -0.05 + i * 0.03, 0),
        new THREE.Vector3(-0.25, -0.05 + i * 0.03 + (i - 1) * 0.02, 0)
      ];
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const whisker = new THREE.Line(geometry, whiskerMaterial);
      this.whiskers.push(whisker);
      this.group.add(whisker);
    }

    // Right whiskers
    for (let i = 0; i < 3; i++) {
      const points = [
        new THREE.Vector3(0.1, -0.05 + i * 0.03, 0),
        new THREE.Vector3(0.25, -0.05 + i * 0.03 + (i - 1) * 0.02, 0)
      ];
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      const whisker = new THREE.Line(geometry, whiskerMaterial.clone());
      this.whiskers.push(whisker);
      this.group.add(whisker);
    }
  }

  update(landmarks, videoWidth, videoHeight) {
    if (!this.enabled || !this.group || !landmarks) {
      return;
    }

    this.time += 0.016; // ~60fps

    // Get face position
    const facePos = this.getFacePosition(landmarks, videoWidth, videoHeight);
    this.group.position.set(facePos.x, facePos.y, facePos.z);

    // Get face scale
    const scale = this.getFaceScale(landmarks);
    this.group.scale.setScalar(scale);

    // Get face rotation
    const rotation = this.getFaceRotation(landmarks);
    this.group.rotation.z = rotation.roll;
    this.group.rotation.y = rotation.yaw * 0.5;
    this.group.rotation.x = rotation.pitch * 0.3;

    // Animate ear twitch
    const twitch = Math.sin(this.time * 0.5) * 0.1;
    if (Math.random() < 0.01) { // Random twitch
      this.leftEar.rotation.z = -0.3 + twitch;
      this.rightEar.rotation.z = 0.3 - twitch;
    }

    // Animate whiskers on smile
    const mouthLeft = this.getLandmark(landmarks, 61);
    const mouthRight = this.getLandmark(landmarks, 291);
    if (mouthLeft && mouthRight) {
      const mouthWidth = Math.abs(mouthRight.x - mouthLeft.x);
      const smileAmount = Math.max(0, (mouthWidth - 0.15) * 5);
      
      // Spread whiskers when smiling
      this.whiskers.forEach((whisker, index) => {
        const side = index < 3 ? -1 : 1;
        whisker.scale.x = 1 + smileAmount * 0.2 * side;
      });
    }
  }

  dispose() {
    if (this.group) {
      this.group.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      if (this.scene) this.scene.remove(this.group);
      this.group = null;
    }
    this.whiskers = [];
    this.initialized = false;
    console.log('[CatEars] Disposed');
  }
}

export default CatEars;
