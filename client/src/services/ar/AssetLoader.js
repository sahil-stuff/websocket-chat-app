/**
 * Asset Loader
 * Handles loading of GLTF/GLB models and other assets for AR filters
 */

import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import * as THREE from 'three';

class AssetLoader {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.textureLoader = new THREE.TextureLoader();
    this.cache = new Map();
    
    // Setup DRACO loader for compressed models
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/'); // Path to DRACO decoder
    this.gltfLoader.setDRACOLoader(dracoLoader);
  }

  /**
   * Load GLTF/GLB model
   * @param {string} url - Path to GLTF/GLB file
   * @param {Object} options - Loading options
   * @returns {Promise<Object>} - Loaded GLTF scene
   */
  async loadModel(url, options = {}) {
    console.log('[AssetLoader] Loading model:', url);

    // Check cache
    if (this.cache.has(url)) {
      console.log('[AssetLoader] Model loaded from cache:', url);
      return this.cache.get(url).clone();
    }

    try {
      const gltf = await new Promise((resolve, reject) => {
        this.gltfLoader.load(
          url,
          (gltf) => resolve(gltf),
          (progress) => {
            if (options.onProgress) {
              options.onProgress(progress);
            }
          },
          (error) => reject(error)
        );
      });

      // Process model
      const model = gltf.scene;
      
      // Apply options
      if (options.scale) {
        model.scale.setScalar(options.scale);
      }

      if (options.position) {
        model.position.copy(options.position);
      }

      if (options.rotation) {
        model.rotation.copy(options.rotation);
      }

      // Enable shadows if requested
      if (options.castShadow || options.receiveShadow) {
        model.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = options.castShadow || false;
            child.receiveShadow = options.receiveShadow || false;
          }
        });
      }

      // Cache the model
      this.cache.set(url, model);

      console.log('[AssetLoader] Model loaded successfully:', url);
      return model.clone();
    } catch (error) {
      console.error('[AssetLoader] Error loading model:', url, error);
      throw error;
    }
  }

  /**
   * Load texture
   * @param {string} url - Path to texture file
   * @param {Object} options - Texture options
   * @returns {Promise<THREE.Texture>}
   */
  async loadTexture(url, options = {}) {
    console.log('[AssetLoader] Loading texture:', url);

    // Check cache
    if (this.cache.has(url)) {
      console.log('[AssetLoader] Texture loaded from cache:', url);
      return this.cache.get(url);
    }

    try {
      const texture = await new Promise((resolve, reject) => {
        this.textureLoader.load(
          url,
          (texture) => resolve(texture),
          undefined,
          (error) => reject(error)
        );
      });

      // Apply options
      if (options.wrapS) texture.wrapS = options.wrapS;
      if (options.wrapT) texture.wrapT = options.wrapT;
      if (options.repeat) texture.repeat.copy(options.repeat);
      if (options.encoding) texture.encoding = options.encoding;

      // Cache the texture
      this.cache.set(url, texture);

      console.log('[AssetLoader] Texture loaded successfully:', url);
      return texture;
    } catch (error) {
      console.error('[AssetLoader] Error loading texture:', url, error);
      throw error;
    }
  }

  /**
   * Preload multiple assets
   * @param {Array} assets - Array of asset definitions
   * @returns {Promise<Map>} - Map of loaded assets
   */
  async preloadAssets(assets) {
    console.log('[AssetLoader] Preloading assets:', assets.length);

    const promises = assets.map(async (asset) => {
      try {
        let loadedAsset;
        if (asset.type === 'model') {
          loadedAsset = await this.loadModel(asset.url, asset.options);
        } else if (asset.type === 'texture') {
          loadedAsset = await this.loadTexture(asset.url, asset.options);
        }
        return { id: asset.id, asset: loadedAsset };
      } catch (error) {
        console.error('[AssetLoader] Failed to preload asset:', asset.id, error);
        return { id: asset.id, asset: null, error };
      }
    });

    const results = await Promise.all(promises);
    const assetMap = new Map();
    
    results.forEach(({ id, asset, error }) => {
      if (asset) {
        assetMap.set(id, asset);
      } else {
        console.warn('[AssetLoader] Asset failed to load:', id, error);
      }
    });

    console.log('[AssetLoader] Preloading complete:', assetMap.size, 'assets loaded');
    return assetMap;
  }

  /**
   * Clear cache
   */
  clearCache() {
    console.log('[AssetLoader] Clearing cache...');
    
    this.cache.forEach((asset, url) => {
      if (asset.dispose) {
        asset.dispose();
      }
    });
    
    this.cache.clear();
    console.log('[AssetLoader] Cache cleared');
  }

  /**
   * Get cached asset
   * @param {string} url
   * @returns {Object|null}
   */
  getCached(url) {
    return this.cache.get(url) || null;
  }

  /**
   * Check if asset is cached
   * @param {string} url
   * @returns {boolean}
   */
  isCached(url) {
    return this.cache.has(url);
  }
}

export default AssetLoader;
