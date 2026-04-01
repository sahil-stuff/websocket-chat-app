const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}`);
    
    // Create geospatial indexes
    await createGeospatialIndexes();
    
    return conn;
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    throw error;
  }
};

const createGeospatialIndexes = async () => {
  try {
    const Location = mongoose.model('Location');
    await Location.collection.createIndex({ location: '2dsphere' });
    logger.info('✅ Geospatial indexes created');
  } catch (error) {
    // Model might not exist yet, will be created on first use
    logger.info('Geospatial indexes will be created with models');
  }
};

module.exports = connectDB;
