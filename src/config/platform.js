/**
 * Platform Configuration Manager
 * 
 * Provides abstraction for different deployment platforms
 * Supports: Render, AWS, Azure, GCP, Vercel, DigitalOcean
 */

const path = require('path');

// Platform detection
const PLATFORM = process.env.DEPLOYMENT_PLATFORM || 'render';
const NODE_ENV = process.env.NODE_ENV || 'development';

/**
 * Base configuration - applies to all platforms
 */
const baseConfig = {
  app: {
    name: 'WebSocket Chat',
    version: '1.0.0',
    port: process.env.PORT || 3000,
    env: NODE_ENV,
    platform: PLATFORM
  },

  database: {
    uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-chat',
    options: {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    }
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    expiresIn: '7d',
    refreshExpiresIn: '30d'
  },

  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
  },

  upload: {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'video/mp4'],
    destination: process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads')
  }
};

/**
 * Platform-specific configurations
 */
const platformConfigs = {
  // Render.com configuration
  render: {
    server: {
      keepAliveTimeout: 65000, // Render requires 65s+
      headersTimeout: 66000
    },
    staticServing: true, // Serve React build from same server
    autoMigrate: true, // Run migrations on deploy
    healthCheck: '/health'
  },

  // AWS configuration
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    s3: {
      bucket: process.env.AWS_S3_BUCKET,
      region: process.env.AWS_REGION
    },
    sqs: {
      queueUrl: process.env.AWS_SQS_QUEUE_URL
    },
    elasticache: {
      endpoint: process.env.AWS_REDIS_ENDPOINT
    },
    cloudwatch: {
      enabled: true,
      namespace: 'WebSocketChat'
    }
  },

  // Azure configuration
  azure: {
    region: process.env.AZURE_REGION || 'eastus',
    storage: {
      account: process.env.AZURE_STORAGE_ACCOUNT,
      container: process.env.AZURE_STORAGE_CONTAINER
    },
    servicebus: {
      connectionString: process.env.AZURE_SERVICEBUS_CONNECTION
    },
    redis: {
      host: process.env.AZURE_REDIS_HOST,
      port: process.env.AZURE_REDIS_PORT,
      password: process.env.AZURE_REDIS_PASSWORD
    }
  },

  // Google Cloud Platform configuration
  gcp: {
    projectId: process.env.GCP_PROJECT_ID,
    region: process.env.GCP_REGION || 'us-central1',
    storage: {
      bucket: process.env.GCP_STORAGE_BUCKET
    },
    pubsub: {
      topic: process.env.GCP_PUBSUB_TOPIC
    },
    memorystore: {
      host: process.env.GCP_REDIS_HOST,
      port: process.env.GCP_REDIS_PORT
    }
  },

  // Vercel configuration
  vercel: {
    serverless: true,
    regions: ['iad1'], // Closest to your users
    maxDuration: 10, // Free tier: 10s, Pro: 60s
    storage: {
      provider: 'vercel-blob',
      token: process.env.BLOB_READ_WRITE_TOKEN
    },
    kv: {
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN
    }
  },

  // DigitalOcean configuration
  digitalocean: {
    spaces: {
      endpoint: process.env.DO_SPACES_ENDPOINT,
      bucket: process.env.DO_SPACES_BUCKET,
      key: process.env.DO_SPACES_KEY,
      secret: process.env.DO_SPACES_SECRET
    },
    redis: {
      host: process.env.DO_REDIS_HOST,
      port: process.env.DO_REDIS_PORT,
      password: process.env.DO_REDIS_PASSWORD
    }
  },

  // Development/Local configuration
  development: {
    debug: true,
    hotReload: true,
    verboseLogging: true
  }
};

/**
 * Service provider configurations
 */
const serviceConfigs = {
  queue: {
    provider: process.env.QUEUE_PROVIDER || 'memory',
    options: {
      memory: {
        // In-memory queue (development only)
        enabled: true
      },
      bullmq: {
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: process.env.REDIS_PORT || 6379,
          password: process.env.REDIS_PASSWORD
        }
      },
      sqs: {
        region: process.env.AWS_REGION,
        queueUrl: process.env.AWS_SQS_QUEUE_URL
      },
      servicebus: {
        connectionString: process.env.AZURE_SERVICEBUS_CONNECTION
      }
    }
  },

  storage: {
    provider: process.env.STORAGE_PROVIDER || 'local',
    options: {
      local: {
        path: path.join(__dirname, '../../uploads')
      },
      s3: {
        bucket: process.env.AWS_S3_BUCKET,
        region: process.env.AWS_REGION,
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
      },
      azure: {
        account: process.env.AZURE_STORAGE_ACCOUNT,
        key: process.env.AZURE_STORAGE_KEY,
        container: process.env.AZURE_STORAGE_CONTAINER
      },
      gcs: {
        projectId: process.env.GCP_PROJECT_ID,
        bucket: process.env.GCP_STORAGE_BUCKET,
        keyFilename: process.env.GCP_KEY_FILE
      }
    }
  },

  cache: {
    provider: process.env.CACHE_PROVIDER || 'memory',
    options: {
      memory: {
        max: 100,
        ttl: 3600 // 1 hour
      },
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: process.env.REDIS_PORT || 6379,
        password: process.env.REDIS_PASSWORD,
        db: 0,
        keyPrefix: 'websocket-chat:'
      }
    }
  },

  email: {
    provider: process.env.EMAIL_PROVIDER || 'smtp',
    options: {
      smtp: {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: process.env.SMTP_PORT || 587,
        auth: {
          user: (process.env.EMAIL_USER || '').trim().replace(/^["']|["']$/g, ''),
          pass: (process.env.EMAIL_PASSWORD || '').trim().replace(/^["']|["']$/g, '')
        }
      },
      sendgrid: {
        apiKey: process.env.SENDGRID_API_KEY
      },
      ses: {
        region: process.env.AWS_REGION,
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
      },
      mailgun: {
        apiKey: process.env.MAILGUN_API_KEY,
        domain: process.env.MAILGUN_DOMAIN
      }
    }
  }
};

/**
 * Merge configurations based on platform and environment
 */
const config = {
  ...baseConfig,
  platform: platformConfigs[PLATFORM] || platformConfigs.render,
  services: serviceConfigs
};

/**
 * Configuration validation
 */
function validateConfig() {
  const errors = [];

  // Required for all platforms
  if (!config.database.uri) {
    errors.push('MONGODB_URI is required');
  }

  // Platform-specific validation
  if (PLATFORM === 'aws' && !process.env.AWS_REGION) {
    errors.push('AWS_REGION is required for AWS deployment');
  }

  if (errors.length > 0) {
    console.error('Configuration errors:', errors);
    if (NODE_ENV === 'production') {
      throw new Error(`Invalid configuration: ${errors.join(', ')}`);
    }
  }

  return errors.length === 0;
}

/**
 * Get platform-specific feature flags
 */
function getFeatureFlags() {
  return {
    websockets: true,
    fileUploads: true,
    emailNotifications: !!process.env.EMAIL_USER,
    pushNotifications: false, // TODO: Implement
    videoChat: true,
    communities: true,
    
    // Platform capabilities
    autoScaling: ['aws', 'azure', 'gcp'].includes(PLATFORM),
    cdn: ['aws', 'azure', 'gcp', 'vercel'].includes(PLATFORM),
    serverless: PLATFORM === 'vercel',
    containerized: ['aws', 'azure', 'gcp'].includes(PLATFORM)
  };
}

module.exports = {
  ...config,
  validate: validateConfig,
  getFeatureFlags,
  isPlatform: (platform) => PLATFORM === platform,
  isProduction: () => NODE_ENV === 'production',
  isDevelopment: () => NODE_ENV === 'development',
  getPlatform: () => PLATFORM
};
