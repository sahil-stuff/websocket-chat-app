# File Management & Storage - Technical Architecture

## System Overview

The File Management system provides advanced file storage, organization, versioning, and sharing capabilities beyond basic message attachments.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ File Browser │  │ Upload UI    │  │ Preview      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   API Gateway Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Upload API   │  │ File API     │  │ Search API   │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Service Layer                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Storage      │  │ Version      │  │ Preview      │       │
│  │ Service      │  │ Control      │  │ Generator    │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Permission   │  │ Search       │  │ Analytics    │       │
│  │ Manager      │  │ Indexer      │  │ Service      │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                   Data Layer                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ MongoDB      │  │ S3/Cloudinary│  │ Elasticsearch│       │
│  │ (Metadata)   │  │ (Files)      │  │ (Search)     │       │
│  └──────────────┘  └──────────────┘  └──────────────┘       │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Storage Service

**Responsibilities**:
- File upload/download
- Storage management
- Quota enforcement
- CDN integration

**Key Methods**:
```javascript
class StorageService {
  async uploadFile(file, metadata)
  async downloadFile(fileId)
  async deleteFile(fileId)
  async getStorageUsage(userId)
  async enforceQuota(userId, fileSize)
  async generateSignedUrl(fileId, expiresIn)
}
```

### 2. Version Control

**Responsibilities**:
- Version tracking
- Version comparison
- Restore functionality
- Version cleanup

**Key Methods**:
```javascript
class VersionControl {
  async createVersion(fileId, newFile)
  async listVersions(fileId)
  async restoreVersion(fileId, versionId)
  async compareVersions(versionId1, versionId2)
  async cleanupOldVersions(fileId, keepCount)
}
```

### 3. Preview Generator

**Responsibilities**:
- Thumbnail generation
- Document preview
- Video thumbnails
- Image optimization

**Key Methods**:
```javascript
class PreviewGenerator {
  async generateThumbnail(fileId)
  async generatePDFPreview(fileId, pageNumber)
  async generateVideoThumbnail(fileId, timestamp)
  async optimizeImage(fileId, options)
}
```

## Data Flow

### File Upload Flow

```
1. Client selects file
   ↓
2. Check quota & permissions
   ↓
3. Generate upload URL (S3 presigned)
   ↓
4. Client uploads directly to S3
   ↓
5. S3 triggers webhook on completion
   ↓
6. Create file metadata in MongoDB
   ↓
7. Queue preview generation
   ↓
8. Index file for search
   ↓
9. Notify user of completion
```

## Scalability Considerations

### 1. Direct Upload to S3

```javascript
// Generate presigned URL for direct upload
async function getUploadUrl(fileName, fileType, fileSize) {
  // Check quota
  await enforceQuota(userId, fileSize);
  
  // Generate S3 presigned URL
  const key = `${userId}/${Date.now()}_${fileName}`;
  const url = await s3.getSignedUrl('putObject', {
    Bucket: process.env.S3_BUCKET,
    Key: key,
    ContentType: fileType,
    Expires: 3600
  });
  
  return { url, key };
}
```

### 2. Async Preview Generation

```javascript
// Queue preview generation
async function queuePreviewGeneration(fileId) {
  await previewQueue.add('generate', {
    fileId,
    priority: 'normal'
  });
}

// Worker processes previews
previewQueue.process('generate', async (job) => {
  const { fileId } = job.data;
  const file = await File.findById(fileId);
  
  const preview = await generatePreview(file);
  
  await File.findByIdAndUpdate(fileId, {
    previewUrl: preview.url,
    thumbnailUrl: preview.thumbnail,
    isProcessed: true
  });
});
```

## Security Considerations

### 1. Access Control

```javascript
async function canAccessFile(userId, fileId) {
  const file = await File.findById(fileId);
  
  // Owner can access
  if (file.owner.equals(userId)) return true;
  
  // Check if shared
  const shared = file.sharedWith.find(s => s.user.equals(userId));
  if (shared) return true;
  
  // Check folder permissions
  if (file.folder) {
    return await canAccessFolder(userId, file.folder);
  }
  
  return false;
}
```

### 2. Virus Scanning

```javascript
async function scanFile(fileId) {
  const file = await File.findById(fileId);
  
  // Use ClamAV or similar
  const result = await virusScanner.scan(file.url);
  
  if (result.infected) {
    await File.findByIdAndUpdate(fileId, {
      isInfected: true,
      quarantinedAt: new Date()
    });
    
    // Notify admin
    await notifyAdmin('Infected file detected', { fileId });
  }
}
```

## Performance Optimization

### 1. CDN Integration

```javascript
// Serve files through CDN
function getFileUrl(file) {
  if (file.isPublic) {
    return `${process.env.CDN_URL}/${file.key}`;
  }
  
  // Generate signed URL for private files
  return generateSignedUrl(file.key, 3600);
}
```

### 2. Lazy Loading

```javascript
// Load file list with pagination
async function listFiles(folderId, page = 1, limit = 50) {
  return await File.find({ folder: folderId })
    .select('name size mimeType thumbnailUrl createdAt')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
}
```

## Monitoring & Observability

### Key Metrics

```javascript
metrics.counter('files.uploaded', 1, { type: file.mimeType });
metrics.histogram('files.upload_size', file.size);
metrics.histogram('files.upload_duration', durationMs);
metrics.gauge('storage.used', totalBytes);
```

---

**Next Steps**: Review [Data Models](./data-models.md) for detailed schema definitions
