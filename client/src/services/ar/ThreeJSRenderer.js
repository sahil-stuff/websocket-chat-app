/**
 * Three.js Renderer for AR Filters
 * Provides professional 3D rendering for face filters
 */

import * as THREE from 'three';

class ThreeJSRenderer {
  constructor(canvas) {
    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true // For screenshots
    });
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    // Scene setup
    this.scene = new THREE.Scene();
    this.scene.scale.x = -1; // Mirror for selfie view

    // Camera setup
    this.camera = new THREE.PerspectiveCamera(60, 1, 1, 100);
    this.camera.position.z = 5;

    // Lighting
    this.ambientLight = new THREE.AmbientLight(0xffffff, 5);
    this.scene.add(this.ambientLight);

    // Video background
    this.videoMesh = null;
    this.videoTexture = null;

    // Face mesh
    this.faceMesh = null;
    this.faceGroup = null;

    // Rendering state
    this.isRendering = false;
    this.animationFrameId = null;

    console.log('[ThreeJSRenderer] Initialized');
  }

  /**
   * Set up video background
   * @param {HTMLVideoElement} videoElement
   */
  setupVideoBackground(videoElement) {
    console.log('[ThreeJSRenderer] Setting up video background');

    // Create video texture
    this.videoTexture = new THREE.VideoTexture(videoElement);
    this.videoTexture.colorSpace = THREE.SRGBColorSpace;

    // Create video mesh
    const geometry = new THREE.PlaneGeometry(1, 1);
    const material = new THREE.MeshBasicMaterial({ 
      map: this.videoTexture, 
      depthWrite: false 
    });

    this.videoMesh = new THREE.Mesh(geometry, material);
    this.scene.add(this.videoMesh);

    // Update size
    this.updateVideoSize(videoElement.videoWidth, videoElement.videoHeight);
  }

  /**
   * Update video background size
   * @param {number} width
   * @param {number} height
   */
  updateVideoSize(width, height) {
    if (this.videoMesh && width > 0 && height > 0) {
      this.videoMesh.scale.x = width / 100;
      this.videoMesh.scale.y = height / 100;
    }
  }

  /**
   * Create face group for filters
   * @returns {THREE.Group}
   */
  createFaceGroup() {
    if (!this.faceGroup) {
      this.faceGroup = new THREE.Group();
      this.faceGroup.name = 'grp_transform';
      this.scene.add(this.faceGroup);
    }
    return this.faceGroup;
  }

  /**
   * Update face group transform from MediaPipe matrix
   * @param {Float32Array} transformMatrix - 4x4 transformation matrix
   */
  updateFaceTransform(transformMatrix) {
    if (!this.faceGroup || !transformMatrix) return;

    const transform = new THREE.Object3D();
    transform.matrix.fromArray(transformMatrix);
    transform.matrix.decompose(transform.position, transform.quaternion, transform.scale);

    // Apply transform to face group
    this.faceGroup.position.x = transform.position.x;
    this.faceGroup.position.y = transform.position.z + 40;
    this.faceGroup.position.z = -transform.position.y;

    this.faceGroup.rotation.x = transform.rotation.x;
    this.faceGroup.rotation.y = transform.rotation.z;
    this.faceGroup.rotation.z = -transform.rotation.y;
  }

  /**
   * Add object to face group
   * @param {THREE.Object3D} object
   */
  addToFaceGroup(object) {
    const group = this.createFaceGroup();
    group.add(object);
  }

  /**
   * Remove object from face group
   * @param {THREE.Object3D} object
   */
  removeFromFaceGroup(object) {
    if (this.faceGroup) {
      this.faceGroup.remove(object);
    }
  }

  /**
   * Get scene for adding custom objects
   * @returns {THREE.Scene}
   */
  getScene() {
    return this.scene;
  }

  /**
   * Get camera
   * @returns {THREE.Camera}
   */
  getCamera() {
    return this.camera;
  }

  /**
   * Get face group
   * @returns {THREE.Group|null}
   */
  getFaceGroup() {
    return this.faceGroup;
  }

  /**
   * Resize renderer
   * @param {number} width
   * @param {number} height
   */
  resize(width, height) {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  /**
   * Start rendering loop
   */
  startRendering() {
    if (this.isRendering) return;
    
    console.log('[ThreeJSRenderer] Starting render loop');
    this.isRendering = true;
    this.renderLoop();
  }

  /**
   * Stop rendering loop
   */
  stopRendering() {
    if (!this.isRendering) return;

    console.log('[ThreeJSRenderer] Stopping render loop');
    this.isRendering = false;
    
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Render loop
   * @private
   */
  renderLoop() {
    if (!this.isRendering) return;

    // Render scene
    this.renderer.render(this.scene, this.camera);

    // Continue loop
    this.animationFrameId = requestAnimationFrame(() => this.renderLoop());
  }

  /**
   * Render single frame (for manual control)
   */
  render() {
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Capture screenshot
   * @returns {Promise<Blob>}
   */
  async captureSnapshot() {
    return new Promise((resolve, reject) => {
      try {
        this.renderer.domElement.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error('Failed to capture snapshot'));
          }
        }, 'image/jpeg', 0.95);
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Get canvas stream for video calls
   * @param {number} frameRate
   * @returns {MediaStream}
   */
  getCanvasStream(frameRate = 30) {
    return this.renderer.domElement.captureStream(frameRate);
  }

  /**
   * Clean up resources
   */
  destroy() {
    console.log('[ThreeJSRenderer] Destroying...');

    this.stopRendering();

    // Dispose video mesh
    if (this.videoMesh) {
      this.videoMesh.geometry.dispose();
      this.videoMesh.material.dispose();
      this.scene.remove(this.videoMesh);
      this.videoMesh = null;
    }

    // Dispose video texture
    if (this.videoTexture) {
      this.videoTexture.dispose();
      this.videoTexture = null;
    }

    // Remove face group
    if (this.faceGroup) {
      this.scene.remove(this.faceGroup);
      this.faceGroup = null;
    }

    // Dispose renderer
    this.renderer.dispose();

    console.log('[ThreeJSRenderer] Destroyed');
  }
}

export default ThreeJSRenderer;
