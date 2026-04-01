/**
 * Face Occluder
 * Creates a depth-only mesh from MediaPipe face landmarks (478 points)
 * Allows 3D objects to realistically hide behind parts of the face
 */

import * as THREE from 'three';

// MediaPipe Face Mesh Triangulation Indices
// This defines which vertices (landmarks) connect to form triangles
// Based on MediaPipe's FACEMESH_TESSELATION
const FACE_MESH_TRIANGLES = [
  // Face oval
  [127, 34, 139], [11, 0, 37], [232, 231, 120], [72, 37, 39], [128, 121, 47],
  [232, 121, 128], [104, 69, 67], [175, 171, 148], [118, 50, 101], [73, 39, 40],
  [9, 151, 108], [48, 115, 131], [194, 204, 211], [74, 40, 185], [80, 42, 183],
  [40, 39, 185], [176, 148, 149], [92, 186, 57], [166, 59, 75], [140, 92, 137],
  [218, 115, 219], [206, 203, 165], [76, 184, 74], [146, 91, 116], [188, 122, 245],
  [139, 34, 156], [218, 79, 115], [187, 147, 213], [192, 214, 212], [138, 135, 169],
  [215, 177, 171], [162, 127, 139], [192, 213, 147], [138, 169, 170], [32, 194, 211],
  [184, 74, 185], [191, 80, 183], [185, 40, 186], [119, 118, 101], [156, 70, 139],
  [143, 127, 162], [116, 117, 146], [117, 118, 146], [41, 42, 183], [83, 184, 76],
  [61, 146, 91], [146, 61, 117], [50, 101, 205], [205, 206, 50], [187, 123, 147],
  [123, 116, 147], [116, 123, 117], [123, 50, 117], [50, 123, 187], [187, 213, 192],
  [41, 183, 42], [83, 76, 184], [61, 91, 146], [50, 205, 101], [205, 50, 206],
  
  // Lips
  [61, 185, 40], [39, 37, 0], [37, 72, 39], [72, 11, 37], [11, 72, 73],
  [73, 72, 74], [74, 72, 76], [76, 72, 77], [77, 72, 78], [78, 72, 79],
  [79, 72, 80], [80, 72, 81], [81, 72, 82], [82, 72, 83], [83, 72, 84],
  
  // Eyes
  [33, 7, 163], [144, 145, 153], [154, 153, 155], [133, 173, 157], [0, 17, 39],
  [145, 22, 153], [33, 246, 161], [246, 33, 7], [33, 130, 246], [130, 33, 25],
  [226, 130, 247], [247, 30, 226], [30, 247, 161], [161, 246, 30], [246, 161, 7],
  [33, 163, 160], [160, 159, 33], [159, 158, 33], [158, 133, 33], [133, 153, 33],
  [153, 144, 33], [144, 163, 33], [362, 398, 384], [385, 386, 387], [263, 249, 390],
  [249, 263, 466], [263, 359, 466], [359, 263, 255], [467, 359, 255], [467, 255, 260],
  [260, 467, 388], [388, 466, 260], [466, 388, 249], [263, 390, 249], [390, 373, 249],
  [373, 374, 249], [374, 380, 249], [380, 381, 249], [381, 382, 249], [382, 362, 249],
  [362, 384, 249], [384, 398, 249],
  
  // Nose
  [168, 6, 197], [197, 195, 5], [5, 4, 195], [4, 1, 195], [1, 19, 195],
  [19, 94, 195], [94, 2, 195], [2, 164, 195], [164, 0, 195], [0, 11, 195],
  [11, 12, 195], [12, 13, 195], [13, 14, 195], [14, 15, 195], [15, 16, 195],
  [16, 17, 195], [17, 18, 195], [18, 200, 195], [200, 199, 195], [199, 175, 195],
  
  // Forehead and face contour
  [10, 338, 297], [297, 332, 284], [284, 251, 389], [389, 356, 454], [454, 323, 361],
  [361, 288, 397], [397, 365, 379], [379, 378, 400], [400, 377, 152], [152, 148, 176],
  [176, 149, 150], [150, 136, 172], [172, 58, 132], [132, 93, 234], [234, 127, 162],
  [162, 21, 54], [54, 103, 67], [67, 109, 10]
];

class FaceOccluder {
  constructor() {
    this.geometry = null;
    this.material = null;
    this.mesh = null;
    this.positions = null;
  }

  /**
   * Initialize the occluder
   * @param {THREE.Scene} scene
   */
  initialize(scene) {
    console.log('[FaceOccluder] Initializing depth occlusion system...');

    // Create geometry with 478 vertices (MediaPipe face landmarks)
    this.geometry = new THREE.BufferGeometry();

    // Initialize position buffer (478 vertices * 3 coordinates)
    this.positions = new Float32Array(478 * 3);
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));

    // Set up face mesh topology (triangles)
    this.setupTopology();

    // Create depth-only material
    // This material writes to the depth buffer but not the color buffer
    this.material = new THREE.MeshBasicMaterial({
      colorWrite: false,  // Don't draw color (invisible)
      depthWrite: true,   // Write to depth buffer (creates occlusion)
      depthTest: true,    // Test against depth buffer
      side: THREE.DoubleSide // Render both sides
    });

    // Create mesh
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    
    // Set render order to ensure occluder renders before filters
    this.mesh.renderOrder = -1;
    
    // Add to scene
    scene.add(this.mesh);

    console.log('[FaceOccluder] Initialized with 478 vertices and', FACE_MESH_TRIANGLES.length, 'triangles');
  }

  /**
   * Set up face mesh topology (triangle indices)
   */
  setupTopology() {
    // Convert triangle array to flat index array
    const indices = [];
    
    for (const triangle of FACE_MESH_TRIANGLES) {
      indices.push(triangle[0], triangle[1], triangle[2]);
    }

    // Set indices for the geometry
    this.geometry.setIndex(indices);
  }

  /**
   * Update occluder mesh with new face landmarks
   * @param {Array} landmarks - Array of 478 face landmarks from MediaPipe
   */
  update(landmarks) {
    if (!landmarks || landmarks.length < 478) {
      // Hide mesh if no valid landmarks
      if (this.mesh) {
        this.mesh.visible = false;
      }
      return;
    }

    // Show mesh
    if (this.mesh) {
      this.mesh.visible = true;
    }

    // Update vertex positions from landmarks
    for (let i = 0; i < landmarks.length; i++) {
      const landmark = landmarks[i];
      
      // Convert MediaPipe normalized coordinates to Three.js coordinates
      // MediaPipe: x,y in [0,1], z in depth units
      // Three.js: x,y in [-1,1], z in world units
      const x = (landmark.x - 0.5) * 2;      // Convert [0,1] to [-1,1]
      const y = -(landmark.y - 0.5) * 2;     // Convert [0,1] to [-1,1] and flip Y
      const z = -landmark.z * 2;              // Scale and flip Z for depth
      
      // Update position buffer
      this.positions[i * 3] = x;
      this.positions[i * 3 + 1] = y;
      this.positions[i * 3 + 2] = z;
    }

    // Mark positions as needing update
    this.geometry.attributes.position.needsUpdate = true;

    // Recompute bounding sphere for proper culling
    this.geometry.computeBoundingSphere();
  }

  /**
   * Enable occluder
   */
  enable() {
    if (this.mesh) {
      this.mesh.visible = true;
    }
  }

  /**
   * Disable occluder
   */
  disable() {
    if (this.mesh) {
      this.mesh.visible = false;
    }
  }

  /**
   * Clean up resources
   * @param {THREE.Scene} scene
   */
  dispose(scene) {
    console.log('[FaceOccluder] Disposing...');

    if (this.mesh) {
      scene.remove(this.mesh);
    }

    if (this.geometry) {
      this.geometry.dispose();
      this.geometry = null;
    }

    if (this.material) {
      this.material.dispose();
      this.material = null;
    }

    this.mesh = null;
    this.positions = null;

    console.log('[FaceOccluder] Disposed');
  }
}

export default FaceOccluder;
