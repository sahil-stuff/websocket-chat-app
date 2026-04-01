/**
 * AR Filter Manager - Common Utility
 * 
 * Centralized manager for AR filters across all camera usage:
 * - Story Creator
 * - Meetings/Video Calls
 * - Profile Photo Upload
 * - Chat Photo/Video Sharing
 * 
 * @module utils/ARFilterManager
 */

import VideoProcessor from '../services/videoEffects/VideoProcessor';
import BackgroundBlur from '../services/videoEffects/BackgroundBlur';

class ARFilterManager {
  constructor() {
    this.processor = null;
    this.activeFilters = new Map();
    this.inputStream = null;
    this.outputStream = null;
    this.isInitialized = false;
    this.listeners = new Set();
  }

  /**
   * Initialize with camera stream
   * @param {MediaStream} stream - Camera input stream
   * @returns {Promise<MediaStream>} Processed output stream
   */
  async initialize(stream) {
    if (this.isInitialized && this.inputStream === stream) {
      return this.outputStream;
    }

    try {
      console.log('[ARFilterManager] Initializing with stream');
      
      // Clean up existing processor
      if (this.processor) {
        this.processor.destroy();
      }

      this.inputStream = stream;
      this.processor = new VideoProcessor();
      this.outputStream = await this.processor.initialize(stream);
      this.isInitialized = true;

      console.log('[ARFilterManager] Initialized successfully');
      this.notifyListeners('initialized', { outputStream: this.outputStream });

      return this.outputStream;
    } catch (error) {
      console.error('[ARFilterManager] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Enable background blur
   * @param {number} intensity - Blur intensity (5-20)
   * @returns {Promise<void>}
   */
  async enableBackgroundBlur(intensity = 10) {
    if (!this.isInitialized) {
      throw new Error('ARFilterManager not initialized');
    }

    try {
      console.log('[ARFilterManager] Enabling background blur');

      let blurFilter = this.activeFilters.get('background-blur');
      
      if (!blurFilter) {
        blurFilter = new BackgroundBlur({ intensity });
        await blurFilter.initialize();
        this.processor.addEffect(blurFilter);
        this.activeFilters.set('background-blur', blurFilter);
      }

      blurFilter.enable();
      blurFilter.setIntensity(intensity);

      this.notifyListeners('filterEnabled', { 
        filterId: 'background-blur', 
        intensity 
      });

      console.log('[ARFilterManager] Background blur enabled');
    } catch (error) {
      console.error('[ARFilterManager] Error enabling blur:', error);
      throw error;
    }
  }

  /**
   * Disable background blur
   */
  disableBackgroundBlur() {
    const blurFilter = this.activeFilters.get('background-blur');
    if (blurFilter) {
      blurFilter.disable();
      this.notifyListeners('filterDisabled', { filterId: 'background-blur' });
      console.log('[ARFilterManager] Background blur disabled');
    }
  }

  /**
   * Update blur intensity
   * @param {number} intensity - New intensity (5-20)
   */
  setBlurIntensity(intensity) {
    const blurFilter = this.activeFilters.get('background-blur');
    if (blurFilter && blurFilter.enabled) {
      blurFilter.setIntensity(intensity);
      this.notifyListeners('filterUpdated', { 
        filterId: 'background-blur', 
        intensity 
      });
    }
  }

  /**
   * Check if a filter is active
   * @param {string} filterId - Filter ID
   * @returns {boolean}
   */
  isFilterActive(filterId) {
    const filter = this.activeFilters.get(filterId);
    return filter && filter.enabled;
  }

  /**
   * Get all active filters
   * @returns {Array<string>} Array of active filter IDs
   */
  getActiveFilters() {
    return Array.from(this.activeFilters.entries())
      .filter(([_, filter]) => filter.enabled)
      .map(([id, _]) => id);
  }

  /**
   * Disable all filters
   */
  disableAllFilters() {
    this.activeFilters.forEach((filter, id) => {
      if (filter.enabled) {
        filter.disable();
        this.notifyListeners('filterDisabled', { filterId: id });
      }
    });
    console.log('[ARFilterManager] All filters disabled');
  }

  /**
   * Get output stream
   * @returns {MediaStream|null}
   */
  getOutputStream() {
    return this.outputStream;
  }

  /**
   * Get input stream
   * @returns {MediaStream|null}
   */
  getInputStream() {
    return this.inputStream;
  }

  /**
   * Check if initialized
   * @returns {boolean}
   */
  isReady() {
    return this.isInitialized;
  }

  /**
   * Add event listener
   * @param {Function} listener - Callback function
   */
  addEventListener(listener) {
    this.listeners.add(listener);
  }

  /**
   * Remove event listener
   * @param {Function} listener - Callback function
   */
  removeEventListener(listener) {
    this.listeners.delete(listener);
  }

  /**
   * Notify all listeners
   * @param {string} event - Event name
   * @param {Object} data - Event data
   * @private
   */
  notifyListeners(event, data) {
    this.listeners.forEach(listener => {
      try {
        listener(event, data);
      } catch (error) {
        console.error('[ARFilterManager] Listener error:', error);
      }
    });
  }

  /**
   * Capture snapshot from current stream
   * @returns {Promise<Blob>} Image blob
   */
  async captureSnapshot() {
    if (!this.processor || !this.processor.canvas) {
      throw new Error('No active video processor');
    }

    return new Promise((resolve, reject) => {
      try {
        this.processor.canvas.toBlob((blob) => {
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
   * Clean up resources
   */
  destroy() {
    console.log('[ARFilterManager] Destroying...');

    // Disable all filters
    this.disableAllFilters();

    // Destroy processor
    if (this.processor) {
      this.processor.destroy();
      this.processor = null;
    }

    // Clear filters
    this.activeFilters.clear();

    // Clear listeners
    this.listeners.clear();

    // Reset state
    this.inputStream = null;
    this.outputStream = null;
    this.isInitialized = false;

    console.log('[ARFilterManager] Destroyed');
  }
}

// Create singleton instance
const arFilterManager = new ARFilterManager();

// Make it available globally for debugging
if (typeof window !== 'undefined') {
  window.arFilterManager = arFilterManager;
}

export default arFilterManager;
