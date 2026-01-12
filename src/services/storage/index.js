/**
 * Storage Service Interface
 * 
 * Abstract storage implementation that works with:
 * - Local filesystem (development/free tier)
 * - AWS S3
 * - Azure Blob Storage
 * - Google Cloud Storage
 * - Cloudflare R2
 */

const config = require('../config/platform');
const path = require('path');
const fs = require('fs').promises;

/**
 * Base Storage Interface
 */
class StorageInterface {
  async upload(file, options = {}) {
    throw new Error('upload() must be implemented');
  }

  async download(fileKey) {
    throw new Error('download() must be implemented');
  }

  async delete(fileKey) {
    throw new Error('delete() must be implemented');
  }

  async getUrl(fileKey, options = {}) {
    throw new Error('getUrl() must be implemented');
  }

  async exists(fileKey) {
    throw new Error('exists() must be implemented');
  }
}

/**
 * Local Filesystem Storage (Development/Free Tier)
 */
class LocalStorage extends StorageInterface {
  constructor() {
    super();
    this.basePath = config.services.storage.options.local.path;
    this._ensureDirectory();
  }

  async _ensureDirectory() {
    try {
      await fs.mkdir(this.basePath, { recursive: true });
    } catch (error) {
      console.error('Failed to create upload directory:', error);
    }
  }

  async upload(file, options = {}) {
    const { filename, folder = '' } = options;
    const uploadPath = path.join(this.basePath, folder);
    
    await fs.mkdir(uploadPath, { recursive: true });
    
    const finalFilename = filename || `${Date.now()}_${file.originalname}`;
    const filePath = path.join(uploadPath, finalFilename);
    
    await fs.writeFile(filePath, file.buffer);
    
    return {
      key: path.join(folder, finalFilename),
      url: `/uploads/${folder}/${finalFilename}`,
      size: file.buffer.length
    };
  }

  async download(fileKey) {
    const filePath = path.join(this.basePath, fileKey);
    return await fs.readFile(filePath);
  }

  async delete(fileKey) {
    const filePath = path.join(this.basePath, fileKey);
    try {
      await fs.unlink(filePath);
      return true;
    } catch (error) {
      return false;
    }
  }

  async getUrl(fileKey, options = {}) {
    // For local storage, return relative URL
    return `/uploads/${fileKey}`;
  }

  async exists(fileKey) {
    const filePath = path.join(this.basePath, fileKey);
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * AWS S3 Storage
 */
class S3Storage extends StorageInterface {
  constructor() {
    super();
    this.s3 = null;
    this.bucket = config.services.storage.options.s3.bucket;
    this._initialize();
  }

  async _initialize() {
    try {
      const AWS = require('aws-sdk');
      this.s3 = new AWS.S3({
        region: config.services.storage.options.s3.region,
        accessKeyId: config.services.storage.options.s3.accessKeyId,
        secretAccessKey: config.services.storage.options.s3.secretAccessKey
      });
    } catch (error) {
      console.warn('AWS SDK not installed. Run: npm install aws-sdk');
    }
  }

  async upload(file, options = {}) {
    if (!this.s3) throw new Error('AWS S3 not available');

    const { filename, folder = '', contentType } = options;
    const key = folder ? `${folder}/${filename}` : filename;

    const params = {
      Bucket: this.bucket,
      Key: key,
      Body: file.buffer,
      ContentType: contentType || file.mimetype,
      ACL: 'public-read'
    };

    const result = await this.s3.upload(params).promise();

    return {
      key: key,
      url: result.Location,
      size: file.buffer.length
    };
  }

  async download(fileKey) {
    const params = {
      Bucket: this.bucket,
      Key: fileKey
    };

    const result = await this.s3.getObject(params).promise();
    return result.Body;
  }

  async delete(fileKey) {
    const params = {
      Bucket: this.bucket,
      Key: fileKey
    };

    try {
      await this.s3.deleteObject(params).promise();
      return true;
    } catch (error) {
      return false;
    }
  }

  async getUrl(fileKey, options = {}) {
    const { expiresIn = 3600 } = options;

    // If public, return direct URL
    if (!options.signed) {
      return `https://${this.bucket}.s3.amazonaws.com/${fileKey}`;
    }

    // Return signed URL
    const params = {
      Bucket: this.bucket,
      Key: fileKey,
      Expires: expiresIn
    };

    return this.s3.getSignedUrl('getObject', params);
  }

  async exists(fileKey) {
    const params = {
      Bucket: this.bucket,
      Key: fileKey
    };

    try {
      await this.s3.headObject(params).promise();
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Azure Blob Storage
 */
class AzureBlobStorage extends StorageInterface {
  constructor() {
    super();
    this.blobService = null;
    this.container = config.services.storage.options.azure.container;
    this._initialize();
  }

  async _initialize() {
    try {
      const { BlobServiceClient } = require('@azure/storage-blob');
      const account = config.services.storage.options.azure.account;
      const key = config.services.storage.options.azure.key;
      
      const connectionString = `DefaultEndpointsProtocol=https;AccountName=${account};AccountKey=${key};EndpointSuffix=core.windows.net`;
      this.blobService = BlobServiceClient.fromConnectionString(connectionString);
    } catch (error) {
      console.warn('Azure Storage SDK not installed. Run: npm install @azure/storage-blob');
    }
  }

  async upload(file, options = {}) {
    if (!this.blobService) throw new Error('Azure Blob Storage not available');

    const { filename, folder = '' } = options;
    const blobName = folder ? `${folder}/${filename}` : filename;

    const containerClient = this.blobService.getContainerClient(this.container);
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    await blockBlobClient.upload(file.buffer, file.buffer.length);

    return {
      key: blobName,
      url: blockBlobClient.url,
      size: file.buffer.length
    };
  }

  async download(fileKey) {
    const containerClient = this.blobService.getContainerClient(this.container);
    const blockBlobClient = containerClient.getBlockBlobClient(fileKey);
    
    const downloadResponse = await blockBlobClient.download(0);
    return downloadResponse.readableStreamBody;
  }

  async delete(fileKey) {
    const containerClient = this.blobService.getContainerClient(this.container);
    const blockBlobClient = containerClient.getBlockBlobClient(fileKey);
    
    try {
      await blockBlobClient.delete();
      return true;
    } catch {
      return false;
    }
  }

  async getUrl(fileKey, options = {}) {
    const containerClient = this.blobService.getContainerClient(this.container);
    const blockBlobClient = containerClient.getBlockBlobClient(fileKey);
    return blockBlobClient.url;
  }

  async exists(fileKey) {
    const containerClient = this.blobService.getContainerClient(this.container);
    const blockBlobClient = containerClient.getBlockBlobClient(fileKey);
    
    try {
      await blockBlobClient.getProperties();
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Storage Service Factory
 */
function createStorageService() {
  const provider = config.services.storage.provider;

  switch (provider) {
    case 's3':
      return new S3Storage();
    case 'azure':
      return new AzureBlobStorage();
    case 'local':
    default:
      return new LocalStorage();
  }
}

// Singleton instance
let storageService = null;

module.exports = {
  getStorageService: () => {
    if (!storageService) {
      storageService = createStorageService();
    }
    return storageService;
  },
  StorageInterface
};
