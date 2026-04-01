import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';

/**
 * MapEngine - Core 3D Map Rendering Engine
 * Handles Three.js scene, camera, rendering, and tile management
 */
class MapEngine {
  constructor(container) {
    this.container = container;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.markers = new Map();
    this.tiles = new Map();
    this.animationId = null;
    this.isInitialized = false;
    
    // Performance tracking
    this.stats = {
      fps: 0,
      drawCalls: 0,
      triangles: 0
    };
  }

  /**
   * Initialize the 3D scene
   */
  init() {
    if (this.isInitialized) return;

    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0a0a0a);
    this.scene.fog = new THREE.Fog(0x0a0a0a, 100, 500);

    // Camera
    const aspect = this.container.clientWidth / this.container.clientHeight;
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.1, 1000);
    this.camera.position.set(0, 50, 100);
    this.camera.lookAt(0, 0, 0);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.minDistance = 10;
    this.controls.maxDistance = 500;
    this.controls.maxPolarAngle = Math.PI / 2.1;

    // Lighting
    this.setupLighting();

    // Ground plane
    this.createGroundPlane();

    // Handle resize
    window.addEventListener('resize', this.handleResize.bind(this));

    this.isInitialized = true;
    this.animate();

    console.log('[MapEngine] Initialized');
  }

  /**
   * Setup scene lighting
   */
  setupLighting() {
    // Ambient light
    const ambient = new THREE.AmbientLight(0xffffff, 0.4);
    this.scene.add(ambient);

    // Directional light (sun)
    const sun = new THREE.DirectionalLight(0xffffff, 0.8);
    sun.position.set(50, 100, 50);
    sun.castShadow = true;
    sun.shadow.camera.left = -100;
    sun.shadow.camera.right = 100;
    sun.shadow.camera.top = 100;
    sun.shadow.camera.bottom = -100;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    this.scene.add(sun);

    // Hemisphere light
    const hemi = new THREE.HemisphereLight(0x87ceeb, 0x545454, 0.3);
    this.scene.add(hemi);
  }

  /**
   * Create ground plane
   */
  createGroundPlane() {
    const geometry = new THREE.PlaneGeometry(1000, 1000, 100, 100);
    const material = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: 0.8,
      metalness: 0.2,
      wireframe: false
    });
    
    const ground = new THREE.Mesh(geometry, material);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.name = 'ground';
    this.scene.add(ground);
  }

  /**
   * Add marker to scene
   */
  addMarker(id, position, options = {}) {
    const { color = 0xff0000, size = 1, label = '' } = options;

    // Create marker geometry
    const geometry = new THREE.ConeGeometry(size, size * 2, 8);
    const material = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.3
    });

    const marker = new THREE.Mesh(geometry, material);
    marker.position.set(position.x, position.y + size, position.z);
    marker.castShadow = true;
    marker.userData = { id, label, type: 'marker' };

    this.scene.add(marker);
    this.markers.set(id, marker);

    return marker;
  }

  /**
   * Remove marker from scene
   */
  removeMarker(id) {
    const marker = this.markers.get(id);
    if (marker) {
      this.scene.remove(marker);
      marker.geometry.dispose();
      marker.material.dispose();
      this.markers.delete(id);
    }
  }

  /**
   * Update marker position
   */
  updateMarker(id, position) {
    const marker = this.markers.get(id);
    if (marker) {
      marker.position.set(position.x, position.y, position.z);
    }
  }

  /**
   * Clear all markers
   */
  clearMarkers() {
    this.markers.forEach((marker, id) => {
      this.removeMarker(id);
    });
  }

  /**
   * Load tile at position
   */
  loadTile(x, z, data) {
    const tileKey = `${x},${z}`;
    
    if (this.tiles.has(tileKey)) {
      return this.tiles.get(tileKey);
    }

    // Create tile mesh
    const geometry = new THREE.PlaneGeometry(10, 10);
    const material = new THREE.MeshStandardMaterial({
      color: 0x2a2a2a,
      roughness: 0.7
    });

    const tile = new THREE.Mesh(geometry, material);
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(x * 10, 0, z * 10);
    tile.receiveShadow = true;
    tile.userData = { type: 'tile', x, z };

    this.scene.add(tile);
    this.tiles.set(tileKey, tile);

    return tile;
  }

  /**
   * Unload tile
   */
  unloadTile(x, z) {
    const tileKey = `${x},${z}`;
    const tile = this.tiles.get(tileKey);
    
    if (tile) {
      this.scene.remove(tile);
      tile.geometry.dispose();
      tile.material.dispose();
      this.tiles.delete(tileKey);
    }
  }

  /**
   * Get camera position
   */
  getCameraPosition() {
    return {
      x: this.camera.position.x,
      y: this.camera.position.y,
      z: this.camera.position.z
    };
  }

  /**
   * Set camera position
   */
  setCameraPosition(x, y, z, animate = true) {
    if (animate) {
      // Smooth animation
      const start = this.camera.position.clone();
      const end = new THREE.Vector3(x, y, z);
      const duration = 1000;
      const startTime = Date.now();

      const animateCamera = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = this.easeInOutCubic(progress);

        this.camera.position.lerpVectors(start, end, eased);

        if (progress < 1) {
          requestAnimationFrame(animateCamera);
        }
      };

      animateCamera();
    } else {
      this.camera.position.set(x, y, z);
    }
  }

  /**
   * Easing function
   */
  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  /**
   * Handle window resize
   */
  handleResize() {
    if (!this.camera || !this.renderer) return;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  /**
   * Animation loop
   */
  animate() {
    this.animationId = requestAnimationFrame(this.animate.bind(this));

    // Update controls
    if (this.controls) {
      this.controls.update();
    }

    // Render scene
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }

    // Update stats
    this.updateStats();
  }

  /**
   * Update performance stats
   */
  updateStats() {
    if (this.renderer) {
      const info = this.renderer.info;
      this.stats.drawCalls = info.render.calls;
      this.stats.triangles = info.render.triangles;
    }
  }

  /**
   * Get performance stats
   */
  getStats() {
    return this.stats;
  }

  /**
   * Dispose and cleanup
   */
  dispose() {
    console.log('[MapEngine] Disposing...');

    // Stop animation
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }

    // Remove event listeners
    window.removeEventListener('resize', this.handleResize);

    // Dispose markers
    this.clearMarkers();

    // Dispose tiles
    this.tiles.forEach((tile, key) => {
      const [x, z] = key.split(',').map(Number);
      this.unloadTile(x, z);
    });

    // Dispose scene objects
    this.scene.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) {
          object.material.forEach(mat => mat.dispose());
        } else {
          object.material.dispose();
        }
      }
    });

    // Dispose renderer
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }

    this.isInitialized = false;
    console.log('[MapEngine] Disposed');
  }
}

export default MapEngine;
