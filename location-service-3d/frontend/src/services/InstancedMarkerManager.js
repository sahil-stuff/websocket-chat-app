import * as THREE from 'three';

/**
 * InstancedMarkerManager - High-performance marker rendering using instancing
 * Renders thousands of markers with a single draw call
 */
class InstancedMarkerManager {
  constructor(scene, maxMarkers = 10000) {
    this.scene = scene;
    this.maxMarkers = maxMarkers;
    this.markers = new Map();
    this.instancedMesh = null;
    this.dummy = new THREE.Object3D();
    this.currentCount = 0;

    this.init();
  }

  /**
   * Initialize instanced mesh
   */
  init() {
    // Cone geometry for markers
    const geometry = new THREE.ConeGeometry(0.5, 1.5, 8);
    
    // Material with vertex colors
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      emissive: 0xff0000,
      emissiveIntensity: 0.2
    });

    // Create instanced mesh
    this.instancedMesh = new THREE.InstancedMesh(
      geometry,
      material,
      this.maxMarkers
    );
    this.instancedMesh.castShadow = true;
    this.instancedMesh.receiveShadow = false;
    this.instancedMesh.count = 0; // Start with 0 visible instances

    // Add color attribute
    const colors = new Float32Array(this.maxMarkers * 3);
    this.instancedMesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);

    this.scene.add(this.instancedMesh);
    console.log('[InstancedMarkerManager] Initialized with max', this.maxMarkers);
  }

  /**
   * Add marker
   */
  addMarker(id, position, color = 0xff0000) {
    if (this.markers.has(id)) {
      this.updateMarker(id, position, color);
      return;
    }

    if (this.currentCount >= this.maxMarkers) {
      console.warn('[InstancedMarkerManager] Max markers reached');
      return;
    }

    const index = this.currentCount;
    this.markers.set(id, { index, position, color });

    // Set transform
    this.dummy.position.set(position.x, position.y, position.z);
    this.dummy.rotation.set(0, 0, 0);
    this.dummy.scale.set(1, 1, 1);
    this.dummy.updateMatrix();
    this.instancedMesh.setMatrixAt(index, this.dummy.matrix);

    // Set color
    const colorObj = new THREE.Color(color);
    this.instancedMesh.setColorAt(index, colorObj);

    this.currentCount++;
    this.instancedMesh.count = this.currentCount;
    this.instancedMesh.instanceMatrix.needsUpdate = true;
    this.instancedMesh.instanceColor.needsUpdate = true;
  }

  /**
   * Update marker position/color
   */
  updateMarker(id, position, color) {
    const marker = this.markers.get(id);
    if (!marker) return;

    marker.position = position;
    if (color !== undefined) marker.color = color;

    // Update transform
    this.dummy.position.set(position.x, position.y, position.z);
    this.dummy.updateMatrix();
    this.instancedMesh.setMatrixAt(marker.index, this.dummy.matrix);

    // Update color
    if (color !== undefined) {
      const colorObj = new THREE.Color(color);
      this.instancedMesh.setColorAt(marker.index, colorObj);
      this.instancedMesh.instanceColor.needsUpdate = true;
    }

    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Remove marker
   */
  removeMarker(id) {
    const marker = this.markers.get(id);
    if (!marker) return;

    // Move to last position and swap
    const lastIndex = this.currentCount - 1;
    
    if (marker.index !== lastIndex) {
      // Find marker at last index
      let lastMarker = null;
      for (const [markerId, m] of this.markers.entries()) {
        if (m.index === lastIndex) {
          lastMarker = { id: markerId, ...m };
          break;
        }
      }

      if (lastMarker) {
        // Swap
        this.markers.get(lastMarker.id).index = marker.index;
        
        // Copy matrix from last to removed position
        const matrix = new THREE.Matrix4();
        this.instancedMesh.getMatrixAt(lastIndex, matrix);
        this.instancedMesh.setMatrixAt(marker.index, matrix);

        // Copy color
        const color = new THREE.Color();
        this.instancedMesh.getColorAt(lastIndex, color);
        this.instancedMesh.setColorAt(marker.index, color);
      }
    }

    this.markers.delete(id);
    this.currentCount--;
    this.instancedMesh.count = this.currentCount;
    this.instancedMesh.instanceMatrix.needsUpdate = true;
    this.instancedMesh.instanceColor.needsUpdate = true;
  }

  /**
   * Clear all markers
   */
  clear() {
    this.markers.clear();
    this.currentCount = 0;
    this.instancedMesh.count = 0;
    this.instancedMesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * Get marker count
   */
  getCount() {
    return this.currentCount;
  }

  /**
   * Dispose
   */
  dispose() {
    this.scene.remove(this.instancedMesh);
    this.instancedMesh.geometry.dispose();
    this.instancedMesh.material.dispose();
    this.markers.clear();
    console.log('[InstancedMarkerManager] Disposed');
  }
}

export default InstancedMarkerManager;
