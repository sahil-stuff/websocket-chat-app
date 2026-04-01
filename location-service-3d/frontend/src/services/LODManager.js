import * as THREE from 'three';

/**
 * LODManager - Level of Detail management for performance optimization
 * Automatically switches between high/medium/low detail based on distance
 */
class LODManager {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.lodObjects = new Map();
  }

  /**
   * Create LOD marker with multiple detail levels
   */
  createLODMarker(id, position, options = {}) {
    const { color = 0xff0000, label = '' } = options;

    const lod = new THREE.LOD();

    // High detail (close) - Detailed cone with label
    const highDetail = this.createHighDetailMarker(color, label);
    lod.addLevel(highDetail, 0);

    // Medium detail (medium distance) - Simple cone
    const mediumDetail = this.createMediumDetailMarker(color);
    lod.addLevel(mediumDetail, 50);

    // Low detail (far) - Point sprite
    const lowDetail = this.createLowDetailMarker(color);
    lod.addLevel(lowDetail, 150);

    lod.position.set(position.x, position.y, position.z);
    lod.userData = { id, label, type: 'lod-marker' };

    this.scene.add(lod);
    this.lodObjects.set(id, lod);

    return lod;
  }

  /**
   * High detail marker
   */
  createHighDetailMarker(color, label) {
    const group = new THREE.Group();

    // Cone
    const geometry = new THREE.ConeGeometry(1, 2, 16);
    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.3,
      roughness: 0.5,
      metalness: 0.2
    });

    const cone = new THREE.Mesh(geometry, material);
    cone.castShadow = true;
    group.add(cone);

    // Label (if provided)
    if (label) {
      // Create canvas texture for label
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = 'white';
      ctx.font = 'bold 24px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(label, 128, 40);

      const texture = new THREE.CanvasTexture(canvas);
      const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
      const sprite = new THREE.Sprite(spriteMaterial);
      sprite.position.y = 2;
      sprite.scale.set(4, 1, 1);
      group.add(sprite);
    }

    return group;
  }

  /**
   * Medium detail marker
   */
  createMediumDetailMarker(color) {
    const geometry = new THREE.ConeGeometry(1, 2, 8);
    const material = new THREE.MeshBasicMaterial({ color });
    return new THREE.Mesh(geometry, material);
  }

  /**
   * Low detail marker
   */
  createLowDetailMarker(color) {
    const geometry = new THREE.BufferGeometry();
    const vertices = new Float32Array([0, 0, 0]);
    geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));

    const material = new THREE.PointsMaterial({
      color,
      size: 5,
      sizeAttenuation: true
    });

    return new THREE.Points(geometry, material);
  }

  /**
   * Update LOD levels based on camera
   */
  update() {
    this.lodObjects.forEach(lod => {
      lod.update(this.camera);
    });
  }

  /**
   * Remove LOD marker
   */
  removeMarker(id) {
    const lod = this.lodObjects.get(id);
    if (lod) {
      this.scene.remove(lod);
      
      // Dispose all levels
      lod.levels.forEach(level => {
        if (level.object.geometry) level.object.geometry.dispose();
        if (level.object.material) {
          if (Array.isArray(level.object.material)) {
            level.object.material.forEach(mat => mat.dispose());
          } else {
            level.object.material.dispose();
          }
        }
      });

      this.lodObjects.delete(id);
    }
  }

  /**
   * Clear all LOD markers
   */
  clear() {
    this.lodObjects.forEach((lod, id) => {
      this.removeMarker(id);
    });
  }

  /**
   * Get marker count
   */
  getCount() {
    return this.lodObjects.size;
  }

  /**
   * Dispose
   */
  dispose() {
    this.clear();
    console.log('[LODManager] Disposed');
  }
}

export default LODManager;
