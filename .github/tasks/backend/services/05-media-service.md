# Media Service Migration Tasks

**Category:** Backend > Services > Media
**Total Tasks:** 180
**Priority:** HIGH
**Assigned Agent:** Agent Team 12
**Estimated Time:** 10 hours

---

## File Creation Tasks (12 tasks)

- [ ] Create `/src/services/mediaService.js` file
- [ ] Set up required imports (multer, sharp, ffmpeg, AWS S3/Cloudinary)
- [ ] Define service class or exported functions structure
- [ ] Add error handling utilities
- [ ] Add configuration imports (storage credentials)
- [ ] Add JSDoc documentation header
- [ ] Create service test setup file
- [ ] Set up logging utilities
- [ ] Add image processing utilities
- [ ] Add video processing utilities
- [ ] Add file validation utilities
- [ ] Add cloud storage SDK integration

## Image Processing Services (45 tasks)

### Upload Image (12 tasks)
- [ ] Implement `uploadImage` service function
- [ ] Validate image file type (jpg, png, gif, webp)
- [ ] Validate image size (max 10MB)
- [ ] Generate unique filename
- [ ] Extract image metadata (dimensions, format)
- [ ] Compress image if needed (quality 85%)
- [ ] Convert to WebP for better compression
- [ ] Upload original to cloud storage
- [ ] Generate CDN URL
- [ ] Store metadata in database
- [ ] Return image URL and metadata
- [ ] Handle upload errors

### Generate Image Thumbnails (10 tasks)
- [ ] Implement `generateImageThumbnail` service
- [ ] Resize to specified dimensions
- [ ] Maintain aspect ratio
- [ ] Add crop option (center, smart crop)
- [ ] Generate multiple sizes (small, medium, large)
- [ ] Optimize for web
- [ ] Upload thumbnails to storage
- [ ] Return thumbnail URLs
- [ ] Cache thumbnails
- [ ] Handle processing errors

### Image Manipulation (10 tasks)
- [ ] Implement `applyImageFilter` service
- [ ] Support filters (grayscale, sepia, blur, etc.)
- [ ] Adjust brightness/contrast
- [ ] Apply saturation changes
- [ ] Rotate image
- [ ] Flip/mirror image
- [ ] Add watermark
- [ ] Crop to specific dimensions
- [ ] Upload processed image
- [ ] Return processed image URL

### Image Optimization (8 tasks)
- [ ] Implement `optimizeImage` service
- [ ] Auto-detect optimal format
- [ ] Progressive JPEG encoding
- [ ] Strip metadata (EXIF) for privacy
- [ ] Lossy compression with quality control
- [ ] Resize to max dimensions if too large
- [ ] Upload optimized version
- [ ] Return optimized URL

### Delete Image (5 tasks)
- [ ] Implement `deleteImage` service
- [ ] Delete from cloud storage
- [ ] Delete all thumbnails
- [ ] Remove from database
- [ ] Return success response

## Video Processing Services (50 tasks)

### Upload Video (15 tasks)
- [ ] Implement `uploadVideo` service function
- [ ] Validate video file type (mp4, mov, webm, avi)
- [ ] Validate video size (max 100MB)
- [ ] Generate unique filename
- [ ] Extract video metadata (duration, resolution, codec)
- [ ] Validate video duration (max 10 min for posts, 30s for stories)
- [ ] Check video codec compatibility
- [ ] Upload original to cloud storage
- [ ] Queue for transcoding if needed
- [ ] Generate streaming manifest
- [ ] Store metadata in database
- [ ] Return video URL and metadata
- [ ] Handle upload errors
- [ ] Support resumable uploads
- [ ] Add progress tracking

### Transcode Video (15 tasks)
- [ ] Implement `transcodeVideo` service
- [ ] Use FFmpeg for transcoding
- [ ] Convert to H.264 codec
- [ ] Output MP4 container
- [ ] Generate multiple quality levels (360p, 720p, 1080p)
- [ ] Maintain aspect ratio
- [ ] Set appropriate bitrate
- [ ] Optimize for streaming
- [ ] Extract audio track separately
- [ ] Upload transcoded versions
- [ ] Update video metadata
- [ ] Clean up temporary files
- [ ] Handle transcoding errors
- [ ] Add progress callbacks
- [ ] Return transcoded URLs

### Generate Video Thumbnail (10 tasks)
- [ ] Implement `generateVideoThumbnail` service
- [ ] Extract frame at specific timestamp (middle of video)
- [ ] Generate thumbnail image
- [ ] Resize to standard dimensions
- [ ] Upload thumbnail to storage
- [ ] Generate animated GIF preview (first 3 seconds)
- [ ] Upload GIF preview
- [ ] Return thumbnail and preview URLs
- [ ] Handle extraction errors
- [ ] Cache thumbnails

### Video Optimization (5 tasks)
- [ ] Implement `optimizeVideo` service
- [ ] Compress video with quality balance
- [ ] Remove audio if silent
- [ ] Adjust resolution if too high
- [ ] Return optimized video

### Delete Video (5 tasks)
- [ ] Implement `deleteVideo` service
- [ ] Delete all quality versions
- [ ] Delete thumbnails and previews
- [ ] Remove from database
- [ ] Return success response

## Audio Processing Services (25 tasks)

### Upload Audio (10 tasks)
- [ ] Implement `uploadAudio` service function
- [ ] Validate audio file type (mp3, wav, ogg, m4a)
- [ ] Validate audio size (max 20MB)
- [ ] Extract audio metadata (duration, bitrate, format)
- [ ] Generate unique filename
- [ ] Upload to cloud storage
- [ ] Store metadata
- [ ] Return audio URL
- [ ] Handle upload errors
- [ ] Add virus scanning

### Transcode Audio (8 tasks)
- [ ] Implement `transcodeAudio` service
- [ ] Convert to MP3 or AAC
- [ ] Set bitrate (128kbps for voice, 320kbps for music)
- [ ] Normalize audio levels
- [ ] Upload transcoded audio
- [ ] Update metadata
- [ ] Clean up temporary files
- [ ] Return transcoded URL

### Generate Audio Waveform (5 tasks)
- [ ] Implement `generateAudioWaveform` service
- [ ] Extract audio waveform data
- [ ] Generate waveform image/SVG
- [ ] Upload waveform visualization
- [ ] Return waveform URL

### Delete Audio (2 tasks)
- [ ] Implement `deleteAudio` service
- [ ] Delete from storage and database

## File Upload Services (20 tasks)

### Upload Generic File (10 tasks)
- [ ] Implement `uploadFile` service function
- [ ] Validate file type (documents: pdf, docx, xlsx, etc.)
- [ ] Validate file size (max 50MB)
- [ ] Scan for viruses
- [ ] Generate unique filename
- [ ] Extract file metadata
- [ ] Upload to cloud storage
- [ ] Store metadata
- [ ] Return file URL
- [ ] Handle upload errors

### Generate File Preview (5 tasks)
- [ ] Implement `generateFilePreview` service
- [ ] Generate thumbnail for documents
- [ ] Extract text for indexing
- [ ] Return preview data
- [ ] Handle unsupported types

### Delete File (5 tasks)
- [ ] Implement `deleteFile` service
- [ ] Delete from cloud storage
- [ ] Remove previews
- [ ] Remove from database
- [ ] Return success response

## Storage Management Services (15 tasks)

### Get Storage Stats (5 tasks)
- [ ] Implement `getUserStorageStats` service
- [ ] Calculate total storage used by user
- [ ] Break down by media type
- [ ] Compare with storage quota
- [ ] Return statistics

### Generate Signed URL (5 tasks)
- [ ] Implement `generateSignedURL` service
- [ ] Create temporary signed URL for private media
- [ ] Set expiration time (1 hour)
- [ ] Return signed URL
- [ ] Handle errors

### Clean Up Orphaned Files (5 tasks)
- [ ] Implement `cleanupOrphanedFiles` cron job
- [ ] Find files not referenced in database
- [ ] Delete orphaned files from storage
- [ ] Log cleanup results
- [ ] Return cleanup summary

## CDN & Caching (8 tasks)

### Purge CDN Cache (4 tasks)
- [ ] Implement `purgeCDNCache` service
- [ ] Invalidate CDN cache for specific URLs
- [ ] Support wildcard invalidation
- [ ] Return success response

### Set Cache Headers (4 tasks)
- [ ] Implement `setCacheHeaders` utility
- [ ] Set appropriate Cache-Control headers
- [ ] Set ETag for cache validation
- [ ] Return headers object

---

**Last Updated:** January 8, 2026
**Status:** Not Started
**Depends On:** Cloud Storage Configuration (AWS S3/Cloudinary), FFmpeg Setup
