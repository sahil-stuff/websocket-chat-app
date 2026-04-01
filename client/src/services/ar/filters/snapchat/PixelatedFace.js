/**
 * Pixelated Face Filter
 * Dynamic pixelation effect with animated blocks
 * Retro 8-bit style filter
 */

import * as THREE from 'three';
import BaseFilter from '../base/BaseFilter';

class PixelatedFace extends BaseFilter {
  constructor() {
    super('pixelated-face', 'Pixelated', '🟦', 'Retro pixel effect');
    
    this.group = null;
    this.pixelGrid = [];
    this.time = 0;
  }

  async init(scene, camera) {
    this.scene = scene;
    this.camera = camera;

    this.group = new THREE.Group();

    // Create pixel grid
    this.createPixelGrid();

    this.group.visible = false;
    scene.add(this.group);

    this.initialized = true;
  }

  createPixelGrid() {
    const pixelSize = 0.025;
    const gridSize = 12;
    const colors = [
      0xFF6B6B, 0x4ECDC4, 0x45B7D1, 0xFFA07A,
      0x98D8C8, 0xF7DC6F, 0xBB8FCE, 0x85C1E2
    ];

    for (let x = 0; x < gridSize; x++) {
      for (let y = 0; y < gridSize; y++) {
        const pixelGeometry = new THREE.BoxGeometry(pixelSize, pixelSize, pixelSize);
        const pixelMaterial = new THREE.MeshStandardMaterial({
          color: colors[Math.floor(Math.random() * colors.length)],
          emissive: colors[Math.floor(Math.random() * colors.length)],
          emissiveIntensity: 0.3,
          roughness: 0.7,
          metalness: 0.3
        });

        const pixel = new THREE.Mesh(pixelGeometry, pixelMaterial);
        pixel.userData.gridX = x;
        pixel.userData.gridY = y;
        pixel.userData.baseColor = pixelMaterial.color.clone();
        pixel.userData.phase = Math.random() * Math.PI * 2;
        
        this.pixelGrid.push(pixel);
        this.group.add(pixel);
      }
    }
  }

  update(landmarks, camera, headPose = null) {
    if (!this.enabled || !this.initialized || !landmarks) return;

    this.time += 0.016;

    const facePos = this.getFacePosition(landmarks);
    const faceScale = this.getFaceScale(landmarks);

    // Update each pixel
    const gridSize = 12;
    const pixelSize = 0.025;
    const totalSize = gridSize * pixelSize;

    this.pixelGrid.forEach((pixel, index) => {
      const x = pixel.userData.gridX;
      const y = pixel.userData.gridY;

      // Position in grid
      const offsetX = (x - gridSize / 2) * pixelSize * faceScale;
      const offsetY = (y - gridSize / 2) * pixelSize * faceScale;

      pixel.position.set(
        facePos.x + offsetX,
        facePos.y + offsetY,
        facePos.z + 0.05
      );

      // Animated scale
      const wave = Math.sin(this.time * 2 + pixel.userData.phase) * 0.3 + 1;
      pixel.scale.setScalar(faceScale * wave);

      // Color animation
      const colorShift = Math.sin(this.time + pixel.userData.phase) * 0.5 + 0.5;
      pixel.material.emissiveIntensity = 0.2 + colorShift * 0.3;

      // Rotation
      pixel.rotation.z = this.time * 0.5 + pixel.userData.phase;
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
    this.pixelGrid = [];
  }
}

export default PixelatedFace;
