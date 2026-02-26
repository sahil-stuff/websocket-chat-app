/**
 * Audio Manager Utility
 * 
 * Manages audio playback for WebRTC streams
 * Handles audio element creation, playback, and cleanup
 */

class AudioManager {
  constructor() {
    this.audioElements = new Map();
  }

  /**
   * Play audio stream for a user
   * @param {string} userId - User ID
   * @param {MediaStream} stream - Audio stream
   * @returns {HTMLAudioElement} Audio element
   */
  playStream(userId, stream) {
    console.log('[AudioManager] 🔊 playStream called:', {
      userId,
      streamId: stream.id,
      audioTracks: stream.getAudioTracks().map(t => ({
        id: t.id,
        enabled: t.enabled,
        muted: t.muted,
        readyState: t.readyState,
        label: t.label
      }))
    });

    // Remove existing audio element if any
    this.stopStream(userId);

    // Create new audio element
    const audio = new Audio();
    audio.srcObject = stream;
    audio.autoplay = true;
    audio.volume = 1.0;
    audio.muted = false; // Ensure not muted

    // Add to DOM to help with autoplay (hidden)
    audio.style.display = 'none';
    document.body.appendChild(audio);

    // Store reference
    this.audioElements.set(userId, audio);

    console.log('[AudioManager] Audio element created:', {
      userId,
      srcObject: audio.srcObject !== null,
      autoplay: audio.autoplay,
      volume: audio.volume,
      muted: audio.muted
    });

    // Play audio (handle autoplay restrictions)
    const playPromise = audio.play();
    
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          console.log('[AudioManager] ✅ Audio playing successfully for user:', userId);
          console.log('[AudioManager] Audio state:', {
            paused: audio.paused,
            currentTime: audio.currentTime,
            volume: audio.volume,
            muted: audio.muted
          });
        })
        .catch(err => {
          console.error('[AudioManager] ❌ Error playing audio for user:', userId, err);
          console.error('[AudioManager] Error details:', {
            name: err.name,
            message: err.message,
            audioState: {
              paused: audio.paused,
              readyState: audio.readyState,
              networkState: audio.networkState,
              srcObject: audio.srcObject !== null
            }
          });
          
          // Try to play on next user interaction
          const retryPlay = () => {
            console.log('[AudioManager] 🔄 Retrying audio playback for user:', userId);
            audio.play()
              .then(() => console.log('[AudioManager] ✅ Retry successful for:', userId))
              .catch(e => console.error('[AudioManager] ❌ Retry failed for:', userId, e));
            document.removeEventListener('click', retryPlay);
            document.removeEventListener('touchstart', retryPlay);
          };
          document.addEventListener('click', retryPlay, { once: true });
          document.addEventListener('touchstart', retryPlay, { once: true });
        });
    }

    return audio;
  }

  /**
   * Stop audio stream for a user
   * @param {string} userId - User ID
   */
  stopStream(userId) {
    const audio = this.audioElements.get(userId);
    if (audio) {
      console.log('[AudioManager] 🛑 Stopping audio stream for user:', userId);
      audio.pause();
      audio.srcObject = null;
      // Remove from DOM if it was added
      if (audio.parentNode) {
        audio.parentNode.removeChild(audio);
      }
      this.audioElements.delete(userId);
    }
  }

  /**
   * Set volume for a user's audio
   * @param {string} userId - User ID
   * @param {number} volume - Volume level (0-1)
   */
  setVolume(userId, volume) {
    const audio = this.audioElements.get(userId);
    if (audio) {
      audio.volume = Math.max(0, Math.min(1, volume));
    }
  }

  /**
   * Mute/unmute a user's audio
   * @param {string} userId - User ID
   * @param {boolean} muted - Mute state
   */
  setMuted(userId, muted) {
    const audio = this.audioElements.get(userId);
    if (audio) {
      audio.muted = muted;
    }
  }

  /**
   * Get audio element for a user
   * @param {string} userId - User ID
   * @returns {HTMLAudioElement|undefined} Audio element
   */
  getAudioElement(userId) {
    return this.audioElements.get(userId);
  }

  /**
   * Stop all audio streams
   */
  stopAll() {
    this.audioElements.forEach((audio, userId) => {
      this.stopStream(userId);
    });
  }

  /**
   * Get all active user IDs
   * @returns {string[]} Array of user IDs
   */
  getActiveUsers() {
    return Array.from(this.audioElements.keys());
  }
}

// Export singleton instance
export default new AudioManager();
