/**
 * AR Scene Manager
 * Manages Three.js scene for AR filters with PBR rendering and post-processing
 */

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import FaceOccluder from './FaceOccluder.js';

class ARSceneManager {
  constructor(canvasElement) {
    this.canvas = canvasElement;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.composer = null;
    this.bloomPass = null;
    this.animationFrameId = null;
    this.filters = new Map();
    this.faceOccluder = null;
    this.isRunning = false;
    this.environmentMap = null;
    this.usePostProcessing = true;
    
    // Video background
    this.videoTexture = null;
    this.videoMesh = null;
    this.videoElement = null;
  }

  /**
   * Set up video as background in THREE.js scene
   * @param {HTMLVideoElement} videoElement - The webcam video element
   */
  setVideoBackground(videoElement) {
    console.log('[ARSceneManager] Setting up video background in scene...');
    
    // Wait for video to be ready
    if (videoElement.readyState < 2) {
      console.warn('[ARSceneManager] Video not ready yet, waiting...');
      videoElement.addEventListener('loadeddata', () => {
        this.setVideoBackground(videoElement);
      }, { once: true });
      return;
    }
    
    this.videoElement = videoElement;
    
    // Create video texture from video element
    this.videoTexture = new THREE.VideoTexture(videoElement);
    this.videoTexture.minFilter = THREE.LinearFilter;
    this.videoTexture.magFilter = THREE.LinearFilter;
    this.videoTexture.format = THREE.RGBFormat;
    this.videoTexture.colorSpace = THREE.SRGBColorSpace;
    
    // Calculate aspect ratio
    const videoAspect = videoElement.videoWidth / videoElement.videoHeight;
    const canvasAspect = this.canvas.width / this.canvas.height;
    
    let scaleX = 1;
    let scaleY = 1;
    
    // Cover the canvas (no black bars)
    if (canvasAspect > videoAspect) {
      scaleY = canvasAspect / videoAspect;
    } else {
      scaleX = videoAspect / canvasAspect;
    }
    
    // Create full-screen quad geometry (covers entire NDC space)
    const geometry = new THREE.PlaneGeometry(2 * scaleX, 2 * scaleY);
    
    // Create material with video texture
    const material = new THREE.MeshBasicMaterial({
      map: this.videoTexture,
      depthTest: false,
      depthWrite: false,
      side: THREE.FrontSide
    });
    
    // Create mesh
    this.videoMesh = new THREE.Mesh(geometry, material);
    this.videoMesh.position.z = -1; // Behind all AR content
    this.videoMesh.renderOrder = -999; // Render first
    
    // Add to scene
    this.scene.add(this.videoMesh);
    
    console.log('[ARSceneManager] Video background added to scene', {
      videoSize: `${videoElement.videoWidth}x${videoElement.videoHeight}`,
      canvasSize: `${this.canvas.width}x${this.canvas.height}`,
      videoAspect,
      canvasAspect,
      scale: { x: scaleX, y: scaleY }
    });
  }

  /**
   * Initialize Three.js scene
   */
  initialize(width, height) {
    console.log('[ARSceneManager] Initializing scene with proper video compositing...');

    // Create scene
    this.scene = new THREE.Scene();

    // Create perspective camera (back to original)
    this.camera = new THREE.PerspectiveCamera(
      75,
      width / height,
      0.1,
      1000
    );
    this.camera.position.z = 1;

    // Create renderer with transparency
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true, // TRANSPARENT
      antialias: true,
      powerPreference: 'high-performance',
      premultipliedAlpha: false
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0); // Fully transparent
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Add ambient light (reduced for PBR)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambientLight);

    // Add directional light aligned with camera (for PBR)
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(0, 0, 1);
    this.camera.add(directionalLight);
    this.scene.add(this.camera);

    // Initialize post-processing pipeline
    this.initializePostProcessing(width, height);

    // Load HDR environment map for PBR
    this.loadEnvironmentMap();

    // Face occluder disabled (was causing issues)
    this.faceOccluder = null;

    console.log('[ARSceneManager] Scene initialized with proper compositing pipeline');
  }

  /**
   * Initialize post-processing pipeline
   * @param {number} width
   * @param {number} height
   */
  initializePostProcessing(width, height) {
    console.log('[ARSceneManager] Initializing post-processing pipeline...');

    // Create EffectComposer
    this.composer = new EffectComposer(this.renderer);

    // Add RenderPass (base scene rendering)
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    // Add UnrealBloomPass (for emissive/glowing effects)
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      1.5,  // strength
      0.4,  // radius
      0.85  // threshold
    );
    this.bloomPass = bloomPass;
    this.composer.addPass(bloomPass);

    console.log('[ARSceneManager] Post-processing pipeline initialized');
  }

  /**
   * Load HDR environment map for PBR rendering
   */
  loadEnvironmentMap() {
    console.log('[ARSceneManager] Loading HDR environment map...');

    // Create a simple procedural environment map as fallback
    // In production, you would load an actual HDR file
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    pmremGenerator.compileEquirectangularShader();

    // Create a simple gradient environment
    const envScene = new THREE.Scene();
    const envGeometry = new THREE.SphereGeometry(500, 60, 40);
    envGeometry.scale(-1, 1, 1); // Invert for inside view

    const envMaterial = new THREE.MeshBasicMaterial({
      color: 0x87CEEB, // Sky blue
      side: THREE.BackSide
    });

    const envMesh = new THREE.Mesh(envGeometry, envMaterial);
    envScene.add(envMesh);

    // Generate PMREM from scene
    this.environmentMap = pmremGenerator.fromScene(envScene).texture;
    this.scene.environment = this.environmentMap;

    pmremGenerator.dispose();
    envScene.remove(envMesh);
    envGeometry.dispose();
    envMaterial.dispose();

    console.log('[ARSceneManager] Environment map loaded');
  }

  /**
   * Set bloom parameters
   * @param {number} strength - Bloom strength (default: 1.5)
   * @param {number} radius - Bloom radius (default: 0.4)
   * @param {number} threshold - Bloom threshold (default: 0.85)
   */
  setBloomParameters(strength = 1.5, radius = 0.4, threshold = 0.85) {
    if (this.bloomPass) {
      this.bloomPass.strength = strength;
      this.bloomPass.radius = radius;
      this.bloomPass.threshold = threshold;
      console.log('[ARSceneManager] Bloom parameters updated:', { strength, radius, threshold });
    }
  }

  /**
   * Toggle post-processing on/off
   * @param {boolean} enabled
   */
  setPostProcessing(enabled) {
    this.usePostProcessing = enabled;
    console.log('[ARSceneManager] Post-processing:', enabled ? 'enabled' : 'disabled');
  }

  /**
   * Add filter to scene
   * @param {string} filterId
   * @param {Object} filter
   */
  addFilter(filterId, filter) {
    console.log('[ARSceneManager] Adding filter:', filterId);

    if (this.filters.has(filterId)) {
      console.warn('[ARSceneManager] Filter already exists:', filterId);
      return;
    }

    this.filters.set(filterId, filter);

    // Initialize filter
    if (filter.init) {
      filter.init(this.scene, this.camera);
    }

    // CRITICAL: Ensure filter starts disabled and hidden
    filter.disable();
    
    // Call hide() if it exists
    if (typeof filter.hide === 'function') {
      filter.hide();
    }
    
    // Ensure the filter's group is hidden on initialization
    if (filter.group) {
      filter.group.visible = false;
      console.log('[ARSceneManager] Filter group hidden:', filterId);
    }
  }

  /**
   * Remove filter from scene
   * @param {string} filterId
   */
  removeFilter(filterId) {
    console.log('[ARSceneManager] Removing filter:', filterId);

    const filter = this.filters.get(filterId);
    if (!filter) return;

    // Dispose filter
    if (filter.dispose) {
      filter.dispose(this.scene);
    }

    this.filters.delete(filterId);
  }

  /**
   * Update all filters with face landmarks, head pose, blendshapes, and transformation matrix
   * @param {Array} landmarks - 478 face landmarks
   * @param {Object} headPose - Optional head pose data { position, rotation, scale, matrix }
   * @param {Array} blendshapes - Optional 52 facial expression blendshapes
   * @param {Float32Array} transformMatrix - Optional 4x4 transformation matrix
   */
  updateFilters(landmarks, headPose = null, blendshapes = null, transformMatrix = null) {
    // Update face occluder first (for depth testing)
    if (this.faceOccluder && landmarks) {
      this.faceOccluder.update(landmarks);
    }

    // Update filters with all available data
    this.filters.forEach((filter) => {
      if (filter.update && filter.enabled) {
        filter.update(landmarks, this.camera, headPose, blendshapes, transformMatrix);
      }
    });
  }

  /**
   * Enable filter
   * @param {string} filterId
   */
  enableFilter(filterId) {
    console.log('[ARSceneManager] Enabling filter:', filterId);
    
    // CRITICAL: Disable ALL other filters first
    this.filters.forEach((filter, id) => {
      if (id !== filterId) {
        filter.disable();
        // Call hide() if it exists
        if (typeof filter.hide === 'function') {
          filter.hide();
        }
        // Ensure group is hidden
        if (filter.group) {
          filter.group.visible = false;
        }
        console.log('[ARSceneManager] Auto-disabled filter:', id);
      }
    });

    // Enable the selected filter
    const filter = this.filters.get(filterId);
    if (filter) {
      filter.enable();
      // Call show() if it exists
      if (typeof filter.show === 'function') {
        filter.show();
      }
      // Ensure group is visible
      if (filter.group) {
        filter.group.visible = true;
      }
      console.log('[ARSceneManager] Filter enabled and shown:', filterId);
    }
  }

  /**
   * Disable filter
   * @param {string} filterId
   */
  disableFilter(filterId) {
    const filter = this.filters.get(filterId);
    if (filter) {
      filter.disable();
      // Call hide() if it exists
      if (typeof filter.hide === 'function') {
        filter.hide();
      }
      // Ensure group is hidden
      if (filter.group) {
        filter.group.visible = false;
      }
      console.log('[ARSceneManager] Filter disabled and hidden:', filterId);
    }
  }

  /**
   * Start render loop
   */
  startRendering() {
    if (this.isRunning) return;

    this.isRunning = true;
    this.render();
  }

  /**
   * Stop render loop
   */
  stopRendering() {
    this.isRunning = false;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Render loop
   */
  render() {
    if (!this.isRunning) return;

    this.animationFrameId = requestAnimationFrame(() => this.render());

    // Update video texture if available
    if (this.videoTexture && this.videoElement) {
      this.videoTexture.needsUpdate = true;
    }

    // Standard THREE.js rendering - no hacks needed
    if (this.usePostProcessing && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  resize(width, height) {
    if (!this.camera || !this.renderer) return;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);

    if (this.composer) {
      this.composer.setSize(width, height);
    }
  }

  /**
   * Get renderer canvas
   * @returns {HTMLCanvasElement}
   */
  getCanvas() {
    return this.canvas;
  }

  /**
   * Clean up resources
   */
  destroy() {
    console.log('[ARSceneManager] Destroying...');

    this.stopRendering();

    // Dispose all filters
    this.filters.forEach((filter, filterId) => {
      this.removeFilter(filterId);
    });
    this.filters.clear();

    // Dispose video background
    if (this.videoMesh) {
      if (this.videoMesh.geometry) this.videoMesh.geometry.dispose();
      if (this.videoMesh.material) this.videoMesh.material.dispose();
      this.scene.remove(this.videoMesh);
      this.videoMesh = null;
    }
    
    if (this.videoTexture) {
      this.videoTexture.dispose();
      this.videoTexture = null;
    }
    
    this.videoElement = null;

    // Dispose face occluder
    if (this.faceOccluder) {
      this.faceOccluder.dispose(this.scene);
      this.faceOccluder = null;
    }

    // Dispose composer
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }

    // Dispose environment map
    if (this.environmentMap) {
      this.environmentMap.dispose();
      this.environmentMap = null;
    }

    // Dispose renderer
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer = null;
    }

    // Clear scene
    if (this.scene) {
      this.scene.clear();
      this.scene = null;
    }

    this.camera = null;

    console.log('[ARSceneManager] Destroyed');
  }
}

export default ARSceneManager;
