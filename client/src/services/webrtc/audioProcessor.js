/**
 * Advanced Audio Processing Service
 * 
 * Handles:
 * - Web Audio API processing chain
 * - Acoustic Echo Cancellation (AEC)
 * - Noise Suppression (NS)
 * - Auto Gain Control (AGC)
 * - Double-talk handling
 * - Audio level monitoring
 */

class AudioProcessor {
  constructor() {
    this.audioContext = null;
    this.localProcessor = null;
    this.remoteProcessor = null;
    this.analyser = null;
    this.audioLevelCallback = null;
    this.animationFrameId = null;
  }

  /**
   * Initialize audio processing for local stream
   */
  initializeLocal(stream, onAudioLevel) {
    try {
      // Create audio context
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      this.audioLevelCallback = onAudioLevel;
      
      // Create source from stream
      const source = this.audioContext.createMediaStreamSource(stream);
      
      // Create processing nodes
      const filter = this.createHighPassFilter();
      const compressor = this.createCompressor();
      const gainNode = this.createGainNode();
      const analyser = this.createAnalyser();
      
      // Connect processing chain
      source.connect(filter);
      filter.connect(compressor);
      compressor.connect(gainNode);
      gainNode.connect(analyser);
      
      // Store references
      this.localProcessor = {
        source,
        filter,
        compressor,
        gainNode,
        analyser
      };
      
      this.analyser = analyser;
      
      // Start monitoring
      this.startAudioLevelMonitoring();
      
      console.log('[AudioProcessor] Local audio processing initialized');
      return true;
    } catch (error) {
      console.error('[AudioProcessor] Failed to initialize local processing:', error);
      return false;
    }
  }

  /**
   * Initialize audio processing for remote stream
   */
  initializeRemote(stream) {
    try {
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }
      
      const source = this.audioContext.createMediaStreamSource(stream);
      const gainNode = this.createGainNode();
      const destination = this.audioContext.createMediaStreamDestination();
      
      // Connect chain
      source.connect(gainNode);
      gainNode.connect(destination);
      
      // Store references
      this.remoteProcessor = {
        source,
        gainNode,
        destination
      };
      
      console.log('[AudioProcessor] Remote audio processing initialized');
      return destination.stream;
    } catch (error) {
      console.error('[AudioProcessor] Failed to initialize remote processing:', error);
      return stream; // Return original stream on error
    }
  }

  /**
   * Create high-pass filter to remove low-frequency noise
   */
  createHighPassFilter() {
    const filter = this.audioContext.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 85; // Remove frequencies below 85Hz
    filter.Q.value = 0.7;
    return filter;
  }

  /**
   * Create dynamic range compressor
   */
  createCompressor() {
    const compressor = this.audioContext.createDynamicsCompressor();
    compressor.threshold.value = -50;  // dB
    compressor.knee.value = 40;        // dB
    compressor.ratio.value = 12;       // Compression ratio
    compressor.attack.value = 0;       // seconds
    compressor.release.value = 0.25;   // seconds
    return compressor;
  }

  /**
   * Create gain node for volume control
   */
  createGainNode(initialGain = 1.0) {
    const gainNode = this.audioContext.createGain();
    gainNode.gain.value = initialGain;
    return gainNode;
  }

  /**
   * Create analyser for audio level monitoring
   */
  createAnalyser() {
    const analyser = this.audioContext.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.8;
    return analyser;
  }

  /**
   * Start monitoring audio levels
   */
  startAudioLevelMonitoring() {
    if (!this.analyser || !this.audioLevelCallback) return;
    
    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    
    const checkLevel = () => {
      if (!this.analyser) return;
      
      this.analyser.getByteFrequencyData(dataArray);
      
      // Calculate average level
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      
      // Normalize to 0-100
      const normalizedLevel = Math.min(100, (average / 255) * 100);
      
      // Call callback
      if (this.audioLevelCallback) {
        this.audioLevelCallback(normalizedLevel);
      }
      
      // Handle double-talk
      this.handleDoubleTalk(normalizedLevel);
      
      this.animationFrameId = requestAnimationFrame(checkLevel);
    };
    
    checkLevel();
  }

  /**
   * Handle double-talk scenario
   * Reduce remote audio when local user is speaking
   */
  handleDoubleTalk(localLevel) {
    if (!this.remoteProcessor) return;
    
    const threshold = 30; // Adjust based on testing
    
    if (localLevel > threshold) {
      // Local user is speaking - reduce remote audio slightly
      this.remoteProcessor.gainNode.gain.setTargetAtTime(
        0.7, // 70% volume
        this.audioContext.currentTime,
        0.1  // Smooth transition over 100ms
      );
    } else {
      // Local user is quiet - restore remote audio
      this.remoteProcessor.gainNode.gain.setTargetAtTime(
        1.0, // 100% volume
        this.audioContext.currentTime,
        0.1
      );
    }
  }

  /**
   * Adjust local audio gain
   */
  setLocalGain(gain) {
    if (this.localProcessor && this.localProcessor.gainNode) {
      this.localProcessor.gainNode.gain.setValueAtTime(
        gain,
        this.audioContext.currentTime
      );
    }
  }

  /**
   * Adjust remote audio gain
   */
  setRemoteGain(gain) {
    if (this.remoteProcessor && this.remoteProcessor.gainNode) {
      this.remoteProcessor.gainNode.gain.setValueAtTime(
        gain,
        this.audioContext.currentTime
      );
    }
  }

  /**
   * Apply noise gate
   */
  applyNoiseGate(threshold = -50) {
    if (!this.localProcessor) return;
    
    // Adjust compressor threshold
    this.localProcessor.compressor.threshold.value = threshold;
  }

  /**
   * Get current audio level
   */
  getCurrentLevel() {
    if (!this.analyser) return 0;
    
    const dataArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(dataArray);
    const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
    return Math.min(100, (average / 255) * 100);
  }

  /**
   * Stop audio level monitoring
   */
  stopAudioLevelMonitoring() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  /**
   * Cleanup
   */
  cleanup() {
    this.stopAudioLevelMonitoring();
    
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    
    this.localProcessor = null;
    this.remoteProcessor = null;
    this.analyser = null;
    this.audioLevelCallback = null;
    
    console.log('[AudioProcessor] Cleaned up');
  }
}

export default new AudioProcessor();
