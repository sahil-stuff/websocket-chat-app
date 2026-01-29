# File Management & Storage - Data Models

## Overview

This document defines the MongoDB schemas for File Management, including files, folders, versions, and permissions.

## File Model

```javascript
const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
    // ===== BASIC FIELDS =====
    name: {
        type: String,
        required: [true, 'File name is required'],
        trim: true,
        maxlength: [255, 'File name too long']
    },
    
    originalName: {
        type: String,
        required: true
    },
    
    // ===== OWNERSHIP =====
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    // ===== STORAGE =====
    path: {
        type: String,
        required: true
    },
    
    url: {
        type: String,
        required: true
    },
    
    key: {
        type: String,
        required: true,
        unique: true,
        index: true
    },
    
    // ===== METADATA =====
    size: {
        type: Number,
        required: true,
        min: 0
    },
    
    mimeType: {
        type: String,
        required: true
    },
    
    extension: {
        type: String,
        lowercase: true
    },
    
    hash: {
        type: String,
        index: true
    },
    
    // ===== ORGANIZATION =====
    folder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Folder',
        default: null,
        index: true
    },
    
    tags: [{
        type: String,
        lowercase: true,
        trim: true
    }],
    
    // ===== VERSIONING =====
    version: {
        type: Number,
        default: 1,
        min: 1
    },
    
    previousVersions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'FileVersion'
    }],
    
    // ===== SHARING =====
    isPublic: {
        type: Boolean,
        default: false,
        index: true
    },
    
    sharedWith: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        permission: {
            type: String,
            enum: ['view', 'edit', 'admin'],
            default: 'view'
        },
        sharedAt: {
            type: Date,
            default: Date.now
        }
    }],
    
    shareLink: {
        token: String,
        expiresAt: Date,
        password: String,
        maxDownloads: Number,
        downloadCount: {
            type: Number,
            default: 0
        }
    },
    
    // ===== PROCESSING =====
    thumbnailUrl: {
        type: String,
        default: null
    },
    
    previewUrl: {
        type: String,
        default: null
    },
    
    isProcessed: {
        type: Boolean,
        default: false,
        index: true
    },
    
    processingError: {
        type: String,
        default: null
    },
    
    // ===== MEDIA METADATA =====
    dimensions: {
        width: Number,
        height: Number
    },
    
    duration: {
        type: Number, // seconds
        default: null
    },
    
    // ===== STATISTICS =====
    downloads: {
        type: Number,
        default: 0,
        min: 0
    },
    
    views: {
        type: Number,
        default: 0,
        min: 0
    },
    
    lastAccessedAt: {
        type: Date,
        default: null
    },
    
    // ===== STATUS =====
    isDeleted: {
        type: Boolean,
        default: false,
        index: true
    },
    
    deletedAt: {
        type: Date,
        default: null
    },
    
    isInfected: {
        type: Boolean,
        default: false,
        index: true
    },
    
    quarantinedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// ===== INDEXES =====
fileSchema.index({ owner: 1, isDeleted: 0 });
fileSchema.index({ tenant: 1, isDeleted: 0 });
fileSchema.index({ folder: 1, isDeleted: 0 });
fileSchema.index({ mimeType: 1 });
fileSchema.index({ name: 'text', tags: 'text' });

// ===== VIRTUALS =====
fileSchema.virtual('sizeFormatted').get(function() {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (this.size === 0) return '0 Bytes';
    const i = Math.floor(Math.log(this.size) / Math.log(1024));
    return Math.round(this.size / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
});

// ===== INSTANCE METHODS =====

fileSchema.methods.addVersion = async function(newFileData) {
    const FileVersion = mongoose.model('FileVersion');
    
    // Create version from current file
    const version = await FileVersion.create({
        file: this._id,
        version: this.version,
        url: this.url,
        size: this.size,
        uploadedBy: this.owner
    });
    
    // Update current file
    this.previousVersions.push(version._id);
    this.version += 1;
    this.url = newFileData.url;
    this.size = newFileData.size;
    this.hash = newFileData.hash;
    
    await this.save();
    return this;
};

fileSchema.methods.share = async function(userId, permission = 'view') {
    const existing = this.sharedWith.find(s => s.user.equals(userId));
    
    if (existing) {
        existing.permission = permission;
    } else {
        this.sharedWith.push({
            user: userId,
            permission,
            sharedAt: new Date()
        });
    }
    
    await this.save();
    return this;
};

fileSchema.methods.generateShareLink = async function(options = {}) {
    const crypto = require('crypto');
    
    this.shareLink = {
        token: crypto.randomBytes(32).toString('hex'),
        expiresAt: options.expiresAt || null,
        password: options.password || null,
        maxDownloads: options.maxDownloads || null,
        downloadCount: 0
    };
    
    await this.save();
    return this.shareLink.token;
};

fileSchema.methods.softDelete = async function() {
    this.isDeleted = true;
    this.deletedAt = new Date();
    await this.save();
    return this;
};

// ===== STATIC METHODS =====

fileSchema.statics.getUserFiles = function(userId, folderId = null) {
    return this.find({
        owner: userId,
        folder: folderId,
        isDeleted: false
    }).sort({ createdAt: -1 });
};

fileSchema.statics.searchFiles = function(userId, query) {
    return this.find({
        $text: { $search: query },
        owner: userId,
        isDeleted: false
    }, {
        score: { $meta: 'textScore' }
    }).sort({ score: { $meta: 'textScore' } });
};

const File = mongoose.model('File', fileSchema);

module.exports = File;
```

## Folder Model

```javascript
const folderSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Folder name is required'],
        trim: true,
        maxlength: [255, 'Folder name too long']
    },
    
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    
    tenant: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tenant',
        required: true,
        index: true
    },
    
    parent: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Folder',
        default: null,
        index: true
    },
    
    path: {
        type: String,
        required: true
    },
    
    // Sharing
    isShared: {
        type: Boolean,
        default: false,
        index: true
    },
    
    sharedWith: [{
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        },
        permission: {
            type: String,
            enum: ['view', 'edit', 'admin'],
            default: 'view'
        }
    }],
    
    // Statistics
    fileCount: {
        type: Number,
        default: 0,
        min: 0
    },
    
    totalSize: {
        type: Number,
        default: 0,
        min: 0
    },
    
    // Status
    isDeleted: {
        type: Boolean,
        default: false,
        index: true
    },
    
    deletedAt: {
        type: Date,
        default: null
    }
}, {
    timestamps: true
});

folderSchema.index({ owner: 1, parent: 1, isDeleted: 0 });
folderSchema.index({ tenant: 1, isDeleted: 0 });

const Folder = mongoose.model('Folder', folderSchema);

module.exports = Folder;
```

## FileVersion Model

```javascript
const fileVersionSchema = new mongoose.Schema({
    file: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'File',
        required: true,
        index: true
    },
    
    version: {
        type: Number,
        required: true,
        min: 1
    },
    
    url: {
        type: String,
        required: true
    },
    
    size: {
        type: Number,
        required: true,
        min: 0
    },
    
    hash: {
        type: String
    },
    
    uploadedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    
    changeDescription: {
        type: String,
        maxlength: [500, 'Description too long']
    },
    
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: false
});

fileVersionSchema.index({ file: 1, version: -1 });

const FileVersion = mongoose.model('FileVersion', fileVersionSchema);

module.exports = FileVersion;
```

## Relationships

```
User ──< owns >── File
User ──< owns >── Folder
Folder ──< contains >── File
Folder ──< contains >── Folder (nested)
File ──< has >── FileVersion
```

## Migration Strategy

```javascript
// Add to User model
storage: {
    used: {
        type: Number,
        default: 0,
        min: 0
    },
    limit: {
        type: Number,
        default: 1073741824 // 1GB in bytes
    }
}
```

---

**Next Steps**: Review [API Specification](./api-spec.md) for endpoint definitions
