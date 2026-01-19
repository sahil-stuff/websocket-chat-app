import axios from 'axios';
import api from './api';

class UploadService {
  /**
   * Upload a single file
   * @param {File} file - The file to upload
   * @param {Object} options - Upload options
   * @returns {Promise} Upload response with file URL
   */
  async uploadFile(file, options = {}) {
    const {
      onProgress,
      type = 'general', // general, avatar, message, story, post
      compress = true,
    } = options;

    // Validate file
    const validation = this.validateFile(file, type);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Compress image if needed
    let fileToUpload = file;
    if (compress && file.type.startsWith('image/')) {
      fileToUpload = await this.compressImage(file);
    }

    // Create form data
    const formData = new FormData();
    formData.append('file', fileToUpload);
    formData.append('type', type);

    try {
      const response = await api.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress) {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            onProgress(percentCompleted);
          }
        },
      });

      return response.data;
    } catch (error) {
      console.error('Upload failed:', error);
      throw error;
    }
  }

  /**
   * Upload multiple files
   * @param {FileList|Array} files - Files to upload
   * @param {Object} options - Upload options
   * @returns {Promise} Array of upload responses
   */
  async uploadMultiple(files, options = {}) {
    const uploadPromises = Array.from(files).map((file) =>
      this.uploadFile(file, options)
    );

    try {
      return await Promise.all(uploadPromises);
    } catch (error) {
      console.error('Multiple upload failed:', error);
      throw error;
    }
  }

  /**
   * Validate file before upload
   * @param {File} file - File to validate
   * @param {string} type - Upload type
   * @returns {Object} Validation result
   */
  validateFile(file, type) {
    const limits = {
      avatar: {
        maxSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
      },
      message: {
        maxSize: 100 * 1024 * 1024, // 100MB
        allowedTypes: [
          'image/*',
          'video/*',
          'audio/*',
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
      },
      story: {
        maxSize: 50 * 1024 * 1024, // 50MB
        allowedTypes: ['image/*', 'video/*'],
      },
      post: {
        maxSize: 50 * 1024 * 1024, // 50MB
        allowedTypes: ['image/*', 'video/*'],
      },
      general: {
        maxSize: 100 * 1024 * 1024, // 100MB
        allowedTypes: ['*/*'],
      },
    };

    const limit = limits[type] || limits.general;

    // Check file size
    if (file.size > limit.maxSize) {
      return {
        valid: false,
        error: `File size exceeds ${this.formatBytes(limit.maxSize)}`,
      };
    }

    // Check file type
    const isAllowed = limit.allowedTypes.some((allowedType) => {
      if (allowedType === '*/*') return true;
      if (allowedType.endsWith('/*')) {
        const category = allowedType.split('/')[0];
        return file.type.startsWith(category + '/');
      }
      return file.type === allowedType;
    });

    if (!isAllowed) {
      return {
        valid: false,
        error: 'File type not allowed',
      };
    }

    return { valid: true };
  }

  /**
   * Compress image file
   * @param {File} file - Image file to compress
   * @param {number} maxWidth - Maximum width
   * @param {number} maxHeight - Maximum height
   * @param {number} quality - Compression quality (0-1)
   * @returns {Promise<File>} Compressed file
   */
  async compressImage(file, maxWidth = 1920, maxHeight = 1080, quality = 0.8) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);

      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target.result;

        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Calculate new dimensions
          if (width > height) {
            if (width > maxWidth) {
              height *= maxWidth / width;
              width = maxWidth;
            }
          } else {
            if (height > maxHeight) {
              width *= maxHeight / height;
              height = maxHeight;
            }
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          canvas.toBlob(
            (blob) => {
              const compressedFile = new File([blob], file.name, {
                type: file.type,
                lastModified: Date.now(),
              });
              resolve(compressedFile);
            },
            file.type,
            quality
          );
        };

        img.onerror = reject;
      };

      reader.onerror = reject;
    });
  }

  /**
   * Generate thumbnail from video
   * @param {File} videoFile - Video file
   * @returns {Promise<Blob>} Thumbnail blob
   */
  async generateVideoThumbnail(videoFile) {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.src = URL.createObjectURL(videoFile);

      video.onloadedmetadata = () => {
        video.currentTime = 1; // Capture frame at 1 second
      };

      video.onseeked = () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          URL.revokeObjectURL(video.src);
          resolve(blob);
        }, 'image/jpeg');
      };

      video.onerror = reject;
    });
  }

  /**
   * Format bytes to human-readable string
   * @param {number} bytes - Bytes to format
   * @returns {string} Formatted string
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * Get file type category
   * @param {string} mimeType - MIME type
   * @returns {string} Category (image, video, audio, document, other)
   */
  getFileCategory(mimeType) {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (
      mimeType.includes('pdf') ||
      mimeType.includes('document') ||
      mimeType.includes('sheet') ||
      mimeType.includes('text')
    ) {
      return 'document';
    }
    return 'other';
  }
}

export default new UploadService();
