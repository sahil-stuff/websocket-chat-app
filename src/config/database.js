/**
 * Database Configuration and Optimization
 * 
 * MongoDB connection setup with performance optimizations
 * 
 * @module config/database
 */

const mongoose = require('mongoose');
const dns = require('dns');

// Force DNS servers to Google / Cloudflare if system DNS returns ESERVFAIL on Atlas SRV lookup
try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4']);
} catch (dnsErr) {
  console.warn('Could not set custom DNS servers:', dnsErr.message);
}

/**
 * MongoDB connection options
 */
const options = {
    // Connection pool settings
    maxPoolSize: 10,
    minPoolSize: 2,
    socketTimeoutMS: 45000,
    serverSelectionTimeoutMS: 30000, // Increased for MongoDB Atlas connection stability
    connectTimeoutMS: 30000,
    family: 4, // Force IPv4 to prevent ECONNRESET issues on Node.js / Linux dual-stack DNS
    
    // Performance optimizations
    autoIndex: process.env.NODE_ENV !== 'production', // Disable in production
    autoCreate: true,
    
    // Monitoring
    monitorCommands: process.env.NODE_ENV === 'development'
};

/**
 * Connect to MongoDB
 */
const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/websocket-app', options);
        
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        
        // Set up connection event listeners
        mongoose.connection.on('error', (err) => {
            console.error('MongoDB connection error:', err);
        });
        
        mongoose.connection.on('disconnected', () => {
            console.warn('MongoDB disconnected. Attempting to reconnect...');
        });
        
        mongoose.connection.on('reconnected', () => {
            console.log('MongoDB reconnected');
        });
        
        // Graceful shutdown
        process.on('SIGINT', async () => {
            await mongoose.connection.close();
            console.log('MongoDB connection closed through app termination');
            process.exit(0);
        });
        
        // Create indexes in production if needed
        if (process.env.NODE_ENV === 'production') {
            await ensureIndexes();
        }
        
        return conn;
    } catch (error) {
        console.error('Error connecting to MongoDB:', error.message);
        process.exit(1);
    }
};

/**
 * Ensure all indexes are created
 * Run this manually in production after deployment
 */
const ensureIndexes = async () => {
    try {
        console.log('Creating database indexes...');
        
        const models = mongoose.modelNames();
        
        for (const modelName of models) {
            const model = mongoose.model(modelName);
            await model.createIndexes();
            console.log(`✓ Indexes created for ${modelName}`);
        }
        
        console.log('All indexes created successfully');
    } catch (error) {
        console.error('Error creating indexes:', error);
        throw error;
    }
};

/**
 * Get database statistics
 */
const getDBStats = async () => {
    try {
        const db = mongoose.connection.db;
        const stats = await db.stats();
        
        return {
            database: db.databaseName,
            collections: stats.collections,
            dataSize: `${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`,
            indexSize: `${(stats.indexSize / 1024 / 1024).toFixed(2)} MB`,
            totalSize: `${(stats.storageSize / 1024 / 1024).toFixed(2)} MB`,
            indexes: stats.indexes,
            avgObjSize: `${(stats.avgObjSize / 1024).toFixed(2)} KB`
        };
    } catch (error) {
        console.error('Error getting database stats:', error);
        return null;
    }
};

/**
 * Analyze slow queries
 */
const analyzeSlowQueries = async () => {
    try {
        const db = mongoose.connection.db;
        const profile = await db.collection('system.profile').find({
            millis: { $gt: 100 } // Queries taking more than 100ms
        }).sort({ ts: -1 }).limit(10).toArray();
        
        return profile.map(p => ({
            operation: p.op,
            namespace: p.ns,
            duration: `${p.millis}ms`,
            timestamp: p.ts,
            query: p.command
        }));
    } catch (error) {
        console.error('Error analyzing slow queries:', error);
        return [];
    }
};

/**
 * Optimize collection
 */
const optimizeCollection = async (collectionName) => {
    try {
        const db = mongoose.connection.db;
        const collection = db.collection(collectionName);
        
        // Get collection stats
        const stats = await collection.stats();
        
        // Compact if fragmented
        if (stats.size > stats.storageSize * 0.7) {
            await db.command({ compact: collectionName });
            console.log(`✓ Compacted ${collectionName}`);
        }
        
        // Rebuild indexes
        await collection.reIndex();
        console.log(`✓ Rebuilt indexes for ${collectionName}`);
        
        return { success: true, collection: collectionName };
    } catch (error) {
        console.error(`Error optimizing ${collectionName}:`, error);
        return { success: false, error: error.message };
    }
};

module.exports = {
    connectDB,
    ensureIndexes,
    getDBStats,
    analyzeSlowQueries,
    optimizeCollection
};
