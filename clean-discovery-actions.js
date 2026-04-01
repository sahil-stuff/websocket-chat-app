require('dotenv').config();
const mongoose = require('mongoose');

async function cleanDiscoveryActions() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    
    const db = mongoose.connection.db;
    const collection = db.collection('discoveryactions');
    
    // Find documents with null actor or target
    console.log('🔍 Checking for documents with null actorProfile or targetProfile...');
    const nullDocs = await collection.find({
      $or: [
        { actorProfile: null },
        { targetProfile: null },
        { actorProfile: { $exists: false } },
        { targetProfile: { $exists: false } }
      ]
    }).toArray();
    
    console.log(`Found ${nullDocs.length} documents with null values`);
    
    if (nullDocs.length > 0) {
      console.log('🗑️  Deleting invalid documents...');
      const result = await collection.deleteMany({
        $or: [
          { actorProfile: null },
          { targetProfile: null },
          { actorProfile: { $exists: false } },
          { targetProfile: { $exists: false } }
        ]
      });
      console.log(`✅ Deleted ${result.deletedCount} invalid documents`);
    }
    
    // Check total count
    const totalCount = await collection.countDocuments();
    console.log(`📊 Total valid documents remaining: ${totalCount}`);
    
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    process.exit(0);
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
    process.exit(1);
  }
}

cleanDiscoveryActions();
